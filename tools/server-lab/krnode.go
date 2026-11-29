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
)

// krMediaScript writes the media and serves it; ready once both files are there.
const krMediaScript = `set -e
mkdir -p /srv/trust
art=/tmp/art; mkdir -p $art
for f in vmlinuz.efi initrd.cpio rootfs.squashfs systemd-boot.efi VERSION; do
  src=$(ls /opt/kuberoot/*-$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')-$f 2>/dev/null | head -1)
  ln -sf "$src" $art/$f
done
mk=$(ls /opt/kuberoot/mkimage-linux-* | head -1); chmod +x "$mk"
"$mk" -arch "$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')" -artifacts $art -trust /srv/trust -out /srv/media.img $DT_KERNEL_ARGS
command -v busybox-extras >/dev/null || apk add --no-cache busybox-extras >/dev/null
touch /srv/ready
exec busybox-extras httpd -f -p 8080 -h /srv
`

// krObjects are the media pod and its Service, the media import, and the node VM.
func (s *Server) krObjects(ns string) []object {
	base := "/api/v1/namespaces/" + ns
	args := ""
	if s.cfg.KuberootArgs != "" {
		args = "-args '" + strings.ReplaceAll(s.cfg.KuberootArgs, "'", "") + "'"
	}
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
				"env":            []map[string]string{{"name": "DT_KERNEL_ARGS", "value": args}},
				"readinessProbe": map[string]any{"exec": map[string]any{"command": []string{"test", "-e", "/srv/ready"}}, "periodSeconds": 2},
				"resources":      map[string]any{"requests": map[string]string{"cpu": "100m", "memory": "128Mi"}, "limits": map[string]string{"cpu": "1", "memory": "512Mi"}},
			}},
		},
	}
	svc := map[string]any{
		"apiVersion": "v1", "kind": "Service",
		"metadata": map[string]any{"name": krMedia},
		"spec":     map[string]any{"selector": map[string]string{labelMachine: krMedia}, "ports": []any{map[string]any{"port": 8080}}},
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
		{"/apis/kubevirt.io/v1/namespaces/" + ns + "/virtualmachineinstances", s.vmiObject(kuberootVM, 2, s.cfg.KuberootMemoryMB, disks, volumes, true)},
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
