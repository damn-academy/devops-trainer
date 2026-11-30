#!/usr/bin/env python3
"""Write a riscv64 image as a docker-archive for the worker medium's offline images.

  offline-image.py --out nginx.tar docker.io/library/nginx:1.29-alpine@sha256:… \\
      --tag docker.io/library/nginx:1.29 --tag docker.io/library/nginx:latest

The layers go in as the registry serves them (gzip: the medium's FAT
partition has ~130 MB to spare); --uncompressed stores them as plain tars,
which the emulated node applies without a gunzip but which take 2-6 times
the space. Either way the image keeps its config, so its ID is the one the
registry serves. The medium imports the
archive at boot (tools/kube-wasm/node/node-media.py --offline-image) and the
checkpoint holds it unpacked. <out>.layers lists the layer digests: the node
removes those blobs once the image is unpacked, so that /var (a tmpfs, guest
RAM) holds each image once. Needs crane on PATH.
"""
import argparse
import gzip
import hashlib
import io
import json
import subprocess
import tarfile

PLATFORM = 'linux/riscv64'


def crane(*args):
    return subprocess.run(['crane', *args], check=True, capture_output=True).stdout


def add(tar, name, data):
    info = tarfile.TarInfo(name)
    info.size = len(data)
    info.mtime = 1577836800  # reproducible: fixed times and owners
    info.mode = 0o644
    tar.addfile(info, io.BytesIO(data))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('source', help='image reference, pinned by digest')
    p.add_argument('--tag', action='append', required=True, help='name the node knows it by (repeatable)')
    p.add_argument('--out', required=True)
    p.add_argument('--hub', default='docker.io', help='read docker.io sources from this mirror')
    p.add_argument('--uncompressed', action='store_true', help='store the layers uncompressed')
    a = p.parse_args()
    source = a.source
    if source.startswith('docker.io/'):
        source = a.hub + source[len('docker.io'):]
    repo = source.split('@', 1)[0].rsplit(':', 1)[0] if '@' in source else source.rsplit(':', 1)[0]
    manifest = json.loads(crane('manifest', '--platform', PLATFORM, source))
    config_raw = crane('blob', f'{repo}@{manifest["config"]["digest"]}')
    config = json.loads(config_raw)
    if (config.get('os'), config.get('architecture')) != ('linux', 'riscv64'):
        raise SystemExit(f'{source}: not linux/riscv64')
    diff_ids = config['rootfs']['diff_ids']
    with tarfile.open(a.out, 'w', format=tarfile.GNU_FORMAT) as tar:
        layers, stored = [], []
        for layer, diff_id in zip(manifest['layers'], diff_ids):
            blob = crane('blob', f'{repo}@{layer["digest"]}')
            if 'sha256:' + hashlib.sha256(blob).hexdigest() != layer['digest']:
                raise SystemExit(f'{layer["digest"]}: content mismatch')
            plain = gzip.decompress(blob) if 'gzip' in layer['mediaType'] else blob
            if 'sha256:' + hashlib.sha256(plain).hexdigest() != diff_id:
                raise SystemExit(f'{layer["digest"]}: uncompressed content is not {diff_id}')
            data = plain if a.uncompressed else blob
            name = f'{diff_id[7:]}/layer.tar'
            add(tar, name, data)
            layers.append(name)
            stored.append('sha256:' + hashlib.sha256(data).hexdigest())
        cfg = manifest['config']['digest'][7:] + '.json'
        add(tar, cfg, config_raw)
        add(tar, 'manifest.json', json.dumps([{'Config': cfg, 'RepoTags': a.tag, 'Layers': layers}]).encode())
    with open(a.out + '.layers', 'w') as f:
        f.write(' '.join(stored) + '\n')
    print(f'{a.out}: {", ".join(a.tag)} ({len(layers)} layers)')


if __name__ == '__main__':
    main()
