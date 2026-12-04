# lab-kube: a real Kubernetes node in the browser

The guest side of the v86 profile `lab-kube`, used by module 2 of Kubernetes Deep Dive («От контейнера к поду: kubelet и жизнь пода»). The machine is Alpine 3.24 x86 with containerd, crun, the kubelet, crictl and the CNI plugins; etcd and kube-apiserver start only when a lesson asks for them. Everything runs from the machine's own files: there is no registry and no network.

`build-lab-image.mjs` (`kubeOverlay`) installs these files into the image:

| File | In the image | What it does |
|---|---|---|
| `lab-kube.initd` | `/etc/init.d/lab-kube` | the boot service, runs the setup |
| `setup.sh` | `/usr/libexec/dt/lab-kube-setup` | cgroup v2 controllers, tmpfs for `/run`, `/var/lib/containerd` and `/var/lib/kubelet` (overlayfs cannot sit on 9p), a shared root, containerd, the images, the kubelet in standalone mode; idempotent, every lab calls it first |
| `kubelet-start` | `/usr/libexec/dt/lab-kube/kubelet-start` | (re)starts the kubelet as `node-1`, with the API server's kubeconfig when it exists |
| `images` | `/usr/libexec/dt/lab-kube/images` | builds three OCI images by hand and imports them into containerd: `busybox:1.37` (static BusyBox), `localhost/pause:lab` (catatonit saved as `/pause`), `lab/noshell:1` (one binary, `/server`) |
| `containerd.toml`, `10-lab.conflist`, `99-loopback.conf`, `crictl.yaml`, `kubelet.yaml` | `/usr/libexec/dt/lab-kube/` | configuration copied into place by the setup |
| `noshell/server.c`, `noshell/server.i386`, `noshell/server.amd64`, `noshell/server.arm64` | `/usr/libexec/dt/lab-kube/noshell-server` | the application of the image without a shell: holds `/var/run/agent.lock` open, prints `$UPSTREAM`, exits 0 on TERM; built statically for i386 (`gcc -static -Os`) and, for the server lab, for amd64 and arm64 (`zig cc`, commands in `server.c`) |
| `lab-api` | `/usr/local/bin/lab-api` | `up` starts etcd and kube-apiserver and registers the node; `down` returns the kubelet to standalone mode |
| `lab-pods` | `/usr/local/bin/lab-pods` | the pods of lesson 5 (`quiet`), the labs (`vault-agent`, `logger`) and the module exam (`exam`) |
| `lab-break` | `/usr/local/bin/lab-break` | `pods`: four broken pods for lab 2 |

The same files run outside the browser. The server lab (`tools/server-lab`, `kit.go`) serves them at `/agent/kit/lab-kube/` with an install script: a space's Alpine virtual machine runs it from its cloud-init, and a company's registered Alpine server gets it from the page before the lesson's setup. The script installs the same packages, puts the files at the same paths with the `noshell` binary of the machine's architecture, switches OpenRC to cgroup v2 and starts `lab-kube` (and `lab-kube-api` for a lab with the API server). `images` builds the images for the machine's own architecture, so the node is the same on i386, amd64 and arm64.

The control plane has no scheduler and no controller manager: lesson pods carry `nodeName: node-1`, and the ServiceAccount admission plugin is off. etcd needs `ETCD_UNSUPPORTED_ARCH=386`, and kube-apiserver reaches the kubelet by its InternalIP.

The reference solutions of every lab of the module are in `tests/deep-sol-m02.ts`: `tests/deep-reallab-v86.test.ts` types them into the emulator in CI, and `tests/deep-m02-reference.test.ts` runs them on any node prepared like this one and evaluates each goal's own check.

## License

Apache 2.0, like the rest of the repository.
