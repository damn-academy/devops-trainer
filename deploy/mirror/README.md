# The mirror for readers in Russia

[English](README.md) · [Русский](README.ru.md)

Providers in Russia let the first kilobytes from the main host through and then stall the connection, so damn.academy opens there, but its scripts and lab images never finish loading. The mirror serves the same build from a server in Russia under its own domain (damn-academy.ru by default).

## How it works

- **The site.** A container with `nginx:1.27-alpine` serves the build with the same `deploy/nginx.conf` and `deploy/headers.conf` as the main install, so the cross-origin isolation headers that v86 needs are the same. The host's Caddy terminates TLS for the mirror's domain and proxies to the container over a Docker network.
- **Learners' reports and certificates.** Caddy sends `/api/feedback` and `/cert/` to the main install, so there is one database, and every certificate link names the main domain. The mirror's origin is in `ALLOWED_ORIGINS` of the feedback service (`deploy/devops-trainer.yaml`).
- **Search engines.** Every page of the build carries `<link rel="canonical">` to the same page on the main domain, so search engines index the main site and treat the mirror as its copy.
- **Updates.** `deploy/deploy.sh` runs `deploy/mirror/mirror.sh` after the main rollout; `MIRROR=0` skips it. The mirror cannot fetch from the main host for the same reason readers cannot, so the workstation relays the files, and only those whose MD5 differs. The file list and MD5 sums are computed inside one web pod by a detached process and read back in short pieces, because a `kubectl exec` stream breaks off within seconds to minutes. For the same reason no file travels through `kubectl exec`: every changed file is downloaded from the main host over HTTPS in eight parallel streams that resume after a break, checked against the pod's MD5 sums, and sent with rsync. After every pass the mirror checks all sums and receives only what still differs, so an interrupted copy resumes. A release is a hard-linked copy of the previous one in `releases/<image digest>`; the `html` symlink switches only when every file matches, and two releases are kept.

## Setting up a host

The host needs Docker, a Caddy container on a Docker network and SSH access with a key. Point the domain's `A` records (`@` and `www`) at the host, then run once:

```bash
MIRROR_SSH=root@<host> deploy/mirror/mirror.sh --setup
MIRROR_SSH=root@<host> deploy/mirror/mirror.sh
```

`--setup` copies `compose.yml` and the nginx configuration to `MIRROR_DIR` (default `/opt/damn-academy-mirror`), starts the container and adds the site block from `Caddyfile` to the host's Caddyfile in `MIRROR_CADDY` (default `/opt/ugp/deploy`), keeping a backup and restoring it if Caddy rejects the new configuration. Other settings are `MIRROR_DOMAIN`, `MIRROR_NETWORK` (the Docker network of the host's Caddy) and `DT_HOST`; see the header of `mirror.sh`.
