#!/bin/sh
# Builds one of the lab's own kernels: Alpine's linux-virt for x86 (i686),
# from the aports commit that built the locked linux-virt, with Alpine's
# config plus a small fragment (web/scripts/lab-kernels.lock.json). Runs as
# root inside the pinned i386 Alpine container of the workflow "lab kernel"
# (.github/workflows/lab-kernel.yml); never on a laptop.
#
# Input (environment):
#   APORTS_COMMIT  aports commit (full hash) with main/linux-lts at the base version
#   BASE_VERSION   version of the stock linux-virt, e.g. 6.18.66-r0
#   CONFIG_NAME    Alpine's config file of the flavour, e.g. virt.x86.config
#   FRAGMENT       config lines appended to it, one per line
#   OUT            where the package and the build record go
#
# The sources are pinned twice: the aports tree by its commit hash, the kernel
# tarball and patches by the sha512sums of that commit's APKBUILD, which abuild
# checks before anything is unpacked; the fragment is appended by the config
# step, not written into Alpine's config. The modules are signed with a key
# made for this build and thrown away (the kernel does not enforce
# signatures: MODULE_SIG_FORCE is off, as in Alpine's config); Alpine's own
# key is not public.
set -eu

: "${APORTS_COMMIT:?}" "${BASE_VERSION:?}" "${CONFIG_NAME:?}" "${FRAGMENT:?}" "${OUT:?}"
mkdir -p "$OUT"
apk add --no-cache alpine-sdk git openssl util-linux-misc >/dev/null
# abuild calls doas for root's work; the container already runs as root.
printf '#!/bin/sh\nexec "$@"\n' > /usr/local/bin/doas && chmod +x /usr/local/bin/doas

# aports at the pinned commit, only the kernel's directory.
work=/build/aports
git init -q "$work"
# Alpine's GitHub mirror: gitlab.alpinelinux.org turns CI runners away. The commit hash is the same.
git -C "$work" remote add origin https://github.com/alpinelinux/aports.git
git -C "$work" sparse-checkout set --no-cone /main/linux-lts
git -C "$work" fetch -q --depth 1 --filter=blob:none origin "$APORTS_COMMIT"
git -C "$work" checkout -q FETCH_HEAD
test "$(git -C "$work" rev-parse HEAD)" = "$APORTS_COMMIT"
cd "$work/main/linux-lts"
# A builder container has no SCM date: the commit's date keeps the kernel's build timestamp fixed.
SOURCE_DATE_EPOCH=$(git -C "$work" log -1 --format=%ct)
export SOURCE_DATE_EPOCH

pkgver=$(sed -n 's/^pkgver=//p' APKBUILD)
pkgrel=$(sed -n 's/^pkgrel=//p' APKBUILD)
test "$pkgver-r$pkgrel" = "$BASE_VERSION" || { echo "aports $APORTS_COMMIT has linux-lts $pkgver-r$pkgrel, not $BASE_VERSION" >&2; exit 1; }

# Only the virt flavour, as the package linux-virt. FLAVOR picks it; the APKBUILD would also list
# virt.x86.config a second time for a custom flavour, which abuild's checksum check rejects, so
# that addition is dropped (the file is in the source list already).
sed -i '/^if \[ -n "\$FLAVOR" \]; then$/,/^fi$/d' APKBUILD
if grep -q '^if \[ -n "\$FLAVOR" \]; then$' APKBUILD; then echo 'APKBUILD: the flavour block did not go away' >&2; exit 1; fi
export FLAVOR=virt REPODEST=/build/packages ABUILD_USERDIR=/root/.abuild
abuild-keygen -a -i -n -q
# Sources first, against the unmodified APKBUILD: kernel.org tarball, stable patch, Alpine's patches and configs.
abuild -F fetch verify

# Alpine's config plus the fragment: the APKBUILD's config step appends it right after copying
# Alpine's config into the build tree, before olddefconfig adds what the new options depend on.
# The sources and their checksums stay Alpine's.
printf '\n# damn.academy lab kernel fragment\n%s\n' "$FRAGMENT" > lab-fragment.config
sed -i '/^[[:space:]]*cp "$srcdir"\/$_config "$_builddir"\/.config$/a cat "$startdir"/lab-fragment.config >> "$_builddir"/.config' APKBUILD
grep -q 'lab-fragment.config >> ' APKBUILD

# The modules signing key of this build (Alpine's config names the builder's key path).
openssl req -new -nodes -utf8 -sha256 -days 36500 -batch -x509 -subj "/O=damn.academy/CN=lab kernel build key" \
  -newkey rsa:4096 -keyout /build/signing_key.pem -out /build/signing_key.pem 2>/dev/null
export KERNEL_SIGNING_KEY=/build/signing_key.pem

# i686 personality: anything that asks `uname -m` sees the 32-bit machine the package is for.
setarch i686 abuild -F -r

apk=$(find "$REPODEST" -name "linux-virt-$BASE_VERSION.apk" | head -1)
test -n "$apk"
cp "$apk" "$OUT/"
{
  echo "aports $APORTS_COMMIT"
  echo "config $CONFIG_NAME + $(printf '%s' "$FRAGMENT" | tr '\n' ' ')"
  echo "SOURCE_DATE_EPOCH $SOURCE_DATE_EPOCH"
  echo "uname $(setarch i686 uname -m) apk-arch $(apk --print-arch)"
  gcc --version | head -1
  echo "build packages:"
  apk info -v 2>/dev/null | sort
} > "$OUT/build-env.txt"
echo "built $(basename "$apk")"
