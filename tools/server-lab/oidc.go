package main

// OIDC sign-in: the authorization code flow with PKCE (RFC 7636).
//
//	page ──popup──▶ /auth/login?return=<the course's server-lab-signin.html>
//	     ◀─302── the issuer's authorization endpoint (state, nonce, S256 challenge)
//	issuer ──302──▶ /auth/callback?code&state
//	gateway ──POST──▶ token endpoint (code + verifier) → ID token, verified
//	        with the issuer's JWKS (RS256, ES256), iss, aud, exp and nonce
//	popup ──302──▶ <return>#token=… (only on an allowed course origin): that
//	        page of the course stores the gateway's own session token where
//	        the lesson finds it; the learner is the subject. A redirect, not
//	        postMessage: the course runs with Cross-Origin-Opener-Policy
//	        same-origin, which cuts a cross-origin popup off from its opener.

import (
	"context"
	"crypto"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"html/template"
	"io"
	"math/big"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

// OIDC is one issuer and this lab's client there.
type OIDC struct {
	issuer   string
	internal string
	client   string
	secret   string
	redirect string
	scopes   string
	claim    string
	http     *http.Client

	mu      sync.Mutex
	disc    *discovery
	keys    map[string]crypto.PublicKey
	keysAt  time.Time
	pending map[string]pendingLogin
}

type discovery struct {
	Issuer   string `json:"issuer"`
	AuthURL  string `json:"authorization_endpoint"`
	TokenURL string `json:"token_endpoint"`
	JWKSURL  string `json:"jwks_uri"`
}

type pendingLogin struct {
	verifier, nonce, ret string
	exp                  time.Time
}

// NewOIDC checks the configuration; the issuer is contacted on the first login.
func NewOIDC(cfg Config) (*OIDC, error) {
	if cfg.OIDCClientID == "" || cfg.PublicURL == "" {
		return nil, errors.New("OIDC needs SL_OIDC_CLIENT_ID and SL_PUBLIC_URL (the lab's address as the browser sees it)")
	}
	return &OIDC{
		issuer:   strings.TrimRight(cfg.OIDCIssuer, "/"),
		internal: strings.TrimRight(cfg.OIDCInternalURL, "/"),
		client:   cfg.OIDCClientID,
		secret:   cfg.OIDCClientSecret,
		redirect: strings.TrimRight(cfg.PublicURL, "/") + "/auth/callback",
		scopes:   cfg.OIDCScopes,
		claim:    cfg.OIDCClaim,
		http:     &http.Client{Timeout: 15 * time.Second},
		pending:  map[string]pendingLogin{},
	}, nil
}

// back is the address the gateway itself uses for an issuer URL: the same,
// or under SL_OIDC_INTERNAL_URL when the issuer's public address is not
// reachable from inside the cluster (a split-horizon Keycloak, a port-forward).
func (o *OIDC) back(u string) string {
	if o.internal != "" && strings.HasPrefix(u, o.issuer) {
		return o.internal + strings.TrimPrefix(u, o.issuer)
	}
	return u
}

func (o *OIDC) getJSON(ctx context.Context, u string, out any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, o.back(u), nil)
	if err != nil {
		return err
	}
	resp, err := o.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%s: %s", u, resp.Status)
	}
	return json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(out)
}

func (o *OIDC) discover(ctx context.Context) (*discovery, error) {
	o.mu.Lock()
	d := o.disc
	o.mu.Unlock()
	if d != nil {
		return d, nil
	}
	d = &discovery{}
	if err := o.getJSON(ctx, o.issuer+"/.well-known/openid-configuration", d); err != nil {
		return nil, err
	}
	if strings.TrimRight(d.Issuer, "/") != o.issuer {
		return nil, fmt.Errorf("the issuer calls itself %q, not %q", d.Issuer, o.issuer)
	}
	o.mu.Lock()
	o.disc = d
	o.mu.Unlock()
	return d, nil
}

func randomString(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return base64.RawURLEncoding.EncodeToString(b)
}

// login starts the flow: PKCE verifier, state and nonce, then the issuer.
func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	o := s.auth.oidc
	ret, err := url.Parse(r.URL.Query().Get("return"))
	if err != nil || ret.Scheme == "" || ret.Host == "" || ret.Fragment != "" || !s.allowed(ret.Scheme+"://"+ret.Host) {
		writeErr(w, http.StatusBadRequest, fmt.Errorf("%q is not a page of a course site of this lab", r.URL.Query().Get("return")))
		return
	}
	d, err := o.discover(r.Context())
	if err != nil {
		writeErr(w, http.StatusBadGateway, err)
		return
	}
	state, verifier, nonce := randomString(24), randomString(48), randomString(24)
	sum := sha256.Sum256([]byte(verifier))
	o.mu.Lock()
	for k, p := range o.pending {
		if time.Now().After(p.exp) {
			delete(o.pending, k)
		}
	}
	o.pending[state] = pendingLogin{verifier: verifier, nonce: nonce, ret: ret.String(), exp: time.Now().Add(10 * time.Minute)}
	o.mu.Unlock()
	q := url.Values{
		"response_type":         {"code"},
		"client_id":             {o.client},
		"redirect_uri":          {o.redirect},
		"scope":                 {o.scopes},
		"state":                 {state},
		"nonce":                 {nonce},
		"code_challenge":        {base64.RawURLEncoding.EncodeToString(sum[:])},
		"code_challenge_method": {"S256"},
	}
	sep := "?"
	if strings.Contains(d.AuthURL, "?") {
		sep = "&"
	}
	http.Redirect(w, r, d.AuthURL+sep+q.Encode(), http.StatusFound)
}

var callbackPage = template.Must(template.New("cb").Parse(`<!doctype html>
<html><head><meta charset="utf-8"><title>Server lab</title></head>
<body style="font-family:sans-serif;padding:2rem"><p>Sign-in failed: {{.Error}}</p></body></html>`))

// callback finishes the flow and hands the session to the page that opened it.
func (s *Server) callback(w http.ResponseWriter, r *http.Request) {
	o := s.auth.oidc
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	fail := func(err error) {
		w.WriteHeader(http.StatusBadRequest)
		_ = callbackPage.Execute(w, map[string]string{"Error": err.Error()})
	}
	if e := r.URL.Query().Get("error"); e != "" {
		fail(fmt.Errorf("%s: %s", e, r.URL.Query().Get("error_description")))
		return
	}
	state := r.URL.Query().Get("state")
	o.mu.Lock()
	p, ok := o.pending[state]
	delete(o.pending, state)
	o.mu.Unlock()
	if !ok || time.Now().After(p.exp) {
		fail(errors.New("the sign-in took too long or was already used; start it again"))
		return
	}
	id, err := o.exchange(r.Context(), r.URL.Query().Get("code"), p)
	if err != nil {
		s.log("oidc: %v", err)
		fail(err)
		return
	}
	s.log("oidc: %s signed in", id.Name)
	frag := url.Values{"token": {s.auth.Session(id)}, "user": {id.Name}}
	http.Redirect(w, r, p.ret+"#"+frag.Encode(), http.StatusFound)
}

// exchange trades the code for tokens and verifies the ID token.
func (o *OIDC) exchange(ctx context.Context, code string, p pendingLogin) (Identity, error) {
	d, err := o.discover(ctx)
	if err != nil {
		return Identity{}, err
	}
	form := url.Values{"grant_type": {"authorization_code"}, "code": {code}, "redirect_uri": {o.redirect}, "client_id": {o.client}, "code_verifier": {p.verifier}}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, o.back(d.TokenURL), strings.NewReader(form.Encode()))
	if err != nil {
		return Identity{}, err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	if o.secret != "" {
		req.SetBasicAuth(url.QueryEscape(o.client), url.QueryEscape(o.secret))
	}
	resp, err := o.http.Do(req)
	if err != nil {
		return Identity{}, err
	}
	defer resp.Body.Close()
	var tok struct {
		IDToken string `json:"id_token"`
		Error   string `json:"error"`
		Desc    string `json:"error_description"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&tok); err != nil {
		return Identity{}, fmt.Errorf("token endpoint: %w", err)
	}
	if tok.IDToken == "" {
		return Identity{}, fmt.Errorf("token endpoint: %s %s %s", resp.Status, tok.Error, tok.Desc)
	}
	claims, err := o.verify(ctx, tok.IDToken)
	if err != nil {
		return Identity{}, err
	}
	if n, _ := claims["nonce"].(string); n != p.nonce {
		return Identity{}, errors.New("ID token: wrong nonce")
	}
	sub, _ := claims["sub"].(string)
	if sub == "" {
		return Identity{}, errors.New("ID token: no subject")
	}
	name, _ := claims[o.claim].(string)
	if name == "" {
		name, _ = claims["email"].(string)
	}
	if name == "" {
		name = sub
	}
	return Identity{ID: "oidc:" + o.issuer + "#" + sub, Name: name}, nil
}

// verify checks an ID token's signature against the issuer's keys and its
// issuer, audience and expiry, and returns its claims.
func (o *OIDC) verify(ctx context.Context, raw string) (map[string]any, error) {
	parts := strings.Split(raw, ".")
	if len(parts) != 3 {
		return nil, errors.New("ID token: not a JWT")
	}
	var hdr struct{ Alg, Kid string }
	if err := decodeSegment(parts[0], &hdr); err != nil {
		return nil, err
	}
	key, err := o.key(ctx, hdr.Kid)
	if err != nil {
		return nil, err
	}
	sig, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return nil, err
	}
	sum := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	switch k := key.(type) {
	case *rsa.PublicKey:
		if hdr.Alg != "RS256" {
			return nil, fmt.Errorf("ID token: algorithm %s with an RSA key", hdr.Alg)
		}
		if err := rsa.VerifyPKCS1v15(k, crypto.SHA256, sum[:], sig); err != nil {
			return nil, errors.New("ID token: bad signature")
		}
	case *ecdsa.PublicKey:
		if hdr.Alg != "ES256" || len(sig) != 64 {
			return nil, fmt.Errorf("ID token: algorithm %s with an EC key", hdr.Alg)
		}
		if !ecdsa.Verify(k, sum[:], new(big.Int).SetBytes(sig[:32]), new(big.Int).SetBytes(sig[32:])) {
			return nil, errors.New("ID token: bad signature")
		}
	default:
		return nil, errors.New("ID token: unsupported key")
	}
	var claims map[string]any
	if err := decodeSegment(parts[1], &claims); err != nil {
		return nil, err
	}
	if iss, _ := claims["iss"].(string); strings.TrimRight(iss, "/") != o.issuer {
		return nil, fmt.Errorf("ID token: issuer %q", iss)
	}
	if !audience(claims["aud"], o.client) {
		return nil, errors.New("ID token: not for this client")
	}
	if exp, _ := claims["exp"].(float64); time.Now().Unix() > int64(exp)+60 {
		return nil, errors.New("ID token: expired")
	}
	return claims, nil
}

func audience(aud any, client string) bool {
	switch a := aud.(type) {
	case string:
		return a == client
	case []any:
		for _, x := range a {
			if x == client {
				return true
			}
		}
	}
	return false
}

func decodeSegment(seg string, out any) error {
	b, err := base64.RawURLEncoding.DecodeString(seg)
	if err != nil {
		return fmt.Errorf("ID token: %w", err)
	}
	return json.Unmarshal(b, out)
}

// key finds a signing key by id, refetching the JWKS when the key is new
// (issuers rotate keys), at most once a minute.
func (o *OIDC) key(ctx context.Context, kid string) (crypto.PublicKey, error) {
	o.mu.Lock()
	k, ok := o.keys[kid]
	fresh := time.Since(o.keysAt) < time.Minute
	o.mu.Unlock()
	if ok {
		return k, nil
	}
	if fresh {
		return nil, fmt.Errorf("ID token: unknown key %q", kid)
	}
	d, err := o.discover(ctx)
	if err != nil {
		return nil, err
	}
	var set struct {
		Keys []struct {
			Kid, Kty, Crv, N, E, X, Y, Use string
		} `json:"keys"`
	}
	if err := o.getJSON(ctx, d.JWKSURL, &set); err != nil {
		return nil, err
	}
	keys := map[string]crypto.PublicKey{}
	for _, j := range set.Keys {
		if j.Use != "" && j.Use != "sig" {
			continue
		}
		switch j.Kty {
		case "RSA":
			n, err1 := base64.RawURLEncoding.DecodeString(j.N)
			e, err2 := base64.RawURLEncoding.DecodeString(j.E)
			if err1 == nil && err2 == nil {
				keys[j.Kid] = &rsa.PublicKey{N: new(big.Int).SetBytes(n), E: int(new(big.Int).SetBytes(e).Int64())}
			}
		case "EC":
			x, err1 := base64.RawURLEncoding.DecodeString(j.X)
			y, err2 := base64.RawURLEncoding.DecodeString(j.Y)
			if err1 == nil && err2 == nil && j.Crv == "P-256" {
				keys[j.Kid] = &ecdsa.PublicKey{Curve: elliptic.P256(), X: new(big.Int).SetBytes(x), Y: new(big.Int).SetBytes(y)}
			}
		}
	}
	o.mu.Lock()
	o.keys, o.keysAt = keys, time.Now()
	o.mu.Unlock()
	if k, ok := keys[kid]; ok {
		return k, nil
	}
	return nil, fmt.Errorf("ID token: unknown key %q", kid)
}
