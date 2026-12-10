// The load model of DuckEats: every pod counts the requests it handles, and
// its CPU usage follows the request rate (about RPS_CPU_MILLI millicores per
// request per second) up to the pod's CPU limit. Latency rises as usage nears
// the limit; past the limit the pod sheds the requests it cannot serve with
// 503, the way an overloaded server with a bounded queue does.
//
// StatsHub keeps the service-wide view (requests, latency, errors per second
// over the last minutes) that the dashboard and the facts read.

/** CPU a pod spends per request per second, millicores. */
export const RPS_CPU_MILLI = 40;
/** CPU of an idle pod, millicores. */
export const IDLE_CPU_MILLI = 2;
/** Memory of an idle pod and per request per second, MiB. */
export const IDLE_MEM_MIB = 48;
export const MEM_PER_RPS_MIB = 0.4;
/** Latency of a request on an idle pod, ms. */
export const BASE_LATENCY_MS = 6;
/** The rate is averaged over this many whole seconds. */
const RATE_WINDOW_S = 3;

/** Parses a Kubernetes CPU quantity to millicores ('250m', '1', '0.5', '1500000n'). */
export function cpuMilli(q: string | number | undefined): number {
  if (q === undefined || q === '') return 0;
  const s = String(q);
  if (s.endsWith('m')) return Number(s.slice(0, -1));
  if (s.endsWith('n')) return Number(s.slice(0, -1)) / 1e6;
  if (s.endsWith('u')) return Number(s.slice(0, -1)) / 1e3;
  return Number(s) * 1000;
}

/** Parses a Kubernetes memory quantity to MiB. */
export function memMiB(q: string | number | undefined): number {
  if (q === undefined || q === '') return 0;
  const m = /^([\d.]+)([A-Za-z]*)$/.exec(String(q));
  if (!m) return 0;
  const n = Number(m[1]);
  const mult: Record<string, number> = { '': 1 / 1048576, k: 1000 / 1048576, Ki: 1 / 1024, M: 1e6 / 1048576, Mi: 1, G: 1e9 / 1048576, Gi: 1024, T: 1e12 / 1048576, Ti: 1048576 };
  return n * (mult[m[2]] ?? 1);
}

/** Requests per second of one pod over whole seconds, on lab time. */
export class RateCounter {
  private buckets = new Map<number, number>();
  constructor(private now: () => number) {}
  hit(): void {
    const s = Math.floor(this.now() / 1000);
    this.buckets.set(s, (this.buckets.get(s) ?? 0) + 1);
    if (this.buckets.size > 20) for (const k of this.buckets.keys()) if (k < s - 10) this.buckets.delete(k);
  }
  rps(): number {
    const s = Math.floor(this.now() / 1000);
    let n = 0;
    for (let i = 1; i <= RATE_WINDOW_S; i++) n += this.buckets.get(s - i) ?? 0;
    // The current second counts in proportion to how much of it has passed, so the rate reacts fast.
    const frac = (this.now() % 1000) / 1000;
    const cur = this.buckets.get(s) ?? 0;
    return (n + cur) / (RATE_WINDOW_S + frac);
  }
}

export interface PodLoad {
  /** CPU the pod would need for its traffic, millicores. */
  demand: number;
  /** CPU it gets: the demand, capped by the limit. */
  usage: number;
  /** usage / limit, 0..1. */
  saturation: number;
  memory: number;
}

export function podLoad(rps: number, limitMilli: number): PodLoad {
  const demand = IDLE_CPU_MILLI + rps * RPS_CPU_MILLI;
  const limit = limitMilli > 0 ? limitMilli : Infinity;
  const usage = Math.min(demand, limit);
  return { demand, usage, saturation: Number.isFinite(limit) ? usage / limit : 0, memory: IDLE_MEM_MIB + rps * MEM_PER_RPS_MIB };
}

/**
 * The fate of one request on a pod with this load: its latency and whether
 * the pod sheds it. rnd is a uniform random number in [0, 1).
 */
export function requestOutcome(load: PodLoad, limitMilli: number, rnd: number): { latencyMs: number; shed: boolean } {
  const jitter = 0.8 + 0.4 * rnd;
  if (!(limitMilli > 0) || load.demand <= limitMilli) {
    const u = Math.min(load.demand / (limitMilli > 0 ? limitMilli : load.demand * 4), 1);
    // A queue that fills as the CPU nears the limit: 6 ms idle, ~30 ms at 90 %, 60 ms at 100 %.
    return { latencyMs: (BASE_LATENCY_MS / (1 - 0.9 * u)) * jitter, shed: false };
  }
  const over = load.demand / limitMilli;
  // Over the limit the queue is full: the pod serves what its CPU allows, slowly, and sheds the rest.
  return { latencyMs: Math.min(60 * over * over, 2000) * jitter, shed: rnd < 1 - 1 / over };
}

export interface Sample {
  t: number;
  latencyMs: number;
  ok: boolean;
}

/** Per-second series of the whole service. */
export interface SecondStats {
  rps: number;
  p95: number;
  errorRate: number;
}

/** The service-wide request log: the last few minutes, aggregated per second. */
export class StatsHub {
  private seconds = new Map<number, { n: number; errors: number; lat: number[] }>();
  constructor(private now: () => number, private keepSeconds = 300) {}

  record(latencyMs: number, ok: boolean): void {
    const s = Math.floor(this.now() / 1000);
    let b = this.seconds.get(s);
    if (!b) {
      b = { n: 0, errors: 0, lat: [] };
      this.seconds.set(s, b);
      for (const k of this.seconds.keys()) if (k < s - this.keepSeconds) this.seconds.delete(k);
    }
    b.n++;
    if (!ok) b.errors++;
    if (b.lat.length < 2000) b.lat.push(latencyMs);
  }

  /** Stats of the last `window` whole seconds (the current one excluded). */
  window(window = 5): SecondStats {
    const s = Math.floor(this.now() / 1000);
    let n = 0;
    let errors = 0;
    const lat: number[] = [];
    for (let i = 1; i <= window; i++) {
      const b = this.seconds.get(s - i);
      if (!b) continue;
      n += b.n;
      errors += b.errors;
      lat.push(...b.lat);
    }
    return { rps: n / window, p95: percentile(lat, 95), errorRate: n ? errors / n : 0 };
  }

  /** One value per second for the last `n` seconds, oldest first. */
  series(n: number, field: keyof SecondStats): number[] {
    const s = Math.floor(this.now() / 1000);
    const out: number[] = [];
    for (let i = n; i >= 1; i--) {
      const b = this.seconds.get(s - i);
      if (!b) out.push(0);
      else if (field === 'rps') out.push(b.n);
      else if (field === 'errorRate') out.push(b.n ? b.errors / b.n : 0);
      else out.push(percentile(b.lat, 95));
    }
    return out;
  }
}

export function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const v = [...values].sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.ceil((p / 100) * v.length) - 1)];
}
