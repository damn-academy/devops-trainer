// server-lab: the course's practice environments on a company's own
// Kubernetes (design/12-server-lab.md). One program creates learners'
// spaces, opens terminals into their machines over WebSocket, runs the
// service commands the course page collects facts with, and removes spaces
// that stayed idle.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

// Config is read from the environment (the Helm chart sets it).
type Config struct {
	Listen           string
	Origins          []string
	InvitesFile      string
	AgentTokensFile  string
	OIDCIssuer       string
	OIDCInternalURL  string
	OIDCClientID     string
	OIDCClientSecret string
	OIDCScopes       string
	OIDCClaim        string
	PublicURL        string
	SessionKey       string
	SessionTTL       time.Duration
	SpaceRole        string
	ServiceAccount   string
	Namespace        string
	Prefix           string
	Idle             time.Duration
	MaxSpaces        int
	MaxMachines      int
	MachineImage     string
	UserNamespaces   bool
	Internet         bool
	Kuberoot         bool
	KuberootImage    string
	KuberootArgs     string
	LinuxResources   map[string]any
	LinuxQuota       map[string]string
	KuberootQuota    map[string]string
	KubeVirt         bool
	UbuntuDisk       string
	UbuntuRootGB     int
	AlpineDisk       string
	InstallerDisk    string
	AlpinePackages   string
	GatewayURL       string
	AgentDir         string
	KitDir           string
	KubePackages     string
	VMMemoryMB       int
	KuberootMemoryMB int
	VMQuota          map[string]string
	NodeSelector     map[string]string
}

func env(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func jsonEnv[T any](k string, def T) T {
	v := os.Getenv(k)
	if v == "" {
		return def
	}
	var out T
	if err := json.Unmarshal([]byte(v), &out); err != nil {
		log.Fatalf("%s: %v", k, err)
	}
	return out
}

func loadConfig() Config {
	idle, err := time.ParseDuration(env("SL_IDLE", "30m"))
	if err != nil {
		log.Fatalf("SL_IDLE: %v", err)
	}
	sessionTTL, err := time.ParseDuration(env("SL_SESSION_TTL", "12h"))
	if err != nil {
		log.Fatalf("SL_SESSION_TTL: %v", err)
	}
	atoi := func(k, def string) int {
		n, err := strconv.Atoi(env(k, def))
		if err != nil {
			log.Fatalf("%s: %v", k, err)
		}
		return n
	}
	var origins []string
	for _, o := range strings.Split(env("SL_ORIGINS", ""), ",") {
		if o = strings.TrimSpace(o); o != "" {
			origins = append(origins, strings.TrimRight(o, "/"))
		}
	}
	return Config{
		Listen:           env("SL_LISTEN", ":8080"),
		Origins:          origins,
		InvitesFile:      env("SL_INVITES_FILE", "/etc/server-lab/invites/invites"),
		AgentTokensFile:  os.Getenv("SL_AGENT_TOKENS_FILE"),
		OIDCIssuer:       os.Getenv("SL_OIDC_ISSUER"),
		OIDCInternalURL:  os.Getenv("SL_OIDC_INTERNAL_URL"),
		OIDCClientID:     os.Getenv("SL_OIDC_CLIENT_ID"),
		OIDCClientSecret: os.Getenv("SL_OIDC_CLIENT_SECRET"),
		OIDCScopes:       env("SL_OIDC_SCOPES", "openid profile email"),
		OIDCClaim:        env("SL_OIDC_NAME_CLAIM", "preferred_username"),
		PublicURL:        os.Getenv("SL_PUBLIC_URL"),
		SessionKey:       os.Getenv("SL_SESSION_KEY"),
		SessionTTL:       sessionTTL,
		SpaceRole:        env("SL_SPACE_ROLE", "server-lab-space"),
		ServiceAccount:   env("SL_SERVICE_ACCOUNT", "server-lab"),
		Namespace:        ownNamespace(),
		Prefix:           env("SL_PREFIX", "dsl"),
		Idle:             idle,
		MaxSpaces:        atoi("SL_MAX_SPACES", "3"),
		MaxMachines:      atoi("SL_MAX_MACHINES", "4"),
		MachineImage:     env("SL_MACHINE_IMAGE", "ghcr.io/damn-academy/lab-node:0.1.1"),
		UserNamespaces:   env("SL_USER_NAMESPACES", "false") == "true",
		Internet:         env("SL_INTERNET", "true") == "true",
		Kuberoot:         env("SL_KUBEROOT", "false") == "true",
		KuberootImage:    env("SL_KUBEROOT_IMAGE", "ghcr.io/damn-academy/kuberoot-host:0.1.1"),
		KuberootArgs:     os.Getenv("SL_KUBEROOT_ARGS"),
		LinuxResources: jsonEnv("SL_LINUX_RESOURCES", map[string]any{
			"requests": map[string]string{"cpu": "50m", "memory": "64Mi"},
			"limits":   map[string]string{"cpu": "1", "memory": "512Mi"},
		}),
		LinuxQuota:    jsonEnv("SL_LINUX_QUOTA", map[string]string{"pods": "8", "limits.cpu": "4", "limits.memory": "3Gi"}),
		KuberootQuota: jsonEnv("SL_KUBEROOT_QUOTA", map[string]string{"pods": "4", "limits.cpu": "4", "limits.memory": "5Gi"}),
		KubeVirt:      env("SL_KUBEVIRT", "false") == "true",
		UbuntuDisk:    env("SL_UBUNTU_DISK", "quay.io/containerdisks/ubuntu:24.04"),
		UbuntuRootGB:  atoi("SL_UBUNTU_ROOT_GB", "12"),
		AlpineDisk:    env("SL_ALPINE_DISK", "ghcr.io/damn-academy/alpine-disk:0.1.0"),
		InstallerDisk: env("SL_INSTALLER_DISK", ""),
		// The lab-node image's packages (images/build.sh NODE_PACKAGES) without the manuals.
		AlpinePackages: env("SL_ALPINE_PACKAGES", "openrc bash bash-completion coreutils util-linux util-linux-misc findutils grep sed gawk diffutils procps-ng psmisc shadow sudo less nano vim file tar gzip xz tzdata sfdisk lsblk blkid parted gptfdisk sgdisk lvm2 e2fsprogs e2fsprogs-extra dosfstools openssh openssh-server openssh-keygen nginx curl wget ca-certificates openssl iproute2 bridge-utils iptables ip6tables nftables dnsmasq tcpdump bind-tools iputils ethtool socat netcat-openbsd iperf3 lsof strace rsync git git-daemon jq"),
		GatewayURL:     os.Getenv("SL_GATEWAY_URL"),
		AgentDir:       env("SL_AGENT_DIR", "/opt/server-lab/agent"),
		// The node kits machines install from the gateway (kit.go).
		KitDir:           env("SL_KIT_DIR", "/opt/server-lab/kits"),
		KubePackages:     env("SL_KUBE_PACKAGES", kubeKitPackages),
		VMMemoryMB:       atoi("SL_VM_MEMORY_MB", "1024"),
		KuberootMemoryMB: atoi("SL_KUBEROOT_MEMORY_MB", "2560"),
		VMQuota:          jsonEnv("SL_VM_QUOTA", map[string]string{"pods": "16", "count/virtualmachineinstances.kubevirt.io": "6"}),
		NodeSelector:     jsonEnv[map[string]string]("SL_NODE_SELECTOR", nil),
	}
}

// ownNamespace is the lab's own namespace, where its ServiceAccount lives.
func ownNamespace() string {
	if v := os.Getenv("SL_NAMESPACE"); v != "" {
		return v
	}
	b, err := os.ReadFile(saDir + "/namespace")
	if err != nil {
		return "default"
	}
	return strings.TrimSpace(string(b))
}

// Server is the lab's API and gateway.
type Server struct {
	cfg  Config
	kube *Kube
	auth *Auth
	// agents are the company\'s registered servers (byo); nil without agent tokens.
	agents *Agents

	mu      sync.Mutex
	touched map[string]time.Time
	terms   map[string]int
	hubs    map[string]*consoleHub
	// agentBusy lists the registered servers lent to live spaces (busyAgents).
	agentBusy func(context.Context) (map[string]bool, error)
}

func (s *Server) log(f string, a ...any) { log.Printf(f, a...) }

func (s *Server) openTerminals(id string) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.terms[id]
}

func urlq(s string) string { return url.QueryEscape(s) }

func main() {
	flag.Parse()
	cfg := loadConfig()
	kube, err := InCluster()
	if err != nil {
		log.Fatal(err)
	}
	auth, err := NewAuth(cfg)
	if err != nil {
		log.Fatal(err)
	}
	s := &Server{cfg: cfg, kube: kube, auth: auth, touched: map[string]time.Time{}, terms: map[string]int{}}
	s.agents = NewAgents(cfg.AgentTokensFile)
	s.agentBusy = s.busyAgents
	s.agents.onRelease = s.upgradeAfterRelease
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go func() {
		t := time.NewTicker(time.Minute)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
				c, cancel := context.WithTimeout(ctx, 50*time.Second)
				s.reap(c)
				cancel()
			}
		}
	}()
	srv := &http.Server{Addr: cfg.Listen, Handler: s.routes(), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		<-ctx.Done()
		c, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(c)
	}()
	log.Printf("server-lab on %s, idle %s, kuberoot %v, origins %v", cfg.Listen, cfg.Idle, cfg.Kuberoot, cfg.Origins)
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

func (s *Server) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte("ok\n")) })
	if s.auth.oidc != nil {
		mux.HandleFunc("GET /auth/login", s.login)
		mux.HandleFunc("GET /auth/callback", s.callback)
	}
	mux.HandleFunc("GET /agent/connect", s.agentConnect)
	mux.HandleFunc("GET /agent/stream/{sid}", s.agentStream)
	mux.HandleFunc("GET /agent/download/{arch}", s.agentDownload)
	mux.HandleFunc("GET /agent/version", s.agentVersion)
	mux.HandleFunc("GET /agent/kit/{kit}/{file...}", s.serveKit)
	mux.HandleFunc("GET /api/v1/whoami", s.authed(s.whoami))
	mux.HandleFunc("GET /api/v1/spaces", s.authed(s.listSpaces))
	mux.HandleFunc("POST /api/v1/spaces", s.authed(s.createSpace))
	mux.HandleFunc("GET /api/v1/spaces/{id}", s.authed(s.owned(s.getSpace)))
	mux.HandleFunc("DELETE /api/v1/spaces/{id}", s.authed(s.owned(s.deleteSpace)))
	mux.HandleFunc("POST /api/v1/spaces/{id}/exec", s.authed(s.owned(s.exec)))
	mux.HandleFunc("GET /api/v1/spaces/{id}/terminal", s.authed(s.owned(s.terminal)))
	mux.HandleFunc("GET /api/v1/spaces/{id}/console", s.authed(s.owned(s.console)))
	mux.HandleFunc("POST /api/v1/spaces/{id}/power", s.authed(s.owned(s.power)))
	return s.cors(mux)
}

func (s *Server) allowed(origin string) bool {
	for _, o := range s.cfg.Origins {
		if o == "*" || o == origin {
			return true
		}
	}
	return false
}

func (s *Server) cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if o := r.Header.Get("Origin"); o != "" && s.allowed(o) {
			w.Header().Set("Access-Control-Allow-Origin", o)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Max-Age", "600")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

type ctxKey struct{}

// authed rejects requests without a valid learner; the token comes in the
// Authorization header or, for WebSockets, which cannot set headers, in access_token.
func (s *Server) authed(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tok := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		if tok == "" {
			tok = r.URL.Query().Get("access_token")
		}
		user, err := s.auth.User(r.Context(), tok)
		if err != nil {
			writeErr(w, http.StatusUnauthorized, err)
			return
		}
		h(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, user)))
	}
}

func userOf(r *http.Request) Identity { return r.Context().Value(ctxKey{}).(Identity) }

// owned checks that the space belongs to the learner.
func (s *Server) owned(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		var ns namespace
		if err := s.kube.Do(r.Context(), http.MethodGet, "/api/v1/namespaces/"+url.PathEscape(id), nil, &ns); err != nil {
			if err == ErrNotFound {
				writeErr(w, http.StatusNotFound, errors.New("no such space"))
			} else {
				writeErr(w, http.StatusBadGateway, err)
			}
			return
		}
		if ns.Metadata.Labels[labelManaged] != managedBy || ns.Metadata.Annotations[annUserID] != userOf(r).ID {
			writeErr(w, http.StatusNotFound, errors.New("no such space"))
			return
		}
		// A space being removed (idle, or closed) is gone for its learner: the page starts a new one.
		if ns.Metadata.Deletion != nil {
			writeErr(w, http.StatusNotFound, errors.New("the space is being removed"))
			return
		}
		go s.touch(id)
		h(w, r)
	}
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func writeErr(w http.ResponseWriter, code int, err error) {
	writeJSON(w, code, map[string]string{"error": err.Error()})
}

func (s *Server) whoami(w http.ResponseWriter, r *http.Request) {
	providers := []string{"kubernetes"}
	if s.agents.count() > 0 {
		providers = append(providers, "byo")
	}
	writeJSON(w, http.StatusOK, map[string]any{"user": userOf(r).Name, "providers": providers, "kuberoot": s.cfg.Kuberoot, "idleMinutes": int(s.cfg.Idle.Minutes())})
}

func (s *Server) listSpaces(w http.ResponseWriter, r *http.Request) {
	var l struct{ Items []namespace }
	sel := labelManaged + "=" + managedBy + "," + labelOwner + "=" + ownerLabel(userOf(r))
	if err := s.kube.Do(r.Context(), http.MethodGet, "/api/v1/namespaces?labelSelector="+urlq(sel), nil, &l); err != nil {
		writeErr(w, http.StatusBadGateway, err)
		return
	}
	out := []map[string]string{}
	for _, ns := range l.Items {
		if ns.Metadata.Annotations[annUserID] == userOf(r).ID {
			out = append(out, map[string]string{"id": ns.Metadata.Name, "key": ns.Metadata.Annotations[annKey], "provider": ns.Metadata.Annotations[annProvider]})
		}
	}
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) createSpace(w http.ResponseWriter, r *http.Request) {
	var req SpaceRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&req); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	}
	if err := s.validate(&req); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	}
	id, err := s.ensure(r.Context(), userOf(r), req)
	if err != nil {
		writeErr(w, http.StatusConflict, err)
		return
	}
	s.log("space %s for %s (%s, %s)", id, userOf(r).Name, req.Provider, req.Key)
	sp, err := s.status(r.Context(), id)
	if err != nil {
		writeErr(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, sp)
}

func (s *Server) getSpace(w http.ResponseWriter, r *http.Request) {
	sp, err := s.status(r.Context(), r.PathValue("id"))
	if err != nil {
		writeErr(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, sp)
}

func (s *Server) deleteSpace(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if err := s.remove(r.Context(), id); err != nil {
		writeErr(w, http.StatusBadGateway, err)
		return
	}
	s.log("space %s removed by %s", id, userOf(r).Name)
	writeJSON(w, http.StatusOK, map[string]string{"removed": id})
}

// ExecRequest runs one root command on a machine, without a terminal.
type ExecRequest struct {
	Machine string `json:"machine"`
	Cmd     string `json:"cmd"`
	Stdin   string `json:"stdin,omitempty"`
	// Timeout in seconds (default 60, at most 300).
	Timeout int `json:"timeout,omitempty"`
}

func (s *Server) exec(w http.ResponseWriter, r *http.Request) {
	var req ExecRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&req); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	}
	if !machineName.MatchString(req.Machine) {
		writeErr(w, http.StatusBadRequest, fmt.Errorf("bad machine %q", req.Machine))
		return
	}
	to := time.Duration(req.Timeout) * time.Second
	if to <= 0 {
		to = time.Minute
	}
	ctx, cancel := context.WithTimeout(r.Context(), min(to, 5*time.Minute))
	defer cancel()
	if agent, err := s.agentFor(r.Context(), r.PathValue("id"), req.Machine); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	} else if agent != "" {
		res, err := s.agents.call(ctx, agent, agentMsg{Op: "exec", Cmd: req.Cmd, Stdin: req.Stdin})
		if err != nil {
			writeErr(w, http.StatusBadGateway, err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"out": res.Out, "err": res.Err, "exit": res.Exit})
		return
	}
	shell := "/bin/sh"
	if req.Machine == kuberootVM {
		shell = "/bin/bash"
	}
	cmd := req.Cmd
	if req.Stdin != "" {
		// The API server may close the command's stdin before all of it is
		// delivered; reading an exact byte count does not depend on that close.
		cmd = fmt.Sprintf("head -c %d | { %s\n}", len(req.Stdin), req.Cmd)
	}
	out, errOut, code, err := s.kube.Run(ctx, r.PathValue("id"), req.Machine, container, []string{shell, "-c", cmd}, []byte(req.Stdin))
	if err != nil {
		writeErr(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"out": out, "err": errOut, "exit": code})
}

// PowerRequest switches a node of a space's kuberoot cluster off or on.
type PowerRequest struct {
	Machine string `json:"machine"`
	On      bool   `json:"on"`
}

// power pauses or resumes a further kuberoot node's VM (kr-2, kr-3…), as the
// trainer's `cluster power off|on worker-N` does in the browser: the node
// stops answering, its Lease runs out, and the control plane reacts as to a
// machine switched off. The control plane kr-1 stays on.
func (s *Server) power(w http.ResponseWriter, r *http.Request) {
	var req PowerRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&req); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	}
	if !krMachine.MatchString(req.Machine) || req.Machine == kuberootVM {
		writeErr(w, http.StatusBadRequest, fmt.Errorf("%q: only the cluster's further nodes (kr-2, kr-3…) can be switched off", req.Machine))
		return
	}
	verb := "unpause"
	if !req.On {
		verb = "pause"
	}
	path := "/apis/subresources.kubevirt.io/v1/namespaces/" + url.PathEscape(r.PathValue("id")) + "/virtualmachineinstances/" + url.PathEscape(req.Machine) + "/" + verb
	if err := s.kube.Do(r.Context(), http.MethodPut, path, map[string]any{}, nil); err != nil {
		// Pausing a paused VM (or resuming a running one) is already done.
		if !strings.Contains(err.Error(), "already") && !strings.Contains(err.Error(), "not paused") {
			writeErr(w, http.StatusBadGateway, err)
			return
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"machine": req.Machine, "on": req.On})
}

// agentFor is the agent that serves a machine of a space — a registered
// server (byo) or a VM's own — or "" for a machine that is a pod.
func (s *Server) agentFor(ctx context.Context, id, machine string) (string, error) {
	var ns namespace
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+url.PathEscape(id), nil, &ns); err != nil {
		return "", err
	}
	agent := assignedOf(ns)[machine]
	if agent == "" && ns.Metadata.Annotations[annProvider] == "byo" {
		return "", fmt.Errorf("no machine %s in the space", machine)
	}
	return agent, nil
}
