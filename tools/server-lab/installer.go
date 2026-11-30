package main

// An installer machine (class `installer`, design/13-lab-contract.md): a
// KubeVirt VM with a blank disk first in the boot order and the lab's
// installer media second, as a computer with an empty disk and a CD. The
// media is Alpine's virt ISO with the course's package repository added
// (images/build.sh installer-disk), so `setup-disk` installs from it as in
// the browser. While the live system runs, cloud-init (tiny-cloud) puts the
// browser's live toolbox on it from the media and starts server-lab-agent
// in memory, so commands and facts work as on any machine; nothing of the
// agent lands on the new system. The learner's terminal is the VM's serial
// console in both lives, as a monitor and keyboard would be: after
// `reboot` the BIOS finds the boot loader the learner wrote and the machine
// shows the installed system's `login:`. The gateway keeps reading the
// console, so the page judges the disk-booted system by its console, as it
// does in the browser.

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// annInstallerSeen lists installer machines whose live agent has connected:
// one without its agent afterwards runs the system installed on its disk.
const annInstallerSeen = "server-lab.damn.academy/installer-live"

// installerWorld is the browser's lab-installer toolbox (web/scripts/build-lab-image.mjs INSTALLER_WORLD).
const installerWorld = "bash less nano sfdisk lsblk blkid parted gptfdisk lvm2 e2fsprogs dosfstools util-linux-misc syslinux grub-bios openssh curl iproute2 man-pages mandoc"

// installerUserData readies the live system: the media's repositories, the
// toolbox, root on the serial console with the trainer's prompt, the agent.
func (s *Server) installerUserData(m SpecMachine, space, token string) string {
	gw := s.cfg.GatewayURL
	return fmt.Sprintf(`#!/bin/sh
printf '/media/cdrom/apks\n/media/cdrom/apks/main\n/media/cdrom/apks/community\n' > /etc/apk/repositories
apk add --no-network %s >/var/log/dt-world.log 2>&1
mkdir -p /etc/dt
cat > /etc/dt/bashrc <<'EOF'
[ -r /etc/profile ] && . /etc/profile
PS1='\[\e]777;dt;$?;$PWD\a\]\u@\h:\w\$ '
EOF
cat > /root/.profile <<'EOF'
if [ "$(tty)" = /dev/ttyS0 ] && [ -x /bin/bash ]; then echo $$ > /tmp/.dt-shell; export TERM=xterm-256color; exec bash --rcfile /etc/dt/bashrc -i; fi
EOF
# Root on the serial console without a password, as the live media in the browser;
# init reads this now, and setup-disk copies the lesson's own inittab later.
sed -i 's#^ttyS0::.*#ttyS0::respawn:/bin/login -f root#' /etc/inittab && kill -HUP 1
a=$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')
for i in $(seq 1 60); do wget -qO /run/server-lab-agent %s/agent/download/$a && break; sleep 3; done
chmod +x /run/server-lab-agent
printf '%%s' '%s' > /run/server-lab-agent.token
(setsid /run/server-lab-agent --gateway %s --token-file /run/server-lab-agent.token --name %s --os alpine </dev/null >/var/log/server-lab-agent.log 2>&1 &)
`, installerWorld, gw, token, gw, m.Name)
}

// installerObjects are an installer machine's first-boot Secret and its VMI.
func (s *Server) installerObjects(space string, m SpecMachine, token string) []object {
	disks := []any{}
	volumes := []any{}
	sizes := m.Needs.Disks
	if len(sizes) == 0 {
		sizes = []SpecDisk{{SizeMB: 2048}}
	}
	for i, d := range sizes {
		name := fmt.Sprintf("data%d", i+1)
		disk := map[string]any{"name": name, "disk": map[string]any{"bus": "sata"}}
		if i == 0 {
			disk["bootOrder"] = 1 // blank at first: the BIOS goes on to the media
		}
		disks = append(disks, disk)
		volumes = append(volumes, map[string]any{"name": name, "emptyDisk": map[string]any{"capacity": fmt.Sprintf("%dMi", d.SizeMB)}})
	}
	disks = append(disks,
		map[string]any{"name": "media", "cdrom": map[string]any{"bus": "sata"}, "bootOrder": 2},
		map[string]any{"name": "cloudinit", "disk": map[string]any{"bus": "virtio"}},
	)
	volumes = append(volumes,
		map[string]any{"name": "media", "containerDisk": map[string]any{"image": s.cfg.InstallerDisk, "path": "/disk/installer.iso"}},
		map[string]any{"name": "cloudinit", "cloudInitNoCloud": map[string]any{"secretRef": map[string]string{"name": m.Name + "-cloudinit"}}},
	)
	mem := m.MemoryMB
	if mem < 512 {
		mem = 512
	}
	vmi := s.vmiObject(m.Name, 1, mem, disks, volumes, false)
	return []object{
		{"/api/v1/namespaces/" + space + "/secrets", map[string]any{
			"apiVersion": "v1", "kind": "Secret",
			"metadata":   map[string]any{"name": m.Name + "-cloudinit"},
			"stringData": map[string]string{"userdata": s.installerUserData(m, space, token)},
		}},
		{"/apis/kubevirt.io/v1/namespaces/" + space + "/virtualmachineinstances", vmi},
	}
}

// consoleHub is one VM's serial console: a single KubeVirt connection, read
// all the time into a tail, shared by the terminals open on it.
type consoleHub struct {
	ns, name string
	kube     *Kube

	mu   sync.Mutex
	tail []byte
	subs map[chan []byte]struct{}
	ws   *websocket.Conn
	wm   sync.Mutex
	stop chan struct{}
	once sync.Once
}

const consoleTail = 64 << 10

func (s *Server) hub(ns, name string) *consoleHub {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.hubs == nil {
		s.hubs = map[string]*consoleHub{}
	}
	key := ns + "/" + name
	if h := s.hubs[key]; h != nil {
		return h
	}
	h := &consoleHub{ns: ns, name: name, kube: s.kube, subs: map[chan []byte]struct{}{}, stop: make(chan struct{})}
	s.hubs[key] = h
	go h.run()
	return h
}

// dropHubs ends the consoles of a space being removed.
func (s *Server) dropHubs(ns string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for k, h := range s.hubs {
		if strings.HasPrefix(k, ns+"/") {
			h.close()
			delete(s.hubs, k)
		}
	}
}

func (h *consoleHub) close() {
	h.once.Do(func() { close(h.stop) })
	h.mu.Lock()
	if h.ws != nil {
		_ = h.ws.Close()
	}
	h.mu.Unlock()
}

func (h *consoleHub) run() {
	for {
		select {
		case <-h.stop:
			return
		default:
		}
		ws, err := h.kube.dialConsole(h.ns, h.name)
		if err != nil {
			select {
			case <-h.stop:
				return
			case <-time.After(3 * time.Second):
			}
			continue
		}
		h.mu.Lock()
		h.ws = ws
		h.mu.Unlock()
		for {
			_, p, err := ws.ReadMessage()
			if err != nil {
				break
			}
			h.mu.Lock()
			h.tail = append(h.tail, p...)
			if len(h.tail) > consoleTail {
				h.tail = append([]byte(nil), h.tail[len(h.tail)-consoleTail:]...)
			}
			for c := range h.subs {
				select {
				case c <- p:
				default: // a slow page loses bytes rather than stalling the console
				}
			}
			h.mu.Unlock()
		}
		h.mu.Lock()
		h.ws = nil
		h.mu.Unlock()
		_ = ws.Close()
	}
}

func (h *consoleHub) text() string {
	h.mu.Lock()
	defer h.mu.Unlock()
	return string(h.tail)
}

func (h *consoleHub) write(p []byte) error {
	h.mu.Lock()
	ws := h.ws
	h.mu.Unlock()
	if ws == nil {
		return fmt.Errorf("the console of %s is not connected yet", h.name)
	}
	h.wm.Lock()
	defer h.wm.Unlock()
	return ws.WriteMessage(websocket.BinaryMessage, p)
}

// dialConsole opens a VMI's serial console through KubeVirt's subresource API.
func (k *Kube) dialConsole(ns, name string) (*websocket.Conn, error) {
	u := strings.Replace(k.base, "https://", "wss://", 1) + "/apis/subresources.kubevirt.io/v1/namespaces/" + ns + "/virtualmachineinstances/" + name + "/console"
	d := websocket.Dialer{TLSClientConfig: k.tlsCfg, Subprotocols: []string{"plain.kubevirt.io"}, HandshakeTimeout: 15 * time.Second}
	h := http.Header{}
	h.Set("Authorization", "Bearer "+k.token())
	ws, resp, err := d.Dial(u, h)
	if err != nil {
		if resp != nil {
			return nil, fmt.Errorf("console %s/%s: %s", ns, name, resp.Status)
		}
		return nil, err
	}
	return ws, nil
}

// consoleTerm is a terminal on a hub: it starts with the screen's last lines.
type consoleTerm struct {
	h    *consoleHub
	c    chan []byte
	once sync.Once
	done chan struct{}
}

func (h *consoleHub) open() *consoleTerm {
	t := &consoleTerm{h: h, c: make(chan []byte, 256), done: make(chan struct{})}
	h.mu.Lock()
	last := h.tail
	if len(last) > 4096 {
		last = last[len(last)-4096:]
	}
	if len(last) > 0 {
		t.c <- append([]byte(nil), last...)
	}
	h.subs[t.c] = struct{}{}
	h.mu.Unlock()
	return t
}

func (t *consoleTerm) Write(p []byte) (int, error) { return len(p), t.h.write(p) }

func (t *consoleTerm) Resize(cols, rows int) error { return nil }

func (t *consoleTerm) Pump(out func(byte, []byte)) (int, error) {
	for {
		select {
		case <-t.done:
			return 0, nil
		case p := <-t.c:
			out(chStdout, p)
		}
	}
}

func (t *consoleTerm) Close() error {
	t.once.Do(func() {
		t.h.mu.Lock()
		delete(t.h.subs, t.c)
		t.h.mu.Unlock()
		close(t.done)
	})
	return nil
}

// installerState says how an installer machine runs: on its live media
// with the agent ("image"), from its disk ("disk"), or still booting ("").
func (s *Server) installerState(ctx context.Context, ns namespace, name, agent string) string {
	if _, err := s.agents.conn(agent); err == nil {
		if !strings.Contains(","+ns.Metadata.Annotations[annInstallerSeen]+",", ","+name+",") {
			seen := strings.Trim(ns.Metadata.Annotations[annInstallerSeen]+","+name, ",")
			_ = s.kube.Do(ctx, http.MethodPatch, "/api/v1/namespaces/"+ns.Metadata.Name, map[string]any{"metadata": map[string]any{"annotations": map[string]string{annInstallerSeen: seen}}}, nil)
		}
		return "image"
	}
	if strings.Contains(","+ns.Metadata.Annotations[annInstallerSeen]+",", ","+name+",") {
		return "disk"
	}
	return ""
}

// console answers a machine's serial console text (installer machines).
func (s *Server) console(w http.ResponseWriter, r *http.Request) {
	id, machine := r.PathValue("id"), r.URL.Query().Get("machine")
	if !machineName.MatchString(machine) {
		writeErr(w, http.StatusBadRequest, errBadMachine)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"text": s.hub(id, machine).text()})
}

// isInstaller reports whether a space's machine boots installer media.
func (s *Server) isInstaller(ctx context.Context, id, machine string) bool {
	var ns namespace
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id, nil, &ns); err != nil {
		return false
	}
	return osOf(specOf(ns), machine) == "installer"
}
