#!/usr/bin/env python3
"""Lay out the site's static registry from site-registry.txt.

Writes, under OUT (which must not exist):

  v2/<name>/manifests/<tag>             the linux/riscv64 image manifest
  v2/<name>/manifests/sha256:<hex>      the same file (hard link)
  v2/<name>/blobs/sha256:<hex>          its config and layers
  catalog.json                          name:tag -> digest, source, size

so that a plain static server answers the read side of the distribution API
(GET /registry/v2/<name>/manifests/<ref> and /blobs/<digest>; see
deploy/nginx.conf for the media types and caching). Every manifest is an OCI
image manifest (Docker schema 2 ones are rewritten: same layers and config,
OCI media types), so a server can send one Content-Type for all of them. A
blob shared by several repositories is stored once and hard-linked, and a
tar of the tree keeps the links (pack-registry.sh).

  site-registry.py --list site-registry.txt --trainer ghcr.io/damn-academy --out /tmp/registry

Needs crane on PATH (with credentials for private sources).
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

PLATFORM = 'linux/riscv64'
OCI_MANIFEST = 'application/vnd.oci.image.manifest.v1+json'
DOCKER_TO_OCI = {
    'application/vnd.docker.distribution.manifest.v2+json': OCI_MANIFEST,
    'application/vnd.docker.container.image.v1+json': 'application/vnd.oci.image.config.v1+json',
    'application/vnd.docker.image.rootfs.diff.tar.gzip': 'application/vnd.oci.image.layer.v1.tar+gzip',
    'application/vnd.docker.image.rootfs.diff.tar': 'application/vnd.oci.image.layer.v1.tar',
}
NAME = re.compile(r'^[a-z0-9]+(?:[._-][a-z0-9]+)*(?:/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$')
TAG = re.compile(r'^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$')


def crane(*args, binary=False):
    r = subprocess.run(['crane', *args], check=True, capture_output=True)
    return r.stdout if binary else r.stdout.decode()


def sha(data):
    return 'sha256:' + hashlib.sha256(data).hexdigest()


def repo_of(ref):
    """docker.io/library/nginx:1.29@sha256:… -> docker.io/library/nginx"""
    ref = ref.split('@', 1)[0]
    head, _, tail = ref.rpartition('/')
    return f'{head}/{tail.split(":", 1)[0]}' if head else tail.split(':', 1)[0]


def to_oci(manifest):
    """The OCI form of a Docker schema 2 manifest; an OCI one as it is."""
    mt = manifest.get('mediaType', OCI_MANIFEST)
    if mt == OCI_MANIFEST:
        return manifest, False
    if mt not in DOCKER_TO_OCI:
        raise SystemExit(f'unsupported manifest type {mt}')
    out = dict(manifest, mediaType=OCI_MANIFEST)
    out['config'] = dict(manifest['config'], mediaType=DOCKER_TO_OCI[manifest['config']['mediaType']])
    out['layers'] = [dict(l, mediaType=DOCKER_TO_OCI.get(l['mediaType'], l['mediaType'])) for l in manifest['layers']]
    return out, True


class Store:
    """Files by content: the first copy is a file, later ones hard links."""

    def __init__(self, root):
        self.root = root
        self.first = {}

    def put(self, path, data=None, digest=None, fetch=None):
        path = self.root / path
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            return
        if digest in self.first:
            os.link(self.first[digest], path)
            return
        if data is None:
            data = fetch()
        if sha(data) != digest:
            raise SystemExit(f'{path}: content is not {digest}')
        path.write_bytes(data)
        self.first[digest] = path


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--list', type=Path, required=True)
    p.add_argument('--trainer', required=True, help='prefix of the trainer images, as given to build.sh')
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--insecure', action='store_true', help='plain HTTP sources (a local test registry)')
    p.add_argument('--hub', default='docker.io', help='read docker.io sources from this mirror (mirror.gcr.io past the pull limit)')
    a = p.parse_args()
    a.out.mkdir()  # refuse to reuse an existing output directory
    flags = ['--insecure'] if a.insecure else []
    store = Store(a.out)
    catalog = {}
    manifests = {}  # source -> (bytes, digest), several tags often share one
    for line in a.list.read_text().splitlines():
        line = line.split('#', 1)[0].strip()
        if not line:
            continue
        target, source = line.split()
        source = source.replace('{trainer}', a.trainer.rstrip('/'))
        if source.startswith('docker.io/'):
            source = a.hub.rstrip('/') + source[len('docker.io'):]
        name, _, tag = target.rpartition(':')
        if not NAME.match(name) or not TAG.match(tag):
            raise SystemExit(f'bad name {target}')
        if source not in manifests:
            raw = crane('manifest', *flags, '--platform', PLATFORM, source, binary=True)
            m = json.loads(raw)
            if 'manifests' in m:
                raise SystemExit(f'{source}: no {PLATFORM} image')
            oci, changed = to_oci(m)
            body = (json.dumps(oci, indent=2) + '\n').encode() if changed else raw
            repo = repo_of(source)
            for blob in [oci['config'], *oci['layers']]:
                d = blob['digest']
                store.put(f'.blobs/{d}', digest=d, fetch=lambda d=d: crane('blob', *flags, f'{repo}@{d}', binary=True))
            config = json.loads((a.out / '.blobs' / oci['config']['digest']).read_bytes())
            if (config.get('os'), config.get('architecture')) != ('linux', 'riscv64'):
                raise SystemExit(f'{source}: config is {config.get("os")}/{config.get("architecture")}')
            manifests[source] = (body, sha(body), oci)
        body, digest, oci = manifests[source]
        store.put(f'v2/{name}/manifests/{tag}', body, digest)
        store.put(f'v2/{name}/manifests/{digest}', body, digest)
        for blob in [oci['config'], *oci['layers']]:
            store.put(f'v2/{name}/blobs/{blob["digest"]}', digest=blob['digest'])
        catalog[target] = {'digest': digest, 'source': source, 'bytes': sum(l['size'] for l in oci['layers']) + oci['config']['size']}
        print(f'{target:28} {digest[:19]} {catalog[target]["bytes"] / 1e6:6.1f} MB  {source}', file=sys.stderr)
    # The staging copies were only the first links of each blob.
    for f in (a.out / '.blobs').iterdir():
        f.unlink()
    (a.out / '.blobs').rmdir()
    (a.out / 'catalog.json').write_text(json.dumps(catalog, indent=1, sort_keys=True) + '\n')
    unique = {f.stat().st_ino: f.stat().st_size for f in a.out.rglob('*') if f.is_file()}
    print(f'{len(catalog)} tags, {len(unique)} files, {sum(unique.values()) / 1e6:.1f} MB', file=sys.stderr)


if __name__ == '__main__':
    main()
