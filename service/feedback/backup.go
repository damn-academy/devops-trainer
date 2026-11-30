package main

// Backups of the SQLite database, and restoring one.
//
//	GET /admin/backup        a consistent copy of the live database (VACUUM INTO)
//	GET /admin/schema        the schema version of the database and of this build
//	feedback backup  --source http://feedback:6101 --to /backup|s3://bucket/prefix [--keep 14]
//	feedback restore --from /backup|s3://bucket/prefix[/file.sqlite] --to /data/feedback.sqlite [--if-empty|--force]
//
// backup and restore are run by the Helm chart's CronJob and init container
// (deploy/damn-academy). S3 settings come from S3_ENDPOINT (default
// https://s3.amazonaws.com), S3_REGION (default us-east-1),
// AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY; any S3-compatible store with
// path-style addressing works (MinIO, Ceph, SeaweedFS, cloud object stores).

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"encoding/xml"
	"errors"
	"flag"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

const backupPrefix, backupSuffix = "feedback-", ".sqlite"

func (s *server) backup(w http.ResponseWriter, r *http.Request) {
	if !s.auth(r) {
		http.Error(w, "authentication required", 401)
		return
	}
	if !s.sqlite {
		http.Error(w, "backups of PostgreSQL are made with pg_dump", 501)
		return
	}
	dir, e := os.MkdirTemp("", "backup")
	if e != nil {
		http.Error(w, "no room for a copy", 503)
		return
	}
	defer os.RemoveAll(dir)
	file := filepath.Join(dir, "copy.sqlite")
	if _, e = s.db.ExecContext(r.Context(), `VACUUM INTO `+quoteSQL(file)); e != nil {
		log.Printf("backup: %v", e)
		http.Error(w, "copy failed", 503)
		return
	}
	w.Header().Set("Content-Type", "application/vnd.sqlite3")
	w.Header().Set("Content-Disposition", `attachment; filename="feedback.sqlite"`)
	http.ServeFile(w, r, file)
}

func (s *server) schema(w http.ResponseWriter, r *http.Request) {
	if !s.auth(r) {
		http.Error(w, "authentication required", 401)
		return
	}
	have, e := currentVersion(s.db)
	if e != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{"schema": have, "build": schemaVersion(), "version": version})
}

// checkSQLite tells whether a file is a SQLite database that passes its integrity check.
func checkSQLite(file string) error {
	f, e := os.Open(file)
	if e != nil {
		return e
	}
	head := make([]byte, 16)
	_, e = io.ReadFull(f, head)
	f.Close()
	if e != nil || string(head) != "SQLite format 3\x00" {
		return errors.New("not a SQLite database")
	}
	db, e := sql.Open("sqlite", "file:"+file+"?mode=ro")
	if e != nil {
		return e
	}
	defer db.Close()
	var result string
	if e = db.QueryRow(`PRAGMA integrity_check`).Scan(&result); e != nil {
		return e
	}
	if result != "ok" {
		return fmt.Errorf("integrity check: %s", result)
	}
	return nil
}

func backupCmd(args []string) error {
	fs := flag.NewFlagSet("backup", flag.ExitOnError)
	source := fs.String("source", "http://127.0.0.1:6101", "the running service")
	to := fs.String("to", "", "a directory or s3://bucket/prefix")
	keep := fs.Int("keep", 14, "how many copies to keep (0: all)")
	fs.Parse(args)
	if *to == "" {
		return errors.New("--to is required")
	}
	token := os.Getenv("ADMIN_TOKEN")
	req, e := http.NewRequest("GET", strings.TrimRight(*source, "/")+"/admin/backup", nil)
	if e != nil {
		return e
	}
	req.Header.Set("Authorization", "Bearer "+token)
	res, e := (&http.Client{Timeout: 10 * time.Minute}).Do(req)
	if e != nil {
		return e
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return fmt.Errorf("%s/admin/backup: %s", *source, res.Status)
	}
	tmp, e := os.CreateTemp("", "backup-*.sqlite")
	if e != nil {
		return e
	}
	defer os.Remove(tmp.Name())
	if _, e = io.Copy(tmp, res.Body); e != nil {
		return e
	}
	tmp.Close()
	if e = checkSQLite(tmp.Name()); e != nil {
		return fmt.Errorf("the copy is not usable: %w", e)
	}
	name := backupPrefix + time.Now().UTC().Format("20060102T150405Z") + backupSuffix
	st, e := openTarget(*to)
	if e != nil {
		return e
	}
	body, e := os.ReadFile(tmp.Name())
	if e != nil {
		return e
	}
	if e = st.put(name, body); e != nil {
		return e
	}
	log.Printf("backup %s: %d bytes to %s", name, len(body), *to)
	if *keep > 0 {
		names, e := st.list()
		if e != nil {
			return e
		}
		for len(names) > *keep {
			if e = st.remove(names[0]); e != nil {
				return e
			}
			log.Printf("removed the old backup %s", names[0])
			names = names[1:]
		}
	}
	return nil
}

func restoreCmd(args []string) error {
	fs := flag.NewFlagSet("restore", flag.ExitOnError)
	from := fs.String("from", "", "a directory, a file, or s3://bucket/prefix; the newest backup there is taken")
	to := fs.String("to", env("DATABASE_URL", "feedback.sqlite"), "the database file to write")
	ifEmpty := fs.Bool("if-empty", false, "do nothing when the database file already exists")
	force := fs.Bool("force", false, "move an existing database aside (<file>.replaced-<time>) instead of refusing; the service must be stopped")
	fs.Parse(args)
	if *from == "" {
		return errors.New("--from is required")
	}
	if st, e := os.Stat(*to); e == nil && st.Size() > 0 {
		if *ifEmpty {
			log.Printf("restore: %s exists, left as it is", *to)
			return nil
		}
		if !*force {
			return fmt.Errorf("%s exists: stop the service and restore with --force, which keeps the old file aside", *to)
		}
		aside := *to + ".replaced-" + time.Now().UTC().Format("20060102T150405Z")
		if e := os.Rename(*to, aside); e != nil {
			return e
		}
		log.Printf("restore: the old database is kept as %s", aside)
	}
	var body []byte
	if strings.HasSuffix(*from, backupSuffix) {
		dir, file := path.Split(*from)
		st, e := openTarget(strings.TrimSuffix(dir, "/"))
		if e != nil {
			return e
		}
		if body, e = st.get(file); e != nil {
			return e
		}
	} else {
		st, e := openTarget(*from)
		if e != nil {
			return e
		}
		names, e := st.list()
		if e != nil {
			return e
		}
		if len(names) == 0 {
			if *ifEmpty {
				log.Printf("restore: no backups in %s, starting with an empty database", *from)
				return nil
			}
			return fmt.Errorf("no backups in %s", *from)
		}
		if body, e = st.get(names[len(names)-1]); e != nil {
			return e
		}
		log.Printf("restore: taking %s", names[len(names)-1])
	}
	part := *to + ".restore"
	if e := os.WriteFile(part, body, 0o600); e != nil {
		return e
	}
	if e := checkSQLite(part); e != nil {
		os.Remove(part)
		return fmt.Errorf("the backup is not usable: %w", e)
	}
	for _, sfx := range []string{"-wal", "-shm"} {
		os.Remove(*to + sfx)
	}
	if e := os.Rename(part, *to); e != nil {
		return e
	}
	log.Printf("restore: %d bytes written to %s", len(body), *to)
	return nil
}

// target is where backups are kept: a directory or an S3 prefix.
type target interface {
	put(name string, body []byte) error
	get(name string) ([]byte, error)
	list() ([]string, error) // backup names, oldest first
	remove(name string) error
}

func openTarget(to string) (target, error) {
	if strings.HasPrefix(to, "s3://") {
		u, e := url.Parse(to)
		if e != nil || u.Host == "" {
			return nil, fmt.Errorf("bad S3 address %q", to)
		}
		return &s3Target{
			endpoint: strings.TrimRight(env("S3_ENDPOINT", "https://s3.amazonaws.com"), "/"),
			region:   env("S3_REGION", "us-east-1"),
			bucket:   u.Host, prefix: strings.Trim(u.Path, "/"),
			key: os.Getenv("AWS_ACCESS_KEY_ID"), secret: os.Getenv("AWS_SECRET_ACCESS_KEY"),
			client: &http.Client{Timeout: 10 * time.Minute},
		}, nil
	}
	if e := os.MkdirAll(to, 0o700); e != nil {
		return nil, e
	}
	return dirTarget(to), nil
}

type dirTarget string

func (d dirTarget) put(name string, body []byte) error {
	part := filepath.Join(string(d), name+".part")
	if e := os.WriteFile(part, body, 0o600); e != nil {
		return e
	}
	return os.Rename(part, filepath.Join(string(d), name))
}
func (d dirTarget) get(name string) ([]byte, error) {
	return os.ReadFile(filepath.Join(string(d), name))
}
func (d dirTarget) remove(name string) error { return os.Remove(filepath.Join(string(d), name)) }
func (d dirTarget) list() ([]string, error) {
	entries, e := os.ReadDir(string(d))
	if e != nil {
		return nil, e
	}
	var names []string
	for _, en := range entries {
		if n := en.Name(); !en.IsDir() && strings.HasPrefix(n, backupPrefix) && strings.HasSuffix(n, backupSuffix) {
			names = append(names, n)
		}
	}
	sort.Strings(names)
	return names, nil
}

type s3Target struct {
	endpoint, region, bucket, prefix, key, secret string
	client                                        *http.Client
}

func (s *s3Target) object(name string) string {
	if s.prefix == "" {
		return name
	}
	return s.prefix + "/" + name
}

func (s *s3Target) put(name string, body []byte) error {
	_, e := s.do("PUT", s.object(name), nil, body)
	return e
}
func (s *s3Target) get(name string) ([]byte, error) { return s.do("GET", s.object(name), nil, nil) }
func (s *s3Target) remove(name string) error {
	_, e := s.do("DELETE", s.object(name), nil, nil)
	return e
}
func (s *s3Target) list() ([]string, error) {
	var names []string
	token := ""
	for {
		q := url.Values{"list-type": {"2"}, "prefix": {s.object(backupPrefix)}}
		if token != "" {
			q.Set("continuation-token", token)
		}
		body, e := s.do("GET", "", q, nil)
		if e != nil {
			return nil, e
		}
		var res struct {
			Contents []struct{ Key string }
			Next     string `xml:"NextContinuationToken"`
			Trunc    bool   `xml:"IsTruncated"`
		}
		if e = xml.Unmarshal(body, &res); e != nil {
			return nil, e
		}
		for _, c := range res.Contents {
			if n := path.Base(c.Key); strings.HasSuffix(n, backupSuffix) {
				names = append(names, n)
			}
		}
		if !res.Trunc || res.Next == "" {
			break
		}
		token = res.Next
	}
	sort.Strings(names)
	return names, nil
}

// do sends one request signed with AWS Signature Version 4, path-style.
func (s *s3Target) do(method, key string, q url.Values, body []byte) ([]byte, error) {
	u, e := url.Parse(s.endpoint)
	if e != nil {
		return nil, e
	}
	u.Path = "/" + s.bucket
	if key != "" {
		u.Path += "/" + key
	}
	u.RawQuery = strings.ReplaceAll(q.Encode(), "+", "%20")
	req, e := http.NewRequestWithContext(context.Background(), method, u.String(), bytes.NewReader(body))
	if e != nil {
		return nil, e
	}
	now := time.Now().UTC()
	sum := sha256.Sum256(body)
	payload := hex.EncodeToString(sum[:])
	req.Header.Set("x-amz-date", now.Format("20060102T150405Z"))
	req.Header.Set("x-amz-content-sha256", payload)
	sign(req, s.key, s.secret, s.region, payload, now)
	res, e := s.client.Do(req)
	if e != nil {
		return nil, e
	}
	defer res.Body.Close()
	out, e := io.ReadAll(io.LimitReader(res.Body, 1<<30))
	if e != nil {
		return nil, e
	}
	if res.StatusCode/100 != 2 {
		return nil, fmt.Errorf("S3 %s %s: %s %s", method, u.Path, res.Status, strings.TrimSpace(string(out[:min(len(out), 300)])))
	}
	return out, nil
}

// sign adds the Authorization header of AWS Signature Version 4 for the S3 service.
func sign(req *http.Request, key, secret, region, payload string, now time.Time) {
	day := now.Format("20060102")
	req.Header.Set("host", req.URL.Host)
	names := []string{"host", "x-amz-content-sha256", "x-amz-date"}
	var canonHeaders strings.Builder
	for _, n := range names {
		v := req.Header.Get(n)
		if n == "host" {
			v = req.URL.Host
		}
		canonHeaders.WriteString(n + ":" + strings.TrimSpace(v) + "\n")
	}
	// The query in canonical form: keys sorted, values percent-encoded.
	q := req.URL.Query()
	keys := make([]string, 0, len(q))
	for k := range q {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var parts []string
	for _, k := range keys {
		for _, v := range q[k] {
			parts = append(parts, awsEscape(k)+"="+awsEscape(v))
		}
	}
	canonPath := req.URL.EscapedPath()
	canon := strings.Join([]string{req.Method, canonPath, strings.Join(parts, "&"), canonHeaders.String(), strings.Join(names, ";"), payload}, "\n")
	scope := day + "/" + region + "/s3/aws4_request"
	h := sha256.Sum256([]byte(canon))
	toSign := "AWS4-HMAC-SHA256\n" + now.Format("20060102T150405Z") + "\n" + scope + "\n" + hex.EncodeToString(h[:])
	k := hmacSHA256([]byte("AWS4"+secret), day)
	k = hmacSHA256(k, region)
	k = hmacSHA256(k, "s3")
	k = hmacSHA256(k, "aws4_request")
	signature := hex.EncodeToString(hmacSHA256(k, toSign))
	req.Header.Set("Authorization", "AWS4-HMAC-SHA256 Credential="+key+"/"+scope+", SignedHeaders="+strings.Join(names, ";")+", Signature="+signature)
}

func hmacSHA256(key []byte, data string) []byte {
	m := hmac.New(sha256.New, key)
	m.Write([]byte(data))
	return m.Sum(nil)
}

func awsEscape(s string) string {
	return strings.ReplaceAll(url.QueryEscape(s), "+", "%20")
}
