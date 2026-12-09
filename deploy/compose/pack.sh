#!/usr/bin/env bash
# Pack damn.academy for a server without internet: one archive with the
# images, Docker's Ubuntu 24.04 packages and the files of this directory.
#
#   ./pack.sh [version]          default: the version in compose.yml
#   ARCH=arm64 ./pack.sh 0.5.0   for an arm64 server (default amd64)
#   DEBS=0 ./pack.sh             without Docker's packages (the server has Docker)
#
# Run it on any machine with internet and Docker (Linux, macOS or Windows
# with Docker Desktop). It writes damn-academy-<version>-<arch>.tar here.
# On the server:
#
#   tar -xf damn-academy-<version>-<arch>.tar
#   cd damn-academy-<version>
#   sudo ./install.sh
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
default=$(sed -n 's/.*DAMN_ACADEMY_VERSION:-\([0-9][^}]*\)}.*/\1/p' "$here/compose.yml" | head -1)
version=${1:-${DAMN_ACADEMY_VERSION:-$default}}
arch=${ARCH:-amd64}
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]] || { echo "version must look like 1.2.3" >&2; exit 1; }
[[ $arch == amd64 || $arch == arm64 ]] || { echo "ARCH must be amd64 or arm64" >&2; exit 1; }
command -v docker >/dev/null || { echo "pack.sh needs Docker" >&2; exit 1; }

name=damn-academy-$version
out=$PWD/$name-$arch.tar
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
dir=$work/$name
mkdir -p "$dir/nginx"
cp "$here/compose.yml" "$here/install.sh" "$here/site-config.json" "$here/README.md" "$here/README.ru.md" "$dir/"
cp "$here/nginx/tls.conf" "$here/nginx/feedback-proxy.inc" "$dir/nginx/"
echo "$version" > "$dir/VERSION"

images=("ghcr.io/damn-academy/site:$version" "ghcr.io/damn-academy/feedback:$version")
for image in "${images[@]}"; do
  echo "== pulling $image for linux/$arch"
  docker pull -q --platform "linux/$arch" "$image"
done
echo "== saving the images"
# Docker 27 and newer can save one platform of a multi-platform image; older
# ones save what was pulled.
if docker save --help 2>/dev/null | grep -q -- '--platform'; then
  docker save --platform "linux/$arch" -o "$dir/images.tar" "${images[@]}"
else
  docker save -o "$dir/images.tar" "${images[@]}"
fi

if [[ ${DEBS:-1} != 0 ]]; then
  echo "== downloading Docker's packages for Ubuntu 24.04 ($arch)"
  mkdir -p "$dir/debs"
  # A clean Ubuntu 24.04 downloads every dependency a minimal server may lack.
  docker run --rm --network host --platform "linux/$arch" -v "$dir/debs:/out" ubuntu:24.04 bash -c '
    set -e
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -qq
    apt-get install -y -qq --download-only --no-install-recommends docker.io docker-compose-v2 >/dev/null
    cp /var/cache/apt/archives/*.deb /out/
    chown -R '"$(id -u):$(id -g)"' /out'
fi

echo "== writing $out"
tar -C "$work" -cf "$out" "$name"
ls -lh "$out"
