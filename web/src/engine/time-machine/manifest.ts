// Where a version's wasm comes from. The site serves the published builds
// (tools/time-machine/publish.mjs) as one manifest, time-machine.json, and a
// content-addressed object store beside it, like the published node of
// kube-wasm (tools/kube-wasm/publish-node.mjs). v1.37 can also come from that
// published node: its kube.wasm is the same control plane.
//
// Development overrides, read from the page's query string (before the #):
//   ?tm=<url>      another time-machine.json
//   ?tm-dev=<url>  a directory with raw builds: tm-<version>.wasm + wasm_exec.js

import { isEncoding, type Encoding, type ObjectRef } from '../rv64/objects';
import type { Era } from '../../blocks/time-machine/data/versions';

export const TM_JSON = '/rv64/time-machine/time-machine.json';
/** The published kube-wasm node (its kube.wasm runs v1.37). */
export const NODE_JSON = '/rv64/node/node.json';
export const FORMAT = 'dt.time-machine/v1';

export interface TMEntry {
  era: Era;
  tag?: string;
  wasm: ObjectRef;
  wasmExec: { sha256: string; bytes?: number };
}

export interface TMManifest {
  format: typeof FORMAT;
  /** Directory of the objects, relative to the manifest. */
  objects: string;
  encoding: Encoding;
  versions: Record<string, TMEntry>;
}

export type WasmSource =
  | { kind: 'object'; api: 'kubeTM' | 'kubeWasm'; base: string; wasm: ObjectRef; encoding: Encoding; wasmExecUrl: string }
  | { kind: 'url'; api: 'kubeTM' | 'kubeWasm'; wasmUrl: string; wasmExecUrl: string };

const SHA = /^[0-9a-f]{64}$/;

/** Checks a time-machine.json; throws with the first problem. */
export function parseManifest(json: unknown): TMManifest {
  const m = json as Partial<TMManifest> | null;
  if (!m || typeof m !== 'object') throw new Error('time-machine.json: not an object');
  if (m.format !== FORMAT) throw new Error(`time-machine.json: unsupported format ${String(m.format)}`);
  if (typeof m.objects !== 'string') throw new Error('time-machine.json: objects is missing');
  if (!isEncoding(m.encoding)) throw new Error(`time-machine.json: unknown encoding ${String(m.encoding)}`);
  if (!m.versions || typeof m.versions !== 'object') throw new Error('time-machine.json: versions is missing');
  for (const [v, e] of Object.entries(m.versions)) {
    if (!/^v\d+\.\d+$/.test(v)) throw new Error(`time-machine.json: bad version ${v}`);
    if (!e || !['A', 'B', 'C', 'D'].includes(e.era)) throw new Error(`time-machine.json: ${v} has no era`);
    if (!SHA.test(e.wasm?.sha256 ?? '') || !(e.wasm.bytes > 0)) throw new Error(`time-machine.json: ${v} has a bad wasm object`);
    if (!SHA.test(e.wasmExec?.sha256 ?? '')) throw new Error(`time-machine.json: ${v} has a bad wasm_exec object`);
  }
  return m as TMManifest;
}

/** The source of one version in a parsed manifest at manifestUrl. */
export function sourceFromManifest(m: TMManifest, manifestUrl: string, version: string): WasmSource | null {
  const e = m.versions[version];
  if (!e) return null;
  const base = new URL(m.objects, manifestUrl).href;
  return { kind: 'object', api: 'kubeTM', base, wasm: e.wasm, encoding: m.encoding, wasmExecUrl: `${base}${e.wasmExec.sha256}.js` };
}

interface NodeBundleLite { objects: string; encoding?: Encoding; kubeWasm: ObjectRef; wasmExec: { sha256: string } }

/** The v1.37 control plane from a published kube-wasm node.json. */
export function sourceFromNode(b: NodeBundleLite, nodeUrl: string): WasmSource {
  const base = new URL(b.objects, nodeUrl).href;
  const encoding = b.encoding ?? 'zstd';
  return { kind: 'object', api: 'kubeWasm', base, wasm: b.kubeWasm, encoding, wasmExecUrl: `${base}${b.wasmExec.sha256}.js` };
}

/** The development overrides of a query string. */
export function devOverrides(search: string): { manifest?: string; dev?: string } {
  const q = new URLSearchParams(search);
  return { manifest: q.get('tm') ?? undefined, dev: q.get('tm-dev') ?? undefined };
}

export interface ResolveOptions {
  /** Page URL the relative addresses resolve against. */
  pageUrl: string;
  fetch?: typeof fetch;
  manifestUrl?: string;
  nodeUrl?: string;
  /** A directory of raw builds (tm-<version>.wasm, wasm_exec.js). */
  dev?: string;
}

async function json(f: typeof fetch, url: string): Promise<unknown | undefined> {
  const r = await f(url).catch(() => undefined);
  if (!r?.ok || !/json/.test(r.headers.get('content-type') ?? '')) return undefined;
  return r.json();
}

/**
 * Finds where the wasm of `version` is: the dev directory, the published
 * manifest, and for v1.37 the published kube-wasm node. Null when the
 * version is not published on this site.
 */
export async function resolveSource(version: string, o: ResolveOptions): Promise<WasmSource | null> {
  const f = o.fetch ?? fetch;
  if (o.dev) {
    const dir = new URL(o.dev.endsWith('/') ? o.dev : `${o.dev}/`, o.pageUrl).href;
    const wasmUrl = `${dir}tm-${version}.wasm`;
    const head = await f(wasmUrl, { method: 'HEAD' }).catch(() => undefined);
    if (head?.ok) return { kind: 'url', api: 'kubeTM', wasmUrl, wasmExecUrl: `${dir}wasm_exec.js` };
  }
  const manifestUrl = new URL(o.manifestUrl ?? TM_JSON, o.pageUrl).href;
  const m = await json(f, manifestUrl);
  if (m !== undefined) {
    const s = sourceFromManifest(parseManifest(m), manifestUrl, version);
    if (s) return s;
  }
  if (version === 'v1.37') {
    const nodeUrl = new URL(o.nodeUrl ?? NODE_JSON, o.pageUrl).href;
    const b = await json(f, nodeUrl);
    if (b !== undefined) return sourceFromNode(b as NodeBundleLite, nodeUrl);
  }
  return null;
}

/** Versions published in a manifest, plus v1.37 when the node is there; for the version picker. */
export async function publishedVersions(o: Omit<ResolveOptions, 'dev'>): Promise<Set<string>> {
  const f = o.fetch ?? fetch;
  const out = new Set<string>();
  const m = await json(f, new URL(o.manifestUrl ?? TM_JSON, o.pageUrl).href).catch(() => undefined);
  if (m !== undefined) {
    try {
      for (const v of Object.keys(parseManifest(m).versions)) out.add(v);
    } catch { /* a broken manifest publishes nothing */ }
  }
  if (!out.has('v1.37')) {
    const r = await f(new URL(o.nodeUrl ?? NODE_JSON, o.pageUrl).href, { method: 'HEAD' }).catch(() => undefined);
    if (r?.ok && /json/.test(r.headers.get('content-type') ?? '')) out.add('v1.37');
  }
  return out;
}
