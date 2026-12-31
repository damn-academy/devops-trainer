// Practical exams (10 §6, 01 §13.3) as pure functions: the variant from a
// seed, the score with weights and critical tasks, the share of tasks beyond
// the course, the retake gate and the protocol. The page (app/exam-page.ts)
// renders; the sandbox checks each task by the state of the machine.

import type { Exam, ExamExplain, ExamTask, Level } from '../../core/types';

/** Minimum share of practice weight on tasks beyond the course, by level (10 §3.6, §6.1). */
export const BEYOND_MIN: Record<Level, number> = { beginner: 0.1, intermediate: 0.15, experienced: 0.2 };
export const RETAKE_HOURS = 24;

/** A small deterministic PRNG (mulberry32) from a string seed. */
export function rng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh seed for a new attempt. */
export function newSeed(): string {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * The tasks of one variant: every task without a pool, plus one task per pool
 * (or `Exam.draws[pool]` tasks) chosen by the seed. A task is not drawn next
 * to a task already drawn that shares one of its `apart` tags (two tickets
 * that break the same namespace); when every candidate conflicts, the pool
 * draws among all of them. Authoring order is kept; the first task of a pool
 * keeps the pool's place, and its drawn tasks stand there in drawing order.
 * With one draw per pool and no `apart` tags, a seed draws what it drew
 * before these two were added, so saved attempts keep their variant.
 */
export function pickTasks(exam: Exam, seed: string): ExamTask[] {
  const r = rng(`${exam.id}:${seed}`);
  const pools = new Map<string, ExamTask[]>();
  for (const t of exam.tasks) if (t.pool) (pools.get(t.pool) ?? pools.set(t.pool, []).get(t.pool)!).push(t);
  const chosen = new Map<string, ExamTask[]>();
  const tags = new Set<string>();
  for (const [pool, list] of pools) {
    const picks: ExamTask[] = [];
    const n = Math.min(exam.draws?.[pool] ?? 1, list.length);
    for (let k = 0; k < n; k++) {
      const left = list.filter((t) => !picks.includes(t));
      const free = left.filter((t) => !(t.apart ?? []).some((a) => tags.has(a)));
      const from = free.length ? free : left;
      const pick = from[Math.floor(r() * from.length)];
      picks.push(pick);
      for (const a of pick.apart ?? []) tags.add(a);
    }
    chosen.set(pool, picks);
  }
  const out: ExamTask[] = [];
  const placed = new Set<string>();
  for (const t of exam.tasks) {
    if (!t.pool) out.push(t);
    else if (!placed.has(t.pool)) {
      placed.add(t.pool);
      out.push(...chosen.get(t.pool)!);
    }
  }
  return out;
}

/** The oral questions of one attempt: every question without a pool, and one per pool, drawn by the seed. */
export function pickExplain(exam: Exam, seed: string): ExamExplain[] {
  const qs = exam.explain ?? [];
  const r = rng(`${exam.id}:${seed}:explain`);
  const chosen = new Map<string, ExamExplain>();
  for (const pool of new Set(qs.flatMap((q) => (q.pool ? [q.pool] : [])))) {
    const list = qs.filter((q) => q.pool === pool);
    chosen.set(pool, list[Math.floor(r() * list.length)]);
  }
  return qs.filter((q) => !q.pool || chosen.get(q.pool) === q);
}

/**
 * A seed for a new attempt. A retake after a failed attempt gets another
 * variant of the practical tasks: every pool of real tasks (the names of the
 * apps, the ports, which fault is planted) differs from the last attempt
 * whose seed is known, so the learner cannot repeat a memorised variant
 * (10 §6.1), and, while a pool has variants left, differs from every earlier
 * attempt too. Quiz pools may repeat. When no seed changes every such pool,
 * the seed that changes the most of them wins.
 */
export function retakeSeed(exam: Exam, history: readonly { mode: 'exam' | 'training'; seed?: string }[], fresh: () => string = newSeed, tries = 4000): string {
  const past = history.filter((h) => h.mode === 'exam' && h.seed).map((h) => h.seed!);
  const first = fresh();
  if (!past.length) return first;
  const realPools = [...new Set(exam.tasks.filter((t) => t.pool && t.kind === 'real').map((t) => t.pool!))];
  if (!realPools.length) return first;
  const choice = (seed: string) => {
    const m = new Map<string, string>();
    for (const t of pickTasks(exam, seed)) if (t.pool) m.set(t.pool, [m.get(t.pool), t.id].filter(Boolean).join(' '));
    return m;
  };
  const before = choice(past[past.length - 1]);
  const seen = new Map<string, Set<string>>(realPools.map((p) => [p, new Set<string>()]));
  for (const s of past) { const c = choice(s); for (const p of realPools) seen.get(p)!.add(c.get(p) ?? ''); }
  // Ranked first by the pools that differ from the last attempt, then by the
  // pools whose choice no earlier attempt had: a third attempt does not get
  // back the first one's tasks while a pool still has a variant left.
  const rank = (now: Map<string, string>) => [realPools.filter((p) => now.get(p) !== before.get(p)).length, realPools.filter((p) => !seen.get(p)!.has(now.get(p) ?? '')).length];
  let best = first;
  let bestRank = [-1, -1];
  for (let i = 0; i < tries; i++) {
    const seed = i === 0 ? first : fresh();
    const r = rank(choice(seed));
    if (r[1] === realPools.length) return seed;
    if (r[0] > bestRank[0] || (r[0] === bestRank[0] && r[1] > bestRank[1])) [best, bestRank] = [seed, r];
  }
  return best;
}

export interface ExamScore {
  total: number;
  got: number;
  /** 0..1 */
  score: number;
  criticalOk: boolean;
  passed: boolean;
  /** Task ids that did not pass. */
  failed: string[];
  /** Critical tasks that did not pass. */
  criticalFailed: string[];
  /** Required tasks that earned nothing. */
  requiredFailed: string[];
  /** Weight share of beyond-the-course tasks that passed, of their total. */
  beyondSolved: number;
}

/** Score a variant. `results` maps task id → 0..1 (partial credit allowed). */
export function scoreExam(exam: Exam, tasks: readonly ExamTask[], results: ReadonlyMap<string, number>): ExamScore {
  const total = tasks.reduce((s, t) => s + t.weight, 0);
  const got = tasks.reduce((s, t) => s + t.weight * Math.max(0, Math.min(1, results.get(t.id) ?? 0)), 0);
  const failed = tasks.filter((t) => (results.get(t.id) ?? 0) < 1).map((t) => t.id);
  const criticalFailed = tasks.filter((t) => t.critical && (results.get(t.id) ?? 0) < 1).map((t) => t.id);
  const beyond = tasks.filter((t) => t.beyond);
  const bTotal = beyond.reduce((s, t) => s + t.weight, 0);
  const bGot = beyond.reduce((s, t) => s + t.weight * (results.get(t.id) ?? 0), 0);
  const score = total ? got / total : 0;
  const criticalOk = criticalFailed.length === 0;
  const requiredFailed = tasks.filter((t) => t.required && (results.get(t.id) ?? 0) <= 0).map((t) => t.id);
  // Compare in whole points so 0.7 * 100 does not fail on floating point.
  const passed = criticalOk && requiredFailed.length === 0 && Math.round(score * 10000) >= Math.round(exam.pass * 10000);
  return { total, got, score, criticalOk, passed, failed, criticalFailed, requiredFailed, beyondSolved: bTotal ? bGot / bTotal : 0 };
}

/** Share of the practice weight on beyond-the-course tasks in a variant. */
export function beyondShare(tasks: readonly ExamTask[]): number {
  const total = tasks.reduce((s, t) => s + t.weight, 0);
  return total ? tasks.filter((t) => t.beyond).reduce((s, t) => s + t.weight, 0) / total : 0;
}

export interface PastExam {
  mode: 'exam' | 'training';
  passed: boolean;
  at: string;
  /** The variant seed of the attempt (attempts recorded before it was kept have none). */
  seed?: string;
  /** Every required task of the attempt earned something (recorded since 24.12.2026). */
  complete?: boolean;
}

/**
 * Retake in 24 hours with a new variant, attempts unlimited (10 §6.1). Training is always open.
 * With `requireComplete` (an exam with required tasks) only a failed attempt that was finished
 * as the exam asks locks the retake: before 24.12.2026 a module check could be finished without
 * its required free answer, and a learner let through by that bug is not locked out for a day.
 */
export function examGate(history: readonly PastExam[], now: Date, hours = RETAKE_HOURS, requireComplete = false): { allowed: boolean; opensAt?: string; passed: boolean } {
  const exams = history.filter((h) => h.mode === 'exam');
  const passed = exams.some((h) => h.passed);
  const last = exams[exams.length - 1];
  if (!last || last.passed) return { allowed: true, passed };
  if (requireComplete && !last.complete) return { allowed: true, passed };
  const opens = Date.parse(last.at) + hours * 3600 * 1000;
  return opens <= now.getTime() ? { allowed: true, passed } : { allowed: false, opensAt: new Date(opens).toISOString(), passed };
}

/**
 * The frame every block exam must follow (10 §6.1), as text problems:
 * practice weights sum to 100; at least one critical task; beyond-the-course
 * tasks are never critical and take at least 10% of the weight in every
 * variant; every task id is unique; pools have at least two tasks of equal weight.
 */
export function lintExam(exam: Exam): string[] {
  const out: string[] = [];
  const ids = exam.tasks.map((t) => t.id);
  if (new Set(ids).size !== ids.length) out.push('duplicate task ids');
  if (!(exam.pass >= 0.66 && exam.pass <= 0.85)) out.push(`pass threshold ${exam.pass} is outside 0.66–0.85`);
  const pools = new Map<string, ExamTask[]>();
  for (const t of exam.tasks) if (t.pool) (pools.get(t.pool) ?? pools.set(t.pool, []).get(t.pool)!).push(t);
  for (const [p, list] of pools) {
    if (list.length < Math.max(2, (exam.draws?.[p] ?? 1) + 1)) out.push(`pool "${p}" has too few tasks for its draws`);
    if (new Set(list.map((t) => t.weight)).size > 1) out.push(`pool "${p}" mixes weights`);
    if (new Set(list.map((t) => !!t.critical)).size > 1) out.push(`pool "${p}" mixes critical and non-critical tasks`);
  }
  // The first variant is representative: pools have equal weights.
  const variant = pickTasks(exam, 'lint');
  const sum = variant.reduce((s, t) => s + t.weight, 0);
  if (sum !== 100) out.push(`practice weights sum to ${sum}, expected 100`);
  if (!variant.some((t) => t.critical)) out.push('no critical task');
  for (const t of exam.tasks) if (t.beyond && t.critical) out.push(`task ${t.id} is beyond the course and critical`);
  if (exam.kind !== 'capstone' && beyondShare(variant) < BEYOND_MIN.beginner) out.push(`beyond-the-course share ${Math.round(beyondShare(variant) * 100)}% is below 10%`);
  if ((exam.explain?.length ?? 0) > 0 && exam.explain!.some((q) => !q.keyPoints.length)) out.push('an explain question has no key points');
  return out;
}

export interface ProtocolTask {
  id: string;
  title: string;
  weight: number;
  critical: boolean;
  beyond: boolean;
  result: number;
  /** A real task: which of its goals held when the attempt ended. */
  goals?: { id: string; held: boolean }[];
}

/** The exam protocol (10 §11): what was checked and how; it is not a certificate. */
export interface ExamProtocol {
  format: 'devops-trainer/exam-protocol@1';
  exam: string;
  title: string;
  seed: string;
  mode: 'exam' | 'training';
  authenticity: 'self';
  /** 'vm': the tasks were judged on facts from the learner's own machines; 'tab': from real machines in the tab. */
  env: 'sim' | 'vm' | 'tab';
  started: string;
  finished: string;
  minutes: number;
  overTime: boolean;
  score: number;
  passed: boolean;
  checks: ProtocolTask[];
  docOpens: { page: string; anchor?: string; at: string }[];
  explain: { id: string; covered: number; of: number }[];
  readinessMark: boolean;
}

export function protocol(p: Omit<ExamProtocol, 'format' | 'authenticity' | 'env' | 'readinessMark'> & { env?: ExamProtocol['env'] }): ExamProtocol {
  const readinessMark = p.explain.length > 0 && p.explain.every((e) => e.of > 0 && e.covered / e.of >= 0.75);
  return { format: 'devops-trainer/exam-protocol@1', authenticity: 'self', readinessMark, ...p, env: p.env ?? 'sim' };
}
