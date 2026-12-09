#!/usr/bin/env bash
# Install or update damn.academy on one Ubuntu server with Docker Compose.
#
#   sudo ./install.sh                          the server's names and addresses are found
#   sudo ./install.sh academy.school.lan 10.0.0.5   the names and addresses learners open
#
# Run it from this directory: a clone of deploy/compose, or the directory
# unpacked from a pack.sh archive. Running it again is safe and is how an
# update is applied. Steps:
#
#   1. Docker and the Compose plugin: from debs/ when the archive brought
#      them, otherwise from Ubuntu's own repository (docker.io,
#      docker-compose-v2); nothing is done when Docker is already there.
#   2. images.tar from the archive is loaded into Docker; without it Compose
#      pulls the images from ghcr.io.
#   3. .env is written once: the version, the admin token, the addresses.
#   4. ca/: a certificate authority of this server (made once); tls/: a
#      server certificate for the addresses, renewed when they change or
#      when it has less than 30 days left.
#   5. docker compose up -d, then a check of https://localhost/.
#
# Env: DAMN_ACADEMY_HOSTS overrides the addresses, like the arguments.
set -euo pipefail
cd "$(dirname "$0")"

say() { printf '\n== %s\n' "$*"; }
die() { printf 'install.sh: %s\n' "$*" >&2; exit 1; }

[[ $(id -u) == 0 ]] || die "run it as root: sudo ./install.sh"
[[ -f compose.yml ]] || die "compose.yml is missing: run install.sh from its own directory"

# 1. Docker.
have_compose() { docker compose version >/dev/null 2>&1; }
if ! command -v docker >/dev/null 2>&1 || ! have_compose; then
  if compgen -G 'debs/*.deb' >/dev/null; then
    say "Installing Docker from the archive (debs/)"
    # Only the packages this server lacks or has in an older version, so
    # nothing is downgraded. apt sees no repositories here: with them it
    # would prefer downloading a package of the same version to the file.
    debs=()
    for deb in debs/*.deb; do
      pkg=$(dpkg-deb -f "$deb" Package)
      ver=$(dpkg-deb -f "$deb" Version)
      have=$(dpkg-query -W -f='${db:Status-Abbrev} ${Version}' "$pkg" 2>/dev/null || true)
      if [[ $have == ii* ]] && dpkg --compare-versions "${have##* }" ge "$ver"; then continue; fi
      debs+=("./$deb")
    done
    lists=$(mktemp -d)
    apt-get install -y --no-install-recommends \
      -o Dir::Etc::SourceList=/dev/null -o Dir::Etc::SourceParts=/dev/null -o Dir::State::Lists="$lists" \
      "${debs[@]}"
    rm -rf "$lists"
  else
    say "Installing Docker from the Ubuntu repository"
    apt-get update
    apt-get install -y docker.io docker-compose-v2
  fi
fi
if [[ -d /run/systemd/system ]]; then
  systemctl enable --now docker.service >/dev/null
fi
for _ in $(seq 60); do docker info >/dev/null 2>&1 && break; sleep 1; done
docker info >/dev/null 2>&1 || die "Docker does not answer: check 'systemctl status docker'"
have_compose || die "the Compose plugin is missing: apt-get install docker-compose-v2"

# 2. Images from the archive.
version=
[[ -f VERSION ]] && version=$(tr -d '[:space:]' < VERSION)
if [[ -f images.tar && -n $version ]] && ! docker image inspect \
  "ghcr.io/damn-academy/site:$version" "ghcr.io/damn-academy/feedback:$version" >/dev/null 2>&1; then
  say "Loading the images from images.tar"
  docker load -i images.tar
fi

# 3. Settings.
detect_hosts() {
  local h
  h=$(hostname -s 2>/dev/null || true)
  [[ -n $h ]] && echo "$h"
  h=$(hostname -f 2>/dev/null || true)
  [[ $h == *.* ]] && echo "$h"
  # IPv4 addresses of real interfaces, without Docker's bridges.
  ip -4 -o addr show scope global 2>/dev/null \
    | awk '$2 !~ /^(docker|br-|veth|virbr|cni|flannel|cali|lxc)/ { split($4, a, "/"); print a[1] }'
  echo localhost
  echo 127.0.0.1
}
hosts=${DAMN_ACADEMY_HOSTS:-}
if [[ $# -gt 0 ]]; then
  hosts="$* localhost 127.0.0.1"
elif [[ -z $hosts && -f .env ]]; then
  hosts=$(sed -n 's/^DAMN_ACADEMY_HOSTS="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' .env)
fi
[[ -n $hosts ]] || hosts=$(detect_hosts | awk '!seen[$0]++' | tr '\n' ' ')
hosts=$(echo "$hosts" | tr ' ' '\n' | awk 'NF && !seen[$0]++' | tr '\n' ' ' | sed 's/ $//')

set_env() { # key value: replace or append a line of .env
  local key=$1 value=$2
  if grep -q "^$key=" .env; then
    sed -i "s|^$key=.*|$key=\"$value\"|" .env
  else
    printf '%s="%s"\n' "$key" "$value" >> .env
  fi
}
if [[ ! -f .env ]]; then
  say "Writing .env with a new admin token"
  umask 077
  {
    echo "# damn.academy settings, read by docker compose. Keep this file private:"
    echo "# ADMIN_TOKEN is the password of the review page /admin."
    printf 'ADMIN_TOKEN="%s"\n' "$(openssl rand -hex 24)"
  } > .env
  umask 022
fi
chmod 600 .env
[[ -n $version ]] && set_env DAMN_ACADEMY_VERSION "$version"
set_env DAMN_ACADEMY_HOSTS "$hosts"

# 4. Certificates.
mkdir -p ca tls
chmod 700 ca
cert_changed=
if [[ ! -s ca/ca.key || ! -s ca/ca.crt ]]; then
  say "Making the certificate authority of this server (ca/ca.crt)"
  openssl req -x509 -new -newkey rsa:3072 -nodes -sha256 -days 3650 \
    -subj "/O=damn.academy/CN=damn.academy local CA $(hostname -s 2>/dev/null || echo server)" \
    -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" \
    -keyout ca/ca.key -out ca/ca.crt 2>/dev/null
  chmod 600 ca/ca.key
  rm -f tls/server.crt
fi
san=$(echo "$hosts" | tr ' ' '\n' | awk '
  /^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/ || /:/ { printf "%sIP:%s", sep, $0; sep="," ; next }
  { printf "%sDNS:%s", sep, $0; sep="," }')
if [[ ! -s tls/server.crt || ! -s tls/server.key || $(cat tls/hosts 2>/dev/null) != "$hosts" ]] \
  || ! openssl x509 -checkend $((30 * 86400)) -noout -in tls/server.crt >/dev/null; then
  say "Issuing the server certificate for: $hosts"
  first=${hosts%% *}
  ext=$(mktemp)
  printf 'subjectAltName=%s\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n' "$san" > "$ext"
  openssl req -new -newkey rsa:2048 -nodes -subj "/CN=$first" \
    -keyout tls/server.key -out tls/server.csr 2>/dev/null
  # 825 days is the longest validity Apple devices accept.
  openssl x509 -req -in tls/server.csr -CA ca/ca.crt -CAkey ca/ca.key -CAcreateserial \
    -days 825 -sha256 -extfile "$ext" -out tls/server.crt 2>/dev/null
  rm -f "$ext" tls/server.csr
  echo "$hosts" > tls/hosts
  cert_changed=1
fi
# tls/ is mounted into the web container; ca/ with the authority's key is not.
cp ca/ca.crt tls/ca.crt
# nginx in the site image runs as user 101.
chown 101:101 tls/server.key
chmod 600 tls/server.key
chmod 644 tls/server.crt tls/ca.crt

# 5. Start.
say "Starting damn.academy"
docker compose up -d --remove-orphans
# A running nginx keeps the old certificate until it reloads.
if [[ -n $cert_changed ]]; then
  docker compose exec -T web nginx -s reload >/dev/null
fi
for _ in $(seq 60); do
  curl -fsS --cacert tls/ca.crt -o /dev/null https://localhost/healthz 2>/dev/null && break
  sleep 2
done
curl -fsS --cacert tls/ca.crt -o /dev/null https://localhost/healthz \
  || die "the site does not answer on https://localhost/: see 'docker compose logs'"

# A clone has no VERSION file and .env no version: Compose then runs the
# version written in compose.yml.
running=$(sed -n 's/^DAMN_ACADEMY_VERSION="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' .env)
[[ -n $running ]] || running=$(sed -n 's/.*DAMN_ACADEMY_VERSION:-\([0-9][^}]*\)}.*/\1/p' compose.yml | head -1)
cat <<EOF

damn.academy $running is running.

Learners open one of these addresses:
$(for h in $hosts; do [[ $h == localhost || $h == 127.0.0.1 ]] || echo "  https://$h/"; done)

Every computer of a learner must trust this server's certificate authority
once. Download it there from http://<address>/ca.crt and add it to the
trusted root certificates (README.md, "Trust the certificate").

The review page of learners' reports is https://<address>/admin: user
"token", password from this command:
  sudo grep ADMIN_TOKEN $(pwd)/.env
EOF
