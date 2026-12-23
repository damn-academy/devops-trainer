// Rendered lesson audio: the manifest a course authors (src/blocks/<course>/
// audio.json), the sidecar the TTS pipeline writes next to every Opus file
// (web/scripts/tts/render.py) and lookups the player needs. The content hash
// is computed here and in render.py the same way, so a test can tell that a
// clip's text changed after its audio was rendered.

export interface ManifestLine {
  /** A voice name of the manifest's `voices` table. */
  voice: string;
  text: string;
  speed?: number;
  /** Phrase groups rendered separately with a pause between them (shadowing models). */
  chunks?: string[];
}

export interface AudioManifest {
  course: string;
  engine: string;
  voices: Record<string, string>;
  clips: { id: string; lines: ManifestLine[] }[];
}

export interface TimedWord {
  /** The word as written, with the punctuation that follows it. */
  w: string;
  /** Start and end, seconds. */
  s: number;
  e: number;
  /** Index of the line of the clip. */
  line: number;
}

export interface TimedLine {
  speaker: string;
  voice: string;
  text: string;
  s: number;
  e: number;
}

export interface Sidecar {
  id: string;
  hash: string;
  engine: string;
  synthetic: boolean;
  duration: number;
  peaksPerSecond: number;
  /** Peak amplitude per bucket, 0…255. */
  peaks: number[];
  lines: TimedLine[];
  words: TimedWord[];
}

/** The same rows render.py hashes: `<voice id>|<speed>|<text>` per line, plus `|<chunk> / <chunk>` when a line is rendered in chunks. */
export function clipHashInput(manifest: AudioManifest, clip: AudioManifest['clips'][number]): string {
  return clip.lines.map((l) => `${manifest.voices[l.voice]}|${l.speed ?? 1}|${l.text}${l.chunks?.length ? `|${l.chunks.join(' / ')}` : ''}`).join('\n');
}

export async function clipHash(manifest: AudioManifest, clip: AudioManifest['clips'][number]): Promise<string> {
  const bytes = new TextEncoder().encode(clipHashInput(manifest, clip));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Where a clip lives on the site: /media/<course>/audio/<id>.opus and .json, from the site root like lesson images. */
export function clipUrl(course: string, id: string, ext: 'opus' | 'json'): string {
  return `${import.meta.env?.BASE_URL ?? '/'}media/${course}/audio/${id}.${ext}`;
}

const cache = new Map<string, Promise<Sidecar>>();

/** The sidecar of a clip, fetched once per page. */
export function loadSidecar(course: string, id: string): Promise<Sidecar> {
  const key = `${course}/${id}`;
  let p = cache.get(key);
  if (!p) {
    p = fetch(clipUrl(course, id, 'json')).then((r) => {
      if (!r.ok) throw new Error(`audio clip ${key} not found (${r.status})`);
      return r.json() as Promise<Sidecar>;
    });
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** Index of the word being spoken at time `t`, or -1 before the first and in pauses between words. */
export function wordAt(words: readonly TimedWord[], t: number): number {
  let lo = 0, hi = words.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (t < words[mid].s) hi = mid - 1;
    else if (t >= words[mid].e) lo = mid + 1;
    else return mid;
  }
  return -1;
}

/** The last word that started at or before `t` (for highlighting through a short pause). */
export function lastWordBefore(words: readonly TimedWord[], t: number): number {
  let lo = 0, hi = words.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid].s <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

/** The A–B loop: where playback jumps when it passes B. Null when the loop is not set or empty. */
export function loopJump(a: number | null, b: number | null, t: number): number | null {
  if (a === null || b === null || b - a < 0.2) return null;
  return t >= b || t < a - 0.05 ? a : null;
}

/** Speeds the player offers; pitch is preserved at every one. */
export const SPEEDS = [0.5, 0.75, 0.9, 1, 1.25] as const;

/** The next speed up or down from the current one, clamped to the list. */
export function stepSpeed(current: number, dir: 1 | -1): number {
  const i = SPEEDS.findIndex((s) => s >= current - 1e-9);
  const at = i < 0 ? SPEEDS.length - 1 : i;
  return SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, at + dir))];
}
