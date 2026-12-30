// The licences and the notice of changes that every published build of the
// lab engine carries (Apache License 2.0, section 4 (a) and (b); the MIT and
// BSD licences ask for their text as well, MPL 2.0 for where the source is).
//
// tools/cozy-wasm/publish.mjs and tools/kube-wasm/publish-node.mjs call
// writeNotice() with the files they publish; it copies the licence texts of
// texts/ into <out>/LICENSES/ and writes <out>/NOTICE. The texts are the
// upstream files at the versions below (fetched from GitHub at these tags).
// When a build moves to another version, update the version here and the
// file in texts/ together: web/tests/publish-licenses.test.ts checks the
// versions against the defaults of the build scripts.
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'https://github.com/damn-academy/devops-trainer';
const TEXTS = new URL('./texts/', import.meta.url);

/** Upstream projects whose code or files the published builds contain. */
export const COMPONENTS = {
  cozystack: {
    name: 'Cozystack', version: 'v1.8.0', url: 'https://github.com/cozystack/cozystack/tree/v1.8.0',
    licence: 'Apache-2.0', texts: ['cozystack.LICENSE'],
  },
  kubernetes: {
    name: 'Kubernetes', version: 'v1.37.2', url: 'https://github.com/kubernetes/kubernetes/tree/v1.37.2',
    licence: 'Apache-2.0', texts: ['kubernetes.LICENSE'],
  },
  go: {
    name: 'Go (runtime, standard library, wasm_exec.js)', version: 'the toolchain of the build', url: 'https://github.com/golang/go',
    licence: 'BSD-3-Clause', texts: ['go.LICENSE'],
  },
  kamaji: {
    name: 'Kamaji (CRDs TenantControlPlane, DataStore, as vendored by Cozystack v1.8.0 in packages/system/kamaji)', version: '26.9.4-edge',
    url: 'https://github.com/clastix/kamaji/tree/26.9.4-edge', licence: 'Apache-2.0', texts: ['kamaji.LICENSE', 'kamaji.NOTICE'],
  },
  mariadb: {
    name: 'mariadb-operator (CRDs k8s.mariadb.com, as vendored by Cozystack v1.8.0 in packages/system/mariadb-operator)', version: '25.10.2',
    url: 'https://github.com/mariadb-operator/mariadb-operator/tree/25.10.2', licence: 'MIT', texts: ['mariadb-operator.LICENSE'],
  },
  rabbitmq: {
    name: 'RabbitMQ Cluster Operator (CRDs rabbitmq.com, as vendored by Cozystack v1.8.0 in packages/system/rabbitmq-operator)', version: 'v2.9.0',
    url: 'https://github.com/rabbitmq/cluster-operator/tree/v2.9.0', licence: 'MPL-2.0', texts: ['rabbitmq-cluster-operator.LICENSE'],
    note: 'Its CRDs are distributed in source form inside cozystack-bundle.json, with their descriptions removed and the embedded Kubernetes types trimmed (tools/cozy-wasm/bundle.mjs, trim-schemas.mjs); the unmodified files are at the URL above.',
  },
};

/**
 * Writes <out>/LICENSES/* and <out>/NOTICE.
 * @param {string} out the published directory
 * @param {{ script: string, files: { name: string, from: string[], source?: string, changes?: string }[] }} what
 *   script: the publishing script, relative to the repository root; files: what the
 *   directory serves, which components each file is built from (source: free text for
 *   files that are not built from a listed component), and what was changed.
 */
export function writeNotice(out, { script, files }) {
  const used = [...new Set(files.flatMap((f) => f.from))];
  for (const id of used) if (!COMPONENTS[id]) throw new Error(`unknown component ${id}`);
  const dir = path.join(out, 'LICENSES');
  fs.mkdirSync(dir, { recursive: true });
  for (const id of used) for (const t of COMPONENTS[id].texts) fs.copyFileSync(new URL(t, TEXTS), path.join(dir, t));
  const lines = [
    'Third-party software in this directory',
    '',
    `This directory was published by ${script} of ${REPO}.`,
    'Its files are built from the open-source projects listed below. Every file',
    'marked "Modified" was changed by the build; the patches and scripts that make',
    `the changes are in ${REPO} at the paths given.`,
    'The licence texts are in LICENSES/.',
    '',
    '== Files',
  ];
  for (const f of files) {
    lines.push('', f.name);
    if (f.from.length) lines.push(...wrap(`Built from: ${f.from.map((id) => `${COMPONENTS[id].name} ${COMPONENTS[id].version}`).join('; ')}`, '  '));
    if (f.source) lines.push(...wrap(`Source: ${f.source}`, '  '));
    if (f.changes) lines.push(...wrap(`Modified: ${f.changes}`, '  '));
  }
  lines.push('', '== Projects');
  for (const id of used) {
    const c = COMPONENTS[id];
    lines.push('', `${c.name}`, `  Version: ${c.version}`, `  Source: ${c.url}`, `  Licence: ${c.licence}, ${c.texts.map((t) => `LICENSES/${t}`).join(', ')}`);
    if (c.note) lines.push(...wrap(c.note, '  '));
  }
  if (used.includes('kamaji')) {
    lines.push('', '== NOTICE of Kamaji (Apache License 2.0, section 4 (d))', '', fs.readFileSync(new URL('kamaji.NOTICE', TEXTS), 'utf8').trimEnd());
  }
  fs.writeFileSync(path.join(out, 'NOTICE'), lines.join('\n') + '\n');
  return { notice: path.join(out, 'NOTICE'), licences: used.flatMap((id) => COMPONENTS[id].texts) };
}

function wrap(text, indent, width = 78) {
  const out = [];
  let line = indent;
  for (const word of text.split(/\s+/)) {
    if (line.trim() && line.length + word.length + 1 > width) { out.push(line); line = `${indent}  ${word}`; } else line += (line.trim() ? ' ' : '') + word;
  }
  if (line.trim()) out.push(line);
  return out;
}
