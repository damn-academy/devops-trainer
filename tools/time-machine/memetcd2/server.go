/*
Copyright 2026 The damn.academy Authors.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

package memetcd2

import (
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// Version is what /version reports: the etcd release the store imitates.
var Version = map[string]string{"etcdserver": "2.2.5", "etcdcluster": "2.2.0"}

// raftTerm is constant: one member that is always the leader.
const raftTerm = 2

const memberID = "8e9e05c52164694d"

// Server serves the etcd v2 HTTP API over a Store.
type Server struct {
	Store *Store
	// ClientURLs are the URLs /v2/machines and /v2/members report.
	ClientURLs []string
	started    time.Time
	mux        *http.ServeMux
}

// NewServer returns a server over a new store; clientURLs name it to clients.
func NewServer(clientURLs ...string) *Server {
	if len(clientURLs) == 0 {
		clientURLs = []string{"http://127.0.0.1:4001"}
	}
	s := &Server{Store: NewStore(), ClientURLs: clientURLs, started: time.Now()}
	m := http.NewServeMux()
	m.HandleFunc("/v2/keys", s.keys)
	m.HandleFunc("/v2/keys/", s.keys)
	m.HandleFunc("/version", s.version)
	m.HandleFunc("/health", s.health)
	m.HandleFunc("/v2/machines", s.machines)
	m.HandleFunc("/v2/leader", s.leader)
	m.HandleFunc("/v2/members", s.members)
	m.HandleFunc("/v2/members/", s.members)
	m.HandleFunc("/v2/stats/self", s.statsSelf)
	m.HandleFunc("/v2/stats/leader", s.statsLeader)
	m.HandleFunc("/v2/stats/store", s.statsStore)
	s.mux = m
	return s
}

// ServeHTTP implements http.Handler.
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) { s.mux.ServeHTTP(w, r) }

// Serve answers on l until it is closed.
func (s *Server) Serve(l net.Listener) error {
	return (&http.Server{Handler: s}).Serve(l)
}

// ListenAndServe listens on each address (host:port) and serves the same store.
func (s *Server) ListenAndServe(addrs ...string) error {
	var ls []net.Listener
	for _, a := range addrs {
		l, err := net.Listen("tcp", a)
		if err != nil {
			for _, o := range ls {
				o.Close()
			}
			return err
		}
		ls = append(ls, l)
	}
	for _, l := range ls {
		go s.Serve(l)
	}
	return nil
}

func (s *Server) headers(w http.ResponseWriter, etcdIndex uint64) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("X-Etcd-Cluster-Id", "cdf818194e3a8c32")
	w.Header().Set("X-Etcd-Index", fmt.Sprint(etcdIndex))
	w.Header().Set("X-Raft-Index", fmt.Sprint(etcdIndex+1000))
	w.Header().Set("X-Raft-Term", fmt.Sprint(raftTerm))
}

func writeError(w http.ResponseWriter, e *Error) {
	w.Header().Add("X-Etcd-Index", fmt.Sprint(e.Index))
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(e.StatusCode())
	b, _ := json.Marshal(e)
	w.Write(append(b, '\n'))
}

func getUint64(form url.Values, key string) (uint64, bool) {
	vals, ok := form[key]
	if !ok {
		return 0, true
	}
	i, err := strconv.ParseUint(vals[0], 10, 64)
	return i, err == nil
}

func getBool(form url.Values, key string) (bool, bool) {
	vals, ok := form[key]
	if !ok {
		return false, true
	}
	b, err := strconv.ParseBool(vals[0])
	return b, err == nil
}

// keys handles /v2/keys/<key> (etcdserver/api/v2http keysHandler).
func (s *Server) keys(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case "GET", "HEAD", "PUT", "POST", "DELETE":
	default:
		w.Header().Set("Allow", "GET, HEAD, PUT, POST, DELETE")
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
	if err := r.ParseForm(); err != nil {
		writeError(w, newError(EcodeInvalidForm, err.Error(), 0))
		return
	}
	key := strings.TrimPrefix(r.URL.Path, "/v2/keys")
	f := r.Form
	reqErr := func(code int, cause string) { writeError(w, newError(code, cause, 0)) }

	prevIndex, ok := getUint64(f, "prevIndex")
	if !ok {
		reqErr(EcodeIndexNaN, `invalid value for "prevIndex"`)
		return
	}
	waitIndex, ok := getUint64(f, "waitIndex")
	if !ok {
		reqErr(EcodeIndexNaN, `invalid value for "waitIndex"`)
		return
	}
	bools := map[string]bool{}
	for _, name := range []string{"recursive", "sorted", "wait", "dir", "quorum", "stream"} {
		b, ok := getBool(f, name)
		if !ok {
			reqErr(EcodeInvalidField, fmt.Sprintf("invalid value for %q", name))
			return
		}
		bools[name] = b
	}
	if bools["wait"] && r.Method != "GET" {
		reqErr(EcodeInvalidField, `"wait" can only be used with GET requests`)
		return
	}
	prevValue := f.Get("prevValue")
	if _, ok := f["prevValue"]; ok && prevValue == "" {
		reqErr(EcodePrevValueRequired, `"prevValue" cannot be empty`)
		return
	}
	var expire time.Time
	hasTTL := f.Get("ttl") != ""
	if hasTTL {
		ttl, ok := getUint64(f, "ttl")
		if !ok {
			reqErr(EcodeTTLNaN, `invalid value for "ttl"`)
			return
		}
		expire = time.Now().Add(time.Duration(ttl) * time.Second)
	}
	var prevExist *bool
	if _, ok := f["prevExist"]; ok {
		b, ok := getBool(f, "prevExist")
		if !ok {
			reqErr(EcodeInvalidField, "invalid value for prevExist")
			return
		}
		prevExist = &b
	}
	refresh := false
	if _, ok := f["refresh"]; ok {
		b, ok := getBool(f, "refresh")
		if !ok {
			reqErr(EcodeInvalidField, "invalid value for refresh")
			return
		}
		refresh = b
		if refresh {
			if _, ok := f["value"]; ok && f.Get("value") != "" {
				reqErr(EcodeRefreshValue, "A value was provided on a refresh")
				return
			}
			if !hasTTL {
				reqErr(EcodeRefreshTTLReq, "No TTL value set")
				return
			}
		}
	}
	value := f.Get("value")
	dir := bools["dir"]

	var ev *Event
	var err *Error
	st := s.Store
	switch r.Method {
	case "GET", "HEAD":
		if bools["wait"] {
			s.watch(w, r, key, bools["recursive"], bools["stream"], waitIndex)
			return
		}
		ev, err = st.Get(key, bools["recursive"], bools["sorted"])
	case "POST":
		ev, err = st.Create(key, dir, value, true, expire)
	case "PUT":
		switch {
		case prevExist != nil && *prevExist:
			if prevIndex == 0 && prevValue == "" {
				ev, err = st.Update(key, value, expire, refresh)
			} else {
				ev, err = st.CompareAndSwap(key, prevValue, prevIndex, value, expire, refresh)
			}
		case prevExist != nil:
			ev, err = st.Create(key, dir, value, false, expire)
		case prevIndex > 0 || prevValue != "":
			ev, err = st.CompareAndSwap(key, prevValue, prevIndex, value, expire, refresh)
		default:
			ev, err = st.Set(key, dir, value, expire, refresh)
		}
	case "DELETE":
		if prevIndex > 0 || prevValue != "" {
			ev, err = st.CompareAndDelete(key, prevValue, prevIndex)
		} else {
			ev, err = st.Delete(key, dir, bools["recursive"])
		}
	}
	if err != nil {
		writeError(w, err)
		return
	}
	s.headers(w, ev.EtcdIndex)
	if ev.created() {
		w.WriteHeader(http.StatusCreated)
	}
	if r.Method == "HEAD" {
		return
	}
	json.NewEncoder(w).Encode(ev)
}

// watch answers a wait=true GET: headers at once, the body when an event comes.
func (s *Server) watch(w http.ResponseWriter, r *http.Request, key string, recursive, stream bool, since uint64) {
	ch, start, cancel, err := s.Store.Watch(key, recursive, stream, since)
	if err != nil {
		writeError(w, err)
		return
	}
	defer cancel()
	s.headers(w, start)
	w.WriteHeader(http.StatusOK)
	if fl, ok := w.(http.Flusher); ok {
		fl.Flush()
	}
	ctx := r.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case ev, ok := <-ch:
			if !ok {
				return
			}
			if err := json.NewEncoder(w).Encode(ev); err != nil {
				return
			}
			if !stream {
				return
			}
			if fl, ok := w.(http.Flusher); ok {
				fl.Flush()
			}
		}
	}
}

func writeJSON(w http.ResponseWriter, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(v)
}

func (s *Server) version(w http.ResponseWriter, r *http.Request) { writeJSON(w, Version) }

func (s *Server) health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]string{"health": "true"})
}

// machines lists the client URLs, comma separated (go-etcd's cluster sync).
func (s *Server) machines(w http.ResponseWriter, r *http.Request) {
	w.Write([]byte(strings.Join(s.ClientURLs, ", ")))
}

// leader is the etcd 0.4 leader endpoint (a peer URL).
func (s *Server) leader(w http.ResponseWriter, r *http.Request) {
	w.Write([]byte("http://127.0.0.1:7001"))
}

type member struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	PeerURLs   []string `json:"peerURLs"`
	ClientURLs []string `json:"clientURLs"`
}

func (s *Server) self() member {
	return member{ID: memberID, Name: "default", PeerURLs: []string{"http://127.0.0.1:2380"}, ClientURLs: s.ClientURLs}
}

func (s *Server) members(w http.ResponseWriter, r *http.Request) {
	switch strings.TrimPrefix(r.URL.Path, "/v2/members") {
	case "", "/":
		if r.Method != "GET" {
			http.Error(w, "membership changes are not supported", http.StatusMethodNotAllowed)
			return
		}
		writeJSON(w, map[string][]member{"members": {s.self()}})
	case "/leader":
		writeJSON(w, s.self())
	default:
		http.Error(w, "membership changes are not supported", http.StatusMethodNotAllowed)
	}
}

func (s *Server) statsSelf(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]interface{}{
		"name": "default", "id": memberID, "state": "StateLeader",
		"startTime":  s.started.Format(time.RFC3339Nano),
		"leaderInfo": map[string]interface{}{"leader": memberID, "uptime": time.Since(s.started).String(), "startTime": s.started.Format(time.RFC3339Nano)},
		"recvAppendRequestCnt": 0, "sendAppendRequestCnt": 0,
	})
}

func (s *Server) statsLeader(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]interface{}{"leader": memberID, "followers": map[string]interface{}{}})
}

func (s *Server) statsStore(w http.ResponseWriter, r *http.Request) { writeJSON(w, s.Store.Stats()) }
