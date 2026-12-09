# damn.academy on one server

English · [Русский](README.ru.md)

This directory runs the whole course on a single Ubuntu 24.04 server with Docker Compose, for a school or a company that has no Kubernetes and often no internet. One script installs Docker, starts the course and the feedback service, and gives the server a TLS certificate that learners' browsers can trust. For an install on Kubernetes, use the Helm chart [deploy/damn-academy](../damn-academy/README.md) instead; both run the same release images.

## What runs

| Container | Image | What it does |
|---|---|---|
| `web` | `ghcr.io/damn-academy/site:<version>` | serves the course with the same nginx configuration as damn.academy, and adds HTTPS on port 443 and plain HTTP on port 80 ([nginx/tls.conf](nginx/tls.conf)) |
| `feedback` | `ghcr.io/damn-academy/feedback:<version>` | stores learners' reports, serves the review page `/admin` and issues certificates of completion; SQLite in the Docker volume `damn-academy_feedback-data` |
| `data-owner` | the site image | runs once at start and hands the new volume to the service's user (65532) |

Port 443 serves the course at `/`, and nginx passes `/api/feedback`, `/admin` and `/cert/` to the feedback service. Port 80 redirects to HTTPS and serves the certificate of the server's own certificate authority at `/ca.crt`, and the server publishes no other ports.

## Why HTTPS, and why a certificate of our own

The real Linux machines of the lessons run in the browser on v86, and v86 needs `SharedArrayBuffer`. Browsers give a page `SharedArrayBuffer` only when it is cross-origin isolated: the server must send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`, and the page must be a secure context. A secure context means HTTPS, or `http://localhost` on the learner's own computer. A page opened as `http://10.0.0.5/` on a classroom network is not a secure context, so the headers are ignored there and the Linux labs do not start, while the rest of the course seems to work. The offline cache of the course (the service worker) has the same requirement.

A public certificate (Let's Encrypt) needs a public domain name and a connection from the internet, which a school network usually does not have. `install.sh` therefore creates a small certificate authority on the server (`ca/ca.crt`, valid for ten years) and issues a server certificate for the names and addresses learners open (valid for 825 days, the longest that Apple devices accept, and renewed by every later run of `install.sh` when fewer than 30 days remain). Every learner's computer trusts that authority once, and after that the course opens without warnings. If the school already has its own certificate authority or a certificate for the server, put `server.crt` (with the full chain) and `server.key` into `tls/` and `install.sh` keeps them as long as the list of addresses in `tls/hosts` does not change.

## A virtual machine instead of a server

If the course goes into a virtual machine (VirtualBox, VMware, Hyper-V), switch its network adapter to bridged mode. The machine then gets its own address on the local network, and learners' computers can reach it. In NAT mode, which VirtualBox uses by default, the course opens only on the computer that runs the virtual machine. The course itself needs 1 GB of memory, one or two CPU cores and 10 GB of disk, because the Linux machines run in learners' browsers, not on the server.

## Install on a server with internet

```sh
git clone --depth 1 https://github.com/damn-academy/devops-trainer.git
cd devops-trainer/deploy/compose
sudo ./install.sh
```

`install.sh` installs Docker from Ubuntu's repository when it is missing (`docker.io` and `docker-compose-v2`), writes `.env` with a new admin token, finds the server's host name and IPv4 addresses, makes the certificates in `tls/`, pulls the images and starts them. At the end it prints the addresses for learners. When learners use another name, for example a DNS name of the school network, pass every name and address they will open:

```sh
sudo ./install.sh academy.school.lan 10.0.0.5
```

## Install on a server without internet

On any computer with internet and Docker (Linux, macOS or Windows with Docker Desktop), pack the release into one file:

```sh
git clone --depth 1 https://github.com/damn-academy/devops-trainer.git
cd devops-trainer/deploy/compose
./pack.sh                 # damn-academy-0.5.2-amd64.tar, about 1.5 GB
ARCH=arm64 ./pack.sh      # for an arm64 server
```

The archive holds both images (`images.tar`), Docker's packages for Ubuntu 24.04 with all their dependencies (`debs/`), and the files of this directory. Carry it to the server on a USB drive or over the local network, then:

```sh
tar -xf damn-academy-0.5.2-amd64.tar
cd damn-academy-0.5.2
sudo ./install.sh
```

`install.sh` installs Docker from `debs/` with no network, loads the images and starts them; it never contacts the internet. Set `DEBS=0` when packing for a server that already has Docker.

## Trust the certificate

Every learner's computer needs this step once, before the course opens. The file is `http://<server>/ca.crt`, which downloads as `damn-academy-ca.crt` (plain HTTP, so it downloads before the certificate is trusted), or `tls/ca.crt` on the server to hand out on a USB drive.

- **Windows** (Chrome, Edge and Firefox use the system store): open the file, choose "Install Certificate", "Local Machine", "Place all certificates in the following store", "Trusted Root Certification Authorities". From an administrator's command line: `certutil -addstore -f Root damn-academy-ca.crt`. For a whole classroom, a domain administrator can publish it with a Group Policy.
- **Ubuntu and other Debian-based Linux**: `sudo cp damn-academy-ca.crt /usr/local/share/ca-certificates/ && sudo update-ca-certificates`. Chrome and Chromium on Linux keep their own list: add the file in Settings, Privacy and security, Security, Manage certificates, Authorities, Import, and tick "Trust this certificate for identifying websites".
- **Firefox on Linux and macOS**: Settings, Privacy & Security, Certificates, View Certificates, Authorities, Import, and tick "Trust this CA to identify websites".
- **macOS**: open the file in Keychain Access, add it to the System keychain, open it, and under Trust set "When using this certificate" to "Always Trust".

Then open `https://<server>/`. The course checks the isolation itself, so when the Linux labs start, the setup is right.

## What works without internet

Everything a lesson needs comes from the server: the lessons, the diagrams, the trainers and simulated terminals, the real Linux machines in the tab (v86), the Kubernetes node and the cloud lab in the tab, and the quizzes and exams. Progress stays in each learner's browser, as on damn.academy.

Learners' reports go to the feedback service on this server. On the review page `https://<server>/admin` (user `token`, password: the admin token from `sudo grep ADMIN_TOKEN .env`) the teacher reads them, answers and keeps notes. The link "Export for the course author" there downloads one JSON file with the course reports, without learners' contacts, notes, replies or terminal output. Bring it to a computer with internet and attach it to a new issue at <https://github.com/damn-academy/devops-trainer/issues/new>, so the authors can fix the course.

Certificates of completion are issued by this server too. The feedback service signs them with its own key, which it creates in its database on first use, and takes the course titles from the site's catalog over the internal network. A certificate page is `https://<server>/cert/<id>`, so it opens only where the server is reachable, and damn.academy does not know these certificates. The "Add to LinkedIn" button on that page needs internet.

Links to sources and documentation on other sites, the buttons that open a public AI chat with the question, and the notice about a newer release (turned off in `site-config.json`) need internet. The AI tutor in the page talks to the provider the learner connects in Settings, so it needs internet too, unless that provider is Ollama on the learner's own computer (`http://localhost:11434`); a model server elsewhere on the network has to be served over HTTPS, because the course page cannot call plain HTTP addresses other than localhost.

## Everyday operations

Run every command below in the directory that holds `compose.yml`.

| Task | Command |
|---|---|
| Status and logs | `sudo docker compose ps`, `sudo docker compose logs -f` |
| Stop and start | `sudo docker compose stop`, `sudo docker compose start`; after a reboot the containers start by themselves |
| The admin token | `sudo grep ADMIN_TOKEN .env`; to change it, edit `.env` and run `sudo docker compose up -d` |
| Add an address | `sudo ./install.sh <every name and address>`: the certificate is reissued and learners keep trusting the same authority |
| Back up the reports | `curl -fsS --cacert tls/ca.crt -H "Authorization: Bearer $(sudo sed -n 's/^ADMIN_TOKEN="\(.*\)"/\1/p' .env)" https://localhost/admin/backup -o feedback-$(date +%F).sqlite` |
| Remove the course | `sudo docker compose down`; add `-v` to delete the reports too |

Keep a copy of `ca/` and `.env` somewhere safe: without `ca.key` a new server needs a new authority, and every learner's computer has to trust it again.

## Update

With internet: `git pull`, then set the new version in `.env` (`DAMN_ACADEMY_VERSION="0.5.3"`) and run `sudo ./install.sh`. Without internet: pack the new version with `./pack.sh 0.5.3`, unpack it on the server next to the old directory, copy `.env`, `ca/` and `tls/` from the old directory into the new one, and run `sudo ./install.sh` there. The reports stay in the Docker volume, and the service migrates its database on start after saving a copy of it, `feedback.sqlite.before-v<N>`, in the same volume. Learners' progress lives in their browsers and is kept.

## License

The course is licensed under the Apache License 2.0; the text is in [LICENSE](../../LICENSE).
