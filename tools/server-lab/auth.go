package main

// Who the learner is. Two ways in, both allowed at once:
//
//   - OIDC, the company's single sign-on: the authorization code flow with
//     PKCE against any standard issuer (Keycloak, Dex, Entra ID, Google).
//     The gateway verifies the ID token and gives the page a session token
//     of its own; the learner is the token's subject.
//   - Invitations, for a school without SSO: a token per learner in a Secret.

import (
	"bufio"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"strings"
	"sync"
	"time"
)

// Identity is a learner: a stable ID that owns spaces and a name to show.
type Identity struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// Auth checks bearer tokens: the gateway's sessions (after OIDC) and invitations.
type Auth struct {
	key     []byte
	ttl     time.Duration
	invites *invites
	oidc    *OIDC
}

// NewAuth builds the sign-in the configuration asks for.
func NewAuth(cfg Config) (*Auth, error) {
	a := &Auth{key: []byte(cfg.SessionKey), ttl: cfg.SessionTTL, invites: &invites{file: cfg.InvitesFile}}
	if len(a.key) < 32 {
		a.key = make([]byte, 32)
		if _, err := rand.Read(a.key); err != nil {
			return nil, err
		}
		if cfg.OIDCIssuer != "" {
			log.Printf("SL_SESSION_KEY is not set: SSO sessions end when the lab restarts")
		}
	}
	if cfg.OIDCIssuer != "" {
		o, err := NewOIDC(cfg)
		if err != nil {
			return nil, err
		}
		a.oidc = o
	}
	return a, nil
}

var errNoToken = errors.New("sign in first: with your company account or your invitation link")

const sessionPrefix = "sl1."

// User returns the learner a bearer token belongs to.
func (a *Auth) User(_ context.Context, token string) (Identity, error) {
	if token == "" {
		return Identity{}, errNoToken
	}
	if strings.HasPrefix(token, sessionPrefix) {
		return a.verifySession(token)
	}
	return a.invites.User(token)
}

type session struct {
	Identity
	Exp int64 `json:"exp"`
}

// Session issues the gateway's own token for a signed-in learner.
func (a *Auth) Session(id Identity) string {
	p, _ := json.Marshal(session{Identity: id, Exp: time.Now().Add(a.ttl).Unix()})
	body := base64.RawURLEncoding.EncodeToString(p)
	m := hmac.New(sha256.New, a.key)
	m.Write([]byte(body))
	return sessionPrefix + body + "." + base64.RawURLEncoding.EncodeToString(m.Sum(nil))
}

func (a *Auth) verifySession(tok string) (Identity, error) {
	body, sig, ok := strings.Cut(strings.TrimPrefix(tok, sessionPrefix), ".")
	if !ok {
		return Identity{}, errors.New("the sign-in is not valid: sign in again")
	}
	m := hmac.New(sha256.New, a.key)
	m.Write([]byte(body))
	want := base64.RawURLEncoding.EncodeToString(m.Sum(nil))
	if subtle.ConstantTimeCompare([]byte(sig), []byte(want)) != 1 {
		return Identity{}, errors.New("the sign-in is not valid: sign in again")
	}
	raw, err := base64.RawURLEncoding.DecodeString(body)
	if err != nil {
		return Identity{}, err
	}
	var s session
	if err := json.Unmarshal(raw, &s); err != nil {
		return Identity{}, err
	}
	if time.Now().Unix() > s.Exp {
		return Identity{}, errors.New("the sign-in has expired: sign in again")
	}
	return s.Identity, nil
}

// invites reads "token name" lines; the file is a mounted Secret, reread when it changes.
type invites struct {
	file string
	mu   sync.Mutex
	at   time.Time
	m    map[string]string
}

func (a *invites) load() map[string]string {
	a.mu.Lock()
	defer a.mu.Unlock()
	st, err := os.Stat(a.file)
	if err != nil {
		return a.m
	}
	if a.m != nil && !st.ModTime().After(a.at) {
		return a.m
	}
	f, err := os.Open(a.file)
	if err != nil {
		return a.m
	}
	defer f.Close()
	m := map[string]string{}
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		tok, name, ok := strings.Cut(line, " ")
		if ok && len(tok) >= 16 {
			m[tok] = strings.TrimSpace(name)
		}
	}
	a.m, a.at = m, st.ModTime()
	return m
}

func (a *invites) User(token string) (Identity, error) {
	for t, name := range a.load() {
		if subtle.ConstantTimeCompare([]byte(t), []byte(token)) == 1 {
			return Identity{ID: "invite:" + name, Name: name}, nil
		}
	}
	return Identity{}, fmt.Errorf("this invitation is not valid")
}
