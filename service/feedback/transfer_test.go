package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func postTransfer(t *testing.T, h http.Handler, body []byte, origin string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest("POST", "/api/feedback/transfer", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/octet-stream")
	if origin != "" {
		req.Header.Set("Origin", origin)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func getTransfer(h http.Handler, id string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/feedback/transfer/"+id, nil))
	return rec
}

func TestTransferRoundTripAndExpiry(t *testing.T) {
	s := testServer(t)
	h := s.handler()
	blob := bytes.Repeat([]byte{7, 0, 255}, 100)
	rec := postTransfer(t, h, blob, "https://course.example")
	if rec.Code != 201 || rec.Header().Get("Access-Control-Allow-Origin") != "https://course.example" {
		t.Fatalf("upload: %d %s", rec.Code, rec.Body)
	}
	var out struct{ ID, Expires string }
	if e := json.NewDecoder(rec.Body).Decode(&out); e != nil || !transferIDPattern.MatchString(out.ID) {
		t.Fatalf("bad answer %+v %v", out, e)
	}
	got := getTransfer(h, out.ID)
	if got.Code != 200 || !bytes.Equal(got.Body.Bytes(), blob) || got.Header().Get("Content-Type") != "application/octet-stream" {
		t.Fatalf("download: %d", got.Code)
	}
	// Reading does not use the code up: the learner may open the link twice.
	if getTransfer(h, out.ID).Code != 200 {
		t.Fatal("second read failed")
	}
	clock = func() time.Time { return time.Now().Add(transferTTL + time.Minute) }
	defer func() { clock = time.Now }()
	if getTransfer(h, out.ID).Code != 404 {
		t.Fatal("expired code still served")
	}
	// The next upload removes expired codes.
	postTransfer(t, h, blob, "")
	var n int
	s.db.QueryRow("SELECT COUNT(*) FROM transfers WHERE id=$1", out.ID).Scan(&n)
	if n != 0 {
		t.Fatal("expired code kept")
	}
}

func TestTransferRejects(t *testing.T) {
	s := testServer(t)
	h := s.handler()
	if rec := postTransfer(t, h, make([]byte, 64), "https://evil.example"); rec.Code != 403 {
		t.Fatalf("foreign origin: %d", rec.Code)
	}
	if rec := postTransfer(t, h, make([]byte, 10), ""); rec.Code != 400 {
		t.Fatalf("tiny body: %d", rec.Code)
	}
	if rec := postTransfer(t, h, make([]byte, transferMaxBytes+1), ""); rec.Code != 413 {
		t.Fatalf("large body: %d", rec.Code)
	}
	req := httptest.NewRequest("POST", "/api/feedback/transfer", bytes.NewReader(make([]byte, 64)))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 415 {
		t.Fatalf("JSON body: %d", rec.Code)
	}
	for _, id := range []string{"missing000", "short", "ABCDEFGHIJ", "abc.def.gh"} {
		if got := getTransfer(h, id); got.Code != 404 {
			t.Fatalf("%s: %d", id, got.Code)
		}
	}
	{
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest("DELETE", "/api/feedback/transfer/missing000", nil))
		if rec.Code != 405 {
			t.Fatalf("DELETE: %d", rec.Code)
		}
	}
}

func TestTransferRateLimit(t *testing.T) {
	s := testServer(t)
	s.transferLimit = limiter{max: 2}
	h := s.handler()
	for i := 0; i < 2; i++ {
		if rec := postTransfer(t, h, make([]byte, 64), ""); rec.Code != 201 {
			t.Fatalf("upload %d: %d", i, rec.Code)
		}
	}
	if rec := postTransfer(t, h, make([]byte, 64), ""); rec.Code != 429 {
		t.Fatalf("limit not enforced: %d", rec.Code)
	}
}

func TestTransferIDs(t *testing.T) {
	seen := map[string]bool{}
	for i := 0; i < 1000; i++ {
		id := transferID()
		if !transferIDPattern.MatchString(id) || seen[id] {
			t.Fatalf("bad or repeated id %q", id)
		}
		seen[id] = true
	}
}
