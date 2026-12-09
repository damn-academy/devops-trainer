#!/usr/bin/env bash
# Copy the deployed course to the mirror for readers in Russia.
#
#   deploy/mirror/mirror.sh            # sync the release the cluster serves now
#   deploy/mirror/mirror.sh --setup    # once: compose, nginx and the Caddy site
#
# Providers in Russia let the first kilobytes from the main host through and
# then stall the connection, so the mirror cannot fetch the site itself.
# Instead the files travel from the web pod through this workstation to the
# mirror over SSH: kubectl exec tar | ssh tar. Only files whose MD5 changed
# are sent. Each release is a hard-linked copy of the previous one in
# releases/<commit>; the html symlink switches only after every file of the
# release matches the pod's manifest, and two releases are kept.
#
# Settings (environment):
#   MIRROR_SSH     ssh target            (default root@$MIRROR_DOMAIN)
#   MIRROR_DOMAIN  the mirror's domain   (default damn-academy.ru)
#   MIRROR_DIR     directory on the host (default /opt/damn-academy-mirror)
#   MIRROR_CADDY   the host's Caddy compose directory with its Caddyfile,
#                  used by --setup (default /opt/ugp/deploy)
#   DT_HOST        the main domain       (default damn.academy)
# Every page carries <link rel="canonical"> to the main domain from the
# build, so search engines treat the mirror as a copy, not a rival.
set -euo pipefail
cd "$(dirname "$0")/../.."
repo=$PWD
stand=${SANKOFA_ROOT:-$HOME/projects/sankofa-int}
type km >/dev/null 2>&1 || source "$stand/hack/stand/env.sh"
MIRROR_DOMAIN=${MIRROR_DOMAIN:-damn-academy.ru}
MIRROR_SSH=${MIRROR_SSH:-root@$MIRROR_DOMAIN}
MIRROR_DIR=${MIRROR_DIR:-/opt/damn-academy-mirror}
MIRROR_CADDY=${MIRROR_CADDY:-/opt/ugp/deploy}
DT_HOST=${DT_HOST:-damn.academy}
ns=devops-trainer
html=/usr/share/nginx/html
remote() { ssh -o BatchMode=yes -o ConnectTimeout=15 "$MIRROR_SSH" "$@"; }
work=$(mktemp -d "${TMPDIR:-/tmp}/dt-mirror.XXXXXX")
trap 'rm -rf "$work"' EXIT

if [[ ${1:-} == --setup ]]; then
  remote "mkdir -p '$MIRROR_DIR/releases'"
  scp -q -o BatchMode=yes "$repo/deploy/mirror/compose.yml" "$MIRROR_SSH:$MIRROR_DIR/compose.yml"
  sed 's#root /usr/share/nginx/html;#root /srv/mirror/html;#' "$repo/deploy/nginx.conf" > "$work/nginx.conf"
  grep -q 'root /srv/mirror/html;' "$work/nginx.conf" || { echo 'nginx.conf: root line not found' >&2; exit 1; }
  scp -q -o BatchMode=yes "$work/nginx.conf" "$MIRROR_SSH:$MIRROR_DIR/nginx.conf"
  scp -q -o BatchMode=yes "$repo/deploy/headers.conf" "$MIRROR_SSH:$MIRROR_DIR/headers.conf"
  sed -e "s#MIRROR_DOMAIN#$MIRROR_DOMAIN#g" -e "s#MAIN_DOMAIN#$DT_HOST#g" "$repo/deploy/mirror/Caddyfile" > "$work/Caddyfile"
  # Replace the mirror's block in the host's Caddyfile (or append it), keeping a backup.
  remote "set -e; f='$MIRROR_CADDY/Caddyfile'; cp \"\$f\" \"\$f.bak-mirror\"
    awk '/^# damn-academy-mirror:/{skip=1} !skip{print} /^# \\/damn-academy-mirror/{skip=0}' \"\$f.bak-mirror\" > \"\$f.new\"
    cat >> \"\$f.new\"; cat \"\$f.new\" > \"\$f\"; rm \"\$f.new\"" < "$work/Caddyfile"
  remote "cd '$MIRROR_DIR' && [ -e html ] || { mkdir -p releases/empty && ln -sfn releases/empty html; }
    docker compose -p damn-academy-mirror up -d
    cd '$MIRROR_CADDY'
    if ! docker compose --env-file ../.env -f docker-compose.prod.yml exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile </dev/null; then
      cat Caddyfile.bak-mirror > Caddyfile; echo 'Caddy rejected the new Caddyfile; the old one is restored' >&2; exit 1
    fi"
  echo "Mirror set up at $MIRROR_SSH:$MIRROR_DIR for https://$MIRROR_DOMAIN"
  exit 0
fi

# 1. What the cluster serves now (path, MD5, size).
#    A kubectl exec stream sometimes breaks off, so each list is taken again
#    until it names as many files as the pod has.
files=$(km -n $ns exec deploy/web -- sh -c "cd $html && find . -type f | wc -l" | tr -d ' \r')
pod_list() { # <command> <output file>
  for attempt in 1 2 3 4 5; do
    km -n $ns exec deploy/web -- sh -c "cd $html && $1" 2>/dev/null | LC_ALL=C sort -k2 > "$2" || true
    [[ $(wc -l < "$2" | tr -d ' ') == "$files" ]] && return 0
    echo "Mirror: the file list from the pod broke off, retrying" >&2
  done
  echo 'Mirror: could not read the file list from the web pod' >&2; exit 1
}
[[ $files -gt 0 ]] || { echo 'no files in the web pod' >&2; exit 1; }
pod_list 'find . -type f -exec md5sum {} +' "$work/new.md5"
pod_list "find . -type f -exec stat -c '%s %n' {} +" "$work/sizes"
release=$(km -n $ns get deploy/web -o jsonpath='{.spec.template.spec.containers[0].image}' | sed 's/.*sha256://' | cut -c1-16)
rel="releases/$release"

# 2. The new release starts as hard links to the current one. A release left
#    half-copied by an interrupted run is kept, so the copy resumes.
remote "set -e; cd '$MIRROR_DIR'
  if [ ! -d '$rel.new' ]; then
    if [ -n \"\$(ls -A html/ 2>/dev/null)\" ]; then cp -al \"\$(readlink html)\" '$rel.new'; else mkdir -p '$rel.new'; fi
  fi
  rm -f '$rel.new/.manifest.md5'"
sed 's/^[0-9a-f]*  //' "$work/new.md5" > "$work/paths"
remote "cd '$MIRROR_DIR/$rel.new' && find . -type f | LC_ALL=C sort" > "$work/have"
LC_ALL=C comm -23 "$work/have" "$work/paths" | tr '\n' '\0' | remote "cd '$MIRROR_DIR/$rel.new' && xargs -0 -r rm -f --"

# 3. Send what differs: small files in tar batches of up to 50 MB through
#    kubectl exec, large ones over HTTPS (see send_big). After every pass the
#    mirror checks all MD5 sums, and only the files that still differ go again.
# send_big <path>: large files do not go through kubectl exec at all, because
# its stream breaks off within minutes. They are downloaded from the main site
# over HTTPS, which resumes after a break, into a cache on this machine, and
# rsync writes each one to a new file on the mirror, so a hard link into the
# previous release is never touched.
cache=${MIRROR_CACHE:-$HOME/.cache/damn-academy-mirror}/$release
send_big() {
  local f=${1#./}
  echo "Mirror: downloading $f from https://$DT_HOST"
  mkdir -p "$cache/$(dirname "$f")"
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    curl -fsS --max-time 900 -C - -o "$cache/$f" "https://$DT_HOST/$f" && break
    echo "Mirror: the download of $f broke off, resuming" >&2
  done
}

for pass in 1 2 3 4 5; do
  remote "cd '$MIRROR_DIR/$rel.new' && md5sum -c - 2>/dev/null | grep -v ': OK\$' | sed 's/: FAILED.*//'" < "$work/new.md5" > "$work/send" || true
  [[ -s $work/send ]] || break
  echo "Mirror, pass $pass: $(wc -l < "$work/send" | tr -d ' ') files to send for release $release"
  # Files over 32 MB go in chunks, the rest in tar batches of up to 50 MB:
  # a long kubectl exec stream breaks off, so no single stream may run long.
  awk 'NR==FNR { size[$2] = $1; next } { s = size[$0] + 0; if (s > 32000000) { print s, $0 > (dir "/big"); next } if (n && total + s > 50000000) { batch++; total = 0; n = 0 } total += s; n++; print > (dir "/batch." batch+0) }' \
    dir="$work" "$work/sizes" "$work/send"
  if [[ -s $work/big ]]; then
    while read -r size f; do send_big "$f"; done < "$work/big"
    (cd "$cache" && md5sum -c --quiet - ) < <(awk 'NR==FNR { big["./" $1] = 1; next } ($2 in big) { sub(/^\.\//, "", $2); printf "%s  %s\n", $1, $2 }' \
      <(sed 's#^[0-9]* \./##' "$work/big") "$work/new.md5") || { echo 'Mirror: a downloaded file differs from the pod, dropping the cache' >&2; rm -rf "$cache"; }
    [[ -d $cache ]] && rsync -a --partial --timeout=120 -e 'ssh -o BatchMode=yes -o ConnectTimeout=15' "$cache/" "$MIRROR_SSH:$MIRROR_DIR/$rel.new/" \
      || echo 'Mirror: rsync broke off, it will be sent again' >&2
    rm -f "$work/big"
  fi
  for b in "$work"/batch.*; do
    # tar replaces a file by unlinking it first, so the previous release's hard links stay intact.
    km -n $ns exec -i deploy/web -- tar -C $html -cf - -T - < "$b" | remote "tar -C '$MIRROR_DIR/$rel.new' -xf -" || echo "Mirror: a batch broke off, it will be sent again" >&2
    rm -f "$b"
  done
done
[[ ! -s $work/send ]] || { echo 'the mirror copy still differs from the pod after five passes' >&2; exit 1; }

rm -rf "${MIRROR_CACHE:-$HOME/.cache/damn-academy-mirror}"

# 4. Switch the link and keep two releases.
scp -q -o BatchMode=yes "$work/new.md5" "$MIRROR_SSH:$MIRROR_DIR/$rel.new/.manifest.md5"
remote "set -e; cd '$MIRROR_DIR'; rm -rf '$rel'; mv '$rel.new' '$rel'; ln -sfn '$rel' html.next; mv -T html.next html
  ls -1dt releases/* | grep -v -x '$rel' | tail -n +2 | xargs -r rm -rf"
# 5. The mirror answers with the same page and the isolation headers v86 needs.
km -n $ns exec deploy/web -- cat $html/index.html > "$work/built.html"
for attempt in {1..12}; do
  if curl -fsS --max-time 30 "https://$MIRROR_DOMAIN/" -o "$work/served.html" && cmp -s "$work/built.html" "$work/served.html"; then
    headers=$(curl -sI --max-time 30 "https://$MIRROR_DOMAIN/")
    grep -qi '^cross-origin-embedder-policy: require-corp' <<<"$headers" || { echo 'mirror: COEP header missing' >&2; exit 1; }
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "https://$MIRROR_DOMAIN/api/feedback/cert/key")
    [[ $code == 200 ]] || { echo "mirror: the feedback proxy answered $code" >&2; exit 1; }
    echo "Mirror updated: https://$MIRROR_DOMAIN serves release $release"
    exit 0
  fi
  sleep 5
done
echo "Mirror: https://$MIRROR_DOMAIN does not serve release $release" >&2
exit 1
