// Moving progress between devices by a link. Everything after `#` stays in
// the browser: it is never sent to the web server.
//
//   #/p/2<payload>   the compact progress itself: format 2, deflated, base64url;
//   #/p/<id>.<key>   a short code: the same bytes encrypted with AES-GCM under
//                    <key> and kept for seven days by the feedback service,
//                    which receives only ciphertext and never sees the key;
//   #/settings?transfer=<payload>   format 1 links (the whole export, gzip), still read.
//
// The compact format keeps what rebuilds progress: telemetry that nothing
// replays is left out, repeated no-op events are dropped, and the log is
// stored column-wise per event kind without event ids. The receiving store
// recognises an event it already has by its content (eventSignature), so a
// link and a later progress file from the same device never double-count.

import { essentialFields, eventSignature, EXPORT_FORMAT } from './store';
export { eventSignature };
import type { StoreEvent } from './types';

const MAX_BYTES = 5_000_000;
/** How long a transfer link stays valid. */
export const LINK_TTL = 7 * 24 * 60 * 60_000;
/** Format 1 links lived for 15 minutes. */
export const TRANSFER_TTL = 15 * 60_000;
/** Above this length a link is awkward in a messenger and too dense for a QR code. */
export const LONG_LINK = 1500;

/** Events that nothing replays: reminders, export marks, start-up and click telemetry. */
const DROPPED = new Set([
  'reminder.shown', 'reminder.dismissed', 'progress.export', 'progress.import', 'mentor.ask', 'hint.open',
  'x.netlab.start', 'x.lab.start', 'x.v86.boot', 'x.cloudlab.action',
  'x.net.envelopes-message', 'x.net.envelopes-layer', 'x.obs.query', 'x.obs.logquery', 'x.obs.tracesearch',
]);
/** Recently opened pages the mentor and the exam review look at. */
const DOC_TRAIL = 50;
/** Feedback messages travel as a short preview: the thread itself stays on the server. */
const FOLLOW_PREVIEW = 120;

// ── bytes ──

export function toBase64url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function fromBase64url(text: string): Uint8Array {
  if (!/^[\w-]*$/.test(text)) throw new Error('Invalid transfer');
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
}

async function squeeze(bytes: Uint8Array, format: CompressionFormat): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Inflate with a cap on the output, so a tiny hostile link cannot fill the memory. */
async function inflate(bytes: Uint8Array, format: CompressionFormat): Promise<string> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) throw new Error('Progress is too large');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return new Blob(chunks as BlobPart[]).text();
}

// ── format 2: the compact log ──

interface Compact {
  v: 2;
  /** Expiry, in minutes since the epoch. */
  x: number;
  /** Minute of the first event, since the epoch. */
  t: number;
  /** Per kind: [kind, ...field names]. */
  k: string[][];
  /** Per event, in time order: its kind index. */
  o: number[];
  /** Per event: minutes since the previous event, or the ISO time itself when it is not a plain UTC time. */
  d: (number | string)[];
  /** Per kind, per field: the values of that kind's events in order, null where an event has none. Columns deflate best. */
  c: unknown[][][];
  /** Followed feedback threads: [id, token, 1 for a letter to the author, message preview]. */
  f: [string, string, number, string][];
}

type Follow = { id?: unknown; token?: unknown; type?: unknown; message?: unknown };

const byTime = (a: StoreEvent, b: StoreEvent) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** The events of `events` that rebuild the same progress, in time order. */
export function essentialEvents(events: readonly StoreEvent[]): StoreEvent[] {
  const sorted = events.filter((e) => e && typeof e.kind === 'string' && typeof e.t === 'string' && !DROPPED.has(e.kind)).sort(byTime);
  const keep = sorted.map(() => true);
  const opened = new Map<string, number>();
  const worked = new Set<string>();
  const sections = new Set<string>();
  const explainers = new Map<string, { max: number; total: number; last: number }>();
  const docs: number[] = [];
  sorted.forEach((e, i) => {
    if (e.kind === 'lesson.open') {
      if (opened.has(e.lesson)) keep[i] = false;
      else opened.set(e.lesson, i);
    } else if (e.kind === 'section.done' || e.kind === 'lesson.done') {
      // Either of them opens the lesson record itself, so its first visit is redundant.
      worked.add(e.lesson);
      if (e.kind === 'section.done') {
        const key = `${e.lesson}\u0000${e.section}`;
        if (sections.has(key)) keep[i] = false;
        sections.add(key);
      }
    } else if (e.kind === 'explainer.step') {
      // Replay takes the highest step and the latest total: one event per explainer carries both.
      const x = explainers.get(e.explainer);
      if (x !== undefined) keep[x.last] = false;
      explainers.set(e.explainer, { max: Math.max(x?.max ?? -Infinity, e.step), total: e.total, last: i });
    } else if (e.kind === 'doc.open') docs.push(i);
  });
  for (const [lesson, i] of opened) if (worked.has(lesson)) keep[i] = false;
  for (const i of docs.slice(0, -DOC_TRAIL)) keep[i] = false;
  return sorted.flatMap((e, i): StoreEvent[] => {
    if (!keep[i]) return [];
    if (e.kind !== 'explainer.step') return [e];
    const x = explainers.get(e.explainer)!;
    return [x.max === e.step ? e : { ...e, step: x.max }];
  });
}

/** Format 2 data for a progress export (the JSON of `store.exportJSON`, optionally with `feedback`). */
export function compactProgress(exportJson: string, now = Date.now()): Compact {
  const data = JSON.parse(exportJson) as { events?: StoreEvent[]; feedback?: Follow[] };
  const events = essentialEvents(Array.isArray(data.events) ? data.events : []);
  const kinds: string[][] = [];
  const index = new Map<string, number>();
  for (const e of events) {
    let i = index.get(e.kind);
    if (i === undefined) index.set(e.kind, (i = kinds.push([e.kind]) - 1));
    for (const [f] of essentialFields(e)) if (!kinds[i].includes(f)) kinds[i].push(f);
  }
  // Time to the minute: replay needs no finer, and eventSignature matches by the minute.
  const minute = (t: string) => {
    const ms = Date.parse(t);
    return Number.isFinite(ms) && new Date(ms).toISOString() === t ? Math.floor(ms / 60_000) : null;
  };
  let prev = events.length ? (minute(events[0].t) ?? 0) : 0;
  const first = prev;
  const order: number[] = [];
  const times: (number | string)[] = [];
  const columns = kinds.map((k) => k.slice(1).map(() => [] as unknown[]));
  for (const e of events) {
    const k = index.get(e.kind)!;
    const m = minute(e.t);
    order.push(k);
    if (m === null) times.push(e.t);
    else {
      times.push(m - prev);
      prev = m;
    }
    const fields = new Map(essentialFields(e));
    kinds[k].slice(1).forEach((f, i) => columns[k][i].push(fields.get(f) ?? null));
  }
  const follows = (Array.isArray(data.feedback) ? data.feedback : [])
    .filter((f) => typeof f?.id === 'string' && typeof f.token === 'string')
    .map((f) => [f.id, f.token, f.type === 'contact' ? 1 : 0, typeof f.message === 'string' ? f.message.slice(0, FOLLOW_PREVIEW) : ''] as [string, string, number, string]);
  return { v: 2, x: Math.ceil((now + LINK_TTL) / 60_000), t: first, k: kinds, o: order, d: times, c: columns, f: follows };
}

/** A stable 64-bit FNV-1a hash in hex, for ids of events restored from a link. */
function fnv(text: string): string {
  let a = 0x811c9dc5, b = 0x050c5d1f;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x01000193) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

/** Back to the progress file format, which `store.importJSON` and `importFeedback` read. */
export function expandProgress(c: Compact, now = Date.now()): string {
  if (!c || c.v !== 2 || !Number.isFinite(c.x) || !Number.isFinite(c.t) || !Array.isArray(c.k) || !Array.isArray(c.o) || !Array.isArray(c.d) || !Array.isArray(c.c)) throw new Error('Invalid transfer');
  if (c.x * 60_000 <= now || c.x * 60_000 > now + LINK_TTL + 60_000) throw new Error('Expired transfer');
  if (c.o.length !== c.d.length || c.c.length !== c.k.length) throw new Error('Invalid transfer');
  if (!c.k.every((k, i) => Array.isArray(k) && k.length > 0 && k.every((s) => typeof s === 'string' && s.length <= 80) && Array.isArray(c.c[i]) && c.c[i].length === k.length - 1 && c.c[i].every(Array.isArray))) throw new Error('Invalid transfer');
  const cursor = c.k.map(() => 0);
  let at = c.t;
  let inMinute = 0;
  const events: StoreEvent[] = c.o.map((k, n) => {
    if (!Number.isInteger(k) || !c.k[k]) throw new Error('Invalid transfer');
    const [kind, ...fields] = c.k[k];
    const row = cursor[k]++;
    const when = c.d[n];
    let t: string;
    if (typeof when === 'number' && Number.isInteger(when)) {
      // Events of one minute keep their order through the milliseconds.
      inMinute = when === 0 ? Math.min(inMinute + 1, 59_999) : 0;
      at += when;
      t = new Date(at * 60_000 + inMinute).toISOString();
    } else if (typeof when === 'string') t = when;
    else throw new Error('Invalid transfer');
    const e: Record<string, unknown> = { kind };
    fields.forEach((f, i) => {
      const v = c.c[k][i][row];
      if (v !== null && v !== undefined && f !== 'kind' && f !== 'id' && f !== 't') e[f] = v;
    });
    e.t = t;
    const full = e as unknown as StoreEvent;
    // The same link always gives the same ids, so opening it twice adds nothing.
    full.id = `${Date.parse(t).toString(36)}-c-${fnv(`${n}\u0000${eventSignature(full)}`)}`;
    return full;
  });
  const feedback = (Array.isArray(c.f) ? c.f : [])
    .filter((f) => Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'string')
    .map(([id, token, type, message]) => ({ id, token, type: type === 1 ? 'contact' : 'report', message: typeof message === 'string' ? message : '', context: {} }));
  return JSON.stringify({ format: EXPORT_FORMAT, exportedAt: new Date(now).toISOString(), events, feedback });
}

/** The deflated bytes of format 2, the same for a link and for a short code. */
export async function packProgress(exportJson: string, now = Date.now()): Promise<Uint8Array> {
  return squeeze(new TextEncoder().encode(JSON.stringify(compactProgress(exportJson, now))), 'deflate-raw');
}

export async function unpackProgress(bytes: Uint8Array, now = Date.now()): Promise<string> {
  let data: Compact;
  try {
    data = JSON.parse(await inflate(bytes, 'deflate-raw'));
  } catch {
    throw new Error('Invalid transfer');
  }
  return expandProgress(data, now);
}

/** The part of a link after `#/p/`. */
export async function encodeLink(exportJson: string, now = Date.now()): Promise<string> {
  return '2' + toBase64url(await packProgress(exportJson, now));
}

/** A short code, `<id>.<key>`, or format 2 itself. */
export const isShortCode = (payload: string): boolean => /^[a-z0-9]{10}\.[\w-]{22}$/.test(payload);

/** Progress file JSON from an inline payload: format 2 (`2…`) or format 1 (gzip). */
export async function decodeLink(payload: string, now = Date.now()): Promise<string> {
  if (payload.length > 64_000 || !/^[\w-]+$/.test(payload)) throw new Error('Invalid transfer');
  if (payload.startsWith('2')) return unpackProgress(fromBase64url(payload.slice(1)), now);
  return decodeTransfer(payload, now);
}

// ── short codes: encrypted in the browser, kept by the feedback service ──

/** Encrypt packed progress with a fresh random key; the blob is IV followed by ciphertext. */
export async function seal(bytes: Uint8Array): Promise<{ blob: Uint8Array; key: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes as BufferSource));
  const blob = new Uint8Array(iv.length + sealed.length);
  blob.set(iv);
  blob.set(sealed, iv.length);
  return { blob, key: toBase64url(raw) };
}

export async function unseal(blob: Uint8Array, key: string): Promise<Uint8Array> {
  const raw = fromBase64url(key);
  if (raw.length !== 16 || blob.length < 29) throw new Error('Invalid transfer');
  const k = await crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: blob.slice(0, 12) as BufferSource }, k, blob.slice(12) as BufferSource));
}

/** Upload sealed progress and return the short code for the link. */
export async function shortCode(exportJson: string, service: string, now = Date.now()): Promise<string> {
  const { blob, key } = await seal(await packProgress(exportJson, now));
  const res = await fetch(service, {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/octet-stream' },
    body: blob as BodyInit, signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Transfer upload failed: ${res.status}`);
  const { id } = (await res.json()) as { id?: unknown };
  if (typeof id !== 'string' || !/^[a-z0-9]{10}$/.test(id)) throw new Error('Invalid transfer id');
  return `${id}.${key}`;
}

/** Why fetching a short code failed: it is gone (expired or never existed) or the network failed. */
export class TransferGone extends Error {}

export async function resolveShortCode(code: string, service: string, now = Date.now()): Promise<string> {
  const [id, key] = code.split('.');
  const res = await fetch(`${service}/${id}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15_000) });
  if (res.status === 404) throw new TransferGone('Transfer expired');
  if (!res.ok) throw new Error(`Transfer download failed: ${res.status}`);
  let bytes: Uint8Array;
  try {
    bytes = await unseal(new Uint8Array(await res.arrayBuffer()), key);
  } catch {
    throw new TransferGone('Transfer cannot be decrypted');
  }
  return unpackProgress(bytes, now);
}

// ── format 1, read for links made by older builds ──

export async function encodeTransfer(json: string, now = Date.now()): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify({ expires: now + TRANSFER_TTL, json }));
  if (raw.length > MAX_BYTES) throw new Error('Progress is too large');
  return toBase64url(await squeeze(raw, 'gzip'));
}

export async function decodeTransfer(payload: string, now = Date.now()): Promise<string> {
  if (payload.length > 64_000 || !/^[\w-]+$/.test(payload)) throw new Error('Invalid transfer');
  const data = JSON.parse(await inflate(fromBase64url(payload), 'gzip'));
  if (!Number.isFinite(data.expires) || data.expires <= now || data.expires > now + TRANSFER_TTL || typeof data.json !== 'string') throw new Error('Expired or invalid transfer');
  return data.json;
}
