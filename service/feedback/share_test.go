package main

import (
	"bytes"
	"encoding/json"
	"mime/multipart"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

func privateReport() Report {
	r := sample()
	r.ID = "private-12345678"
	r.Type = "report"
	r.Category = "text"
	r.Message = "Typo in the second paragraph"
	r.Contact = "learner@example.com"
	r.FollowToken = strings.Repeat("a", 64)
	r.Context = map[string]any{"block": "linux", "lesson": "linux.terminal", "route": "#/lesson/linux.terminal", "build": "abc123", "language": "ru", "section": "intro",
		"selection": map[string]any{"text": "teh", "sentence": "This is teh sentence.", "extra": "x"},
		"browser":   "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
		"viewport":  map[string]any{"width": 1440, "height": 900}, "secretish": "should-not-leak"}
	r.Attachments = map[string]any{"transcript": "$ cat /home/learner/secret-notes", "environment": map[string]any{"host": "internal.example"},
		"errors": []any{map[string]any{"message": "TypeError: x is undefined", "source": "https://academy.internal.example/assets/app.js?v=1", "line": 12, "time": "2026-12-01T10:00:00Z"}}}
	return r
}

func adminGet(t *testing.T, s *server, path string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest("GET", path, nil)
	req.Header.Set("Authorization", "Bearer test-token")
	w := httptest.NewRecorder()
	s.handler().ServeHTTP(w, req)
	return w
}

func exportShare(t *testing.T, s *server) []byte {
	t.Helper()
	w := adminGet(t, s, "/admin/share?block=linux")
	if w.Code != 200 {
		t.Fatal(w.Code, w.Body)
	}
	return w.Body.Bytes()
}

func TestShareStripsPrivateData(t *testing.T) {
	t.Setenv("INSTANCE_NAME", "Acme Academy!")
	t.Setenv("BUILD_ID", "1.2.3")
	s := testServer(t)
	if _, e := s.save(privateReport()); e != nil {
		t.Fatal(e)
	}
	contact := sample()
	contact.ID = "contact-12345678"
	contact.Type = "contact"
	contact.Message = "Private letter to the operator"
	s.save(contact)
	form := url.Values{"csrf": {"csrf"}, "id": {"private-12345678"}, "status": {"triaged"}, "note": {"operator-note"}, "tags": {"operator-tag"}, "reply": {"operator-reply"}}
	req := httptest.NewRequest("POST", "/admin", strings.NewReader(form.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.SetBasicAuth("token", "test-token")
	s.handler().ServeHTTP(httptest.NewRecorder(), req)

	body := exportShare(t, s)
	text := string(body)
	for _, leak := range []string{"learner@example.com", strings.Repeat("a", 64), "operator-note", "operator-tag", "operator-reply", "triaged", "/home/learner", "internal.example", "AppleWebKit", "1440", "should-not-leak", "Private letter", "\"extra\"", "followToken", "contact"} {
		if strings.Contains(text, leak) {
			t.Fatalf("export leaks %q:\n%s", leak, text)
		}
	}
	var sh Share
	if e := json.Unmarshal(body, &sh); e != nil {
		t.Fatal(e)
	}
	if sh.Schema != shareSchema || sh.Instance != "Acme-Academy" || sh.Build != "1.2.3" || sh.Count != 1 || len(sh.Reports) != 1 {
		t.Fatalf("bad header: %+v", sh)
	}
	r := sh.Reports[0]
	sel, _ := r.Context["selection"].(map[string]any)
	if r.ID != "private-12345678" || r.Message != "Typo in the second paragraph" || r.Context["lesson"] != "linux.terminal" || r.Context["browser"] != "Chrome" || sel["text"] != "teh" || r.Dedup == "" {
		t.Fatalf("lost course data: %+v", r)
	}
	if len(r.Errors) != 1 || r.Errors[0].(map[string]any)["source"] != "/assets/app.js" {
		t.Fatalf("errors not kept safely: %+v", r.Errors)
	}
	if !strings.Contains(strings.Join(r.Omitted, ","), "transcript") {
		t.Fatalf("dropped attachments not named: %v", r.Omitted)
	}
}

func importRequest(t *testing.T, s *server, csrf string, file []byte, auth bool) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	mw.WriteField("csrf", csrf)
	fw, _ := mw.CreateFormFile("file", "export.json")
	fw.Write(file)
	mw.Close()
	req := httptest.NewRequest("POST", "/admin/import", &buf)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	if auth {
		req.SetBasicAuth("token", "test-token")
	}
	w := httptest.NewRecorder()
	s.handler().ServeHTTP(w, req)
	return w
}

func TestImportShare(t *testing.T) {
	t.Setenv("INSTANCE_NAME", "acme")
	source := testServer(t)
	source.save(privateReport())
	file := exportShare(t, source)

	author := testServer(t)
	if w := importRequest(t, author, "csrf", file, false); w.Code != 401 {
		t.Fatal("import without auth:", w.Code)
	}
	if w := importRequest(t, author, "bad", file, true); w.Code != 403 {
		t.Fatal("import without CSRF:", w.Code)
	}
	if w := adminGet(t, author, "/admin/import"); w.Code != 405 {
		t.Fatal("GET import:", w.Code)
	}
	w := importRequest(t, author, "csrf", file, true)
	if w.Code != 200 || !strings.Contains(w.Body.String(), "Added: 1. Already imported before: 0.") {
		t.Fatal(w.Code, w.Body)
	}
	w = importRequest(t, author, "csrf", file, true)
	if w.Code != 200 || !strings.Contains(w.Body.String(), "Added: 0. Already imported before: 1.") {
		t.Fatal("re-import not deduplicated:", w.Code, w.Body)
	}
	items, e := author.list(url.Values{})
	if e != nil || len(items) != 1 {
		t.Fatal("stored", len(items), e)
	}
	it := items[0]
	if it.Status != "new" || it.Tags != "imported:acme" || it.Report.Message != "Typo in the second paragraph" || it.Report.Context["originalId"] != "private-12345678" || it.Report.Contact != "" {
		t.Fatalf("bad stored report: %+v", it)
	}
	// No learner thread: the follow route knows no token for it.
	var secret string
	if author.db.QueryRow("SELECT secret FROM threads WHERE id=$1", it.Report.ID).Scan(&secret) != nil || secret != "" {
		t.Fatal("imported report got a follow secret")
	}
	if w := adminGet(t, author, "/admin?id="+it.Report.ID); w.Code != 200 || !strings.Contains(w.Body.String(), "Typo in the second paragraph") {
		t.Fatal("imported report not shown", w.Code)
	}
}

func TestImportRejectsBadFiles(t *testing.T) {
	s := testServer(t)
	good := Share{Schema: shareSchema, Instance: "x", Reports: []SharedReport{{ID: "report-12345678", Time: "2026-12-01T10:00:00Z", Category: "text", Message: "m", Context: map[string]any{}}}}
	mutate := func(f func(*Share)) []byte {
		c := good
		c.Reports = append([]SharedReport(nil), good.Reports...)
		f(&c)
		b, _ := json.Marshal(c)
		return b
	}
	for name, file := range map[string][]byte{
		"not json":      []byte("hello"),
		"other schema":  mutate(func(c *Share) { c.Schema = "dt.feedback/v1" }),
		"bad id":        mutate(func(c *Share) { c.Reports[0].ID = "../x" }),
		"bad category":  mutate(func(c *Share) { c.Reports[0].Category = "spam" }),
		"empty message": mutate(func(c *Share) { c.Reports[0].Message = " " }),
		"bad time":      mutate(func(c *Share) { c.Reports[0].Time = "yesterday" }),
		"unknown field": []byte(`{"schema":"dt.feedback-share/v1","reports":[],"contact":"x"}`),
	} {
		if w := importRequest(t, s, "csrf", file, true); w.Code != 400 {
			t.Fatalf("%s: got %d", name, w.Code)
		}
	}
	if w := importRequest(t, s, "csrf", bytes.Repeat([]byte(" "), maxShareSize+1), true); w.Code != 413 {
		t.Fatal("oversize accepted:", w.Code)
	}
	if items, _ := s.list(url.Values{}); len(items) != 0 {
		t.Fatal("rejected files stored reports")
	}
	if w := importRequest(t, s, "csrf", mutate(func(*Share) {}), true); w.Code != 200 {
		t.Fatal("valid file rejected:", w.Code, w.Body)
	}
}

func TestBrowserFamily(t *testing.T) {
	for ua, want := range map[string]string{
		"Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0":                                                                  "Firefox",
		"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1": "Safari",
		"Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0":                               "Edge",
		"curl/8": "other", "": "",
	} {
		if got := browserFamily(ua); got != want {
			t.Fatalf("%q: got %q want %q", ua, got, want)
		}
	}
}
