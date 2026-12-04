// The cron schedules of CronJob, as kube-controller-manager reads them with
// robfig/cron v3 (ParseStandard): five fields with lists, ranges, steps and
// names, the @yearly/@monthly/@weekly/@daily/@hourly descriptors and
// "@every <duration>". Day-of-month and day-of-week are ORed when both are
// restricted, as in Vixie cron. Times are matched in spec.timeZone (IANA)
// or in the controller manager's zone, UTC on a k3s node.

import { parseDuration } from './util';

interface Spec {
  minute: Set<number>;
  hour: Set<number>;
  dom: Set<number>;
  month: Set<number>;
  dow: Set<number>;
  domStar: boolean;
  dowStar: boolean;
}

export type Schedule = { kind: 'cron'; spec: Spec; tz?: string } | { kind: 'every'; ms: number };

const BOUNDS: [number, number, Record<string, number>?][] = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12, { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }],
  [0, 6, { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }],
];

const DESCRIPTORS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

function field(text: string, i: number): Set<number> {
  const [lo, hi, names] = BOUNDS[i];
  const out = new Set<number>();
  const num = (s: string): number => {
    const n = names?.[s.toLowerCase()] ?? (/^\d+$/.test(s) ? Number(s) : NaN);
    if (Number.isNaN(n)) throw new Error(`failed to parse int from ${s}: strconv.Atoi: parsing "${s}": invalid syntax`);
    return n;
  };
  for (const part of text.split(',')) {
    const [range, stepText] = part.split('/');
    let start: number;
    let end: number;
    if (range === '*' || range === '?') {
      start = lo;
      end = hi;
    } else if (range.includes('-')) {
      const [a, b] = range.split('-');
      start = num(a);
      end = num(b);
    } else {
      start = num(range);
      end = stepText !== undefined ? hi : start;
    }
    const step = stepText === undefined ? 1 : num(stepText);
    if (start < lo) throw new Error(`beginning of range (${start}) below minimum (${lo}): ${part}`);
    if (end > hi) throw new Error(`end of range (${end}) above maximum (${hi}): ${part}`);
    if (start > end) throw new Error(`beginning of range (${start}) beyond end of range (${end}): ${part}`);
    if (step === 0) throw new Error(`step of range should be a positive number: ${part}`);
    for (let v = start; v <= end; v += step) out.add(v);
  }
  return out;
}

/** Parse a schedule; throws with robfig's wording. */
export function parseSchedule(raw: string, timeZone?: string): Schedule {
  let text = raw.trim();
  let tz = timeZone;
  const tzm = /^(?:CRON_)?TZ=(\S+)\s+(.*)$/.exec(text);
  if (tzm) {
    tz = tzm[1];
    text = tzm[2];
    if (!validTimeZone(tz)) throw new Error(`provided bad location ${tz}: unknown time zone ${tz}`);
  }
  if (text.startsWith('@every ')) {
    const ms = parseDuration(text.slice(7).trim());
    if (!ms || Number.isNaN(ms)) throw new Error(`failed to parse duration ${text}: time: invalid duration "${text.slice(7).trim()}"`);
    return { kind: 'every', ms: Math.max(1000, ms) };
  }
  if (text.startsWith('@')) {
    if (!DESCRIPTORS[text]) throw new Error(`unrecognized descriptor: ${text}`);
    text = DESCRIPTORS[text];
  }
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length !== 5) throw new Error(`expected exactly 5 fields, found ${parts.length}: [${parts.join(' ')}]`);
  const sets = parts.map((p, i) => field(p, i));
  // 7 is Sunday too in Vixie cron; robfig rejects it (range 0-6), so do we.
  return { kind: 'cron', tz, spec: { minute: sets[0], hour: sets[1], dom: sets[2], month: sets[3], dow: sets[4], domStar: parts[2] === '*' || parts[2] === '?', dowStar: parts[4] === '*' || parts[4] === '?' } };
}

export function cronError(raw: string): string | undefined {
  try {
    parseSchedule(raw);
    return undefined;
  } catch (e) {
    return (e as Error).message;
  }
}

export function validTimeZone(tz: unknown): boolean {
  if (typeof tz !== 'string' || !tz) return false;
  if (tz === 'Local') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Wall-clock fields of an instant in a zone (UTC without one). */
function wall(ms: number, tz?: string): { minute: number; hour: number; dom: number; month: number; dow: number } {
  if (!tz || tz === 'UTC' || tz === 'Etc/UTC') {
    const d = new Date(ms);
    return { minute: d.getUTCMinutes(), hour: d.getUTCHours(), dom: d.getUTCDate(), month: d.getUTCMonth() + 1, dow: d.getUTCDay() };
  }
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', minute: 'numeric', hour: 'numeric', day: 'numeric', month: 'numeric', weekday: 'short' });
    formatters.set(tz, f);
  }
  const parts: Record<string, string> = {};
  for (const p of f.formatToParts(new Date(ms))) parts[p.type] = p.value;
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return { minute: Number(parts.minute), hour: Number(parts.hour) % 24, dom: Number(parts.day), month: Number(parts.month), dow };
}

function matches(s: Spec, ms: number, tz?: string): boolean {
  const w = wall(ms, tz);
  if (!s.minute.has(w.minute) || !s.hour.has(w.hour) || !s.month.has(w.month)) return false;
  const dom = s.dom.has(w.dom);
  const dow = s.dow.has(w.dow);
  return s.domStar || s.dowStar ? dom && dow : dom || dow;
}

// Scanning minute by minute is cheap, but a controller ticks every virtual
// second, so the scan is remembered per (schedule, start) and only extended.
const scans = new Map<string, { to: number; last?: number; first?: number }>();

/**
 * The scheduled times in (after, now]: the most recent one, the earliest one
 * and how many there were (robfig's Next() walked forward, as
 * mostRecentScheduleTime does).
 */
export function scheduledTimes(sched: Schedule, after: number, now: number, key: string): { last?: number; first?: number } {
  if (sched.kind === 'every') {
    const first = after + sched.ms;
    if (first > now) return {};
    const n = Math.floor((now - after) / sched.ms);
    return { first, last: after + n * sched.ms };
  }
  const minute = 60_000;
  const start = Math.floor(after / minute) * minute + minute;
  const end = Math.floor(now / minute) * minute;
  const k = `${key}|${after}`;
  let scan = scans.get(k);
  if (!scan || scan.to > end) scan = { to: start - minute };
  if (scans.size > 500) scans.clear();
  for (let t = Math.max(start, scan.to + minute); t <= end; t += minute) {
    if (matches(sched.spec, t, sched.tz)) {
      scan.first ??= t;
      scan.last = t;
    }
  }
  scan.to = Math.max(scan.to, end);
  scans.set(k, scan);
  return { first: scan.first, last: scan.last };
}

/** time.Format(time.RFC3339) of an instant in a zone: 2026-11-18T09:01:00Z, 2026-11-18T12:01:00+03:00. */
export function rfc3339In(ms: number, tz?: string): string {
  const p = (n: number) => String(n).padStart(2, '0');
  if (!tz || tz === 'UTC' || tz === 'Etc/UTC') return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const parts: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(ms))) parts[x.type] = x.value;
  const local = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour) % 24, Number(parts.minute), Number(parts.second));
  const off = Math.round((local - Math.floor(ms / 1000) * 1000) / 60_000);
  const sign = off < 0 ? '-' : '+';
  const a = Math.abs(off);
  return `${parts.year}-${p(Number(parts.month))}-${p(Number(parts.day))}T${p(Number(parts.hour) % 24)}:${p(Number(parts.minute))}:${p(Number(parts.second))}${sign}${p(Math.floor(a / 60))}:${p(a % 60)}`;
}

/** The next scheduled time after an instant (for describe and the trainer). */
export function nextTime(sched: Schedule, after: number): number | undefined {
  if (sched.kind === 'every') return after + sched.ms;
  const minute = 60_000;
  let t = Math.floor(after / minute) * minute + minute;
  for (let i = 0; i < 366 * 24 * 60; i++, t += minute) if (matches(sched.spec, t, sched.tz)) return t;
  return undefined;
}
