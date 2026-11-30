package main

// Short codes for moving progress between devices. The browser encrypts the
// packed progress with a random key that stays in the link fragment, uploads
// only the ciphertext and receives a short id; the other device fetches the
// ciphertext by that id and decrypts it. The service never sees the key, so
// it cannot read the progress. Codes expire after seven days.

import (
	"crypto/rand"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net"
	"net/http"
	"regexp"
	"strings"
	"time"
)

const (
	transferTTL = 7 * 24 * time.Hour
	// A whole profession with reviews packs into about 25 KiB; the cap leaves room to grow.
	transferMaxBytes = 256 * 1024
	// IV (12 bytes) and the AES-GCM tag (16 bytes) around at least one byte.
	transferMinBytes = 29
	// Live codes at most; uploads beyond it are refused until old ones expire.
	transferMaxRows  = 50000
	transferIDLength = 10
	transferAlphabet = "abcdefghijklmnopqrstuvwxyz0123456789"
	transferTime     = "2006-01-02T15:04:05.000000000Z"
)

var transferIDPattern = regexp.MustCompile(`^[a-z0-9]{10}$`)

// clock is replaced in tests.
var clock = time.Now

func transferSchema(db *sql.DB) error {
	_, e := db.Exec(`CREATE TABLE IF NOT EXISTS transfers (id TEXT PRIMARY KEY, blob TEXT NOT NULL, expires TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS transfers_expires ON transfers(expires);`)
	return e
}

func transferID() string {
	b := make([]byte, transferIDLength)
	out := make([]byte, 0, transferIDLength)
	for len(out) < transferIDLength {
		if _, e := rand.Read(b); e != nil {
			panic(e)
		}
		for _, c := range b {
			// 252 is the largest multiple of 36 below 256: rejecting the rest keeps letters uniform.
			if c < 252 && len(out) < transferIDLength {
				out = append(out, transferAlphabet[int(c)%len(transferAlphabet)])
			}
		}
	}
	return string(out)
}

func (s *server) transfer(w http.ResponseWriter, r *http.Request) {
	origin := r.Header.Get("Origin")
	if origin != "" {
		if !s.origins[origin] {
			http.Error(w, "origin denied", 403)
			return
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Vary", "Origin")
	}
	if r.Method == "OPTIONS" {
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.WriteHeader(204)
		return
	}
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	id := strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api/feedback/transfer"), "/")
	switch {
	case r.Method == "POST" && id == "":
		if !s.transferLimit.allow(ip, clock()) {
			w.Header().Set("Retry-After", "3600")
			http.Error(w, "rate limit", 429)
			return
		}
		s.storeTransfer(w, r)
	case r.Method == "GET" && id != "":
		if !s.followLimit.allow(ip, clock()) {
			http.Error(w, "rate limit", 429)
			return
		}
		s.loadTransfer(w, id)
	default:
		http.Error(w, "method not allowed", 405)
	}
}

func (s *server) storeTransfer(w http.ResponseWriter, r *http.Request) {
	if strings.Split(r.Header.Get("Content-Type"), ";")[0] != "application/octet-stream" {
		http.Error(w, "binary body required", 415)
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, transferMaxBytes)
	defer r.Body.Close()
	blob, e := io.ReadAll(r.Body)
	if e != nil {
		http.Error(w, "body too large", 413)
		return
	}
	if len(blob) < transferMinBytes {
		http.Error(w, "body too small", 400)
		return
	}
	now := clock().UTC()
	if _, e = s.db.Exec("DELETE FROM transfers WHERE expires<=$1", now.Format(transferTime)); e != nil {
		log.Print("transfer cleanup failed")
	}
	var live int
	if e = s.db.QueryRow("SELECT COUNT(*) FROM transfers").Scan(&live); e != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	if live >= transferMaxRows {
		w.Header().Set("Retry-After", "3600")
		http.Error(w, "storage full", 503)
		return
	}
	expires := now.Add(transferTTL)
	for attempt := 0; attempt < 3; attempt++ {
		id := transferID()
		result, e := s.db.Exec("INSERT INTO transfers(id,blob,expires) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING", id, base64.StdEncoding.EncodeToString(blob), expires.Format(transferTime))
		if e != nil {
			http.Error(w, "storage unavailable", 503)
			return
		}
		if n, _ := result.RowsAffected(); n == 1 {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(201)
			json.NewEncoder(w).Encode(map[string]string{"id": id, "expires": expires.Format(time.RFC3339)})
			return
		}
	}
	http.Error(w, "storage unavailable", 503)
}

func (s *server) loadTransfer(w http.ResponseWriter, id string) {
	if !transferIDPattern.MatchString(id) {
		http.Error(w, "not found", 404)
		return
	}
	var stored, expires string
	e := s.db.QueryRow("SELECT blob,expires FROM transfers WHERE id=$1", id).Scan(&stored, &expires)
	if errors.Is(e, sql.ErrNoRows) || (e == nil && expires <= clock().UTC().Format(transferTime)) {
		http.Error(w, "not found", 404)
		return
	}
	if e != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	blob, e := base64.StdEncoding.DecodeString(stored)
	if e != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Write(blob)
}
