// What kube-apiserver's extension server does with objects of a custom kind
// (apiextensions-apiserver, compared with kube.wasm 1.37 in
// tests/fixtures/kube-wasm-m08): the versions a CRD serves and the one it
// stores, conversion between them (the None strategy changes only
// apiVersion), pruning by the structural schema and the unknown fields strict
// decoding reports, defaults, the OpenAPI checks (type, enum, minimum,
// maximum, required), x-kubernetes-validations rules in CEL with self and
// oldSelf, the status subresource, printer columns, categories and the
// schema `kubectl explain` reads.

import type { Cluster } from './cluster';
import { ApiError } from './cluster';
import { CelError, CelSyntaxError, compile, evaluate } from './cel';
import type { KindInfo } from './kinds';
import { clone, isObj, type Obj } from './util';

export const VERSION_RE = /^v\d+((alpha|beta)\d+)?$/;

/** Kubernetes' version priority: GA before beta before alpha, higher numbers first. */
export function versionOrder(a: string, b: string): number {
  const rank = (v: string) => {
    const m = /^v(\d+)(?:(alpha|beta)(\d+))?$/.exec(v);
    if (!m) return [3, 0, 0];
    return [m[2] === 'alpha' ? 2 : m[2] === 'beta' ? 1 : 0, -Number(m[1]), -Number(m[3] ?? 0)];
  };
  const [x, y] = [rank(a), rank(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return a.localeCompare(b);
}

export function crdOf(c: Cluster, info: Pick<KindInfo, 'plural' | 'group'>): Obj | undefined {
  return c.get('CustomResourceDefinition', undefined, `${info.plural}.${info.group}`);
}

export const versionsOf = (crd: Obj | undefined): Obj[] => (crd?.spec?.versions ?? []) as Obj[];
export const servedVersions = (crd: Obj | undefined): string[] => versionsOf(crd).filter((v) => v.served !== false).map((v) => v.name).sort(versionOrder);
export const storageVersion = (crd: Obj | undefined): string | undefined => versionsOf(crd).find((v) => v.storage)?.name;
export const versionEntry = (crd: Obj | undefined, version: string): Obj | undefined => versionsOf(crd).find((v) => v.name === version);
export const schemaOf = (crd: Obj | undefined, version: string): Obj | undefined => versionEntry(crd, version)?.schema?.openAPIV3Schema;
export const hasStatus = (crd: Obj | undefined, version: string): boolean => !!versionEntry(crd, version)?.subresources?.status;

/** The kind table entry of a CRD: its preferred version, names and categories. */
export function kindOfCrd(crd: Obj): KindInfo | undefined {
  const s = crd.spec;
  if (!s?.names?.kind || !s.group) return undefined;
  const version = servedVersions(crd)[0] ?? storageVersion(crd) ?? 'v1';
  return {
    kind: s.names.kind,
    group: s.group,
    version,
    plural: s.names.plural ?? s.names.kind.toLowerCase() + 's',
    singular: s.names.singular ?? s.names.kind.toLowerCase(),
    short: s.names.shortNames ?? [],
    namespaced: (s.scope ?? 'Namespaced') === 'Namespaced',
    custom: true,
    categories: s.names.categories ?? [],
  };
}

/** The deprecation warning a request through `version` gets, if the version is deprecated. */
export function deprecation(crd: Obj | undefined, version: string, kind: string, group: string): string | undefined {
  const v = versionEntry(crd, version);
  if (!v?.deprecated) return undefined;
  return v.deprecationWarning ?? `${group}/${version} ${kind} is deprecated`;
}

// ── schema walks ──

const ROOT_META = ['apiVersion', 'kind', 'metadata'];

/** Drops what the schema does not describe; collects the dropped paths (strict decoding reports them). */
export function prune(v: unknown, s: Obj | undefined, path: string, unknown: string[], root = false): unknown {
  if (!s || s['x-kubernetes-preserve-unknown-fields']) return v;
  if (Array.isArray(v)) return s.items ? v.map((x, i) => prune(x, s.items, `${path}[${i}]`, unknown)) : v;
  if (!isObj(v)) return v;
  if (s.additionalProperties && isObj(s.additionalProperties)) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, prune(x, s.additionalProperties, path ? `${path}.${k}` : k, unknown)]));
  }
  const props = (s.properties ?? {}) as Obj;
  const out: Obj = {};
  for (const [k, x] of Object.entries(v)) {
    const p = path ? `${path}.${k}` : k;
    if (root && ROOT_META.includes(k)) out[k] = x;
    else if (k in props) out[k] = prune(x, props[k], p, unknown);
    else unknown.push(p);
  }
  return out;
}

/** Fills in `default` values, from the outside in (an object default is itself defaulted). */
export function applySchemaDefaults(v: unknown, s: Obj | undefined): unknown {
  if (!s) return v;
  if (Array.isArray(v)) return s.items ? v.map((x) => applySchemaDefaults(x, s.items)) : v;
  if (!isObj(v)) return v;
  const props = (s.properties ?? {}) as Obj;
  const out: Obj = { ...v };
  for (const [k, sub] of Object.entries(props) as [string, Obj][]) {
    if (out[k] === undefined && sub.default !== undefined) out[k] = clone(sub.default);
    if (out[k] !== undefined) out[k] = applySchemaDefaults(out[k], sub);
  }
  return out;
}

interface FieldErr {
  type: 'Invalid' | 'Required' | 'NotSupported' | 'TypeInvalid' | 'Forbidden';
  text: string;
}

const jsonType = (v: unknown) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v);
const quote = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v));

/** The OpenAPI checks, in the order the apiextensions validator reports them. */
function checkSchema(v: unknown, s: Obj | undefined, path: string, errs: FieldErr[]): void {
  if (!s || v === undefined) return;
  const t = s.type;
  const actual = jsonType(v);
  if (t && t !== actual && !(t === 'number' && actual === 'integer')) {
    errs.push({ type: 'TypeInvalid', text: `${path}: Invalid value: "${actual}": ${path} in body must be of type ${t}: "${actual}"` });
    return;
  }
  if (s.enum && !(s.enum as unknown[]).some((e) => JSON.stringify(e) === JSON.stringify(v)))
    errs.push({ type: 'NotSupported', text: `${path}: Unsupported value: ${quote(v)}: supported values: ${(s.enum as unknown[]).map(quote).join(', ')}` });
  if (typeof v === 'number') {
    if (typeof s.minimum === 'number' && v < s.minimum) errs.push({ type: 'Invalid', text: `${path}: Invalid value: ${v}: ${path} in body should be greater than or equal to ${s.minimum}` });
    if (typeof s.maximum === 'number' && v > s.maximum) errs.push({ type: 'Invalid', text: `${path}: Invalid value: ${v}: ${path} in body should be less than or equal to ${s.maximum}` });
  }
  if (typeof v === 'string') {
    if (typeof s.maxLength === 'number' && v.length > s.maxLength) errs.push({ type: 'Invalid', text: `${path}: Too long: may not be more than ${s.maxLength} bytes` });
    if (typeof s.pattern === 'string' && !new RegExp(s.pattern).test(v)) errs.push({ type: 'Invalid', text: `${path}: Invalid value: ${quote(v)}: ${path} in body should match '${s.pattern}'` });
  }
  if (Array.isArray(v) && s.items) v.forEach((x, i) => checkSchema(x, s.items, `${path}[${i}]`, errs));
  if (isObj(v)) {
    for (const r of (s.required ?? []) as string[]) if (v[r] === undefined) errs.push({ type: 'Required', text: `${path ? `${path}.` : ''}${r}: Required value` });
    for (const [k, sub] of Object.entries((s.properties ?? {}) as Obj)) checkSchema(v[k], sub, path ? `${path}.${k}` : k, errs);
  }
}

/** Shows a CEL value the way the validator quotes the field in its message. */
const shown = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `"${typeof v}"`);

/** x-kubernetes-validations: every rule where its field is set; transition rules only when the old value is set too. */
function checkRules(v: unknown, old: unknown, s: Obj | undefined, path: string, errs: FieldErr[]): void {
  if (!s || v === undefined) return;
  for (const rule of (s['x-kubernetes-validations'] ?? []) as Obj[]) {
    const transition = /\boldSelf\b/.test(rule.rule);
    if (transition && old === undefined) continue;
    let ok: unknown;
    try {
      ok = evaluate(compile(rule.rule, ['self', 'oldSelf']), transition ? { self: v, oldSelf: old } : { self: v });
    } catch (e) {
      if (e instanceof CelError || e instanceof CelSyntaxError) {
        errs.push({ type: 'Invalid', text: `${path || '<nil>'}: Invalid value: "object": ${e instanceof CelSyntaxError ? e.report() : e.message} evaluating rule: ${rule.rule}` });
        continue;
      }
      throw e;
    }
    if (ok === true) continue;
    const msg = rule.message ?? `failed rule: ${rule.rule}`;
    const field = rule.fieldPath ? `${path}${rule.fieldPath}` : path;
    errs.push({ type: 'Invalid', text: isObj(v) || Array.isArray(v) ? `${field}: Invalid value: "object": ${msg}` : `${field}: Invalid value: ${shown(v)}: ${msg}` });
  }
  if (isObj(v)) for (const [k, sub] of Object.entries((s.properties ?? {}) as Obj)) checkRules(v[k], isObj(old) ? old[k] : undefined, sub, path ? `${path}.${k}` : k, errs);
  if (Array.isArray(v) && s.items) v.forEach((x, i) => checkRules(x, Array.isArray(old) ? old[i] : undefined, s.items, `${path}[${i}]`, errs));
}

// The real message quotes an object-valued rule target as "object"; the course's rules on spec print just the message.
const tidy = (t: string) => t.replace(/^(\S+): Invalid value: "object": /, '$1: Invalid value: ');

/** Throws the 422 the API server answers when an object breaks its CRD's schema or rules. */
export function validateCustom(c: Cluster, o: Obj, info: KindInfo, prev: Obj | undefined): void {
  const crd = crdOf(c, info);
  const version = storageVersion(crd);
  const schema = version ? schemaOf(crd, version) : undefined;
  if (!schema) return;
  const errs: FieldErr[] = [];
  const body = { ...o, metadata: undefined };
  checkSchema(body, schema, '', errs);
  // Type, enum and required errors stop the rules from running, and the answer says so.
  const blocking = errs.some((e) => e.type === 'Required' || e.type === 'NotSupported' || e.type === 'TypeInvalid');
  if (!blocking) checkRules(o.spec, prev?.spec, (schema.properties as Obj | undefined)?.spec, 'spec', errs);
  if (!blocking && hasStatus(crd, version!)) checkRules(o.status, prev?.status, (schema.properties as Obj | undefined)?.status, 'status', errs);
  if (!errs.length) return;
  const lines = errs.map((e) => tidy(e.text));
  if (blocking) lines.push('<nil>: Invalid value: null: some validation rules were not checked because the object was invalid; correct the existing errors to complete validation');
  const text = lines.length === 1 ? lines[0] : `\n${lines.map((l) => `* ${l}`).join('\n')}`;
  throw new ApiError(422, 'Invalid', `The ${info.kind} "${o.metadata.name}" is invalid: ${text}`, true);
}

// ── conversion ──

/** An object as the version `version` shows it: the None strategy changes apiVersion, then prunes by that version's schema. */
export function convert(c: Cluster, o: Obj, info: KindInfo, version: string): Obj {
  const crd = crdOf(c, info);
  const apiVersion = `${info.group}/${version}`;
  if (o.apiVersion === apiVersion) return o;
  const out = { ...clone(o), apiVersion };
  const schema = schemaOf(crd, version);
  return schema ? (prune(out, schema, '', [], true) as Obj) : out;
}

/**
 * A write of a custom object: strict decoding (unknown fields), conversion
 * to the storage version, pruning and defaults. `version` is the version the
 * request was made in.
 */
export function admitCustom(c: Cluster, o: Obj, info: KindInfo, version: string, prev: Obj | undefined, strict: boolean): Obj {
  const crd = crdOf(c, info);
  const schema = schemaOf(crd, version);
  let obj = o;
  if (schema) {
    const unknown: string[] = [];
    obj = prune(obj, schema, '', unknown, true) as Obj;
    if (strict && unknown.length)
      throw new ApiError(400, 'BadRequest', `${info.kind} in version "${version}" cannot be handled as a ${info.kind}: strict decoding error: ${unknown.map((u) => `unknown field "${u}"`).join(', ')}`);
    obj = applySchemaDefaults(obj, schema) as Obj;
  }
  const stored = storageVersion(crd) ?? version;
  obj = convert(c, { ...obj, apiVersion: `${info.group}/${version}` }, info, stored);
  const storedSchema = schemaOf(crd, stored);
  if (storedSchema && stored !== version) obj = applySchemaDefaults(obj, storedSchema) as Obj;
  // With the status subresource, writes to the object keep the old status; without it status is an ordinary field.
  if (hasStatus(crd, stored)) obj.status = prev?.status;
  if (obj.status === undefined) delete obj.status;
  return obj;
}

/** generation grows on every change but metadata (and status, with the status subresource). */
export function customGenerationChanged(c: Cluster, info: KindInfo, prev: Obj, next: Obj): boolean {
  const crd = crdOf(c, info);
  const strip = (o: Obj) => {
    const { metadata: _m, apiVersion: _a, ...rest } = o;
    if (hasStatus(crd, storageVersion(crd) ?? info.version)) delete rest.status;
    return rest;
  };
  return JSON.stringify(sortKeys(strip(prev))) !== JSON.stringify(sortKeys(strip(next)));
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (!isObj(v)) return v;
  return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
}

// ── printing ──

export interface Column {
  name: string;
  type: string;
  jsonPath: string;
  priority?: number;
}

export function printerColumns(c: Cluster, info: KindInfo, version = info.version): Column[] | undefined {
  const v = versionEntry(crdOf(c, info), version);
  return v?.additionalPrinterColumns as Column[] | undefined;
}

/** The OpenAPI type kubectl explain prints: <string>, <integer>, <Object>, <[]string>, <map[string]string>. */
function explainType(s: Obj): string {
  if (s.type === 'array') return `[]${s.items ? explainType(s.items) : 'Object'}`;
  if (s.type === 'object') return s.additionalProperties && isObj(s.additionalProperties) ? `map[string]${explainType(s.additionalProperties)}` : 'Object';
  return s.type ?? 'Object';
}

/** kubectl explain for a custom kind, from its CRD's schema in the preferred version. */
export function explainCustom(c: Cluster, info: KindInfo, path: string[]): string {
  const crd = crdOf(c, info);
  let s = schemaOf(crd, info.version);
  if (!s) return `GROUP:      ${info.group}\nKIND:       ${info.kind}\nVERSION:    ${info.version}\n\nDESCRIPTION:\n    <empty>\n`;
  let req = false;
  for (const p of path) {
    const props = (s!.type === 'array' ? s!.items?.properties : s!.properties) as Obj | undefined;
    if (!props?.[p]) throw new ApiError(0, '', `error: field "${p}" does not exist`, true);
    req = ((s!.type === 'array' ? s!.items?.required : s!.required) ?? []).includes(p);
    s = props[p];
  }
  const target = s!.type === 'array' ? s!.items : s!;
  let out = `GROUP:      ${info.group}\nKIND:       ${info.kind}\nVERSION:    ${info.version}\n\n`;
  if (path.length) out += `FIELD: ${path[path.length - 1]} <${explainType(s!)}>${req ? ' -required-' : ''}\n\n`;
  if (s!.enum) out += `ENUM:\n${(s!.enum as unknown[]).map((e) => `    ${e}`).join('\n')}\n\n`;
  out += `\nDESCRIPTION:\n    ${s!.description ?? '<empty>'}\n`;
  const props = Object.entries((target?.properties ?? {}) as Obj).sort(([a], [b]) => a.localeCompare(b));
  if (props.length) {
    out += 'FIELDS:\n';
    const required: string[] = target.required ?? [];
    for (const [n, f] of props as [string, Obj][]) {
      out += `  ${n}\t<${explainType(f)}>${required.includes(n) ? ' -required-' : ''}\n`;
      if (f.enum) out += `  enum: ${(f.enum as unknown[]).join(', ')}\n`;
      out += `    ${f.description ?? '<no description>'}\n\n`;
    }
    out += '\n';
  }
  return out;
}
