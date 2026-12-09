package main

import (
	"crypto/ed25519"
	"encoding/base64"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"
)

func certServer(t *testing.T) (*server, *httptest.Server) {
	t.Helper()
	site := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		io.WriteString(w, `[{"id":"devops","title":{"ru":"Профессия DevOps-инженер","en":"DevOps engineer profession"}},{"id":"sales","title":{"ru":"Продажи","en":"Sales"}}]`)
	}))
	t.Cleanup(site.Close)
	s := testServer(t)
	s.certLimit = limiter{max: 100}
	s.followLimit = limiter{max: 100}
	s.catalog = &catalog{url: site.URL}
	if e := migrate(s.db, ""); e != nil {
		t.Fatal(e)
	}
	srv := httptest.NewServer(s.handler())
	t.Cleanup(srv.Close)
	return s, srv
}

func issue(t *testing.T, srv *httptest.Server, body string) (*http.Response, map[string]string) {
	t.Helper()
	res, e := http.Post(srv.URL+"/api/feedback/cert", "application/json", strings.NewReader(body))
	if e != nil {
		t.Fatal(e)
	}
	defer res.Body.Close()
	out := map[string]string{}
	json.NewDecoder(res.Body).Decode(&out)
	return res, out
}

func TestCertificateIsIssuedSignedAndShown(t *testing.T) {
	_, srv := certServer(t)
	res, out := issue(t, srv, `{"product":"devops","name":"  Ada   Lovelace ","lang":"en","completed":"2026-12-01","lessons":160,"exams":12}`)
	if res.StatusCode != 201 || !certIDPattern.MatchString(out["id"]) || !strings.HasSuffix(out["url"], "/cert/"+out["id"]) {
		t.Fatalf("issue: %d %v", res.StatusCode, out)
	}
	var got struct {
		Cert      json.RawMessage `json:"cert"`
		Signature string          `json:"signature"`
	}
	r, _ := http.Get(srv.URL + "/api/feedback/cert/" + out["id"])
	json.NewDecoder(r.Body).Decode(&got)
	r.Body.Close()
	var key struct{ Key string }
	r, _ = http.Get(srv.URL + "/api/feedback/cert/key")
	json.NewDecoder(r.Body).Decode(&key)
	r.Body.Close()
	pub, _ := base64.StdEncoding.DecodeString(key.Key)
	sig, _ := base64.StdEncoding.DecodeString(got.Signature)
	if !ed25519.Verify(pub, got.Cert, sig) {
		t.Fatal("the signature does not verify with the published key")
	}
	var c Cert
	json.Unmarshal(got.Cert, &c)
	if c.Name != "Ada Lovelace" || c.Title["en"] != "DevOps engineer profession" || c.Lessons != 160 {
		t.Fatalf("stored certificate: %+v", c)
	}
	page, _ := http.Get(srv.URL + "/cert/" + out["id"])
	html, _ := io.ReadAll(page.Body)
	page.Body.Close()
	for _, want := range []string{"Ada Lovelace", "DevOps engineer profession", "This certificate is genuine", "linkedin.com/profile/add?", "certId=" + out["id"], "1 December 2026"} {
		if !strings.Contains(string(html), want) {
			t.Fatalf("page lacks %q", want)
		}
	}
	// The buttons work only when the policy lets the page's own script run:
	// by the nonce of this response, with no inline event handlers.
	csp := page.Header.Get("Content-Security-Policy")
	nonce := regexp.MustCompile(`script-src 'nonce-([0-9a-f]+)'`).FindStringSubmatch(csp)
	if nonce == nil || !strings.Contains(string(html), `<script nonce="`+nonce[1]+`">`) || strings.Contains(string(html), `onclick="`) {
		t.Fatalf("the page's script is blocked by its policy %q", csp)
	}
	page, _ = http.Get(srv.URL + "/cert/" + out["id"] + "?lang=ru")
	html, _ = io.ReadAll(page.Body)
	page.Body.Close()
	if !strings.Contains(string(html), "Профессия DevOps-инженер") || !strings.Contains(string(html), "1 декабря 2026") {
		t.Fatal("the Russian page lacks the Russian title or date")
	}
}

func TestCertificateRejectsWhatTheCatalogDoesNotKnow(t *testing.T) {
	_, srv := certServer(t)
	for _, body := range []string{
		`{"product":"president","name":"Ada","completed":"2026-12-01"}`,
		`{"product":"devops","name":"","completed":"2026-12-01"}`,
		`{"product":"devops","name":"<script>","completed":"2026-12-01"}`,
		`{"product":"devops","name":"Ada","completed":"2999-01-01"}`,
		`{"product":"devops","name":"Ada","completed":"yesterday"}`,
	} {
		if res, _ := issue(t, srv, body); res.StatusCode != 400 {
			t.Fatalf("%s: got %d, want 400", body, res.StatusCode)
		}
	}
	if r, _ := http.Get(srv.URL + "/cert/aaaaaaaaaa"); r.StatusCode != 404 {
		t.Fatalf("unknown id: %d", r.StatusCode)
	}
}
