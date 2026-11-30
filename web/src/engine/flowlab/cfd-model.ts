// Pure part of the CFD live model (cfd-live.ts): a fixed-seed run of the S1
// team for 15 days under a chosen WIP policy, optionally with the tester ill
// from day 8, and the readings a learner takes off the chart at a day: WIP as
// the vertical distance, cycle time as the horizontal distance, throughput,
// and Little's law. No DOM here, so the numbers are testable in node.

import { peopleAt } from './bots';
import { S1 } from './scenarios';
import { act, createState, endDay, workColumns } from './sim';
import { randInt } from './rng';
import type { CardSpec, Scenario, Stage, State, WorkStage } from './types';

/** The seed of the model: fixed, so the picture is the same for every learner. */
export const CFD_SEED = 7;
/** The day the tester falls ill when the model is broken. */
export const ILL_FROM = 8;

/**
 * WIP policy of the run: `off` is how teams work without limits (everybody
 * keeps up to three cards going), `loose` is people on the stage + 2, `tight`
 * is people on the stage + 1 (the reference rule of flowlab).
 */
export type WipMode = 'off' | 'loose' | 'tight';
export const WIP_MODES: readonly WipMode[] = ['off', 'loose', 'tight'];

export interface CfdOpts {
  wip: WipMode;
  ill: boolean;
}

export interface CfdRun {
  sc: Scenario;
  state: State;
  /** In-progress columns, board order. */
  work: Stage[];
  /** The limit of each in-progress column, null when there is none. */
  limits: Partial<Record<Stage, number | null>>;
}

/** Tunables of the model; PARAMS are the values the lesson uses. */
export interface CfdParams {
  /** Points a day per role (fixed, no dice). */
  capacity: Record<string, number>;
  seed: number;
  /** Without limits, the cards each person keeps going at once (the habit of a team without limits). */
  offPerPerson: number;
  /** Without limits, testing takes whatever developers hand over (true) or also keeps offPerPerson cards per tester. */
  offOpenTest: boolean;
  /** Points of work per stage for every card (initial backlog and arrivals), drawn by seed. */
  work: Partial<Record<WorkStage, [number, number]>>;
}

export const PARAMS: CfdParams = { capacity: { PO: 5, 'DEV-1': 4.5, 'DEV-2': 4.5, QA: 5 }, seed: 1, offPerPerson: 3, offOpenTest: true, work: { analysis: [1, 1], dev: [3, 4], test: [1, 2] } };

/** The S1 team without dilemmas; with `ill` the tester is away from ILL_FROM to the end. */
export function cfdScenario(ill: boolean, prm: CfdParams = PARAMS): Scenario {
  return {
    ...S1,
    id: 'cfd-model',
    dilemmas: [],
    // Fixed capacities instead of dice: the bands come out smooth enough to read the distances by eye.
    deterministic: true,
    backlog: S1.backlog.map((c, i) => ({ ...c, work: drawWork(prm, `bk:${i}`) })),
    arrivals: { ...S1.arrivals!, work: prm.work },
    people: S1.people.map((p) => ({ ...p, die: [prm.capacity[p.role] ?? 3], ...(ill && p.role === 'QA' ? { away: [[ILL_FROM, S1.days]] as [number, number][] } : {}) })),
  };
}

function drawWork(prm: CfdParams, key: string): CardSpec['work'] {
  const w: CardSpec['work'] = {};
  for (const [st, [lo, hi]] of Object.entries(prm.work) as [WorkStage, [number, number]][]) w[st] = randInt(prm.seed, `${key}:${st}`, lo, hi);
  return w;
}

export function limitFor(sc: Scenario, stage: Stage, mode: WipMode): number | null {
  if (mode === 'off') return null;
  return peopleAt(sc, stage) + (mode === 'loose' ? 2 : 1);
}

const cache = new Map<string, CfdRun>();

/** Run the model (deterministic and cached). */
export function runCfd(o: CfdOpts, prm: CfdParams = PARAMS): CfdRun {
  const key = `${o.wip}:${o.ill}:${JSON.stringify(prm)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const sc = cfdScenario(o.ill, prm);
  const s = createState(sc, prm.seed);
  const work = workColumns(sc);
  const limits: CfdRun['limits'] = {};
  for (const col of work) {
    limits[col] = limitFor(sc, col, o.wip);
    act(s, sc, { k: 'wip', stage: col, limit: limits[col] ?? null });
  }
  // Without limits people still do not start everything: each keeps a few
  // cards going. Testing takes whatever developers hand over: nothing stops a
  // card at the door of a column without a limit.
  const cap: Partial<Record<Stage, number>> = {};
  if (o.wip === 'off') for (const col of work) cap[col] = col === 'test' && prm.offOpenTest ? Infinity : prm.offPerPerson * Math.max(1, peopleAt(sc, col));
  while (!s.finished) endDay(s, sc, { autopull: { cap } });
  const run = { sc, state: s, work, limits };
  cache.set(key, run);
  return run;
}

/** Height of each band edge at the end of a day (index 0 = day 1). */
export interface Edges {
  /** Cards in Done (the top of the Done band). */
  done: number[];
  /** Done plus every in-progress column (the top of the work bands). */
  work: number[];
  /** Everything on the board (the top of Ready). */
  all: number[];
  /** Cards per column per day. */
  counts: Record<string, number[]>;
}

export function edges(run: CfdRun): Edges {
  const h = run.state.history;
  const counts: Record<string, number[]> = {};
  for (const col of run.sc.columns) counts[col] = h.map((x) => x.counts[col] ?? 0);
  const done = counts.done;
  const work = h.map((_, i) => done[i] + run.work.reduce((a, c) => a + counts[c][i], 0));
  const all = h.map((_, i) => work[i] + (counts.backlog?.[i] ?? 0));
  return { done, work, all, counts };
}

/** The first (fractional) day an edge reached a height, by linear interpolation; null if never by `until`. */
export function reachedDay(edge: number[], height: number, until = edge.length): number | null {
  if (height <= 0) return null;
  for (let i = 0; i < until; i++) {
    if (edge[i] >= height) {
      if (i === 0) return 1;
      const lo = edge[i - 1];
      return i + (height - lo) / (edge[i] - lo);
    }
  }
  return null;
}

export interface Reading {
  day: number;
  /** Vertical distance: cards between the top of Done and the top of the work bands. */
  wip: number;
  done: number;
  workTop: number;
  /** Horizontal distance: the day the work edge reached the Done height, and the length. */
  cycleFrom: number | null;
  cycle: number | null;
  /** Cards finished per day over the window. */
  throughput: number;
  /** Average WIP over the window. */
  wipAvg: number;
  /** Little's law: average WIP / throughput. */
  little: number | null;
  /** Days of the window (the last WINDOW days up to the cursor). */
  windowFrom: number;
}

/** Little's law is read over the last five days: long enough to smooth the dice, short enough to show a change. */
export const WINDOW = 5;

const r1 = (x: number) => Math.round(x * 10) / 10;

export function readAt(e: Edges, day: number): Reading {
  const i = Math.max(1, Math.min(e.done.length, day)) - 1;
  const done = e.done[i];
  const workTop = e.work[i];
  const from = reachedDay(e.work, done, i + 1);
  const cycle = from === null ? null : r1(i + 1 - from);
  const w0 = Math.max(0, i + 1 - WINDOW);
  const span = i + 1 - w0;
  const before = w0 > 0 ? e.done[w0 - 1] : 0;
  const throughput = r1((done - before) / span);
  let sum = 0;
  for (let k = w0; k <= i; k++) sum += e.work[k] - e.done[k];
  const wipAvg = r1(sum / span);
  return { day: i + 1, wip: workTop - done, done, workTop, cycleFrom: from === null ? null : r1(from), cycle, throughput, wipAvg, little: throughput > 0 ? r1(wipAvg / throughput) : null, windowFrom: w0 + 1 };
}

/** The column whose band grew the most over the run from `from` to `to` (the widening band). */
export function widest(run: CfdRun, e: Edges, from: number, to: number): { stage: Stage; grew: number } {
  let best: { stage: Stage; grew: number } = { stage: run.work[0], grew: -Infinity };
  for (const col of [...run.work, 'backlog' as Stage]) {
    const c = e.counts[col];
    if (!c) continue;
    const grew = c[to - 1] - c[from - 1];
    if (grew > best.grew) best = { stage: col, grew };
  }
  return best;
}

/** The longest run of days on which Done did not rise: [first such day, last day], or null if shorter than 3 days. */
export function flatDone(e: Edges): [number, number] | null {
  let best: [number, number] | null = null;
  let start = -1;
  for (let i = 1; i < e.done.length; i++) {
    if (e.done[i] === e.done[i - 1]) {
      if (start < 0) start = i;
      if (!best || i - start > best[1] - best[0]) best = [start + 1, i + 1];
    } else start = -1;
  }
  return best && best[1] - best[0] >= 2 ? best : null;
}
