package main

// Who the learner is. Two ways: invitations (a token per learner in a
// Secret, for a school without single sign-on) and OIDC (the company's
// SSO). OIDC is the hook point of the first version: the Authenticator
// interface takes it, the verification itself is not written yet.

import (
	"bufio"
	"context"
	"crypto/subtle"
	"errors"
	"fmt"
	"os"
	"strings"
	"sync"
	"time"
)

// Authenticator turns a bearer token into a learner's name.
type Authenticator interface {
	User(ctx context.Context, token string) (string, error)
}

// NewAuthenticator picks the sign-in the configuration asks for.
func NewAuthenticator(cfg Config) (Authenticator, error) {
	if cfg.OIDCIssuer != "" {
		return nil, fmt.Errorf("SL_OIDC_ISSUER is set, but OIDC sign-in is not implemented yet; use invitations")
	}
	return &invites{file: cfg.InvitesFile}, nil
}

// invites reads "token name" lines; the file is a mounted Secret, reread when it changes.
type invites struct {
	file string
	mu   sync.Mutex
	at   time.Time
	m    map[string]string
}

var errNoToken = errors.New("sign in with your invitation link")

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

func (a *invites) User(_ context.Context, token string) (string, error) {
	if token == "" {
		return "", errNoToken
	}
	for t, name := range a.load() {
		if subtle.ConstantTimeCompare([]byte(t), []byte(token)) == 1 {
			return name, nil
		}
	}
	return "", errors.New("this invitation is not valid")
}
