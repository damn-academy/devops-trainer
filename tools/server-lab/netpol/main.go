// lab-netpol enforces Kubernetes NetworkPolicies on a node with plain
// nftables filter rules, for clusters whose pod network enforces none and
// whose kernel has no NFQUEUE (a kuberoot node of the server lab, where the
// lessons on network policies run). It reads pods, namespaces and policies
// from the API server every two seconds and, when they change, replaces one
// table, inet dt_netpol, in a single nft transaction. Its forward chain
// passes replies of allowed connections, then drops what an isolating
// policy does not allow: egress at the sending pod, ingress at the
// receiving one (rules.go). Traffic from the node itself (probes) is not
// forwarded and is never filtered, as Kubernetes asks.
//
//	lab-netpol [--interval 2s] [--once]
package main

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"time"
)

const sa = "/var/run/secrets/kubernetes.io/serviceaccount"

type client struct {
	base  string
	token string
	http  *http.Client
}

func inCluster() (*client, error) {
	host, port := os.Getenv("KUBERNETES_SERVICE_HOST"), os.Getenv("KUBERNETES_SERVICE_PORT")
	if host == "" {
		return nil, fmt.Errorf("not in a cluster: KUBERNETES_SERVICE_HOST is unset")
	}
	ca, err := os.ReadFile(sa + "/ca.crt")
	if err != nil {
		return nil, err
	}
	pool := x509.NewCertPool()
	pool.AppendCertsFromPEM(ca)
	return &client{base: "https://" + host + ":" + port, http: &http.Client{Timeout: 20 * time.Second, Transport: &http.Transport{TLSClientConfig: &tls.Config{RootCAs: pool, MinVersion: tls.VersionTLS12}}}}, nil
}

func (c *client) list(ctx context.Context, path string, into any) error {
	tok, err := os.ReadFile(sa + "/token") // rotated by the kubelet: read every time
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.base+path, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+string(bytes.TrimSpace(tok)))
	req.Header.Set("Accept", "application/json")
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(io.LimitReader(resp.Body, 64<<20))
	if err != nil {
		return err
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%s: %s", path, resp.Status)
	}
	return json.Unmarshal(body, into)
}

func (c *client) state(ctx context.Context) (State, error) {
	var st State
	var pods struct{ Items []Pod }
	var nss struct{ Items []Namespace }
	var pols struct{ Items []Policy }
	if err := c.list(ctx, "/api/v1/pods", &pods); err != nil {
		return st, err
	}
	if err := c.list(ctx, "/api/v1/namespaces", &nss); err != nil {
		return st, err
	}
	if err := c.list(ctx, "/apis/networking.k8s.io/v1/networkpolicies", &pols); err != nil {
		return st, err
	}
	st.Pods, st.Namespaces, st.Policies = pods.Items, nss.Items, pols.Items
	return st, nil
}

// apply replaces the table in one transaction.
func apply(ruleset string) error {
	cmd := exec.Command("nft", "-f", "-")
	cmd.Stdin = bytes.NewBufferString(fmt.Sprintf("add table inet %s\ndelete table inet %s\n%s", Table, Table, ruleset))
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("nft: %v: %s", err, out)
	}
	return nil
}

func main() {
	interval := flag.Duration("interval", 2*time.Second, "how often to read the cluster")
	once := flag.Bool("once", false, "apply once and exit")
	flag.Parse()
	c, err := inCluster()
	if err != nil {
		log.Fatal(err)
	}
	last := ""
	for {
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		st, err := c.state(ctx)
		cancel()
		if err != nil {
			log.Printf("read: %v", err)
		} else if rs := Ruleset(st); rs != last {
			if err := apply(rs); err != nil {
				log.Print(err)
			} else {
				log.Printf("applied %d policies over %d pods", len(st.Policies), len(st.Pods))
				last = rs
			}
		}
		if *once {
			return
		}
		time.Sleep(*interval)
	}
}
