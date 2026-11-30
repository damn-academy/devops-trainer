package main

// A small client of the Kubernetes API: JSON over HTTPS with the pod's
// service account, and exec over the API server's WebSocket protocol
// (v5.channel.k8s.io). The lab needs a handful of calls, so it does without
// client-go and its dependencies.

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const saDir = "/var/run/secrets/kubernetes.io/serviceaccount"

// Kube talks to the API server.
type Kube struct {
	base   string
	token  func() string
	tlsCfg *tls.Config
	http   *http.Client
}

// ErrNotFound is the API's 404.
var ErrNotFound = errors.New("not found")

// InCluster builds a client from the pod's service account.
func InCluster() (*Kube, error) {
	host, port := os.Getenv("KUBERNETES_SERVICE_HOST"), os.Getenv("KUBERNETES_SERVICE_PORT")
	if host == "" {
		return nil, errors.New("not in a cluster: KUBERNETES_SERVICE_HOST is empty")
	}
	ca, err := os.ReadFile(saDir + "/ca.crt")
	if err != nil {
		return nil, err
	}
	pool := x509.NewCertPool()
	pool.AppendCertsFromPEM(ca)
	cfg := &tls.Config{RootCAs: pool, MinVersion: tls.VersionTLS12}
	var mu sync.Mutex
	var tok string
	var read time.Time
	token := func() string {
		mu.Lock()
		defer mu.Unlock()
		// The projected token rotates; reread it every minute.
		if time.Since(read) > time.Minute {
			if b, err := os.ReadFile(saDir + "/token"); err == nil {
				tok, read = strings.TrimSpace(string(b)), time.Now()
			}
		}
		return tok
	}
	if strings.Contains(host, ":") {
		host = "[" + host + "]"
	}
	return &Kube{
		base:   "https://" + host + ":" + port,
		token:  token,
		tlsCfg: cfg,
		http:   &http.Client{Timeout: 30 * time.Second, Transport: &http.Transport{TLSClientConfig: cfg}},
	}, nil
}

// Do sends one request; a non-nil out receives the decoded JSON answer.
func (k *Kube) Do(ctx context.Context, method, path string, body, out any) error {
	var rd io.Reader
	ctype := "application/json"
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return err
		}
		rd = bytes.NewReader(b)
		if method == http.MethodPatch {
			ctype = "application/merge-patch+json"
		}
	}
	req, err := http.NewRequestWithContext(ctx, method, k.base+path, rd)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+k.token())
	// KubeVirt's subresources (pause, unpause) answer 406 to application/json alone.
	req.Header.Set("Accept", "application/json, */*")
	if body != nil {
		req.Header.Set("Content-Type", ctype)
	}
	resp, err := k.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	data, _ := io.ReadAll(io.LimitReader(resp.Body, 8<<20))
	if resp.StatusCode == http.StatusNotFound {
		return ErrNotFound
	}
	if resp.StatusCode >= 300 {
		var st struct{ Message, Reason string }
		_ = json.Unmarshal(data, &st)
		if st.Message == "" {
			st.Message = strings.TrimSpace(string(data))
		}
		return &APIError{Code: resp.StatusCode, Reason: st.Reason, Message: st.Message}
	}
	if out != nil {
		return json.Unmarshal(data, out)
	}
	return nil
}

// APIError is an error answer of the API server.
type APIError struct {
	Code    int
	Reason  string
	Message string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("kubernetes: %d %s: %s", e.Code, e.Reason, e.Message)
}

// IsConflict reports an AlreadyExists answer.
func IsConflict(err error) bool {
	var e *APIError
	return errors.As(err, &e) && e.Code == http.StatusConflict
}

// IsForbidden reports an RBAC refusal.
func IsForbidden(err error) bool {
	var e *APIError
	return errors.As(err, &e) && e.Code == http.StatusForbidden
}

// Create posts an object, treating "already exists" as success.
func (k *Kube) Create(ctx context.Context, path string, obj any) error {
	err := k.Do(ctx, http.MethodPost, path, obj, nil)
	if IsConflict(err) {
		return nil
	}
	return err
}

// Exec channels of the v4/v5 protocols.
const (
	chStdin  = 0
	chStdout = 1
	chStderr = 2
	chError  = 3
	chResize = 4
	chClose  = 255
)

// ExecConn is a running exec in a container.
type ExecConn struct {
	ws *websocket.Conn
	v5 bool
	wm sync.Mutex
}

// Exec starts a command in a pod's container.
func (k *Kube) Exec(ctx context.Context, ns, pod, container string, cmd []string, stdin, tty bool) (*ExecConn, error) {
	q := url.Values{}
	q.Set("container", container)
	for _, c := range cmd {
		q.Add("command", c)
	}
	q.Set("stdout", "true")
	q.Set("stdin", strconv.FormatBool(stdin))
	q.Set("tty", strconv.FormatBool(tty))
	if !tty {
		q.Set("stderr", "true")
	}
	u := strings.Replace(k.base, "https://", "wss://", 1) + "/api/v1/namespaces/" + ns + "/pods/" + pod + "/exec?" + q.Encode()
	d := websocket.Dialer{TLSClientConfig: k.tlsCfg, Subprotocols: []string{"v5.channel.k8s.io", "v4.channel.k8s.io"}, HandshakeTimeout: 15 * time.Second}
	h := http.Header{}
	h.Set("Authorization", "Bearer "+k.token())
	ws, resp, err := d.DialContext(ctx, u, h)
	if err != nil {
		if resp != nil {
			b, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
			return nil, fmt.Errorf("exec %s/%s: %s: %s", ns, pod, resp.Status, strings.TrimSpace(string(b)))
		}
		return nil, fmt.Errorf("exec %s/%s: %w", ns, pod, err)
	}
	return &ExecConn{ws: ws, v5: ws.Subprotocol() == "v5.channel.k8s.io"}, nil
}

func (c *ExecConn) send(ch byte, data []byte) error {
	c.wm.Lock()
	defer c.wm.Unlock()
	return c.ws.WriteMessage(websocket.BinaryMessage, append([]byte{ch}, data...))
}

// Write sends bytes to the command's standard input.
func (c *ExecConn) Write(p []byte) (int, error) {
	if err := c.send(chStdin, p); err != nil {
		return 0, err
	}
	return len(p), nil
}

// CloseStdin ends the command's standard input (v5 only; v4 cannot).
func (c *ExecConn) CloseStdin() error {
	if !c.v5 {
		return nil
	}
	return c.send(chClose, []byte{chStdin})
}

// Resize tells the terminal its size.
func (c *ExecConn) Resize(cols, rows int) error {
	b, _ := json.Marshal(map[string]int{"Width": cols, "Height": rows})
	return c.send(chResize, b)
}

// Close closes the connection, which ends a terminal's shell.
func (c *ExecConn) Close() error { return c.ws.Close() }

// Pump reads the output until the command ends, calling out for stdout and
// stderr, and returns the exit code (-1 when it is unknown).
func (c *ExecConn) Pump(out func(ch byte, p []byte)) (int, error) {
	for {
		_, msg, err := c.ws.ReadMessage()
		if err != nil {
			if websocket.IsCloseError(err, websocket.CloseNormalClosure) {
				return 0, nil
			}
			return -1, err
		}
		if len(msg) == 0 {
			continue
		}
		switch msg[0] {
		case chStdout, chStderr:
			out(msg[0], msg[1:])
		case chError:
			return exitCode(msg[1:])
		}
	}
}

// exitCode reads the Status the API server sends on the error channel.
func exitCode(b []byte) (int, error) {
	var st struct {
		Status  string `json:"status"`
		Reason  string `json:"reason"`
		Message string `json:"message"`
		Details struct {
			Causes []struct{ Reason, Message string } `json:"causes"`
		} `json:"details"`
	}
	if err := json.Unmarshal(b, &st); err != nil {
		return -1, fmt.Errorf("exec status: %w", err)
	}
	if st.Status == "Success" {
		return 0, nil
	}
	if st.Reason == "NonZeroExitCode" {
		for _, c := range st.Details.Causes {
			if c.Reason == "ExitCode" {
				n, err := strconv.Atoi(c.Message)
				if err == nil {
					return n, nil
				}
			}
		}
	}
	return -1, errors.New(st.Message)
}

// stdinChunk is the most stdin bytes Run sends in one frame.
const stdinChunk = 1024

// Run runs a command without a terminal, feeding it stdin, and returns its
// standard output, standard error and exit code.
func (k *Kube) Run(ctx context.Context, ns, pod, container string, cmd []string, stdin []byte) (string, string, int, error) {
	c, err := k.Exec(ctx, ns, pod, container, cmd, true, false)
	if err != nil {
		return "", "", -1, err
	}
	defer c.Close()
	if dl, ok := ctx.Deadline(); ok {
		_ = c.ws.SetReadDeadline(dl)
	}
	go func() {
		for len(stdin) > 0 {
			// A frame is the channel byte and the data. Frames of 4096 bytes
			// of data lost their last byte on the way to the command (seen
			// with a 6 KiB manifest through kube-apiserver 1.34 to a pod of
			// a space), so stdin goes in frames well under that size.
			n := min(len(stdin), stdinChunk)
			if _, err := c.Write(stdin[:n]); err != nil {
				return
			}
			stdin = stdin[n:]
		}
		_ = c.CloseStdin()
	}()
	var so, se bytes.Buffer
	code, err := c.Pump(func(ch byte, p []byte) {
		if ch == chStdout {
			so.Write(p)
		} else {
			se.Write(p)
		}
	})
	return so.String(), se.String(), code, err
}
