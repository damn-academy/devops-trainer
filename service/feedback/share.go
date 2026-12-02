package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"html/template"
	"io"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

// Sharing reports with the course author. A self-hosted install receives its
// learners' reports itself, so the author never sees the mistakes they found
// in the course text. /admin/share writes the install's course reports to a
// file without anything that identifies a learner or belongs to the operator,
// and /admin/import loads such a file on another install (the author's).

const (
	shareSchema    = "dt.feedback-share/v1"
	maxShareSize   = 5 << 20
	maxShareReport = 20000
)

// SharedReport is one course report as it leaves an install. It keeps only
// what tells the author where the course is wrong and how: no contact, no
// follow token, no operator status, tags, notes or replies, no terminal
// transcript or lab environment, no full user agent or viewport.
type SharedReport struct {
	ID       string         `json:"id"`
	Time     string         `json:"time"`
	Category string         `json:"category"`
	Message  string         `json:"message"`
	Context  map[string]any `json:"context"`
	Errors   []any          `json:"errors,omitempty"`
	Omitted  []string       `json:"omitted,omitempty"`
	Dedup    string         `json:"dedup"`
}

// Share is the exported file.
type Share struct {
	Schema   string         `json:"schema"`
	Instance string         `json:"instance"`
	Build    string         `json:"build"`
	Exported string         `json:"exported"`
	Count    int            `json:"count"`
	Reports  []SharedReport `json:"reports"`
}

// Context keys that describe a place in the course or the learner's setup in
// coarse terms. Everything else in the context is dropped.
var shareContextKeys = []string{"build", "route", "block", "lesson", "section", "task", "quiz", "examCard", "explainer", "step", "language", "level", "device"}

var labelPattern = regexp.MustCompile(`[^A-Za-z0-9._-]+`)

// instanceLabel turns a free-form name into a short token safe for a tag and
// a file name.
func instanceLabel(s string) string {
	s = strings.Trim(labelPattern.ReplaceAllString(strings.TrimSpace(s), "-"), "-")
	if len(s) > 64 {
		s = s[:64]
	}
	return s
}

func clip(s string, n int) string {
	if len(s) > n {
		return s[:n]
	}
	return s
}

// browserFamily reduces a user agent to the name of the browser.
func browserFamily(ua string) string {
	switch {
	case ua == "":
		return ""
	case strings.Contains(ua, "Edg/"):
		return "Edge"
	case strings.Contains(ua, "OPR/"):
		return "Opera"
	case strings.Contains(ua, "Firefox/"), strings.Contains(ua, "FxiOS/"):
		return "Firefox"
	case strings.Contains(ua, "Chrome/"), strings.Contains(ua, "CriOS/"), strings.Contains(ua, "Chromium/"):
		return "Chrome"
	case strings.Contains(ua, "Safari/"):
		return "Safari"
	}
	return "other"
}

// shareContext keeps the allowed context keys as short strings, the selected
// lesson text, and the browser family.
func shareContext(in map[string]any) map[string]any {
	out := map[string]any{}
	for _, k := range shareContextKeys {
		if v, ok := in[k].(string); ok && v != "" {
			out[k] = clip(v, 500)
		}
	}
	if sel, ok := in["selection"].(map[string]any); ok {
		kept := map[string]any{}
		for _, k := range []string{"text", "sentence"} {
			if v, ok := sel[k].(string); ok && v != "" {
				kept[k] = clip(v, 5000)
			}
		}
		if len(kept) > 0 {
			out["selection"] = kept
		}
	}
	if v, ok := in["browser"].(string); ok {
		if f := browserFamily(v); f != "" {
			out["browser"] = f
		}
	}
	return out
}

// shareErrors keeps the course's own JavaScript errors: the message, the
// script path without the install's host, and the line.
func shareErrors(v any) []any {
	list, _ := v.([]any)
	out := []any{}
	for _, item := range list {
		m, ok := item.(map[string]any)
		if !ok {
			continue
		}
		e := map[string]any{}
		if s, ok := m["message"].(string); ok && s != "" {
			e["message"] = clip(s, 2000)
		}
		if s, ok := m["source"].(string); ok && s != "" {
			if u, err := url.Parse(s); err == nil && u.Path != "" {
				e["source"] = clip(u.Path, 500)
			}
		}
		if n, ok := m["line"].(float64); ok {
			e["line"] = n
		}
		if len(e) > 0 {
			out = append(out, e)
		}
		if len(out) == 20 {
			break
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

func shareReport(r Report) SharedReport {
	omitted := []string{}
	for _, k := range r.Omitted {
		omitted = append(omitted, clip(k, 100))
	}
	for k := range r.Attachments {
		if k != "errors" {
			omitted = append(omitted, clip(k, 100))
		}
	}
	if len(omitted) > 50 {
		omitted = omitted[:50]
	}
	return SharedReport{ID: r.ID, Time: r.Time, Category: r.Category, Message: r.Message, Context: shareContext(r.Context), Errors: shareErrors(r.Attachments["errors"]), Omitted: omitted, Dedup: dedup(r)}
}

func (s *server) adminOnly(w http.ResponseWriter, r *http.Request) bool {
	if !s.auth(r) {
		w.Header().Set("WWW-Authenticate", `Basic realm="Feedback"`)
		http.Error(w, "authentication required", 401)
		return false
	}
	return true
}

// share answers GET /admin/share: the course reports matching the admin
// filters, without personal and operator-only data.
func (s *server) share(w http.ResponseWriter, r *http.Request) {
	if !s.adminOnly(w, r) {
		return
	}
	if r.Method != "GET" {
		http.Error(w, "method not allowed", 405)
		return
	}
	items, e := s.list(r.URL.Query())
	if e != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	now := time.Now().UTC()
	out := Share{Schema: shareSchema, Instance: instanceLabel(env("INSTANCE_NAME", "")), Build: env("BUILD_ID", "development"), Exported: now.Format(time.RFC3339), Reports: []SharedReport{}}
	for _, i := range items {
		// Contact messages are private letters to the operator, never shared.
		if i.Report.Type != "" && i.Report.Type != "report" {
			continue
		}
		out.Reports = append(out.Reports, shareReport(i.Report))
	}
	out.Count = len(out.Reports)
	name := "feedback-for-author"
	if out.Instance != "" {
		name += "-" + out.Instance
	}
	name += "-" + now.Format("2006-01-02") + ".json"
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Content-Disposition", `attachment; filename="`+name+`"`)
	b, _ := json.MarshalIndent(out, "", "  ")
	w.Write(b)
}

// parseShare reads and checks an exported file and turns its reports into
// ordinary reports of this install.
func parseShare(data []byte) (string, []Report, error) {
	var sh Share
	dec := json.NewDecoder(strings.NewReader(string(data)))
	dec.DisallowUnknownFields()
	if dec.Decode(&sh) != nil || dec.Decode(new(any)) != io.EOF {
		return "", nil, errors.New("the file is not a feedback export")
	}
	if sh.Schema != shareSchema {
		return "", nil, errors.New("unknown export schema")
	}
	if len(sh.Reports) > maxShareReport {
		return "", nil, errors.New("too many reports")
	}
	instance := instanceLabel(sh.Instance)
	label := instance
	if label == "" {
		label = instanceLabel(sh.Build)
	}
	if label == "" {
		label = "unnamed"
	}
	out := []Report{}
	for _, sr := range sh.Reports {
		if !idPattern.MatchString(sr.ID) {
			return "", nil, errors.New("invalid report id")
		}
		// The same report from the same install always gets the same id here,
		// so importing a file twice adds nothing.
		h := sha256.Sum256([]byte(instance + "\x00" + sr.ID))
		ctx := shareContext(sr.Context)
		ctx["importedFrom"] = label
		ctx["originalId"] = sr.ID
		att := map[string]any{}
		if errs := shareErrors(sr.Errors); errs != nil {
			att["errors"] = errs
		}
		omitted := []string{}
		for _, k := range sr.Omitted {
			omitted = append(omitted, clip(k, 100))
		}
		rep := Report{Schema: "dt.feedback/v1", Type: "report", ID: "imp-" + hex.EncodeToString(h[:16]), Time: sr.Time, Category: sr.Category, Message: sr.Message, Context: ctx, Attachments: att, Omitted: omitted}
		if e := validate(rep); e != nil {
			return "", nil, errors.New("invalid report " + sr.ID + ": " + e.Error())
		}
		out = append(out, rep)
	}
	return label, out, nil
}

// importReports stores reports as new course reports tagged with their
// origin. They get no follow token, so no learner thread exists for them.
func (s *server) importReports(label string, reports []Report) (added, skipped int, err error) {
	tx, e := s.db.Begin()
	if e != nil {
		return 0, 0, e
	}
	defer tx.Rollback()
	now := time.Now().UTC().Format(time.RFC3339Nano)
	for _, r := range reports {
		b, e := json.Marshal(r)
		if e != nil {
			return 0, 0, e
		}
		res, e := tx.Exec(`INSERT INTO feedback(id,payload,block,lesson,category,dedup,received,tags) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO NOTHING`, r.ID, string(b), str(r.Context, "block"), str(r.Context, "lesson"), r.Category, dedup(r), now, "imported:"+label)
		if e != nil {
			return 0, 0, e
		}
		n, e := res.RowsAffected()
		if e != nil {
			return 0, 0, e
		}
		if n == 0 {
			skipped++
			continue
		}
		if _, e = tx.Exec("INSERT INTO threads(id,secret,kind) VALUES($1,'','report') ON CONFLICT(id) DO NOTHING", r.ID); e != nil {
			return 0, 0, e
		}
		added++
	}
	return added, skipped, tx.Commit()
}

var importTemplate = template.Must(template.New("import").Parse(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Загрузка выгрузки · Import</title><style>body{font:16px system-ui;background:#f3f5f8;color:#172437;max-width:800px;margin:40px auto;padding:20px}a{color:#235b9a}</style><h1>Выгрузка загружена / Export imported</h1><p>Установка / Install: {{.Label}}</p><p>Добавлено сообщений: {{.Added}}. Уже были загружены раньше: {{.Skipped}}.</p><p>Added: {{.Added}}. Already imported before: {{.Skipped}}.</p><p><a href="/admin?type=report">К сообщениям / Back to reports</a></p></html>`))

// importShare answers POST /admin/import, a multipart form with the fields
// csrf and file.
func (s *server) importShare(w http.ResponseWriter, r *http.Request) {
	if !s.adminOnly(w, r) {
		return
	}
	if r.Method != "POST" {
		http.Error(w, "method not allowed", 405)
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxShareSize+64*1024)
	mr, e := r.MultipartReader()
	if e != nil {
		http.Error(w, "multipart form required", 400)
		return
	}
	var csrf string
	var data []byte
	for {
		p, e := mr.NextPart()
		if e == io.EOF {
			break
		}
		if e != nil {
			http.Error(w, "file too large or invalid form", 413)
			return
		}
		switch p.FormName() {
		case "csrf":
			b, _ := io.ReadAll(io.LimitReader(p, 200))
			csrf = string(b)
		case "file":
			data, e = io.ReadAll(io.LimitReader(p, maxShareSize+1))
			if e != nil || len(data) > maxShareSize {
				http.Error(w, "file too large", 413)
				return
			}
		}
		p.Close()
	}
	if !equal(csrf, s.csrf) {
		http.Error(w, "invalid form", 403)
		return
	}
	if len(data) == 0 {
		http.Error(w, "no file", 400)
		return
	}
	label, reports, e := parseShare(data)
	if e != nil {
		http.Error(w, e.Error(), 400)
		return
	}
	added, skipped, e := s.importReports(label, reports)
	if e != nil {
		log.Print("feedback import failed")
		http.Error(w, "storage unavailable", 503)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	importTemplate.Execute(w, struct {
		Label          string
		Added, Skipped int
	}{label, added, skipped})
}
