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
stand=${SANKOFA_ROOT:-$HOME/projects/sankofa-media/sankofa}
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
#    A kubectl exec stream breaks off after some seconds, which is shorter
#    than an MD5 pass over the whole site. So every command runs against one
#    pod, the lists are written to a file inside it by a detached process,
#    and the file is read back in short pieces, each checked and retried.
pod=$(km -n $ns exec deploy/web -- hostname | tr -d ' \r')
[[ -n $pod ]] || { echo 'Mirror: no web pod answered' >&2; exit 1; }
pexec() { km -n $ns exec "pod/$pod" -- "$@"; }
files=$(pexec sh -c "cd $html && find . -type f | wc -l" | tr -d ' \r')
[[ $files -gt 0 ]] || { echo 'no files in the web pod' >&2; exit 1; }
pod_list() { # <name> <command> <output file>
  local name=/tmp/mirror-$1 n=0 from got
  pexec sh -c "rm -f $name $name.tmp; setsid sh -c 'cd $html && $2 > $name.tmp && mv $name.tmp $name' </dev/null >/dev/null 2>&1 &"
  until pexec test -f "$name" 2>/dev/null; do
    (( ++n > 120 )) && { echo "Mirror: the web pod did not finish the $1 list" >&2; exit 1; }
    sleep 5
  done
  : > "$3.raw"
  for (( from = 1; from <= files; from += 2000 )); do
    for attempt in 1 2 3 4 5; do
      got=$(pexec sed -n "${from},$((from + 1999))p" "$name" 2>/dev/null) || true
      [[ $(printf '%s\n' "$got" | grep -c .) == $(( files - from + 1 < 2000 ? files - from + 1 : 2000 )) ]] && break
      got=; echo "Mirror: a piece of the $1 list broke off, retrying" >&2
    done
    [[ -n $got ]] || { echo "Mirror: could not read the $1 list from the web pod" >&2; exit 1; }
    printf '%s\n' "$got" >> "$3.raw"
  done
  LC_ALL=C sort -k2 "$3.raw" > "$3"; rm -f "$3.raw"
  [[ $(wc -l < "$3" | tr -d ' ') == "$files" ]] || { echo "Mirror: the $1 list does not name every file" >&2; exit 1; }
  pexec rm -f "$name" || true
}
pod_list md5 "find . -type f -exec md5sum {} +" "$work/new.md5"
pod_list sizes "find . -type f -exec stat -c \"%s %n\" {} +" "$work/sizes"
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

# 3. Send what differs. No file travels through kubectl exec: its stream
#    breaks off within seconds to minutes. Every changed file is downloaded
#    from the main site over HTTPS, which resumes after a break, into a cache
#    on this machine, checked against the pod's MD5 sums, and written to the
#    mirror with rsync. rsync replaces a file by writing a new one, so a hard
#    link into the previous release is never touched. After every pass the
#    mirror checks all sums, and only the files that still differ go again.
cache=${MIRROR_CACHE:-$HOME/.cache/damn-academy-mirror}/$release
for pass in 1 2 3 4 5; do
  remote "cd '$MIRROR_DIR/$rel.new' && md5sum -c - 2>/dev/null | grep -v ': OK\$' | sed 's/: FAILED.*//'" < "$work/new.md5" > "$work/send" || true
  [[ -s $work/send ]] || break
  echo "Mirror, pass $pass: $(wc -l < "$work/send" | tr -d ' ') files to send for release $release"
  sed 's#^\./##' "$work/send" > "$work/send.rel"
  # The expected sums of the files to send, relative to the cache.
  awk 'NR==FNR { want["./" $0] = 1; next } ($2 in want) { sub(/^\.\//, "", $2); printf "%s  %s\n", $1, $2 }' "$work/send.rel" "$work/new.md5" > "$work/send.md5"
  # Drop cached files that do not match, so curl fetches them again.
  if [[ -d $cache ]]; then
    (cd "$cache" && md5sum -c - 2>/dev/null | grep -v ': OK$' | sed 's/: FAILED.*//' | while read -r f; do rm -f "$f"; done) < "$work/send.md5" || true
  fi
  : > "$work/curl.cfg"
  while read -r f; do
    mkdir -p "$cache/$(dirname "$f")"
    printf 'url = "https://%s/%s"\noutput = "%s/%s"\n' "$DT_HOST" "$f" "$cache" "$f" >> "$work/curl.cfg"
  done < "$work/send.rel"
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    curl -fsS --parallel --parallel-max 8 --retry 5 --retry-all-errors --max-time 900 -C - -K "$work/curl.cfg" && break
    echo "Mirror: some downloads broke off, resuming" >&2
  done
  (cd "$cache" && md5sum -c --quiet - ) < "$work/send.md5" || echo 'Mirror: some downloaded files differ from the pod, they will be fetched again' >&2
  rsync -a --partial --timeout=120 --files-from="$work/send.rel" -e 'ssh -o BatchMode=yes -o ConnectTimeout=15' "$cache/" "$MIRROR_SSH:$MIRROR_DIR/$rel.new/" \
    || echo 'Mirror: rsync broke off, it will be sent again' >&2
done
[[ ! -s $work/send ]] || { echo 'the mirror copy still differs from the pod after five passes' >&2; exit 1; }

rm -rf "${MIRROR_CACHE:-$HOME/.cache/damn-academy-mirror}"

# 4. Switch the link and keep two releases.
scp -q -o BatchMode=yes "$work/new.md5" "$MIRROR_SSH:$MIRROR_DIR/$rel.new/.manifest.md5"
remote "set -e; cd '$MIRROR_DIR'; rm -rf '$rel'; mv '$rel.new' '$rel'; ln -sfn '$rel' html.next; mv -T html.next html
  ls -1dt releases/* | grep -v -x '$rel' | tail -n +2 | xargs -r rm -rf"
# 5. The mirror answers with the same app shell (/index.html; the bare root
#    redirects to a language section) and the isolation headers v86 needs.
pexec cat $html/index.html > "$work/built.html"
for attempt in {1..12}; do
  if curl -fsS --max-time 30 "https://$MIRROR_DOMAIN/index.html" -o "$work/served.html" && cmp -s "$work/built.html" "$work/served.html"; then
    headers=$(curl -sI --max-time 30 "https://$MIRROR_DOMAIN/ru/")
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
