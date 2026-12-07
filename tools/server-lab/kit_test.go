package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

const kubeKitSrc = "../../web/scripts/lab-kube"

func kubeNode(api bool) SpecMachine {
	return SpecMachine{Name: "node", OS: "alpine", MemoryMB: 768, Needs: SpecNeeds{Kernel: true, Kubelet: true, ControlPlane: api}}
}

func TestKubeKitFilesExist(t *testing.T) {
	for _, a := range []string{"amd64", "arm64", "i386"} {
		for _, f := range kubeKitFiles {
			name := strings.ReplaceAll(f.src, "$a", a)
			if !kubeKitServed(name) {
				t.Errorf("%s is not served", name)
			}
			if _, err := os.Stat(filepath.Join(kubeKitSrc, name)); err != nil {
				t.Errorf("kit file: %v", err)
			}
		}
	}
	// The browser image's overlay installs the same files at the same paths.
	overlay, err := os.ReadFile("../../web/scripts/build-lab-image.mjs")
	if err != nil {
		t.Fatal(err)
	}
	for _, f := range kubeKitFiles {
		if !strings.Contains(string(overlay), filepath.Base(f.src)) && !strings.HasPrefix(f.src, "noshell/") {
			t.Errorf("kubeOverlay does not name %s", f.src)
		}
	}
}

func TestKubeNodeIsVM(t *testing.T) {
	m := kubeNode(false)
	m.Needs.Kernel = false
	if m.container() {
		t.Fatal("a Kubernetes node must not be a pod of the lab-node image")
	}
	sp := LabSpec{Machines: []SpecMachine{{Name: "node", OS: "ubuntu", Needs: SpecNeeds{Kubelet: true}}}}
	if err := sp.check(4); err == nil || !strings.Contains(err.Error(), "Alpine") {
		t.Fatalf("ubuntu with the kit: %v", err)
	}
}

func TestKubeNodeUserData(t *testing.T) {
	s := &Server{cfg: Config{AlpinePackages: "openrc bash", GatewayURL: "https://gw.example"}}
	plain := s.vmUserData(SpecMachine{Name: "app", OS: "alpine"}, "dsl-x", "tok")
	if strings.Contains(plain, "lab-kube") {
		t.Fatal("a plain Alpine VM got the node kit")
	}
	for _, api := range []bool{false, true} {
		ud := s.vmUserData(kubeNode(api), "dsl-x", "tok")
		want := []string{
			"cat > /usr/local/sbin/lab-kube-install <<'EOF_KIT'",
			"GW=${LAB_KIT_GW:-'https://gw.example'}",
			"apk add --no-cache " + kubeKitPackages,
			`fetch "noshell/server.$a" /usr/libexec/dt/lab-kube/noshell-server 755`,
			"rc_cgroup_mode=\"unified\"",
			`if [ "${kit:-0}" = 3 ]; then reboot; else rc-service server-lab-agent start; fi`,
		}
		for _, f := range kubeKitFiles {
			want = append(want, f.dst)
		}
		if api {
			want = append(want, "/usr/local/sbin/lab-kube-install api || kit=$?")
		} else {
			want = append(want, "/usr/local/sbin/lab-kube-install || kit=$?")
		}
		for _, w := range want {
			if !strings.Contains(ud, w) {
				t.Errorf("api=%v: user data lacks %q", api, w)
			}
		}
		// The kit comes before the agent: the space is ready once the node runs.
		if strings.Index(ud, "lab-kube-install") > strings.Index(ud, "server-lab-agent-run") {
			t.Error("the agent starts before the node kit is installed")
		}
		if sh, err := exec.LookPath("sh"); err == nil {
			cmd := exec.Command(sh, "-n")
			cmd.Stdin = strings.NewReader(ud)
			if out, err := cmd.CombinedOutput(); err != nil {
				t.Errorf("api=%v: user data is not valid sh: %v %s", api, err, out)
			}
		}
	}
}

func TestServeKit(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, "lab-kube", "noshell"), 0o755); err != nil {
		t.Fatal(err)
	}
	_ = os.WriteFile(filepath.Join(dir, "lab-kube", "noshell", "server.amd64"), []byte("ELF"), 0o755)
	_ = os.WriteFile(filepath.Join(dir, "lab-kube", "README.md"), []byte("no"), 0o644)
	s := &Server{cfg: Config{KitDir: dir, PublicURL: "https://lab.example"}}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /agent/kit/{kit}/{file...}", s.serveKit)
	get := func(path string) (int, string) {
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		return w.Code, w.Body.String()
	}
	if code, body := get("/agent/kit/lab-kube/noshell/server.amd64"); code != 200 || body != "ELF" {
		t.Fatalf("binary: %d %q", code, body)
	}
	if code, body := get("/agent/kit/lab-kube/install.sh"); code != 200 || !strings.Contains(body, "GW=${LAB_KIT_GW:-'https://lab.example'}") || !strings.Contains(body, "kube-apiserver") {
		t.Fatalf("install script: %d %q", code, body)
	}
	for _, p := range []string{"/agent/kit/lab-kube/README.md", "/agent/kit/lab-deep/setup.sh", "/agent/kit/lab-kube/../agent/x"} {
		if code, _ := get(p); code == 200 {
			t.Errorf("%s is served", p)
		}
	}
}
