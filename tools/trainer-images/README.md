# trainer-images

The course's own container images (`trainer/web`, `trainer/client`,
`trainer/hog`, `trainer/job`) as real images, and the static registry the
Kubernetes node in the browser tab pulls from.

## The images

One static Go program (`trainer/`) behaves as kube-lite simulates each
image (`web/src/engine/kube-lite/images.ts`); `/etc/trainer-image` in each
tag says which role it plays. Started as `curl` or `dig` (links in
`/usr/local/bin`) it is a subset of those tools with their messages and exit
codes; as `kubectl` it is the in-pod kubectl of kube-lite (`pod-api.ts`):
`get` and `auth can-i` as the pod's service account, against
`$KUBERNETES_SERVICE_HOST` (the tab's node has no CoreDNS). The base is `busybox:1.37`, which gives `sh`, `wget`, `nslookup`, `nc`
and the rest of what lessons run through `kubectl exec`.

| Image | Behaviour |
|---|---|
| `trainer/web:1.0`, `1.1` | HTTP on :80. `/` answers `Hello from <pod> (<pod IP>), version <v>`, prefixed with `$GREETING! ` when set; `/healthz` and `/ready` answer `ok`; anything else 404. Logs `listening on :80` and `version <v>, greeting "<GREETING>"`. |
| `trainer/web:8080` | the same on :8080 (body says version 1.0) |
| `trainer/web:2.0` | logs `starting version 2.0`, serves for 3 s, prints `panic: config not found` to stderr and exits with 1 |
| `trainer/web:2.1` | logs `loading cache (this takes 40s)`; for 40 s it accepts connections and closes them without an answer (curl: `(52) Empty reply from server`, probes fail), then serves as 1.0 with version 2.1 |
| `trainer/client:1.0`, `latest` | stays up as a toolbox: curl, dig, nslookup, wget, nc |
| `trainer/hog:1.0`, `latest` | logs `allocating <MEM_MB> MiB`, allocates and touches `$MEM_MB` MiB (default 64) and keeps it |
| `trainer/job:1.0`, `latest` | logs `working for <DURATION> seconds`, sleeps `$DURATION` s (default 5), exits with `$EXIT_CODE` (default 0) |

Every role exits with 143 on SIGTERM (as PID 1 the default action would be
ignored). The tags the lessons use as mistakes (`trainer/web:typo`, `1.O`,
`1.2`, `1.10`, `latest`) do not exist.

```bash
tools/trainer-images/build.sh ghcr.io/damn-academy   # needs go and crane; HUB=mirror.gcr.io past Docker Hub's pull limit
```

builds linux/amd64, arm64 and riscv64 and pushes multi-arch indexes as
`ghcr.io/damn-academy/trainer/web:1.0` and so on: the path below the prefix
is the Docker Hub name, so a mirror of `docker.io/trainer/*` is a plain
prefix (containerd `hosts.toml` with `override_path`). The build is
reproducible: the same sources give the same digests. Each image is about
4.7 MB: busybox 1.9 MB, the binary 2.8 MB (both shared by all images), and a
few hundred bytes of `/etc/trainer-image`.

## The site registry

`site-registry.txt` lists what the node in the tab can pull, riscv64 only,
each tag pinned by digest. Upstream images come from their smallest riscv64
variant of the same version (`nginx:1.29` from `nginx:1.29-alpine`;
`nginx:1.27` has no riscv64 build of its own); the file lists every
substitution.

```bash
tools/trainer-images/site-registry.py --list tools/trainer-images/site-registry.txt \
  --trainer ghcr.io/damn-academy --hub mirror.gcr.io --out /tmp/registry
tools/trainer-images/pack-registry.sh /tmp/registry registry-layer.tar
crane append --insecure -f registry-layer.tar -t <registry>:5000/sankofa/devops-trainer-registry:<id>
```

Then write `sankofa/devops-trainer-registry@<digest>` to
`deploy/kube-registry.ref`; `deploy/build/build.sh` appends the layer to the
site image (like the node, it is not in git). The tree answers the read side
of the distribution API from static files: `/registry/v2/<name>/manifests/<tag|digest>`
and `/registry/v2/<name>/blobs/<digest>`, a blob shared by several
repositories stored once (hard links). `deploy/nginx.conf` sends manifests
as OCI image manifests, blobs and manifests by digest immutable with their
`Docker-Content-Digest`, and revalidates tags.

## The node

The node's containerd reaches the registry as `http://registry.lab`, the lab
host at 10.0.0.1 (`web/src/engine/rv64/network.ts`): requests for `/v2/` go
to `web/src/engine/labhost/registry.ts`, which reads `/registry/` from the
site and adds the media type, digest and API errors. The worker medium
(`tools/kube-wasm/node/node-media.py`, r21) wraps containerd so that its
configuration has `config_path = "/etc/containerd/certs.d"` and
`certs.d/docker.io/hosts.toml` says `server = "http://10.0.0.1"` (registry.lab
by its address: the guest's DNS lookups time out now and then under load); a
pod with `image: trainer/web:1.0` or `redis:8` then pulls from the site.
