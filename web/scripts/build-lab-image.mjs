#!/usr/bin/env node
// Builds the trainer's own Linux image for v86 (design 00 §6.13) without
// Docker, chroot or a Linux host: Alpine Linux x86 (32-bit) assembled from the
// official binary packages.
//
//  1. Take APKINDEX.tar.gz of main and community pinned by the lock
//     (scripts/lab-image.lock.json) and verify their RSA signatures against
//     Alpine's public key (pinned by SHA-256; fetched from the aports repository).
//  2. Resolve the package lists of the profiles like apk does (dependencies,
//     shared-library providers, install_if), check that the result is the
//     locked set, download every .apk once into a cache and check it against
//     the lock's SHA-256 and the checksum the signed index records.
//  3. Unpack the data segments into one tree per profile, with the owners the
//     packages' own account scripts would create, write apk's database of
//     installed packages, and add the trainer's small overlay (inittab with an
//     autologin on ttyS0, first-boot script, OpenRC runlevels, sshd host key
//     type, a local package repository at /media/cdrom/apks like on the ISO).
//  4. Write the v86 9p index (`<profile>.fs.json`) and content-addressed files
//     (`files/<sha256>.bin` or `.bin.zst`) that the emulator fetches lazily, the
//     kernel `vmlinuz-virt` of linux-virt, and our initramfs (`initramfs-lab`,
//     BusyBox static + the virtio, 9p, network and disk modules) that mounts
//     the 9p root and switches to it. A profile can boot one of the lab's own
//     kernels instead (PROFILE_KERNELS, scripts/lab-kernels.lock.json): its
//     root gets that package and it has its own `vmlinuz-virt-<id>` and
//     `initramfs-lab-<id>`.
//  5. Write `manifest.json` with every downloaded artifact (URL, SHA-256,
//     licence) and every generated file.
//
// Everything lands in public/v86/lab/ (git-ignored); downloads are cached in
// .cache/lab-image/. Usage:
//   node scripts/build-lab-image.mjs [--mirror URL] [--offline]
//   node scripts/build-lab-image.mjs --update-lock [--release v3.24]
//   node scripts/build-lab-image.mjs --fetch-only DIR
//
// Reproducible input. Alpine's mirrors keep only the newest build of each
// package of a branch, so a build that read the live index got whatever was
// published that morning (on 2026-12-01 a new linux-virt broke every boot).
// The build therefore reads only what the lock pins: the two signed indexes
// and the SHA-256 of every package. Each file is taken from the local cache,
// else from the package store (the OCI repository the lock names, one blob
// per file, the blob digest being the file's SHA-256; pulled anonymously, or
// with LAB_STORE_AUTH=user:token), else from the Alpine mirror while it still
// has that build. LAB_STORE=none skips the store, LAB_STORE=<registry/repo>
// reads another one.
//   --update-lock  resolve against the live index of --release on the mirror,
//                  download, write a new lock and build with it; a deliberate,
//                  reviewed change (`npm run lock:lab-image`). Publish its files
//                  to the store with the workflow "lab image packages"
//                  (.github/workflows/lab-apks.yml) before the change is merged.
//   --extend-lock  keep the locked indexes and every locked package, and lock
//                  only the packages a new profile adds (from the locked index,
//                  downloaded from the mirror while it still has those builds);
//                  the other profiles' images stay byte for byte the same.
//   --fetch-only DIR  download and verify every locked file into DIR under its
//                  store name, build nothing (the workflow pushes DIR).
//
// The guest-side work apk would do after unpacking (package scripts and
// triggers: BusyBox applet links, CA bundle, man index) runs once on the
// first boot from the initramfs (/usr/libexec/dt/firstboot) and is part of the
// boot snapshot afterwards.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import {
  Index,
  LOCK_SCHEMA,
  extendLock,
  lockDiff,
  makeLock,
  parseStoreRef,
  storeFile,
  MODE,
  Tree,
  apkChecksum,
  apkFile,
  applyAccountScripts,
  cpioNewc,
  formatAccounts,
  gzipMembers,
  installedRecord,
  moduleOrder,
  parseAccounts,
  parseApkIndex,
  parsePkgInfo,
  parseTar,
  resolve,
  sha256,
  toFsJson,
  verifyIndexSignature,
} from './build-lab-image.lib.mjs';
import { addIac, loadIac } from './iac.mjs';
import { apkParts, loadKernelsLock } from './lab-kernel/kernels.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, '..');
const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : def;
};
const LOCK_PATH = join(here, 'lab-image.lock.json');
const UPDATE = argv.includes('--update-lock');
const EXTEND = !UPDATE && argv.includes('--extend-lock');
const FETCH_ONLY = arg('--fetch-only', null);
const LOCK = UPDATE ? null : JSON.parse(readFileSync(LOCK_PATH, 'utf8'));
if (LOCK && LOCK.schema !== LOCK_SCHEMA) throw new Error(`${LOCK_PATH}: unknown schema ${LOCK.schema}`);
if (LOCK && argv.includes('--release') && arg('--release') !== LOCK.release)
  throw new Error(`the lock pins ${LOCK.release}; to move to ${arg('--release')}, run with --update-lock`);
const RELEASE = LOCK?.release ?? arg('--release', 'v3.24');
const MIRROR = arg('--mirror', 'https://dl-cdn.alpinelinux.org/alpine').replace(/\/$/, '');
const OFFLINE = argv.includes('--offline');
const ARCH = 'x86';
if (LOCK && LOCK.arch !== ARCH) throw new Error(`the lock is for ${LOCK.arch}, the image for ${ARCH}`);
const REPOS = ['main', 'community'];
/** Where the locked files are kept (OCI repository), see the header. */
const STORE_REF = process.env.LAB_STORE ?? LOCK?.store ?? 'ghcr.io/damn-academy/lab-apks';
const CACHE = join(webRoot, '.cache', 'lab-image', RELEASE);
const OUT = join(webRoot, 'public', 'v86', 'lab');
const FILES = join(OUT, 'files');
/** OpenTofu and the lab provider for profiles with `iac` (set in main). */
let IAC = null;
/** Fixed timestamps keep the output reproducible: the index's newest build date is used. */
let MTIME = 0;

// Alpine's signing key for x86 (published on alpinelinux.org/keys, same as in alpine-keys). Pinned: a different key is never trusted.
const KEYS = [
  {
    name: 'alpine-devel@lists.alpinelinux.org-61666e3f.rsa.pub',
    url: 'https://alpinelinux.org/keys/alpine-devel@lists.alpinelinux.org-61666e3f.rsa.pub',
    sha256: '128d34d4aec39b0daedea8163cd8dc24dff36fd3d848630ab97eeb1d3084bbb3',
    license: 'Public key (alpine-keys, MIT)',
  },
];

// ── profiles ──────────────────────────────────────────────────────────────

/** What every lab machine has: the administrator's toolbox before containers. */
const NODE_WORLD = [
  'alpine-base', 'linux-virt', 'mkinitfs', 'openrc',
  'bash', 'bash-completion', 'coreutils', 'util-linux', 'util-linux-misc', 'findutils', 'grep', 'sed', 'gawk', 'diffutils', 'procps-ng', 'psmisc', 'shadow', 'sudo', 'less', 'nano', 'vim', 'file', 'tar', 'gzip', 'xz', 'tzdata',
  'sfdisk', 'lsblk', 'blkid', 'parted', 'gptfdisk', 'sgdisk', 'lvm2', 'e2fsprogs', 'e2fsprogs-extra', 'dosfstools', 'mdadm', 'syslinux', 'grub', 'grub-bios',
  'openssh', 'openssh-server', 'openssh-keygen', 'nginx', 'curl', 'wget', 'ca-certificates', 'openssl',
  'iproute2', 'bridge-utils', 'iptables', 'ip6tables', 'nftables', 'dnsmasq', 'tcpdump', 'bind-tools', 'iputils', 'ethtool', 'socat', 'netcat-openbsd', 'iperf3', 'lsof', 'strace', 'rsync',
  'git', 'git-daemon', 'jq',
  'man-pages', 'mandoc', 'mandoc-apropos', 'docs',
];

/**
 * The installer media: a live system with what `setup-alpine` and a manual
 * install need, while the packages for the new system come from the local
 * repository (/media/cdrom/apks), as on the official ISO.
 */
const INSTALLER_WORLD = [
  'alpine-base', 'linux-virt', 'mkinitfs', 'openrc', 'bash', 'less', 'nano',
  'sfdisk', 'lsblk', 'blkid', 'parted', 'gptfdisk', 'lvm2', 'e2fsprogs', 'dosfstools', 'util-linux-misc', 'syslinux', 'grub-bios',
  'openssh', 'curl', 'iproute2', 'man-pages', 'mandoc',
];

/**
 * The editors' machine (courses Vim/Neovim and GNU Emacs): lab-node's toolbox
 * plus the editors and what their lessons lean on. `EDITORS_OPTIONAL` are
 * taken when the release has them for x86 and reported otherwise.
 */
const EDITORS_WORLD = [...NODE_WORLD, 'neovim', 'neovim-doc', 'vim-tutor', 'xxd', 'emacs-nox', 'tmux', 'ripgrep', 'make'];
const EDITORS_OPTIONAL = ['universal-ctags', 'shellcheck', 'yq-go'];

/** The editors' agents and training files (scripts/lab-editors), installed by the editors profile. */
const EDITORS_DIR = join(here, 'lab-editors');
function editorsOverlay(put) {
  const src = (name) => readFileSync(join(EDITORS_DIR, name));
  put('usr/share/vim/vimfiles/plugin/dt.vim', src('dt.vim'));
  put('usr/share/nvim/site/plugin/dt.lua', src('dt.lua'));
  put('usr/share/emacs/site-lisp/dt-agent.el', src('dt-agent.el'));
  put('usr/share/emacs/site-lisp/site-start.el', src('site-start.el'));
  for (const f of readdirSync(join(EDITORS_DIR, 'train')).sort()) put(`srv/train/${f}`, src(`train/${f}`));
  // Neovim's terminal front end and Emacs open the tty again; without CLOCAL that open waits for
  // a modem carrier the emulated serial port never raises. xterm.js is an xterm with 256 colours.
  put('etc/profile.d/editors.sh', 'export EDITOR=vim VISUAL=vim TERM=xterm-256color\nstty clocal 2>/dev/null\n');
}

/**
 * The containers machine (course Kubernetes Deep Dive, module 1): lab-node's
 * toolbox plus what building containers by hand needs: capsh and getpcaps,
 * conntrack, the OCI runtime runc, tini, and BusyBox's httpd for the image
 * layers. See scripts/lab-deep/README.md.
 */
const DEEP_WORLD = [...NODE_WORLD, 'libcap-utils', 'conntrack-tools', 'runc', 'tini', 'busybox-extras'];

/** The guest side of lab-deep (scripts/lab-deep): boot service, helpers, homework scenes, image layers. */
const DEEP_DIR = join(here, 'lab-deep');
/** Packages whose files make the base image layer /lab/img/base (BusyBox on musl). */
const DEEP_BASE_PACKAGES = ['musl', 'busybox', 'busybox-extras'];
function deepOverlay(put, { tree, units, store }) {
  const src = (name) => readFileSync(join(DEEP_DIR, name));
  put('etc/init.d/lab-deep', src('lab-deep.initd'), 0o755);
  put('usr/libexec/dt/lab-deep-setup', src('setup.sh'), 0o755);
  for (const cmd of ['lab-net', 'lab-break', 'forker-start', 'alloc', 'burner']) put(`usr/local/bin/${cmd}`, src(cmd), 0o755);
  for (const f of readdirSync(join(DEEP_DIR, 'break')).sort()) put(`usr/libexec/dt/break/${f}`, src(`break/${f}`), 0o755);
  // The image layers: a BusyBox root made of the packages' own files (applet
  // links are added on the first boot by lab-deep-setup), then the files of each layer.
  const base = 'lab/img/base';
  for (const name of DEEP_BASE_PACKAGES) {
    const u = units.get(name);
    if (!u) throw new Error(`lab-deep: package ${name} is not in the profile`);
    for (const e of u.data) {
      if (!e.name || e.name.startsWith('.')) continue;
      const o = { mode: e.mode, uid: 0, gid: 0, mtime: e.mtime || MTIME };
      if (e.type === 'd') tree.dir(`${base}/${e.name}`, o);
      else if (e.type === 'l') tree.symlink(`${base}/${e.name}`, e.link, o);
      else if (e.type === 'f') tree.file(`${base}/${e.name}`, store(e.data).sha, e.data.length, o);
    }
  }
  for (const d of ['bin', 'sbin', 'usr/bin', 'usr/sbin', 'dev', 'proc', 'sys', 'tmp', 'root', 'run', 'var', 'mnt', 'etc']) tree.dir(`${base}/${d}`);
  tree.dir(`${base}/tmp`, { mode: 0o1777 });
  tree.dir(`${base}/root`, { mode: 0o700 });
  const layer = (dir, rel = '') => {
    for (const f of readdirSync(join(DEEP_DIR, 'img', dir, rel)).sort()) {
      const path = rel ? `${rel}/${f}` : f;
      if (statSync(join(DEEP_DIR, 'img', dir, path)).isDirectory()) layer(dir, path);
      else put(`lab/img/${dir}/${path}`, src(`img/${dir}/${path}`), /^(app\/|bin\/)/.test(path) ? 0o755 : 0o644);
    }
  };
  layer('base');
  layer('app');
  tree.dir('lab/bundle');
}

/**
 * The Kubernetes node (course Kubernetes Deep Dive, module 2): lab-node's
 * toolbox plus containerd with crun, the kubelet, crictl, the CNI plugins,
 * etcd and kube-apiserver, catatonit for the pause image and static BusyBox
 * for the busybox image. See scripts/lab-kube/README.md.
 */
const KUBE_WORLD = [
  ...NODE_WORLD,
  'containerd', 'containerd-ctr', 'crun', 'kubelet', 'kubectl', 'kube-apiserver', 'etcd', 'cri-tools', 'cni-plugins', 'catatonit', 'busybox-static',
];

/** The guest side of lab-kube (scripts/lab-kube): boot service, configuration, image builder, lab commands. */
const KUBE_DIR = join(here, 'lab-kube');
function kubeOverlay(put) {
  const src = (name) => readFileSync(join(KUBE_DIR, name));
  put('etc/init.d/lab-kube', src('lab-kube.initd'), 0o755);
  put('etc/init.d/lab-kube-api', src('lab-kube-api.initd'), 0o755);
  put('usr/libexec/dt/lab-kube-setup', src('setup.sh'), 0o755);
  for (const f of ['containerd.toml', '10-lab.conflist', '99-loopback.conf', 'crictl.yaml', 'kubelet.yaml']) put(`usr/libexec/dt/lab-kube/${f}`, src(f));
  for (const f of ['images', 'kubelet-start']) put(`usr/libexec/dt/lab-kube/${f}`, src(f), 0o755);
  put('usr/libexec/dt/lab-kube/noshell-server', src('noshell/server.i386'), 0o755);
  for (const cmd of ['lab-api', 'lab-pods', 'lab-break']) put(`usr/local/bin/${cmd}`, src(cmd), 0o755);
}

/**
 * The assembly machine (course «Архитектура компьютера», modules 13 and 26,
 * plan §9.8): lab-node's toolbox (strace and file included) plus NASM, GCC
 * with binutils and the musl headers it links against, GDB and xxd, so a
 * lesson assembles, links, disassembles and steps through x86 programs.
 */
const ASM_WORLD = [...NODE_WORLD, 'nasm', 'gcc', 'binutils', 'musl-dev', 'gdb', 'xxd'];

/**
 * Profiles that boot one of the lab's own kernels instead of Alpine's
 * linux-virt: profile → kernel id in scripts/lab-kernels.lock.json (built and
 * published by the workflow "lab kernel", scripts/lab-kernel/). The profile's
 * root gets that kernel's package (modules included) in place of linux-virt,
 * and the manifest names its own `vmlinuz-virt-<id>` and `initramfs-lab-<id>`;
 * other profiles, their files and boot snapshots stay as they are. A test
 * build can add pairs with LAB_PROFILE_KERNELS="lab-node=cfs-bandwidth,…".
 *
 *   cfs-bandwidth  CONFIG_CFS_BANDWIDTH=y: cgroup v2 cpu.max, and cpu.stat
 *                  counts nr_throttled / throttled_usec (course `deep`)
 */
const PROFILE_KERNELS = {
  'lab-deep': 'cfs-bandwidth',
  // Not lab-kube and lab-kube-api: on that kernel kube-apiserver needed
  // sixteen minutes to start instead of two and a half, and its TLS handshakes
  // timed out. Their kubelet passes no cpu.max to crun (cpuCFSQuota: false).
};
for (const pair of (process.env.LAB_PROFILE_KERNELS ?? '').split(',').filter(Boolean)) {
  const [p, id] = pair.split('=');
  if (id) PROFILE_KERNELS[p] = id;
  else delete PROFILE_KERNELS[p];
}

/** Packages never installed on the 9p root (firmware blobs are useless in v86). */
const EXCLUDE = ['linux-firmware', 'linux-firmware-any'];

/** Kernel modules loaded by our initramfs before switching to the 9p root. */
const INITRAMFS_MODULES = ['9pnet_virtio', '9p', 'virtio_net', 'sd_mod', 'ata_generic'];

const PROFILES = {
  // iac: OpenTofu (official release) and the provider `lab` in a filesystem mirror, see iac.mjs.
  'lab-node': { world: NODE_WORLD, hostname: 'lab', motd: '', sshd: true, iac: true },
  'lab-installer': { world: INSTALLER_WORLD, hostname: 'localhost', motd: null /* Alpine's own */, sshd: false },
  // repo: false — its packages stay out of the local repository at /media/cdrom/apks of the
  // other profiles, so adding this profile leaves their images (and boot snapshots) unchanged.
  'lab-editors': { world: EDITORS_WORLD, optional: EDITORS_OPTIONAL, hostname: 'editors', motd: '', sshd: false, repo: false, overlay: editorsOverlay },
  // services: OpenRC services added to a runlevel; cmdline: kernel parameters added for this
  // profile only (PSI is built in but off by default in linux-virt: CONFIG_PSI_DEFAULT_DISABLED).
  'lab-deep': { world: DEEP_WORLD, hostname: 'lab', motd: '', sshd: false, repo: false, overlay: deepOverlay, services: { default: ['lab-deep'] }, cmdline: 'psi=1' },
  'lab-kube': { world: KUBE_WORLD, hostname: 'node-1', motd: '', sshd: false, repo: false, overlay: kubeOverlay, services: { default: ['lab-kube'] } },
  // The same node with etcd and kube-apiserver started at boot: its boot snapshot holds a ready API server.
  'lab-kube-api': { world: KUBE_WORLD, hostname: 'node-1', motd: '', sshd: false, repo: false, overlay: kubeOverlay, services: { default: ['lab-kube', 'lab-kube-api'] } },
  // The assembly machine of the course arch: repo: false keeps its packages out of the other profiles' images.
  'lab-asm': { world: ASM_WORLD, hostname: 'asm', motd: '', sshd: false, repo: false },
};

// ── downloads ─────────────────────────────────────────────────────────────

const downloaded = [];

async function fetchCached(url, file, check) {
  const path = join(CACHE, file);
  if (existsSync(path)) {
    const buf = readFileSync(path);
    if (!check || check(buf)) return buf;
    console.warn(`lab-image: ${file} in the cache does not verify, downloading again`);
  }
  if (OFFLINE) throw new Error(`${file} is not cached and --offline is set`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (check && !check(buf)) throw new Error(`${url}: verification failed`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buf);
  return buf;
}

// ── the package store (OCI registry, anonymous pull) ──────────────────────

const store_ = STORE_REF === 'none' ? null : parseStoreRef(STORE_REF);
let storeToken = ''; // a bearer token once the registry asked for one
let storeWarned = false;

/** A bearer token from the realm a registry names in its 401 answer (OCI distribution / Docker token auth). */
async function storeAuth(challenge) {
  const params = Object.fromEntries([...challenge.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  if (!/^Bearer /i.test(challenge) || !params.realm) return null;
  const url = new URL(params.realm);
  if (params.service) url.searchParams.set('service', params.service);
  url.searchParams.set('scope', params.scope ?? `repository:${store_.repository}:pull`);
  const auth = process.env.LAB_STORE_AUTH;
  const res = await fetch(url, { headers: auth ? { authorization: `Basic ${Buffer.from(auth).toString('base64')}` } : {} }).catch(() => null);
  if (!res?.ok) return null;
  const body = await res.json();
  return body.token ?? body.access_token ?? null;
}

// Why the last store read gave no blob: 'missing' when the registry answered
// 404, otherwise the transport or HTTP error that remained after the retries.
let storeLastMiss = '';

const STORE_TRIES = Number(process.env.LAB_STORE_TRIES ?? 5);
const transient = (status) => typeof status !== 'number' || status === 408 || status === 429 || status >= 500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * A blob of the store by its SHA-256, or null when the store does not have it
 * (or cannot be read). A runner on a shared network sees resets and 5xx from
 * the registry now and then; such errors are retried with a growing pause, so
 * a hiccup does not send a pinned file to the Alpine mirror, which keeps only
 * the newest build and has nothing for an older lock.
 */
async function storeBlob(sum) {
  if (!store_ || OFFLINE) return null;
  const url = `${store_.base}/v2/${store_.repository}/blobs/sha256:${sum}`;
  let authed = false;
  let why = '';
  for (let attempt = 0; attempt < STORE_TRIES; attempt++) {
    if (attempt) await sleep(Math.min(1000 * 2 ** (attempt - 1), 8000));
    let status;
    try {
      // The registry redirects to its blob storage; fetch drops the Authorization header on that cross-origin hop.
      const res = await fetch(url, { headers: storeToken ? { authorization: `Bearer ${storeToken}` } : {} });
      status = res.status;
      if (res.ok) return Buffer.from(await res.arrayBuffer()); // a body cut short throws and is retried
      const challenge = res.status === 401 ? res.headers.get('www-authenticate') : null;
      if (challenge && !authed) {
        // No token yet, or a short-lived one expired: ask the realm once.
        authed = true;
        storeToken = await storeAuth(challenge);
        if (!storeToken) return storeMiss('no pull token');
        attempt--; // asking for a token is not a failed try
        continue;
      }
      await res.body?.cancel().catch(() => {});
      why = `HTTP ${res.status}`;
      if (res.status === 404) return storeMiss(why, 'missing');
    } catch (e) {
      why = `${e.message}${e.cause?.code ? ` (${e.cause.code})` : ''}`;
    }
    if (!transient(status)) break;
    console.warn(`lab-image: the package store answered ${why} for sha256:${sum.slice(0, 12)}, try ${attempt + 1} of ${STORE_TRIES}`);
  }
  return storeMiss(why);
}

function storeMiss(why, kind = why) {
  if (!storeWarned) console.warn(`lab-image: the package store ${STORE_REF} does not serve the locked files (${why}); trying the Alpine mirror`);
  storeWarned = true;
  storeLastMiss = kind;
  return null;
}

/** How the store failed, for an error message: not there, or not readable. */
const storeMissText = () =>
  storeLastMiss === 'missing' ? `not in the package store ${STORE_REF}` : `could not be read from the package store ${STORE_REF} (${storeLastMiss || 'store disabled'})`;

/**
 * A locked file: the cache, else the store, else the mirror; always checked
 * against the lock's SHA-256 (and `check`, e.g. the signed index's checksum).
 */
async function fetchLocked(file, sum, mirrorUrl, check = () => true) {
  const ok = (b) => sha256(b) === sum && check(b);
  const path = join(CACHE, file);
  if (existsSync(path)) {
    const buf = readFileSync(path);
    if (ok(buf)) return { buf, from: 'cache' };
  }
  if (OFFLINE) throw new Error(`${file} is not cached and --offline is set`);
  let buf = await storeBlob(sum);
  let from = 'store';
  if (buf && !ok(buf)) throw new Error(`${file}: the store's blob sha256:${sum} does not verify`);
  if (!buf) {
    const res = await fetch(mirrorUrl);
    if (res.ok) buf = Buffer.from(await res.arrayBuffer());
    from = 'mirror';
    if (!buf || !ok(buf))
      throw new Error(
        `${file} (sha256 ${sum}) ${storeMissText()}, and the mirror does not have it` +
          (buf ? ' (the mirror has another build)' : ` (${mirrorUrl}: HTTP ${res.status})`) +
          (storeLastMiss === 'missing'
            ? '. Publish the lock with the workflow "lab image packages".'
            : '. The store is unreachable: run the build again, or make the store readable (LAB_STORE_AUTH).'),
      );
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buf);
  return { buf, from };
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

// ── content store ─────────────────────────────────────────────────────────

const stored = new Map(); // sha256 → file name in files/

/** Store content once by SHA-256; compressible files are kept as zstd (v86 decompresses them). */
function store(buf) {
  const sum = sha256(buf);
  const known = stored.get(sum);
  if (known) return { sha: known, sum };
  // A previous build already wrote this content: skip compressing it again (large binaries).
  for (const name of [`${sum}.bin.zst`, `${sum}.bin`])
    if (existsSync(join(FILES, name))) {
      stored.set(sum, name);
      return { sha: name, sum };
    }
  let name = `${sum}.bin`;
  let data = buf;
  if (buf.length >= 512) {
    const z = zlib.zstdCompressSync(buf, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } });
    if (z.length < buf.length * 0.85) {
      name = `${sum}.bin.zst`;
      data = z;
    }
  }
  const path = join(FILES, name);
  if (!existsSync(path)) writeFileSync(path, data);
  stored.set(sum, name);
  return { sha: name, sum };
}

const text = (s) => Buffer.from(s, 'utf8');

// ── packages ──────────────────────────────────────────────────────────────

/** Parsed package: index record + control files + data entries. */
function unpack(p, buf) {
  const members = gzipMembers(buf);
  const control = parseTar(members[1].data);
  const data = members.length > 2 ? parseTar(members[2].data) : [];
  const info = parsePkgInfo(control.find((e) => e.name === '.PKGINFO')?.data.toString() ?? '');
  const scripts = {};
  for (const e of control) {
    const m = e.name.match(/^\.(pre-install|post-install|trigger)$/);
    if (m) scripts[m[1]] = e.data.toString();
  }
  return { p, info, scripts, data, triggers: (info.triggers?.[0] ?? '').split(/\s+/).filter(Boolean) };
}

function buildTree(profile, pkgs, repoPkgs, apkBytes) {
  const conf = PROFILES[profile];
  const tree = new Tree(MTIME);
  // Accounts: alpine-baselayout-data's passwd/group, then every package's account scripts in order.
  const base = pkgs.find((u) => u.p.name === 'alpine-baselayout-data');
  const read = (u, path) => u.data.find((e) => e.name === path)?.data.toString() ?? '';
  const db = parseAccounts(read(base, 'etc/passwd'), read(base, 'etc/group'));
  for (const u of pkgs) for (const ph of ['pre-install', 'post-install']) if (u.scripts[ph]) applyAccountScripts(u.scripts[ph], db);
  const uidOf = (e) => db.users.get(e.uname)?.uid ?? e.uid;
  const gidOf = (e) => db.groups.get(e.gname)?.gid ?? e.gid;

  let installed = '';
  const hardlinks = [];
  for (const u of pkgs) {
    const owned = [];
    for (const e of u.data) {
      if (!e.name || e.name.startsWith('.')) continue;
      const o = { mode: e.mode, uid: uidOf(e), gid: gidOf(e), mtime: e.mtime || MTIME };
      if (e.type === 'd') tree.dir(e.name, o);
      else if (e.type === 'l') tree.symlink(e.name, e.link, o);
      else if (e.type === 'h') hardlinks.push([e.name, e.link, o]);
      else if (e.type === 'f') {
        const { sha } = store(e.data);
        tree.file(e.name, sha, e.data.length, o);
      } else continue; // device nodes: devtmpfs provides them
      owned.push({ ...e, uid: o.uid, gid: o.gid });
    }
    installed += installedRecord(u.p, owned);
  }
  for (const [name, target, o] of hardlinks) {
    const t = tree.get(target);
    if (t?.type === 'f') tree.file(name, t.sha, t.size, { ...o, mode: t.mode });
  }

  // ── overlay ──
  const put = (path, content, mode = 0o644) => {
    const buf = typeof content === 'string' ? text(content) : content;
    const { sha } = store(buf);
    tree.file(path, sha, buf.length, { mode });
  };
  const link = (path, target) => tree.symlink(path, target);

  // Root and the learner account use bash; the learner's password is set on first boot.
  db.users.get('root').shell = '/bin/bash';
  if (!db.users.has('learner')) {
    db.groups.set('learner', { gid: 1000, members: [] });
    db.users.set('learner', { uid: 1000, gid: 1000, gecos: 'Learner', home: '/home/learner', shell: '/bin/bash' });
    for (const g of ['wheel']) db.groups.get(g)?.members.push('learner');
    tree.dir('home/learner', { uid: 1000, gid: 1000, mode: 0o755 });
  }
  const { passwd, group } = formatAccounts(db);
  put('etc/passwd', passwd);
  put('etc/group', group);
  const shadowBase = read(base, 'etc/shadow');
  const known = new Set(shadowBase.split('\n').map((l) => l.split(':')[0]));
  const shadow = shadowBase.replace(/^root:[^:]*:/m, 'root::') + [...db.users.keys()].filter((n) => !known.has(n)).map((n) => `${n}:!::0:::::\n`).join('');
  put('etc/shadow', shadow, 0o640);
  tree.get('etc/shadow').gid = db.groups.get('shadow')?.gid ?? 42;

  put('etc/hostname', `${conf.hostname}\n`);
  put('etc/hosts', `127.0.0.1\t${conf.hostname} localhost localhost.localdomain\n::1\t\tlocalhost localhost.localdomain\n`);
  put('etc/network/interfaces', 'auto lo\niface lo inet loopback\n');
  if (conf.motd !== null) put('etc/motd', conf.motd);
  put(
    'etc/inittab',
    [
      '# /etc/inittab of the trainer\'s lab image (BusyBox init + OpenRC, like Alpine).',
      '::sysinit:/sbin/openrc sysinit',
      '::sysinit:/sbin/openrc boot',
      '::wait:/sbin/openrc default',
      '',
      '# The learner\'s console is the first serial port, logged in as root.',
      'ttyS0::respawn:/sbin/getty -n -l /usr/libexec/dt/autologin 115200 ttyS0 vt100',
      '',
      '::ctrlaltdel:/sbin/reboot',
      '::shutdown:/sbin/openrc shutdown',
      '',
    ].join('\n'),
  );
  put('usr/libexec/dt/autologin', '#!/bin/sh\nexec /bin/login -f root\n', 0o755);
  put('etc/securetty', 'console\ntty1\nttyS0\nttyS1\n');
  // sshd: only an Ed25519 host key (RSA key generation takes long in emulation).
  put('etc/conf.d/sshd', '# Host key types generated on the first start of sshd.\nkey_types_to_generate="ed25519"\n');
  put('etc/ssh/sshd_config.d/10-lab.conf', '# Lab machines: root may log in with a key, users with a password or a key.\nPermitRootLogin prohibit-password\nUseDNS no\n');
  put('etc/sudoers.d/wheel', '%wheel ALL=(ALL:ALL) ALL\n', 0o440);
  put('etc/profile.d/lab.sh', 'export PAGER=less\nexport EDITOR=nano\n');
  conf.overlay?.(put, { tree, units: new Map(pkgs.map((u) => [u.p.name, u])), store });

  // OpenRC runlevels: what a freshly installed Alpine enables, minus hardware-only services.
  const runlevels = {
    sysinit: ['devfs', 'dmesg', 'hwdrivers'],
    boot: ['bootmisc', 'hostname', 'modules', 'sysctl', 'networking', 'urandom', 'seedrng'],
    default: [...(conf.sshd ? ['sshd'] : []), ...(conf.services?.default ?? [])],
    shutdown: ['killprocs', 'mount-ro', 'savecache'],
  };
  for (const [level, services] of Object.entries(runlevels)) {
    tree.dir(`etc/runlevels/${level}`);
    for (const s of services) if (tree.has(`etc/init.d/${s}`)) link(`etc/runlevels/${level}/${s}`, `/etc/init.d/${s}`);
  }

  // apk: database of what is installed, the world, the local repository.
  put('lib/apk/db/installed', installed);
  put('lib/apk/db/triggers', '');
  put('lib/apk/db/lock', '', 0o600);
  put('etc/apk/world', [...conf.world].sort().join('\n') + '\n');
  put('etc/apk/arch', `${ARCH}\n`);
  put('etc/apk/repositories', REPOS.map((r) => `/media/cdrom/apks/${r}`).join('\n') + '\n');
  for (const r of REPOS) {
    const idx = store(readFileSync(join(CACHE, r, 'APKINDEX.tar.gz')));
    tree.file(`media/cdrom/apks/${r}/${ARCH}/APKINDEX.tar.gz`, idx.sha, statSync(join(CACHE, r, 'APKINDEX.tar.gz')).size);
  }
  for (const p of repoPkgs) {
    const buf = apkBytes.get(p.name);
    const { sha } = store(buf);
    tree.file(`media/cdrom/apks/${p.repo}/${ARCH}/${apkFile(p)}`, sha, buf.length);
  }
  put('media/cdrom/.alpine-release', `alpine-virt ${RELEASE.slice(1)} ${ARCH} (dt-lab)\n`);

  // First boot: what apk would run after unpacking, in install order.
  const order = [];
  for (const u of pkgs) {
    for (const ph of ['pre-install', 'post-install']) if (u.scripts[ph]) put(`usr/libexec/dt/apk-scripts/${u.p.name}.${ph}`, u.scripts[ph], 0o755);
    if (u.scripts['pre-install'] || u.scripts['post-install']) order.push(`${u.p.name} ${u.p.version}`);
  }
  const triggers = [];
  for (const u of pkgs) {
    // mkinitfs, grub and syslinux prepare booting from a disk; the 9p root boots our initramfs instead.
    if (!u.scripts.trigger || DISK_BOOT_TRIGGERS.includes(u.p.name)) continue;
    put(`usr/libexec/dt/apk-scripts/${u.p.name}.trigger`, u.scripts.trigger, 0o755);
    triggers.push(`${u.p.name} ${u.triggers.join(' ')}`);
  }
  put('usr/libexec/dt/apk-scripts/order', order.join('\n') + '\n');
  put('usr/libexec/dt/apk-scripts/triggers', triggers.join('\n') + '\n');
  put('usr/libexec/dt/firstboot', FIRSTBOOT, 0o755);
  if (conf.iac)
    addIac(IAC, {
      put,
      file: (path, content, mode, uid, gid) => {
        const buf = typeof content === 'string' ? text(content) : content;
        tree.file(path, store(buf).sha, buf.length, { mode, uid, gid });
      },
    });
  put('etc/dt/image', JSON.stringify({ profile, release: RELEASE, arch: ARCH, packages: pkgs.length, ...(conf.iac ? { tofu: IAC.tofu.version, providers: IAC.providers.map((x) => `${x.name} ${x.version}`) } : {}) }) + '\n');
  return tree;
}

/** Triggers that only make sense on an installed system booting from its own disk. */
const DISK_BOOT_TRIGGERS = ['mkinitfs', 'grub', 'syslinux'];

const FIRSTBOOT = `#!/bin/busybox sh
# First boot of a dt-lab image, run once by the initramfs, chrooted into the
# root file system: what apk does after unpacking packages on a real
# install (package scripts in install order, then triggers).
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
log=/var/log/dt-firstboot.log
/bin/busybox --install -s
s=/usr/libexec/dt/apk-scripts
# apk runs package scripts from the root directory.
cd / || exit 1
{
  while read -r pkg ver; do
    for ph in pre-install post-install; do
      [ -f "$s/$pkg.$ph" ] || continue
      echo "== $pkg.$ph"
      /bin/sh "$s/$pkg.$ph" "$ver"
    done
  done < "$s/order"
  while read -r pkg globs; do
    dirs=
    for g in $globs; do for d in $g; do [ -d "$d" ] && dirs="$dirs $d"; done; done
    [ -n "$dirs" ] || continue
    echo "== $pkg.trigger$dirs"
    /bin/sh "$s/$pkg.trigger" $dirs
  done < "$s/triggers"
  echo 'learner:learner' | chpasswd
  [ -s /etc/machine-id ] || cat /proc/sys/kernel/random/uuid | tr -d - > /etc/machine-id
} > "$log" 2>&1
touch /etc/dt/firstboot.done
`;

const INIT = (modules) => `#!/bin/busybox sh
# Initramfs of the dt-lab image: load virtio, 9p, network and disk drivers,
# mount the root file system the emulator shares over 9p, run the first-boot
# script once, switch to the real init.
/bin/busybox mkdir -p /proc /sys /dev /newroot
/bin/busybox --install -s /bin
mount -t proc proc /proc
mount -t sysfs sysfs /sys
mount -t devtmpfs devtmpfs /dev
for m in ${modules.join(' ')}; do insmod /lib/modules/$m || echo "dt-init: cannot load $m"; done
if ! mount -t 9p -o trans=virtio,version=9p2000.L,cache=loose,rw host9p /newroot; then
  echo "dt-init: the root file system (9p) did not mount"; exec sh
fi
if [ ! -e /newroot/etc/dt/firstboot.done ]; then
  echo "dt-init: first boot, finishing the package installation"
  mount --bind /dev /newroot/dev; mount --bind /proc /newroot/proc; mount --bind /sys /newroot/sys
  chroot /newroot /usr/libexec/dt/firstboot
  umount -l /newroot/sys; umount -l /newroot/proc; umount -l /newroot/dev
fi
mount --move /dev /newroot/dev
mount --move /proc /newroot/proc
mount --move /sys /newroot/sys
exec switch_root /newroot /sbin/init
`;

function buildInitramfs(kernel, bb) {
  const depText = kernel.data.find((e) => e.name.endsWith('/modules.dep')).data.toString();
  const modDir = kernel.data.find((e) => e.name.endsWith('/modules.dep')).name.replace(/\/modules\.dep$/, '');
  const order = moduleOrder(depText, INITRAMFS_MODULES);
  const entries = [
    { name: 'bin', mode: MODE.dir | 0o755 },
    { name: 'lib', mode: MODE.dir | 0o755 },
    { name: 'lib/modules', mode: MODE.dir | 0o755 },
    { name: 'bin/busybox', mode: MODE.file | 0o755, data: bb.data.find((e) => e.name === 'bin/busybox.static').data },
    { name: 'init', mode: MODE.file | 0o755, data: text(INIT(order.map((m) => m.split('/').pop().replace(/\.gz$/, '')))) },
  ];
  for (const m of order) {
    const e = kernel.data.find((x) => x.name === `${modDir}/${m}`);
    if (!e) throw new Error(`module ${m} missing from linux-virt`);
    entries.push({ name: `lib/modules/${m.split('/').pop().replace(/\.gz$/, '')}`, mode: MODE.file | 0o644, data: m.endsWith('.gz') ? zlib.gunzipSync(e.data) : e.data });
  }
  return { cpio: zlib.gzipSync(cpioNewc(entries, MTIME), { level: 9 }), modules: order };
}

// ── the lab's own kernels (PROFILE_KERNELS) ───────────────────────────────

/**
 * The package of one of our kernels, as a unit that replaces linux-virt in a
 * profile: from the cache, else from the package store by the SHA-256 the
 * kernel lock pins. It must be a rebuild of exactly the linux-virt that the
 * image lock pins, so the root's modules match and `uname -r` is Alpine's.
 */
async function loadKernel(id, stock) {
  const lock = loadKernelsLock();
  const k = lock.kernels[id];
  if (!k) throw new Error(`no kernel ${id} in scripts/lab-kernels.lock.json`);
  const base = `${k.recipe.base.name}-${k.recipe.base.version}`;
  if (base !== `${stock.p.name}-${stock.p.version}`)
    throw new Error(`kernel ${id} is built from ${base}, the image locks ${stock.p.name}-${stock.p.version}: update its recipe and run the workflow "lab kernel"`);
  if (!k.package) throw new Error(`kernel ${id} is not published yet: run the workflow "lab kernel" and copy its package entry into scripts/lab-kernels.lock.json`);
  const { sha256: sum, file } = k.package;
  const name = `kernel/${id}/${file}`;
  const path = join(CACHE, name);
  let buf = existsSync(path) ? readFileSync(path) : null;
  if (!buf || sha256(buf) !== sum) {
    if (OFFLINE) throw new Error(`${name} is not cached and --offline is set`);
    buf = await storeBlob(sum);
    if (!buf) throw new Error(`kernel ${id} (sha256 ${sum}) ${storeMissText()}`);
    if (sha256(buf) !== sum) throw new Error(`kernel ${id}: the store's blob sha256:${sum} does not verify`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, buf);
  }
  const { checksum } = apkParts(buf);
  const u = unpack({ ...stock.p, checksum, size: buf.length }, buf);
  if (`${u.info.pkgname?.[0]}-${u.info.pkgver?.[0]}` !== base) throw new Error(`kernel ${id}: the package is ${u.info.pkgname}-${u.info.pkgver}, not ${base}`);
  downloaded.push({ file: name, url: `${lock.store}@sha256:${sum}`, sha256: sum, size: buf.length, license: stock.p.license, origin: `lab kernel ${id}: ${base} + ${k.recipe.fragment.join(' ')}`, ...(k.build ? { build: k.build } : {}) });
  return u;
}

// ── main ──────────────────────────────────────────────────────────────────

async function main() {
  const t0 = Date.now();
  for (const [p, id] of Object.entries(PROFILE_KERNELS))
    if (!PROFILES[p] || !id) throw new Error(`PROFILE_KERNELS: ${p}=${id}: ${PROFILES[p] ? 'no kernel id' : 'no such profile'}`);
  mkdirSync(CACHE, { recursive: true });
  mkdirSync(FILES, { recursive: true });

  const keys = {};
  for (const k of KEYS) {
    const buf = await fetchCached(k.url, `keys/${k.name}`, (b) => sha256(b) === k.sha256);
    keys[k.name] = buf.toString();
    downloaded.push({ file: `keys/${k.name}`, url: k.url, sha256: k.sha256, size: buf.length, license: k.license });
  }

  const index = new Index();
  const indexes = {};
  const sources = { cache: 0, store: 0, mirror: 0 };
  for (const r of REPOS) {
    const url = `${MIRROR}/${RELEASE}/${r}/${ARCH}/APKINDEX.tar.gz`;
    const path = join(CACHE, r, 'APKINDEX.tar.gz');
    let buf;
    if (LOCK) {
      // The locked index: the same bytes every time, whatever the mirror publishes now.
      const pin = LOCK.indexes[r];
      if (!pin) throw new Error(`the lock has no ${r} index`);
      const got = await fetchLocked(`${r}/APKINDEX.tar.gz`, pin.sha256, url);
      buf = got.buf;
      sources[got.from]++;
    } else {
      // --update-lock: the live index of the branch.
      if (OFFLINE) throw new Error('--update-lock needs the network');
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      buf = Buffer.from(await res.arrayBuffer());
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, buf);
    }
    indexes[r] = { sha256: sha256(buf), size: buf.length };
    const { key, members } = verifyIndexSignature(buf, keys);
    const tar = parseTar(members[1].data);
    const records = parseApkIndex(tar.find((e) => e.name === 'APKINDEX').data.toString());
    for (const rec of records) MTIME = Math.max(MTIME, rec.builddate ?? 0);
    index.add(records, r);
    downloaded.push({ file: `${r}/APKINDEX.tar.gz`, url, sha256: sha256(buf), size: buf.length, license: 'index metadata', signedBy: key });
    console.log(`lab-image: ${r} index verified (${records.length} packages, key ${key})`);
  }

  const closures = {};
  const missing = {};
  for (const [name, conf] of Object.entries(PROFILES)) {
    // Optional packages the release does not have for this architecture are reported, not fatal.
    const optional = conf.optional ?? [];
    missing[name] = optional.filter((n) => !index.provider(n));
    if (missing[name].length) console.warn(`lab-image: ${name}: not in ${RELEASE}/${ARCH}, left out: ${missing[name].join(', ')}`);
    closures[name] = resolve(index, [...conf.world, ...optional.filter((n) => !missing[name].includes(n))], { exclude: EXCLUDE });
  }
  const extra = resolve(index, ['busybox-static'], { exclude: EXCLUDE });
  const all = new Map();
  for (const list of [...Object.values(closures), extra]) for (const p of list) all.set(p.name, p);
  // The local repository of the images: packages of the profiles that share it.
  const inRepo = new Map();
  for (const [name, list] of Object.entries(closures)) if (PROFILES[name].repo !== false) for (const p of list) inRepo.set(p.name, p);
  for (const p of extra) inRepo.set(p.name, p);

  let adding = [];
  if (LOCK) {
    // The profiles must resolve to exactly the locked set: a changed package list needs a new lock.
    const diff = lockDiff(LOCK, [...all.values()]);
    if (EXTEND && !diff.extra.length && !diff.changed.length) adding = diff.missing;
    else if (!diff.ok)
      throw new Error(
        `the profiles no longer resolve to the locked packages (${[
          diff.missing.length && `not locked: ${diff.missing.join(', ')}`,
          diff.extra.length && `locked but unused: ${diff.extra.join(', ')}`,
          diff.changed.length && `other versions: ${diff.changed.join(', ')}`,
        ].filter(Boolean).join('; ')}); run \`npm run lock:lab-image\` and publish the new lock`,
      );
  }
  const pinned = new Map((LOCK?.packages ?? []).map((x) => [x.name, x]));

  const apkBytes = new Map();
  const units = new Map();
  let fetched = 0;
  const q1ok = (p) => (b) => apkChecksum(gzipMembers(b)[1].raw) === p.checksum;
  await pool([...all.values()], 8, async (p) => {
    const url = `${MIRROR}/${RELEASE}/${p.repo}/${ARCH}/${apkFile(p)}`;
    let buf;
    if (LOCK && pinned.has(p.name)) {
      const got = await fetchLocked(`apk/${apkFile(p)}`, pinned.get(p.name).sha256, url, q1ok(p));
      buf = got.buf;
      sources[got.from]++;
    } else buf = await fetchCached(url, `apk/${apkFile(p)}`, q1ok(p));
    apkBytes.set(p.name, buf);
    fetched += buf.length;
    downloaded.push({ file: `apk/${apkFile(p)}`, url, sha256: sha256(buf), size: buf.length, license: p.license, origin: p.origin, checksum: p.checksum });
  });
  for (const p of all.values()) units.set(p.name, unpack(p, apkBytes.get(p.name)));
  console.log(`lab-image: ${all.size} packages verified (${(fetched / 1048576).toFixed(0)} MiB)${LOCK ? `; from the cache ${sources.cache}, the store ${sources.store}, the mirror ${sources.mirror}` : ''}`);

  let lockMeta = LOCK && { tag: LOCK.tag, store: LOCK.store, lockedAt: LOCK.lockedAt };
  if (adding.length) {
    // --extend-lock: the new packages, checked against the locked (signed) index, join the lock.
    const added = adding.map((n) => all.get(n)).map((p) => ({ name: p.name, version: p.version, repo: p.repo, sha256: sha256(apkBytes.get(p.name)), size: apkBytes.get(p.name).length }));
    const lock = extendLock(LOCK, added, new Date().toISOString());
    writeFileSync(LOCK_PATH, JSON.stringify(lock, null, 2) + '\n');
    lockMeta = { tag: lock.tag, store: lock.store, lockedAt: lock.lockedAt };
    console.log(`lab-image: added to ${LOCK_PATH}: ${adding.join(', ')} (tag ${lock.tag}); publish it with the workflow "lab image packages" before merging`);
  }
  if (!LOCK) {
    const lock = makeLock({
      release: RELEASE,
      arch: ARCH,
      store: STORE_REF === 'none' ? 'ghcr.io/damn-academy/lab-apks' : STORE_REF,
      indexes,
      packages: [...all.values()].map((p) => ({ name: p.name, version: p.version, repo: p.repo, sha256: sha256(apkBytes.get(p.name)), size: apkBytes.get(p.name).length })),
      lockedAt: new Date().toISOString(),
    });
    writeFileSync(LOCK_PATH, JSON.stringify(lock, null, 2) + '\n');
    lockMeta = { tag: lock.tag, store: lock.store, lockedAt: lock.lockedAt };
    console.log(`lab-image: wrote ${LOCK_PATH} (${lock.packages.length} packages, tag ${lock.tag}); publish it with the workflow "lab image packages" before merging`);
  }

  if (FETCH_ONLY) {
    // The store's content: every locked file under its store name, for `oras push`.
    if (!LOCK) throw new Error('--fetch-only works from the lock; commit the new lock first');
    mkdirSync(FETCH_ONLY, { recursive: true });
    for (const r of REPOS) writeFileSync(join(FETCH_ONLY, storeFile({ index: r })), readFileSync(join(CACHE, r, 'APKINDEX.tar.gz')));
    for (const p of LOCK.packages) writeFileSync(join(FETCH_ONLY, storeFile(p)), apkBytes.get(p.name));
    console.log(`lab-image: ${LOCK.packages.length + REPOS.length} locked files verified into ${FETCH_ONLY} for ${LOCK.store}:${LOCK.tag}`);
    return;
  }

  const outputs = {};
  const writeOut = (name, buf, extra = {}) => {
    writeFileSync(join(OUT, name), buf);
    outputs[name] = { size: buf.length, sha256: sha256(buf), ...extra };
  };

  IAC = await loadIac(ARCH);
  downloaded.push(...IAC.downloads);
  console.log(`lab-image: OpenTofu ${IAC.tofu.version} and provider ${IAC.providers.map((x) => `${x.name} ${x.version}`).join(', ')} verified`);

  const repoPkgs = [...inRepo.values()].sort((a, b) => a.name.localeCompare(b.name));
  const stockKernel = units.get('linux-virt');
  const ownKernels = new Map();
  for (const id of new Set(Object.values(PROFILE_KERNELS))) ownKernels.set(id, await loadKernel(id, stockKernel));
  const profiles = {};
  for (const [name, list] of Object.entries(closures)) {
    const kid = PROFILE_KERNELS[name];
    if (kid && !list.some((p) => p.name === 'linux-virt')) throw new Error(`${name} boots kernel ${kid} but has no linux-virt to replace`);
    // A profile on its own kernel gets that package (vmlinuz, modules) in place of Alpine's linux-virt.
    const pkgs = list.map((p) => (kid && p.name === 'linux-virt' ? ownKernels.get(kid) : units.get(p.name)));
    const tree = buildTree(name, pkgs, repoPkgs, apkBytes);
    const json = Buffer.from(JSON.stringify(toFsJson(tree, (n) => n.sha)));
    writeOut(`${name}.fs.json`, json, { files: tree.nodes.size });
    profiles[name] = {
      fsJson: `${name}.fs.json`,
      packages: list.map((p) => `${p.name}-${p.version}`),
      world: PROFILES[name].world,
      ...(PROFILES[name].cmdline ? { cmdline: PROFILES[name].cmdline } : {}),
      ...(missing[name].length ? { missing: missing[name] } : {}),
      rootBytes: tree.size(),
      entries: tree.nodes.size,
      // Only profiles on their own kernel name one; the others boot manifest.kernel and manifest.initrd.
      ...(kid ? { kernel: { file: `vmlinuz-virt-${kid}`, version: stockKernel.p.version, package: 'linux-virt', id: kid }, initrd: { file: `initramfs-lab-${kid}` } } : {}),
    };
    console.log(`lab-image: ${name}: ${list.length} packages, ${tree.nodes.size} paths, ${(tree.size() / 1048576).toFixed(0)} MiB in the root`);
  }

  const kernel = stockKernel;
  const bb = units.get('busybox-static');
  const kernelOut = (suffix, u, from) => {
    writeOut(`vmlinuz-virt${suffix}`, u.data.find((e) => e.name === 'boot/vmlinuz-virt').data, { from, license: u.p.license });
    const { cpio, modules } = buildInitramfs(u, bb);
    writeOut(`initramfs-lab${suffix}`, cpio, { modules, busybox: `busybox-static-${bb.p.version}`, license: 'GPL-2.0-only (BusyBox, Linux modules)' });
  };
  kernelOut('', kernel, `linux-virt-${kernel.p.version}`);
  for (const [id, u] of ownKernels) kernelOut(`-${id}`, u, `lab kernel ${id} (linux-virt-${u.p.version} rebuilt, scripts/lab-kernels.lock.json)`);

  // Drop content files no profile refers to any more (from an older build).
  const live = new Set(stored.values());
  let removed = 0;
  for (const f of readdirSync(FILES)) {
    if (!live.has(f)) {
      rmSync(join(FILES, f));
      removed++;
    }
  }
  let storeBytes = 0;
  for (const f of live) storeBytes += statSync(join(FILES, f)).size;

  const manifest = {
    schema: 'dt.v86-lab-image/v1',
    distro: { name: 'Alpine Linux', release: RELEASE, arch: ARCH, mirror: MIRROR, lock: lockMeta },
    kernel: { file: 'vmlinuz-virt', version: kernel.p.version, package: 'linux-virt' },
    initrd: { file: 'initramfs-lab' },
    filesBase: 'files/',
    cmdline: 'rw root=host9p rootfstype=9p console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on',
    builtAt: new Date().toISOString(),
    store: { files: live.size, bytes: storeBytes },
    profiles,
    outputs,
    iac: IAC && { platform: IAC.platform, tofu: IAC.tofu.version, providers: IAC.providers.map((x) => `${x.name} ${x.version}`), built: IAC.built },
    downloads: downloaded.sort((a, b) => a.file.localeCompare(b.file)),
  };
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`lab-image: content store ${live.size} files, ${(storeBytes / 1048576).toFixed(0)} MiB${removed ? `, ${removed} stale removed` : ''}; done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

main().catch((e) => {
  console.error(`lab-image: ${e.stack ?? e.message}`);
  process.exit(1);
});
