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
	// krMaxNodes is the most kuberoot nodes a space's cluster has.
	krMaxNodes = 3
)

// krVM is the n-th node's machine: kr-1 is the control plane, kr-2… join it.
func krVM(n int) string { return fmt.Sprintf("kr-%d", n) }

// krMAC is the n-th node's MAC. kuberoot names a node after the last three
// bytes of its MAC, so the nodes are kuberoot-000001, kuberoot-000002…: the
// names the course's checks give the simulator's worker-1, worker-2… on a
// real cluster, as the cluster in the browser tab names its nodes
// (web/src/engine/kube-lite/real-facts.ts, realNodeName).
func krMAC(n int) string { return fmt.Sprintf("02:6b:72:00:00:%02x", n) }

// krNodeName is the name kuberoot gives the n-th node.
func krNodeName(n int) string { return fmt.Sprintf("kuberoot-%06x", n) }

// krNodes is how many kuberoot nodes a spec's cluster has (1 when it says none).
func krNodes(c *SpecCluster) int {
	if c == nil || c.Nodes < 1 {
		return 1
	}
	return c.Nodes
}

// withNIC gives a VMI's one card this MAC. A node of a cluster of several
// is bridged to the pod network, so the VM has the pod's own address and
// the nodes reach each other's API and pod network (VXLAN) directly; a
// single node stays behind KubeVirt's masquerade, as it always has.
func withNIC(vmi map[string]any, mac string, bridge bool) map[string]any {
	spec, _ := vmi["spec"].(map[string]any)
	domain, _ := spec["domain"].(map[string]any)
	devices, _ := domain["devices"].(map[string]any)
	if ifs, ok := devices["interfaces"].([]any); ok && len(ifs) == 1 {
		if i, ok := ifs[0].(map[string]any); ok {
			i["macAddress"] = mac
			if bridge {
				delete(i, "masquerade")
				i["bridge"] = map[string]any{}
				// A bridged VM speaks with its own MAC on the pod's port;
				// Kube-OVN forwards only the MAC it gave the port, unless the
				// pod asks for this one (other CNIs ignore the annotation).
				if meta, ok := vmi["metadata"].(map[string]any); ok {
					meta["annotations"] = map[string]string{"ovn.kubernetes.io/mac_address": mac}
				}
			}
		}
	}
	return vmi
}

// krMediaScript writes the media and serves it; ready once both files are
// there. The same server is the node's registry mirror: the image archive
// kuberoot-host carries (/opt/dtlab-mirror), served at /v2/ by
// server-lab-agent --mirror, and named on the node's kernel command line,
// so the node needs no internet (its containerd still falls back to the
// registries themselves when it has one). It is also the space's training
// forge (https://forge.edu, the lessons' Git repositories) and its
// registry for the images the lessons' pipelines build
// (registry.forge.edu), which the node pulls back through the mirror.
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
charts=""; [ -d /opt/dtlab-charts ] && charts="--charts /opt/dtlab-charts"
exec /tmp/server-lab-agent --mirror $mirror --files /srv --listen :8080 $charts --ca-out /srv/charts-ca.crt \
  --forge /srv/forge --push-registry registry.forge.edu --push-dir /srv/pushed
`

// krObjects are the media pod and its Service, and per node the media
// import, the VM and its headless Service. Every node boots the same media,
// written with one trust directory, so the gateway's credentials open every
// node's API.
func (s *Server) krObjects(ns string, nodes int) []object {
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
	objs := []object{{base + "/pods", pod}, {base + "/services", svc}}
	for n := 1; n <= nodes; n++ {
		vm := krVM(n)
		dv := map[string]any{
			"apiVersion": "cdi.kubevirt.io/v1beta1", "kind": "DataVolume",
			"metadata": map[string]any{"name": vm + "-media"},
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
			map[string]any{"name": "media", "dataVolume": map[string]any{"name": vm + "-media"}},
		}
		objs = append(objs,
			object{"/apis/cdi.kubevirt.io/v1beta1/namespaces/" + ns + "/datavolumes", dv},
			object{"/apis/kubevirt.io/v1/namespaces/" + ns + "/virtualmachineinstances", withNIC(s.vmiObject(vm, 2, s.cfg.KuberootMemoryMB, disks, volumes, true), krMAC(n), nodes > 1)},
			object{base + "/services", map[string]any{
				"apiVersion": "v1", "kind": "Service",
				"metadata": map[string]any{"name": vm},
				"spec":     map[string]any{"clusterIP": "None", "selector": map[string]string{labelMachine: vm}},
			}},
		)
	}
	return objs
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
	return c.doType(ctx, method, path, body, "application/json")
}

func (c *nodeAPI) doType(ctx context.Context, method, path string, body []byte, contentType string) ([]byte, int, error) {
	req, err := http.NewRequestWithContext(ctx, method, c.server+path, bytes.NewReader(body))
	if err != nil {
		return nil, 0, err
	}
	if body != nil {
		req.Header.Set("Content-Type", contentType)
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer resp.Body.Close()
	out, err := io.ReadAll(io.LimitReader(resp.Body, 8<<20))
	return out, resp.StatusCode, err
}

// krClient is the node API at this address, opened with the admin
// credentials mkimage wrote into the space's trust directory.
func (s *Server) krClient(ctx context.Context, id, nodeIP string) (*nodeAPI, error) {
	adm, _, code, err := s.kube.Run(ctx, id, krMedia, container, []string{"cat", "/srv/trust/admin.kubeconfig"}, nil)
	if err != nil || code != 0 {
		return nil, fmt.Errorf("the boot media is not written yet")
	}
	return nodeClient("https://"+nodeIP+":50000", []byte(adm))
}

// krInstalled takes a node one step towards running installed and reports
// whether it does: a node on its live media is installed onto its blank
// system disk and reboots into it.
func krInstalled(ctx context.Context, c *nodeAPI) (bool, error) {
	raw, code, err := c.do(ctx, http.MethodGet, krNodeGroup+"/bootentries", nil)
	if err != nil || code != http.StatusOK {
		return false, nil // the node API is not up yet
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
	for _, b := range l.Items {
		if b.Status.Booted && b.Status.State == "Good" {
			return true, nil
		}
	}
	if len(l.Items) == 0 {
		body, _ := json.Marshal(map[string]any{"apiVersion": "node.kuberoot.dev/v1alpha1", "kind": "Installation", "metadata": map[string]string{"name": "server-lab"}, "spec": map[string]any{"disk": "vda", "reboot": true}})
		if _, code, err := c.do(ctx, http.MethodPost, krNodeGroup+"/installations", body); err != nil || (code != http.StatusCreated && code != http.StatusOK && code != http.StatusConflict) {
			return false, fmt.Errorf("installation: HTTP %d %v", code, err)
		}
	}
	return false, nil
}

// krInstall takes the node one step towards a cluster and returns its admin
// kubeconfig once it runs installed; "" with nil while it is on its way.
func (s *Server) krInstall(ctx context.Context, id, nodeIP string) (string, error) {
	c, err := s.krClient(ctx, id, nodeIP)
	if err != nil {
		return "", err
	}
	if ok, err := krInstalled(ctx, c); !ok {
		return "", err
	}
	raw, code, err := c.do(ctx, http.MethodGet, krNodeGroup+"/kubeconfigs/admin", nil)
	if err != nil || code != http.StatusOK {
		return "", nil
	}
	var k struct{ Kubeconfig string }
	if err := json.Unmarshal(raw, &k); err != nil || k.Kubeconfig == "" {
		return "", fmt.Errorf("kubeconfig: %v", err)
	}
	return k.Kubeconfig, nil
}

// krJoin takes the n-th node one step towards being a worker of kr-1's
// cluster and reports whether it is one: once installed, a JoinTicket on
// kr-1's node API gives the node its Membership (the cluster's address and
// CA, a bootstrap token and the node API's certificate for its name), which
// is applied on the node. A node that has a Membership is done.
func krJoin(ctx context.Context, cp, c *nodeAPI, n int) (bool, error) {
	if ok, err := krInstalled(ctx, c); !ok {
		return false, err
	}
	raw, code, err := c.do(ctx, http.MethodGet, krNodeGroup+"/memberships", nil)
	if err != nil || code != http.StatusOK {
		return false, nil
	}
	var have struct{ Items []json.RawMessage }
	if json.Unmarshal(raw, &have) == nil && len(have.Items) > 0 {
		return true, nil
	}
	body, _ := json.Marshal(map[string]any{
		"apiVersion": "node.kuberoot.dev/v1alpha1", "kind": "JoinTicket",
		"metadata": map[string]string{"name": fmt.Sprintf("%s-%d", krVM(n), time.Now().Unix())},
		"spec":     map[string]string{"nodeName": krNodeName(n), "role": "Worker"},
	})
	raw, code, err = cp.do(ctx, http.MethodPost, krNodeGroup+"/jointickets", body)
	if err != nil || (code != http.StatusCreated && code != http.StatusOK) {
		return false, fmt.Errorf("join ticket for %s: HTTP %d %v %s", krVM(n), code, err, strings.TrimSpace(string(raw)))
	}
	var t struct {
		Status struct{ Membership string }
	}
	if err := json.Unmarshal(raw, &t); err != nil || t.Status.Membership == "" {
		return false, fmt.Errorf("join ticket for %s: no membership", krVM(n))
	}
	raw, code, err = c.doType(ctx, http.MethodPost, krNodeGroup+"/memberships", []byte(t.Status.Membership), "application/yaml")
	if err != nil || (code != http.StatusCreated && code != http.StatusOK && code != http.StatusConflict) {
		return false, fmt.Errorf("membership of %s: HTTP %d %v %s", krVM(n), code, err, strings.TrimSpace(string(raw)))
	}
	return false, nil
}

// offlineCharts points the learner machine at the Helm repositories the
// media pod serves: their hosts resolve to its Service, and the CA of their
// certificate is trusted. Hosts under the reserved .test domain (the
// course's own charts.example.test) are served always; the copies of public
// repositories only when all is set, in a space without internet.
func (s *Server) offlineCharts(ctx context.Context, id string, all bool) error {
	listed, _, _, err := s.kube.Run(ctx, id, krMedia, container, []string{"sh", "-c", "ls /opt/dtlab-charts 2>/dev/null"}, nil)
	if err != nil {
		return nil
	}
	// The training forge and its registry are the space's own, served always.
	hosts := append(servedHosts(listed, all), spaceHosts...)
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
	// /etc/hosts of a pod is a mount: rewritten in place, not replaced. The
	// CA is also kept on its own, for the page to give it to the cluster's
	// Argo CD.
	script := "h=$(grep -v '# server-lab charts$' /etc/hosts); printf '%s\\n' \"$h\" > /etc/hosts; printf '%s\\n' " + shellWords(lines) +
		" >> /etc/hosts; mkdir -p /etc/dt; head -c " + fmt.Sprint(len(ca)) + " | tee /etc/dt/space-ca.crt >> /etc/ssl/certs/ca-certificates.crt"
	_, se, code, err := s.kube.Run(ctx, id, learnerVM, container, []string{"/bin/sh", "-c", script}, []byte(ca))
	if err != nil {
		return err
	}
	if code != 0 {
		return fmt.Errorf("charts on learner: %s", se)
	}
	return nil
}

// spaceHosts are the hosts of the space's own services on the media pod:
// the training forge and its registry (server-lab-agent --forge,
// --push-registry).
var spaceHosts = []string{"forge.edu", "registry.forge.edu"}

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
