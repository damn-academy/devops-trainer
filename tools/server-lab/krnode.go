package main

// A kuberoot node on the Kubernetes backend, as a KubeVirt virtual machine
// and nothing in between (design/13-lab-contract.md):
//
//	kr-media   a pod of the kuberoot-host image: mkimage writes the space's
//	           boot media with a trust directory of its own, and busybox
//	           serves the media and the node API's admin credentials inside
//	           the namespace
//	kr-1       a VMI with a blank system disk first and the media second
//	           (imported by CDI), UEFI; the blank disk hands the boot to the media
//	gateway    reads the credentials, creates the Installation through the
//	           node API, waits for the installed slot to be Good, and gives
//	           the learner machine the cluster's admin kubeconfig
//
// The node API steps are those of kuberoot's own installation (the same as
// lab/internal/kuberoot does for dtlab on a laptop).

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"
)

const (
	krMedia     = "kr-media"
	krNodeGroup = "/apis/node.kuberoot.dev/v1alpha1"
	// krMAC is the node's MAC. kuberoot names a node after the last three
	// bytes of its MAC, so the node is kuberoot-000001: the name the
	// course's checks give the simulator's worker-1 on a real cluster, as
	// the cluster in the browser tab names its first node
	// (web/src/engine/kube-lite/real-facts.ts, realNodeName).
	krMAC = "02:6b:72:00:00:01"
)

// withMAC gives a VMI's interfaces this MAC (a VM with one card).
func withMAC(vmi map[string]any, mac string) map[string]any {
	spec, _ := vmi["spec"].(map[string]any)
	domain, _ := spec["domain"].(map[string]any)
	devices, _ := domain["devices"].(map[string]any)
	if ifs, ok := devices["interfaces"].([]any); ok && len(ifs) == 1 {
		if i, ok := ifs[0].(map[string]any); ok {
			i["macAddress"] = mac
		}
	}
	return vmi
}

// krMediaScript writes the media and serves it; ready once both files are
// there. The same server is the node's registry mirror: the image archive
// kuberoot-host carries (/opt/dtlab-mirror), served at /v2/ by
// server-lab-agent --mirror, and named on the node's kernel command line,
// so the node needs no internet (its containerd still falls back to the
// registries themselves when it has one).
const krMediaScript = `set -e
mkdir -p /srv/trust
a=$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')
art=/tmp/art; mkdir -p $art
for f in vmlinuz.efi initrd.cpio rootfs.squashfs systemd-boot.efi VERSION; do
  src=$(ls /opt/kuberoot/*-$a-$f 2>/dev/null | head -1)
  ln -sf "$src" $art/$f
done
args="$DT_KERNEL_ARGS"
if [ -d /opt/dtlab-mirror ]; then args="kuberoot.registry-mirror=http://$(hostname -i | cut -d' ' -f1):8080 $args"; fi
mk=$(ls /opt/kuberoot/mkimage-linux-* | head -1); chmod +x "$mk"
if [ -n "$args" ]; then "$mk" -arch "$a" -artifacts $art -trust /srv/trust -out /srv/media.img -args "$args"
else "$mk" -arch "$a" -artifacts $art -trust /srv/trust -out /srv/media.img; fi
for i in $(seq 1 60); do wget -qO /tmp/server-lab-agent "$DT_GATEWAY/agent/download/$a" && break; sleep 2; done
chmod +x /tmp/server-lab-agent
touch /srv/ready
mirror=/opt/dtlab-mirror; [ -d $mirror ] || mirror=/var/empty
charts=""; [ -d /opt/dtlab-charts ] && charts="--charts /opt/dtlab-charts --ca-out /srv/charts-ca.crt"
exec /tmp/server-lab-agent --mirror $mirror --files /srv --listen :8080 $charts
`

// krObjects are the media pod and its Service, the media import, and the node VM.
func (s *Server) krObjects(ns string) []object {
	base := "/api/v1/namespaces/" + ns
	pod := map[string]any{
		"apiVersion": "v1", "kind": "Pod",
		"metadata": map[string]any{"name": krMedia, "labels": map[string]string{labelMachine: krMedia, labelManaged: managedBy}},
		"spec": map[string]any{
			"automountServiceAccountToken": false,
			"enableServiceLinks":           false,
			"containers": []any{map[string]any{
				"name":           container,
				"image":          s.cfg.KuberootImage,
				"command":        []string{"/bin/sh", "-c", krMediaScript},
				"env":            []map[string]string{{"name": "DT_KERNEL_ARGS", "value": s.cfg.KuberootArgs}, {"name": "DT_GATEWAY", "value": s.cfg.GatewayURL}},
				"readinessProbe": map[string]any{"exec": map[string]any{"command": []string{"test", "-e", "/srv/ready"}}, "periodSeconds": 2},
				"resources":      map[string]any{"requests": map[string]string{"cpu": "100m", "memory": "128Mi"}, "limits": map[string]string{"cpu": "1", "memory": "512Mi"}},
			}},
		},
	}
	svc := map[string]any{
		"apiVersion": "v1", "kind": "Service",
		"metadata": map[string]any{"name": krMedia},
		"spec":     map[string]any{"selector": map[string]string{labelMachine: krMedia}, "ports": []any{map[string]any{"name": "http", "port": 8080}, map[string]any{"name": "https", "port": 443}}},
	}
	dv := map[string]any{
		"apiVersion": "cdi.kubevirt.io/v1beta1", "kind": "DataVolume",
		"metadata": map[string]any{"name": "kr-1-media"},
		"spec": map[string]any{
			"source": map[string]any{"http": map[string]any{"url": "http://" + krMedia + "." + ns + ".svc:8080/media.img"}},
			// One VM reads it: ReadWriteOnce, which every storage class gives.
			"storage": map[string]any{"accessModes": []string{"ReadWriteOnce"}, "resources": map[string]any{"requests": map[string]string{"storage": "2Gi"}}},
		},
	}
	disks := []any{
		map[string]any{"name": "system", "disk": map[string]any{"bus": "virtio"}, "bootOrder": 1},
		map[string]any{"name": "media", "disk": map[string]any{"bus": "virtio"}, "bootOrder": 2},
	}
	volumes := []any{
		map[string]any{"name": "system", "emptyDisk": map[string]any{"capacity": "16Gi"}},
		map[string]any{"name": "media", "dataVolume": map[string]any{"name": "kr-1-media"}},
	}
	return []object{
		{base + "/pods", pod},
		{base + "/services", svc},
		{"/apis/cdi.kubevirt.io/v1beta1/namespaces/" + ns + "/datavolumes", dv},
		{"/apis/kubevirt.io/v1/namespaces/" + ns + "/virtualmachineinstances", withMAC(s.vmiObject(kuberootVM, 2, s.cfg.KuberootMemoryMB, disks, volumes, true), krMAC)},
		{base + "/services", map[string]any{
			"apiVersion": "v1", "kind": "Service",
			"metadata": map[string]any{"name": kuberootVM},
			"spec":     map[string]any{"clusterIP": "None", "selector": map[string]string{labelMachine: kuberootVM}},
		}},
	}
}

type nodeAPI struct {
	server string
	http   *http.Client
}

// nodeClient builds an mTLS client from mkimage's admin.kubeconfig.
func nodeClient(server string, kubeconfig []byte) (*nodeAPI, error) {
	field := func(name string) ([]byte, error) {
		for _, l := range strings.Split(string(kubeconfig), "\n") {
			if v, ok := strings.CutPrefix(strings.TrimSpace(l), name+":"); ok {
				return base64.StdEncoding.DecodeString(strings.TrimSpace(v))
			}
		}
		return nil, fmt.Errorf("admin.kubeconfig has no %s", name)
	}
	ca, err := field("certificate-authority-data")
	if err != nil {
		return nil, err
	}
	cert, err := field("client-certificate-data")
	if err != nil {
		return nil, err
	}
	key, err := field("client-key-data")
	if err != nil {
		return nil, err
	}
	name := "kuberoot-node"
	if m := regexp.MustCompile(`tls-server-name:\s*(\S+)`).FindSubmatch(kubeconfig); m != nil {
		name = string(m[1])
	}
	pool := x509.NewCertPool()
	if !pool.AppendCertsFromPEM(ca) {
		return nil, fmt.Errorf("node API: bad CA")
	}
	pair, err := tls.X509KeyPair(cert, key)
	if err != nil {
		return nil, err
	}
	tr := &http.Transport{TLSClientConfig: &tls.Config{RootCAs: pool, Certificates: []tls.Certificate{pair}, ServerName: name, MinVersion: tls.VersionTLS12}}
	return &nodeAPI{server: server, http: &http.Client{Transport: tr, Timeout: 20 * time.Second}}, nil
}

func (c *nodeAPI) do(ctx context.Context, method, path string, body []byte) ([]byte, int, error) {
	req, err := http.NewRequestWithContext(ctx, method, c.server+path, bytes.NewReader(body))
	if err != nil {
		return nil, 0, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer resp.Body.Close()
	out, err := io.ReadAll(io.LimitReader(resp.Body, 8<<20))
	return out, resp.StatusCode, err
}

// krInstall takes the node one step towards a cluster and returns its admin
// kubeconfig once it runs installed; "" with nil while it is on its way.
func (s *Server) krInstall(ctx context.Context, id, nodeIP string) (string, error) {
	adm, _, code, err := s.kube.Run(ctx, id, krMedia, container, []string{"cat", "/srv/trust/admin.kubeconfig"}, nil)
	if err != nil || code != 0 {
		return "", fmt.Errorf("the boot media is not written yet")
	}
	c, err := nodeClient("https://"+nodeIP+":50000", []byte(adm))
	if err != nil {
		return "", err
	}
	raw, code, err := c.do(ctx, http.MethodGet, krNodeGroup+"/bootentries", nil)
	if err != nil || code != http.StatusOK {
		return "", nil // the node API is not up yet
	}
	var l struct {
		Items []struct {
			Status struct {
				Booted bool
				State  string
			}
		}
	}
	_ = json.Unmarshal(raw, &l)
	installed := false
	for _, b := range l.Items {
		installed = installed || (b.Status.Booted && b.Status.State == "Good")
	}
	if !installed {
		if len(l.Items) == 0 {
			// The live media: install onto the blank system disk and reboot into it.
			body, _ := json.Marshal(map[string]any{"apiVersion": "node.kuberoot.dev/v1alpha1", "kind": "Installation", "metadata": map[string]string{"name": "server-lab"}, "spec": map[string]any{"disk": "vda", "reboot": true}})
			if _, code, err := c.do(ctx, http.MethodPost, krNodeGroup+"/installations", body); err != nil || (code != http.StatusCreated && code != http.StatusOK && code != http.StatusConflict) {
				return "", fmt.Errorf("installation: HTTP %d %v", code, err)
			}
		}
		return "", nil
	}
	raw, code, err = c.do(ctx, http.MethodGet, krNodeGroup+"/kubeconfigs/admin", nil)
	if err != nil || code != http.StatusOK {
		return "", nil
	}
	var k struct{ Kubeconfig string }
	if err := json.Unmarshal(raw, &k); err != nil || k.Kubeconfig == "" {
		return "", fmt.Errorf("kubeconfig: %v", err)
	}
	return k.Kubeconfig, nil
}

// offlineCharts points the learner machine at the Helm repositories the
// media pod serves: their hosts resolve to its Service, and the CA of their
// certificate is trusted. Hosts under the reserved .test domain (the
// course's own charts.example.test) are served always; the copies of public
// repositories only when all is set, in a space without internet.
func (s *Server) offlineCharts(ctx context.Context, id string, all bool) error {
	listed, _, code, err := s.kube.Run(ctx, id, krMedia, container, []string{"sh", "-c", "ls /opt/dtlab-charts 2>/dev/null"}, nil)
	if err != nil || code != 0 {
		return nil // an image without charts
	}
	hosts := servedHosts(listed, all)
	if len(hosts) == 0 {
		return nil
	}
	ca, _, code, err := s.kube.Run(ctx, id, krMedia, container, []string{"cat", "/srv/charts-ca.crt"}, nil)
	if err != nil || code != 0 {
		return fmt.Errorf("the chart repositories are not up yet")
	}
	var svc struct {
		Spec struct {
			ClusterIP string `json:"clusterIP"`
		} `json:"spec"`
	}
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id+"/services/"+krMedia, nil, &svc); err != nil {
		return err
	}
	var lines []string
	for _, h := range hosts {
		lines = append(lines, svc.Spec.ClusterIP+" "+h+" # server-lab charts")
	}
	// /etc/hosts of a pod is a mount: rewritten in place, not replaced.
	script := "h=$(grep -v '# server-lab charts$' /etc/hosts); printf '%s\\n' \"$h\" > /etc/hosts; printf '%s\\n' " + shellWords(lines) +
		" >> /etc/hosts; head -c " + fmt.Sprint(len(ca)) + " >> /etc/ssl/certs/ca-certificates.crt"
	_, se, code, err := s.kube.Run(ctx, id, learnerVM, container, []string{"/bin/sh", "-c", script}, []byte(ca))
	if err != nil {
		return err
	}
	if code != 0 {
		return fmt.Errorf("charts on learner: %s", se)
	}
	return nil
}

// servedHosts are the chart hosts of the media pod's listing the learner
// machine is pointed at: all of them, or those under .test alone.
func servedHosts(listing string, all bool) []string {
	var out []string
	for _, h := range strings.Fields(listing) {
		if all || strings.HasSuffix(h, ".test") {
			out = append(out, h)
		}
	}
	return out
}
