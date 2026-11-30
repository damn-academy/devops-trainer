#!/usr/bin/env bash
# Assemble and push the platform's images, for linux/amd64 and linux/arm64,
# with crane: no Docker, no emulation (the site is static files on nginx,
# the feedback service a static Go binary).
#
#   site      $REG/site:<version>       nginx with the built course (deploy/nginx.conf)
#   feedback  $REG/feedback:<version>   service/feedback on distroless
#
#   deploy/release/images.sh <version> <web/dist>
#
# Env: REG (default ghcr.io/damn-academy), GIT_SHA (default: HEAD),
# LAYERS_REG (default $REG): where the kube-wasm node and the node's image
# registry, which are not in git, are kept as one-layer images
# ($LAYERS_REG/site-node and site-registry, by the digests in
# deploy/kube-node.ref and deploy/kube-registry.ref; deploy/release/publish-layers.sh
# puts them there). KUBE_LAYERS=skip builds a site without them: the
# Kubernetes node in the tab is then unavailable. INSECURE=1 talks plain
# HTTP to the registries (a test registry). Prints "IMAGE <name> <ref@digest>".
set -euo pipefail
version=${1:?usage: images.sh <version> <web/dist>}
dist=$(cd "${2:?usage: images.sh <version> <web/dist>}" && pwd)
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]] || { echo "version must look like 1.2.3" >&2; exit 1; }
[[ -f $dist/index.html ]] || { echo "$dist is not a built site" >&2; exit 1; }
root=$(cd "$(dirname "$0")/../.." && pwd)
REG=${REG:-ghcr.io/damn-academy}
LAYERS_REG=${LAYERS_REG:-$REG}
GIT_SHA=${GIT_SHA:-$(git -C "$root" rev-parse HEAD)}
crane() { command crane ${INSECURE:+--insecure} "$@"; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
created=$(date -u +%Y-%m-%dT%H:%M:%SZ)
labels=(--label "org.opencontainers.image.source=https://github.com/damn-academy/devops-trainer"
  --label "org.opencontainers.image.version=$version" --label "org.opencontainers.image.revision=$GIT_SHA"
  --label "org.opencontainers.image.licenses=Apache-2.0")

# The site's layers, as in deploy/build/build.sh: the v86 images (hundreds
# of MB) apart from the rest, so an unchanged layer is stored once.
stage=$work/stage
mkdir -p "$stage/v86/usr/share/nginx/html" "$stage/site/usr/share/nginx/html" "$stage/site/etc/nginx/conf.d"
if [[ -d $dist/v86 ]]; then cp -R "$dist/v86" "$stage/v86/usr/share/nginx/html/"; fi
(cd "$dist" && find . -mindepth 1 -maxdepth 1 ! -name v86 -exec cp -R {} "$stage/site/usr/share/nginx/html/" \;)
cp "$root/deploy/nginx.conf" "$stage/site/etc/nginx/conf.d/default.conf"
cp "$root/deploy/headers.conf" "$stage/site/etc/nginx/dt-headers.conf"
# What the page compares with the newest release (web/src/core/site-version.ts).
printf '{"version":"%s","commit":"%s","built":"%s"}\n' "$version" "$GIT_SHA" "$created" > "$stage/site/usr/share/nginx/html/version.json"
find "$stage/site/usr/share/nginx/html" "$stage/v86/usr/share/nginx/html" -maxdepth 4 -type f \
  \( -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.html' -o -name '*.json' -o -name '*.svg' -o -name '*.wasm' -o -name '*.webmanifest' -o -name '*.txt' \) \
  -size +1k -exec gzip -9 -n -k -f {} +
node "$root/deploy/stamp.mjs" "$stage/v86" "$stage/site"
for layer in v86 site; do
  (
    cd "$stage/$layer"
    find . -type d -exec chmod 755 {} +
    find . -type f -exec chmod 644 {} +
    find . -type d -exec touch -h -d '2020-01-01T00:00:00Z' {} +
    find . -mindepth 1 | LC_ALL=C sort | tar --owner=0 --group=0 --numeric-owner --no-recursion -cf "$stage/$layer.tar" -T -
  )
done
layers=(-f "$stage/v86.tar")
for part in node registry; do
  file=$root/deploy/kube-$part.ref
  [[ -s $file ]] || continue
  ref=$(tr -d '[:space:]' < "$file")
  digest=${ref#*@}
  [[ $digest =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "bad deploy/kube-$part.ref: $ref" >&2; exit 1; }
  if [[ ${KUBE_LAYERS:-} == skip ]]; then
    echo "skipping the kube-$part layer (KUBE_LAYERS=skip)" >&2
    continue
  fi
  src=$LAYERS_REG/site-$part@$digest
  blob=$(crane manifest "$src" | node -e '
    const m = JSON.parse(require("fs").readFileSync(0, "utf8"));
    if (m.layers?.length !== 1) throw new Error("the image must have one layer");
    console.log(m.layers[0].digest);') || { echo "$src is missing: run deploy/release/publish-layers.sh, or KUBE_LAYERS=skip" >&2; exit 1; }
  crane blob "$LAYERS_REG/site-$part@$blob" > "$stage/$part.tar.gz"
  [[ sha256:$(sha256sum "$stage/$part.tar.gz" | cut -d' ' -f1) == "$blob" ]] || { echo "$part layer digest mismatch" >&2; exit 1; }
  layers+=(-f "$stage/$part.tar.gz")
done
layers+=(-f "$stage/site.tar")

# The feedback service, one static binary per architecture.
for arch in amd64 arm64; do
  mkdir -p "$work/feedback-$arch"
  (cd "$root/service/feedback" && CGO_ENABLED=0 GOOS=linux GOARCH=$arch go build -trimpath -ldflags="-s -w -X main.version=$version" -o "$work/feedback-$arch/feedback" .)
  (cd "$work/feedback-$arch" && chmod 755 feedback && touch -d '2020-01-01T00:00:00Z' feedback && tar --owner=0 --group=0 --numeric-owner -cf ../feedback-$arch.tar feedback)
done

# One image per architecture, then a multi-arch index under the version tag.
index() { # name, then per-arch refs
  local name=$1; shift
  local args=()
  for m in "$@"; do args+=(-m "$m"); done
  crane index append "${args[@]}" -t "$REG/$name:$version" >/dev/null
  echo "IMAGE $name $REG/$name@$(crane digest "$REG/$name:$version")"
}
site_refs=() feedback_refs=()
for arch in amd64 arm64; do
  crane append --platform "linux/$arch" -b nginxinc/nginx-unprivileged:1.29-alpine "${layers[@]}" -t "$REG/site:$version-$arch" >/dev/null
  crane mutate "$REG/site:$version-$arch" "${labels[@]}" -t "$REG/site:$version-$arch" >/dev/null
  site_refs+=("$REG/site@$(crane digest "$REG/site:$version-$arch")")
  crane append --platform "linux/$arch" -b gcr.io/distroless/static-debian12:nonroot -f "$work/feedback-$arch.tar" -t "$REG/feedback:$version-$arch" >/dev/null
  crane mutate "$REG/feedback:$version-$arch" --entrypoint /feedback --user 65532:65532 \
    --env ADDR=:6101 --env DATABASE_URL=/data/feedback.sqlite "${labels[@]}" -t "$REG/feedback:$version-$arch" >/dev/null
  feedback_refs+=("$REG/feedback@$(crane digest "$REG/feedback:$version-$arch")")
done
index site "${site_refs[@]}"
index feedback "${feedback_refs[@]}"
