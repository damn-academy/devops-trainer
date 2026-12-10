// A small kustomize: what kustomize-controller builds from a directory of the
// source artifact. It supports the parts the lab uses: resources (files and
// directories with their own kustomization), namespace, labels and
// commonLabels, images, and patches (strategic merge by container name, or
// JSON 6902 operations) with a target. A directory without a
// kustomization.yaml gets one generated from all its YAML files, as Flux does.

import { parseAllDocuments } from 'yaml';
import type { Obj } from '../../cozystack-kw/client';
import type { Tree } from './git';

export class BuildError extends Error {}

const KFILES = ['kustomization.yaml', 'kustomization.yml', 'Kustomization'];

function norm(p: string): string {
  const out: string[] = [];
  for (const s of p.split('/')) {
    if (!s || s === '.') continue;
    if (s === '..') out.pop();
    else out.push(s);
  }
  return out.join('/');
}

export function parseYaml(text: string, file: string, allowArray = false): Obj[] {
  const docs = parseAllDocuments(text);
  const out: Obj[] = [];
  for (const d of docs) {
    if (d.errors.length) throw new BuildError(`failed to parse ${file}: ${d.errors[0].message.split('\n')[0]}`);
    const v = d.toJS();
    if (v === null || v === undefined) continue;
    if (allowArray && Array.isArray(v)) { out.push(v as unknown as Obj); continue; }
    if (typeof v !== 'object' || Array.isArray(v)) throw new BuildError(`${file}: a document is not a Kubernetes object`);
    if (v.kind === 'List' && Array.isArray(v.items)) out.push(...v.items);
    else out.push(v);
  }
  return out;
}

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Strategic merge, enough for Kubernetes workloads: named lists merge by name, $patch: delete removes. */
export function strategicMerge(base: unknown, patch: unknown): unknown {
  if (isObj(patch) && patch.$patch === 'delete') return undefined;
  if (isObj(base) && isObj(patch)) {
    const out: Obj = { ...base };
    for (const [k, v] of Object.entries(patch)) {
      if (k === '$patch' || v === undefined) continue;
      if (v === null) delete out[k];
      else {
        const m = strategicMerge(out[k], v);
        if (m === undefined) delete out[k];
        else out[k] = m;
      }
    }
    return out;
  }
  if (Array.isArray(base) && Array.isArray(patch) && patch.every((x) => isObj(x) && typeof x.name === 'string') && base.every((x) => isObj(x) && typeof x.name === 'string')) {
    const out = [...base];
    for (const p of patch) {
      const i = out.findIndex((x) => x.name === p.name);
      if (i < 0) { if (p.$patch !== 'delete') out.push(p); continue; }
      const m = strategicMerge(out[i], p);
      if (m === undefined) out.splice(i, 1);
      else out[i] = m;
    }
    return out;
  }
  return patch;
}

function pointer(path: string): string[] {
  return path.split('/').slice(1).map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
}

/** JSON patch (RFC 6902): add, replace, remove. */
export function jsonPatch(obj: Obj, ops: Obj[]): Obj {
  const doc = structuredClone(obj);
  for (const op of ops) {
    const keys = pointer(String(op.path ?? ''));
    const last = keys.pop();
    if (last === undefined) throw new BuildError(`json patch: empty path`);
    let cur: Obj = doc;
    for (const k of keys) {
      if (cur[k] === undefined) {
        if (op.op === 'add') cur[k] = {};
        else throw new BuildError(`json patch: path ${op.path} does not exist`);
      }
      cur = cur[k];
    }
    if (op.op === 'add' || op.op === 'replace') {
      if (Array.isArray(cur)) {
        if (last === '-') cur.push(op.value);
        else if (op.op === 'add') cur.splice(Number(last), 0, op.value);
        else cur[Number(last)] = op.value;
      } else cur[last] = op.value;
    } else if (op.op === 'remove') {
      if (Array.isArray(cur)) cur.splice(Number(last), 1);
      else delete cur[last];
    } else throw new BuildError(`json patch: unsupported operation ${op.op}`);
  }
  return doc;
}

function targets(o: Obj, t: Obj | undefined): boolean {
  if (!t) return true;
  if (t.kind && t.kind !== o.kind) return false;
  if (t.name && !new RegExp(`^${t.name}$`).test(o.metadata?.name ?? '')) return false;
  if (t.namespace && t.namespace !== o.metadata?.namespace) return false;
  if (t.group !== undefined && t.group !== (String(o.apiVersion).includes('/') ? String(o.apiVersion).split('/')[0] : '')) return false;
  if (t.labelSelector) {
    for (const part of String(t.labelSelector).split(',')) {
      const [k, v] = part.split('=');
      if (o.metadata?.labels?.[k.trim()] !== v?.trim()) return false;
    }
  }
  return true;
}

const CLUSTER_KINDS = new Set(['Namespace', 'CustomResourceDefinition', 'ClusterRole', 'ClusterRoleBinding', 'PersistentVolume', 'StorageClass', 'PriorityClass', 'APIService', 'MutatingWebhookConfiguration', 'ValidatingWebhookConfiguration', 'IngressClass', 'Node']);

function applyLabels(o: Obj, labels: Record<string, string>, selectors: boolean) {
  o.metadata = { ...(o.metadata ?? {}), labels: { ...(o.metadata?.labels ?? {}), ...labels } };
  if (!selectors) return;
  if (o.spec?.selector?.matchLabels) o.spec.selector.matchLabels = { ...o.spec.selector.matchLabels, ...labels };
  else if (o.kind === 'Service' && o.spec?.selector) o.spec.selector = { ...o.spec.selector, ...labels };
  if (o.spec?.template?.metadata) o.spec.template.metadata.labels = { ...(o.spec.template.metadata.labels ?? {}), ...labels };
}

function containersOf(o: Obj): Obj[] {
  const spec = o.spec?.template?.spec ?? o.spec?.jobTemplate?.spec?.template?.spec ?? (o.kind === 'Pod' ? o.spec : undefined);
  return [...(spec?.containers ?? []), ...(spec?.initContainers ?? [])];
}

/** Builds a directory of a tree; returns the objects in the order kustomize emits them. */
export function build(tree: Tree, dir: string, seen: string[] = []): Obj[] {
  dir = norm(dir);
  if (seen.includes(dir)) throw new BuildError(`cycle detected: ${[...seen, dir].join(' -> ')}`);
  const prefix = dir ? dir + '/' : '';
  const inDir = [...tree.keys()].filter((p) => p.startsWith(prefix));
  if (!inDir.length && dir) throw new BuildError(`kustomization path not found: stat ${dir}: no such file or directory`);
  const kfile = KFILES.map((f) => prefix + f).find((f) => tree.has(f));
  let k: Obj;
  if (kfile) {
    const docs = parseYaml(tree.get(kfile)!, kfile);
    k = docs[0] ?? {};
  } else {
    // Flux generates a kustomization from every manifest under the path.
    k = { resources: inDir.filter((p) => /\.ya?ml$/.test(p)).map((p) => p.slice(prefix.length)) };
  }
  let objs: Obj[] = [];
  for (const r of (k.resources ?? []) as string[]) {
    const p = norm(prefix + r);
    if (tree.has(p)) objs.push(...parseYaml(tree.get(p)!, p));
    else if ([...tree.keys()].some((f) => f.startsWith(p + '/'))) objs.push(...build(tree, p, [...seen, dir]));
    else throw new BuildError(`accumulating resources: accumulation err='accumulating resources from '${r}': open ${p}: no such file or directory'`);
  }
  for (const o of objs) if (!o.apiVersion || !o.kind || !o.metadata?.name) throw new BuildError(`missing apiVersion, kind or metadata.name in an object of ${dir || './'}`);
  for (const pe of (k.patches ?? k.patchesStrategicMerge ?? []) as (Obj | string)[]) {
    const raw = typeof pe === 'string' ? tree.get(norm(prefix + pe)) ?? pe : pe.path ? tree.get(norm(prefix + pe.path)) : pe.patch;
    if (raw === undefined) throw new BuildError(`patch file not found: ${(pe as Obj).path ?? pe}`);
    const docs = typeof raw === 'string' ? parseYaml(raw, 'patch', true) : [raw];
    const target = typeof pe === 'string' ? undefined : pe.target;
    for (const d of docs) {
      if (Array.isArray(d)) {
        objs = objs.map((o) => (targets(o, target) ? jsonPatch(o, d) : o));
      } else {
        const t = target ?? { kind: d.kind, name: d.metadata?.name };
        objs = objs.map((o) => (targets(o, t) ? (strategicMerge(o, { ...d, apiVersion: undefined, kind: undefined, metadata: d.metadata ? { ...d.metadata, name: undefined } : undefined }) as Obj) : o));
      }
    }
  }
  if (k.namespace) for (const o of objs) if (!CLUSTER_KINDS.has(o.kind)) o.metadata.namespace = k.namespace;
  if (k.commonLabels) for (const o of objs) applyLabels(o, k.commonLabels, true);
  for (const l of (k.labels ?? []) as Obj[]) for (const o of objs) applyLabels(o, l.pairs ?? {}, !!l.includeSelectors);
  for (const im of (k.images ?? []) as Obj[]) {
    for (const o of objs) {
      for (const c of containersOf(o)) {
        const [name, tag] = splitImage(c.image ?? '');
        if (name !== im.name) continue;
        c.image = `${im.newName ?? name}${im.digest ? '@' + im.digest : im.newTag !== undefined ? ':' + im.newTag : tag ? ':' + tag : ''}`;
      }
    }
  }
  return objs;
}

function splitImage(image: string): [string, string] {
  const at = image.indexOf('@');
  if (at >= 0) return [image.slice(0, at), ''];
  const i = image.lastIndexOf(':');
  return i > image.lastIndexOf('/') ? [image.slice(0, i), image.slice(i + 1)] : [image, ''];
}
