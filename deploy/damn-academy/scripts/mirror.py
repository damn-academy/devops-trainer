#!/usr/bin/env python3
"""Copy every image of the damn-academy chart and the chart itself into a
company registry, for clusters without internet access, and write the
values that point the chart at the copies.

    scripts/mirror.py registry.corp.example/academy            # copy and write values-mirror.yaml
    scripts/mirror.py registry.corp.example/academy --dry-run  # only print what it would do
    scripts/mirror.py --list                                   # the images, one per line

    helm install academy oci://registry.corp.example/academy/charts/damn-academy \\
      -f values-mirror.yaml --set host=academy.corp.example

The list of images is not kept here: it is read from values.yaml of the
chart and of its dependencies (charts/*.tgz), so a new image in a values
file is mirrored without changing this script. A value is an image when it
is a mapping with `repository` (and `tag`, `digest`) or a string such as
ghcr.io/org/name:tag@sha256:…. Images are copied with every architecture,
by crane (preferred) or skopeo. Needs python3 and helm; run it from the
chart directory (helm pull --untar oci://ghcr.io/damn-academy/charts/damn-academy)
or a checkout (deploy/damn-academy), or pass --chart.
"""
import argparse
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

IMAGE = re.compile(r'^(?P<host>[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d+)?)/(?P<path>[a-z0-9._/-]+?)(?::(?P<tag>[\w][\w.-]*))?(?:@(?P<digest>sha256:[0-9a-f]{64}))?$')
LINE = re.compile(r'^(?P<indent> *)(?P<key>[A-Za-z0-9_.-]+):(?:\s+(?P<value>[^#{\[][^#]*?))?\s*(?:#.*)?$')


def scalar(v):
    v = (v or '').strip()
    if len(v) >= 2 and v[0] == v[-1] and v[0] in '"\'':
        v = v[1:-1]
    return v


def parse_values(text):
    """Flat {path tuple: scalar} of a values.yaml: enough for image fields."""
    out, stack = {}, []
    for line in text.splitlines():
        if not line.strip() or line.lstrip().startswith(('#', '-')):
            continue
        m = LINE.match(line)
        if not m:
            continue
        depth = len(m['indent'])
        while stack and stack[-1][0] >= depth:
            stack.pop()
        stack.append((depth, m['key']))
        if m['value'] is not None:
            out[tuple(k for _, k in stack)] = scalar(m['value'])
    return out


def images(values, app_version, prefix=()):
    """[(value path, source reference, kind)]; kind is 'repo' or 'ref'."""
    found = []
    for path, v in values.items():
        if path[-1] == 'repository' and IMAGE.match(v + ':x'):
            parent = path[:-1]
            tag = values.get(parent + ('tag',)) or app_version
            digest = values.get(parent + ('digest',))
            found.append((prefix + path, v + ':' + tag + ('@' + digest if digest else ''), 'repo'))
        elif path[-1] not in ('tag', 'digest') and (m := IMAGE.match(v)) and (m['tag'] or m['digest']):
            found.append((prefix + path, v, 'ref'))
    return found


def chart_meta(text, key):
    m = re.search(rf'^{key}:\s*"?([^"\n]+)"?\s*$', text, re.M)
    return m[1].strip() if m else ''


def collect(chart):
    """Every image of the chart and its packaged dependencies."""
    chart = pathlib.Path(chart)
    meta = (chart / 'Chart.yaml').read_text()
    found = images(parse_values((chart / 'values.yaml').read_text()), chart_meta(meta, 'appVersion'))
    for dep in sorted((chart / 'charts').glob('*.tgz')):
        with tarfile.open(dep) as t:
            names = t.getnames()
            root = names[0].split('/')[0]
            sub_meta = t.extractfile(f'{root}/Chart.yaml').read().decode()
            sub_values = t.extractfile(f'{root}/values.yaml').read().decode()
        name = chart_meta(sub_meta, 'name')
        found += images(parse_values(sub_values), chart_meta(sub_meta, 'appVersion'), (name,))
    return found


def target(registry, ref):
    m = IMAGE.match(ref)
    return f"{registry}/{m['path']}", m['tag'], m['digest']


def yaml_dump(tree, indent=0):
    lines = []
    for k, v in tree.items():
        if isinstance(v, dict):
            lines.append(' ' * indent + f'{k}:')
            lines += yaml_dump(v, indent + 2)
        else:
            lines.append(' ' * indent + f'{k}: "{v}"')
    return lines


def run(cmd, dry):
    print('+ ' + ' '.join(cmd), flush=True)
    if not dry:
        subprocess.run(cmd, check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    p.add_argument('registry', nargs='?', help='where to copy, e.g. registry.corp.example/academy')
    p.add_argument('--chart', default=str(pathlib.Path(__file__).resolve().parent.parent),
                   help='the chart: a directory, a .tgz or oci://…/damn-academy (default: the chart holding this script)')
    p.add_argument('--version', help='with an oci:// chart: the version to pull')
    p.add_argument('--out', default='values-mirror.yaml', help='the values file to write')
    p.add_argument('--exclude', action='append', default=[], help='skip images containing this text (repeatable)')
    p.add_argument('--no-chart', action='store_true', help='copy the images only, not the chart')
    p.add_argument('--list', action='store_true', help='print the images and exit')
    p.add_argument('--dry-run', action='store_true')
    a = p.parse_args()

    work = pathlib.Path(tempfile.mkdtemp(prefix='damn-mirror-'))
    try:
        chart = a.chart
        if chart.startswith('oci://') or chart.endswith('.tgz'):
            cmd = ['helm', 'pull', chart, '--untar', '--untardir', str(work)]
            if a.version:
                cmd += ['--version', a.version]
            subprocess.run(cmd, check=True)
            chart = next(d for d in work.iterdir() if (d / 'Chart.yaml').exists())
        chart = pathlib.Path(chart)
        if not list((chart / 'charts').glob('*.tgz')) and 'dependencies:' in (chart / 'Chart.yaml').read_text():
            subprocess.run(['helm', 'dependency', 'build', str(chart)], check=True, stdout=subprocess.DEVNULL)
        found = [f for f in collect(chart) if not any(x in f[1] for x in a.exclude)]
        if a.list:
            for _, ref, _ in found:
                print(ref)
            return
        if not a.registry:
            p.error('the registry is required (or --list)')
        registry = a.registry.rstrip('/')
        tool = shutil.which('crane') or shutil.which('skopeo')
        if not tool and not a.dry_run:
            sys.exit('install crane (github.com/google/go-containerregistry) or skopeo')
        overrides = {}
        for path, ref, kind in found:
            repo, tag, digest = target(registry, ref)
            dst = repo + (':' + tag if tag else '') + ('@' + digest if digest and not tag else '')
            if tool and os.path.basename(tool) == 'skopeo':
                run([tool, 'copy', '--all', '--preserve-digests', 'docker://' + ref, 'docker://' + dst], a.dry_run)
            else:
                run([tool or 'crane', 'copy', ref, dst], a.dry_run)
            node = overrides
            for k in path[:-1]:
                node = node.setdefault(k, {})
            node[path[-1]] = repo if kind == 'repo' else repo + (':' + tag if tag else '') + ('@' + digest if digest else '')
        if not a.no_chart:
            meta = (chart / 'Chart.yaml').read_text()
            subprocess.run(['helm', 'package', str(chart), '-d', str(work)], check=True, stdout=subprocess.DEVNULL)
            tgz = work / f"{chart_meta(meta, 'name')}-{chart_meta(meta, 'version')}.tgz"
            run(['helm', 'push', str(tgz), f'oci://{registry}/charts'], a.dry_run)
        pathlib.Path(a.out).write_text('# Written by scripts/mirror.py: the chart\'s images in ' + registry + '.\n' + '\n'.join(yaml_dump(overrides)) + '\n')
        print(f'{len(found)} images {"would be " if a.dry_run else ""}copied to {registry}; values in {a.out}')
        if not a.no_chart:
            print(f'helm install academy oci://{registry}/charts/damn-academy -f {a.out} --set host=…')
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == '__main__':
    main()
