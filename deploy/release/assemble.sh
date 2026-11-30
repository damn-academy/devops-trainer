#!/usr/bin/env bash
# Put the files of a platform release together in one directory: dtlab
# (lab/release.sh), the course packages (lab/release-courses.sh), the chart
# and scripts/mirror.py; then write release.json, what dtlab self-update and
# the closed-network instructions read, and SHA256SUMS over every file.
#
#   deploy/release/assemble.sh <version> <dir> [site-digest feedback-digest]
set -euo pipefail
version=${1:?usage: assemble.sh <version> <dir>}
dir=$(cd "${2:?usage: assemble.sh <version> <dir>}" && pwd)
root=$(cd "$(dirname "$0")/../.." && pwd)
dtlab=$(tr -d '[:space:]' < "$root/lab/VERSION")
cp "$root/deploy/damn-academy/scripts/mirror.py" "$dir/mirror.py"
python3 - "$dir" "$version" "$dtlab" "${3:-}" "${4:-}" <<'PY'
import hashlib, json, pathlib, sys
out, version, dtlab, site, feedback = pathlib.Path(sys.argv[1]), *sys.argv[2:]
catalog = json.loads((out / 'catalog.json').read_text()) if (out / 'catalog.json').exists() else {'packages': []}
manifest = {
    'platform': version,
    'dtlab': dtlab,
    'chart': {'name': 'damn-academy', 'version': version, 'oci': 'oci://ghcr.io/damn-academy/charts/damn-academy'},
    'images': {
        'site': f'ghcr.io/damn-academy/site:{version}' + (f'@{site}' if site else ''),
        'feedback': f'ghcr.io/damn-academy/feedback:{version}' + (f'@{feedback}' if feedback else ''),
    },
    'courses': {p['id']: p['version'] for p in catalog.get('packages', [])},
}
(out / 'release.json').write_text(json.dumps(manifest, indent=2) + '\n')
with (out / 'SHA256SUMS').open('w') as sums:
    for f in sorted(out.iterdir()):
        if f.is_file() and f.name != 'SHA256SUMS':
            with f.open('rb') as s:
                sums.write(f'{hashlib.file_digest(s, "sha256").hexdigest()}  {f.name}\n')
PY
cat "$dir/release.json"
