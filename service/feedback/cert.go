package main

// Certificates of completion. The learner's browser knows that a course or a
// profession is finished (progress lives there, not here), so it asks for a
// certificate with the learner's name and what was completed. The service
// takes the title from the site's published catalog, signs the record with an
// Ed25519 key kept in the database, stores it under a short id and serves a
// page at /cert/<id> that anyone can open to check it. The page also lets the
// learner download the certificate as a PNG or print it to PDF, and add it to
// a LinkedIn profile.

import (
	"crypto/ed25519"
	"crypto/rand"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"html/template"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode"
)

const (
	certMaxRows   = 500000
	certMaxBody   = 4 * 1024
	certNameLimit = 100
)

var (
	certIDPattern      = regexp.MustCompile(`^[a-z0-9]{10}$`)
	certProductPattern = regexp.MustCompile(`^[a-z0-9-]{1,40}$`)
	certDatePattern    = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`)
)

// Cert is the signed record. Field order is the order of the signed JSON.
type Cert struct {
	V         int               `json:"v"`
	ID        string            `json:"id"`
	Product   string            `json:"product"`
	Title     map[string]string `json:"title"`
	Name      string            `json:"name"`
	Lang      string            `json:"lang"`
	Completed string            `json:"completed"`
	Issued    string            `json:"issued"`
	Lessons   int               `json:"lessons"`
	Exams     int               `json:"exams"`
}

type certRequest struct {
	Product   string `json:"product"`
	Name      string `json:"name"`
	Lang      string `json:"lang"`
	Completed string `json:"completed"`
	Lessons   int    `json:"lessons"`
	Exams     int    `json:"exams"`
}

// catalog caches the site's catalog-courses.json: product id → title by language.
type catalog struct {
	mu      sync.Mutex
	url     string
	fetched time.Time
	titles  map[string]map[string]string
}

func (c *catalog) title(product string) (map[string]string, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.titles == nil || clock().Sub(c.fetched) > 10*time.Minute {
		if e := c.load(); e != nil && c.titles == nil {
			return nil, e
		}
	}
	t, ok := c.titles[product]
	if !ok {
		return nil, errors.New("unknown product")
	}
	return t, nil
}

func (c *catalog) load() error {
	if c.url == "" {
		return errors.New("CERT_CATALOG_URL is not set")
	}
	client := http.Client{Timeout: 10 * time.Second}
	res, e := client.Get(c.url)
	if e != nil {
		return e
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return fmt.Errorf("catalog: HTTP %d", res.StatusCode)
	}
	var list []struct {
		ID    string            `json:"id"`
		Title map[string]string `json:"title"`
	}
	if e = json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&list); e != nil {
		return e
	}
	titles := map[string]map[string]string{}
	for _, p := range list {
		titles[p.ID] = p.Title
	}
	c.titles, c.fetched = titles, clock()
	return nil
}

// certKey returns the signing key, creating it on first use.
func (s *server) certKey() (ed25519.PrivateKey, error) {
	var stored string
	e := s.db.QueryRow("SELECT private FROM cert_keys WHERE id=1").Scan(&stored)
	if errors.Is(e, sql.ErrNoRows) {
		_, priv, err := ed25519.GenerateKey(rand.Reader)
		if err != nil {
			return nil, err
		}
		if _, e = s.db.Exec("INSERT INTO cert_keys(id,private) VALUES(1,$1) ON CONFLICT(id) DO NOTHING", base64.StdEncoding.EncodeToString(priv)); e != nil {
			return nil, e
		}
		return s.certKey()
	}
	if e != nil {
		return nil, e
	}
	b, e := base64.StdEncoding.DecodeString(stored)
	if e != nil || len(b) != ed25519.PrivateKeySize {
		return nil, errors.New("bad signing key")
	}
	return ed25519.PrivateKey(b), nil
}

func cleanName(n string) string {
	n = strings.Join(strings.Fields(n), " ")
	for _, r := range n {
		if unicode.IsControl(r) || r == '<' || r == '>' {
			return ""
		}
	}
	if len([]rune(n)) > certNameLimit {
		return ""
	}
	return n
}

// cert handles /api/feedback/cert (POST), /api/feedback/cert/key and /api/feedback/cert/<id> (GET).
func (s *server) cert(w http.ResponseWriter, r *http.Request) {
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
	id := strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api/feedback/cert"), "/")
	switch {
	case r.Method == "POST" && id == "":
		if !s.certLimit.allow(ip, clock()) {
			w.Header().Set("Retry-After", "3600")
			http.Error(w, "rate limit", 429)
			return
		}
		s.issueCert(w, r)
	case r.Method == "GET" && id == "key":
		priv, e := s.certKey()
		if e != nil {
			http.Error(w, "storage unavailable", 503)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"alg": "Ed25519", "key": base64.StdEncoding.EncodeToString(priv.Public().(ed25519.PublicKey))})
	case r.Method == "GET":
		if !s.followLimit.allow(ip, clock()) {
			http.Error(w, "rate limit", 429)
			return
		}
		_, payload, sig, e := s.loadCert(id)
		if e != nil {
			http.Error(w, "not found", 404)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprintf(w, `{"cert":%s,"signature":%q}`, payload, sig)
	default:
		http.Error(w, "method not allowed", 405)
	}
}

func (s *server) issueCert(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, certMaxBody)
	var req certRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil {
		http.Error(w, "invalid json", 400)
		return
	}
	name := cleanName(req.Name)
	if name == "" || !certProductPattern.MatchString(req.Product) || !certDatePattern.MatchString(req.Completed) || req.Lessons < 0 || req.Lessons > 5000 || req.Exams < 0 || req.Exams > 500 {
		http.Error(w, "invalid values", 400)
		return
	}
	if _, e := time.Parse("2006-01-02", req.Completed); e != nil || req.Completed > clock().UTC().Format("2006-01-02") {
		http.Error(w, "invalid date", 400)
		return
	}
	lang := req.Lang
	if lang != "ru" {
		lang = "en"
	}
	title, e := s.catalog.title(req.Product)
	if e != nil {
		if e.Error() == "unknown product" {
			http.Error(w, "unknown product", 400)
		} else {
			log.Printf("cert catalog: %v", e)
			http.Error(w, "catalog unavailable", 503)
		}
		return
	}
	priv, e := s.certKey()
	if e != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	var live int
	if s.db.QueryRow("SELECT COUNT(*) FROM certificates").Scan(&live) != nil || live >= certMaxRows {
		http.Error(w, "storage full", 503)
		return
	}
	for attempt := 0; attempt < 3; attempt++ {
		c := Cert{V: 1, ID: transferID(), Product: req.Product, Title: title, Name: name, Lang: lang, Completed: req.Completed, Issued: clock().UTC().Format(time.RFC3339), Lessons: req.Lessons, Exams: req.Exams}
		payload, _ := json.Marshal(c)
		sig := base64.StdEncoding.EncodeToString(ed25519.Sign(priv, payload))
		res, e := s.db.Exec("INSERT INTO certificates(id,payload,signature,issued) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING", c.ID, string(payload), sig, c.Issued)
		if e != nil {
			http.Error(w, "storage unavailable", 503)
			return
		}
		if n, _ := res.RowsAffected(); n == 1 {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(201)
			json.NewEncoder(w).Encode(map[string]string{"id": c.ID, "url": siteURL(r) + "/cert/" + c.ID})
			return
		}
	}
	http.Error(w, "storage unavailable", 503)
}

func (s *server) loadCert(id string) (Cert, string, string, error) {
	var c Cert
	if !certIDPattern.MatchString(id) {
		return c, "", "", errors.New("not found")
	}
	var payload, sig string
	if e := s.db.QueryRow("SELECT payload,signature FROM certificates WHERE id=$1", id).Scan(&payload, &sig); e != nil {
		return c, "", "", e
	}
	if e := json.Unmarshal([]byte(payload), &c); e != nil {
		return c, "", "", e
	}
	return c, payload, sig, nil
}

// siteURL is the public origin the request came to, behind the ingress.
func siteURL(r *http.Request) string {
	host := r.Header.Get("X-Forwarded-Host")
	if host == "" {
		host = r.Host
	}
	scheme := "https"
	if p := r.Header.Get("X-Forwarded-Proto"); p == "http" || p == "https" {
		scheme = p
	} else if strings.HasPrefix(host, "127.0.0.1") || strings.HasPrefix(host, "localhost") {
		scheme = "http"
	}
	return scheme + "://" + host
}

var certText = map[string]map[string]string{
	"en": {
		"heading": "Certificate of completion", "for": "for completing",
		"on": "Completed on", "lessons": "lessons", "exams": "exams passed", "valid": "This certificate is genuine: damn.academy issued it and its signature checks out.",
		"invalid": "The signature of this certificate does not check out. Do not trust it.", "id": "Certificate ID", "issued": "Issued",
		"png": "Download PNG", "pdf": "Print or save as PDF", "linkedin": "Add to LinkedIn", "copy": "Copy link", "copied": "Link copied",
		"about":    "damn.academy is a free, open-source platform where every task runs on a real machine in the browser. A certificate of completion records that the learner finished every lesson and passed every exam of the course in their browser.",
		"notfound": "There is no certificate with this ID.",
	},
	"ru": {
		"heading": "Сертификат", "for": "о прохождении",
		"on": "Дата окончания", "lessons": "уроков", "exams": "экзаменов сдано", "valid": "Сертификат настоящий: его выдал damn.academy, и подпись сходится.",
		"invalid": "Подпись сертификата не сходится. Не доверяйте ему.", "id": "Номер сертификата", "issued": "Выдан",
		"png": "Скачать PNG", "pdf": "Распечатать или сохранить в PDF", "linkedin": "Добавить в LinkedIn", "copy": "Скопировать ссылку", "copied": "Ссылка скопирована",
		"about":    "damn.academy — бесплатная платформа с открытым кодом, где каждое задание выполняется на настоящей машине в браузере. Сертификат о прохождении подтверждает, что ученик прошёл в своём браузере все уроки и сдал все экзамены курса.",
		"notfound": "Сертификата с таким номером нет.",
	},
}

type certView struct {
	C                   Cert
	L                   map[string]string
	Lang, Title         string
	URL, LinkedIn, Date string
	Valid               bool
	// Nonce lets the page's own script run under the service's strict
	// Content-Security-Policy, which otherwise blocks every script.
	Nonce string
}

var certPage = template.Must(template.New("cert").Parse(`<!doctype html><html lang="{{.Lang}}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{.C.Name}} — {{.Title}} · damn.academy</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="damn.academy"><meta property="og:url" content="{{.URL}}">
<meta property="og:title" content="{{.C.Name}}: {{.L.heading}} — {{.Title}}"><meta property="og:description" content="{{.L.about}}">
<style>
:root{--bg:oklch(0.975 0.008 85);--ink:oklch(0.24 0.015 260);--mute:oklch(0.45 0.015 260);--mark:oklch(0.4 0.09 275);--ok:oklch(0.5 0.12 150);--bad:oklch(0.5 0.17 25)}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:960px;margin:0 auto;padding:32px 20px}
.cert{background:#fff;border:1px solid oklch(0.88 0.01 260);border-radius:12px;padding:56px 64px;aspect-ratio:1.414/1;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:10px;font-weight:650;font-size:20px}.brand i{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:8px;background:var(--mark)}
.kicker{text-transform:uppercase;letter-spacing:.12em;font-size:14px;color:var(--mute);margin:0}
.name{font:600 clamp(28px,5vw,52px)/1.15 Georgia,"Times New Roman",serif;margin:8px 0 12px}
.what{font-size:20px;margin:0}.what b{display:block;font:600 clamp(22px,3.4vw,34px)/1.2 Georgia,serif;margin-top:6px}
.meta{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;color:var(--mute);font-size:14px}
.check{margin:20px 0;padding:14px 18px;border-radius:10px;background:#fff;border-left:4px solid var(--ok)}.check.bad{border-color:var(--bad)}
.actions{display:flex;flex-wrap:wrap;gap:10px}.actions a,.actions button{font:inherit;padding:9px 16px;border-radius:8px;border:1px solid var(--ink);background:#fff;color:var(--ink);text-decoration:none;cursor:pointer}.actions .primary{background:var(--ink);color:var(--bg)}
.about{color:var(--mute);font-size:14px;margin-top:20px}
@media (max-width:640px){.cert{padding:28px;aspect-ratio:auto;gap:24px}}
@media print{@page{size:A4 landscape;margin:0}body{background:#fff}main{max-width:none;padding:0}.cert{border:0;border-radius:0;height:100vh;aspect-ratio:auto}.check,.actions,.about{display:none}}
</style></head><body><main>
<section class="cert" id="cert">
<div class="brand"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fbf8f2" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 4 4-4 4m6 0h8"/></svg></i>damn.academy</div>
<div><p class="kicker">{{.L.heading}}</p><p class="name">{{.C.Name}}</p><p class="what">{{.L.for}} <b>{{.Title}}</b></p></div>
<div class="meta"><span>{{.L.on}} {{.Date}}{{if .C.Lessons}} · {{.C.Lessons}} {{.L.lessons}}{{end}}{{if .C.Exams}} · {{.C.Exams}} {{.L.exams}}{{end}}</span><span>{{.L.id}} {{.C.ID}} · {{.URL}}</span></div>
</section>
<p class="check{{if not .Valid}} bad{{end}}">{{if .Valid}}{{.L.valid}}{{else}}{{.L.invalid}}{{end}}</p>
<div class="actions"><a class="primary" href="{{.LinkedIn}}" target="_blank" rel="noopener">{{.L.linkedin}}</a><button id="png">{{.L.png}}</button><button id="pdf">{{.L.pdf}}</button><button id="copy">{{.L.copy}}</button></div>
<p class="about">{{.L.about}}</p>
</main>
<script nonce="{{.Nonce}}">
document.getElementById('pdf').onclick=function(){print()};
document.getElementById('copy').onclick=function(){navigator.clipboard.writeText({{.URL}});this.textContent={{.L.copied}}};
document.getElementById('png').onclick=function(){
 var W=1600,H=1131,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');
 g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.strokeStyle='#d9dce3';g.lineWidth=4;g.strokeRect(24,24,W-48,H-48);
 g.fillStyle='#3d4277';g.beginPath();g.roundRect(110,110,72,72,16);g.fill();
 g.strokeStyle='#fbf8f2';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';var k=2.2,o=120;g.beginPath();g.moveTo(o+5*k,o+8*k);g.lineTo(o+9*k,o+12*k);g.lineTo(o+5*k,o+16*k);g.moveTo(o+11*k,o+16*k);g.lineTo(o+19*k,o+16*k);g.stroke();
 g.fillStyle='#262b3b';g.font='600 40px system-ui,sans-serif';g.fillText('damn.academy',204,160);
 g.fillStyle='#5f6474';g.font='500 30px system-ui,sans-serif';g.fillText({{.L.heading}}.toUpperCase(),110,400);
 g.fillStyle='#262b3b';g.font='600 96px Georgia,serif';g.fillText({{.C.Name}},110,520,W-220);
 g.font='36px system-ui,sans-serif';g.fillText({{.L.for}},110,610);
 g.font='600 60px Georgia,serif';g.fillText({{.Title}},110,690,W-220);
 g.fillStyle='#5f6474';g.font='28px system-ui,sans-serif';g.fillText({{.L.on}}+' '+{{.Date}},110,H-150);g.fillText({{.L.id}}+' '+{{.C.ID}}+'  ·  '+{{.URL}},110,H-105);
 var a=document.createElement('a');a.download='damn-academy-certificate-'+{{.C.ID}}+'.png';a.href=c.toDataURL('image/png');a.click();};
</script></body></html>`))

func (s *server) certPage(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimPrefix(r.URL.Path, "/cert/")
	c, payload, sig, e := s.loadCert(id)
	lang := r.URL.Query().Get("lang")
	if e != nil {
		if lang != "ru" {
			lang = "en"
		}
		http.Error(w, certText[lang]["notfound"], 404)
		return
	}
	if lang != "ru" && lang != "en" {
		lang = c.Lang
	}
	valid := false
	if priv, e := s.certKey(); e == nil {
		if b, e := base64.StdEncoding.DecodeString(sig); e == nil {
			valid = ed25519.Verify(priv.Public().(ed25519.PublicKey), []byte(payload), b)
		}
	}
	title := c.Title[lang]
	if title == "" {
		title = c.Title["en"]
	}
	done, _ := time.Parse("2006-01-02", c.Completed)
	date := done.Format("2 January 2006")
	if lang == "ru" {
		date = fmt.Sprintf("%d %s %d", done.Day(), []string{"января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"}[done.Month()-1], done.Year())
	}
	page := siteURL(r) + "/cert/" + c.ID
	li := url.Values{"startTask": {"CERTIFICATION_NAME"}, "name": {c.Title["en"]}, "issueYear": {fmt.Sprint(done.Year())}, "issueMonth": {fmt.Sprint(int(done.Month()))}, "certUrl": {page}, "certId": {c.ID}}
	if org := os.Getenv("CERT_LINKEDIN_ORG_ID"); org != "" {
		li.Set("organizationId", org)
	} else {
		li.Set("organizationName", "damn.academy")
	}
	// The service's policy (handler) has default-src 'none', which blocks the
	// script of the buttons: allow only this response's script by its nonce.
	nonce := randomToken()[:32]
	w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=300")
	certPage.Execute(w, certView{C: c, L: certText[lang], Lang: lang, Title: title, URL: page, LinkedIn: "https://www.linkedin.com/profile/add?" + li.Encode(), Date: date, Valid: valid, Nonce: nonce})
}
