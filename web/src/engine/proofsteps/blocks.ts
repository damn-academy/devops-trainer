// Proof blocks: the learner puts shuffled lines of a proof in order, and some
// of the lines are distractors. The grading follows the method of the Proof
// Blocks papers (Poulsen, Viswanathan, Herman, West: "Proof Blocks:
// autogradable scaffolding activities for learning to write proofs", ITiCSE
// 2022; "Efficient feedback and partial credit grading for proof blocks
// problems", AIED 2023, arXiv:2204.04196): the author gives a dependency graph between the lines, any
// order compatible with the graph is a correct proof, and partial credit is
// the edit distance to the nearest correct proof. This is our own
// implementation of the published method; no PrairieLearn code is used.
//
// Beyond a plain graph a line may depend on one of several alternatives
// (`any`), so two different proofs of one theorem both pass; lines of a group
// (the base and the step of an induction, the cases of a case analysis) must
// stand together.

import type { Bi } from '../../core/i18n';

/** What a line needs before it: all of a list, or any one of several alternatives. */
export type Need = string | { all: Need[] } | { any: Need[] };

export interface ProofBlock {
  id: string;
  /** The text of the line (plain text with Unicode mathematics). */
  text: Bi | string;
  /** The lines this one rests on; none for a line that can start the proof. */
  need?: Need;
  /** A distractor: a wrong or irrelevant line, with the reason. */
  distractor?: Bi;
  /** Lines of one group must stand next to each other (a case, the base of an induction). */
  group?: string;
  /** The indentation the line is shown with (a subproof). */
  indent?: number;
}

export interface BlocksProblem {
  id: string;
  statement: Bi;
  blocks: ProofBlock[];
  /** The line that concludes the proof; it must come last. */
  goal: string;
}

export type BlocksError =
  | { kind: 'distractor'; at: number; id: string; why: Bi }
  | { kind: 'early'; at: number; id: string; missing: string[] }
  | { kind: 'unused'; at: number; id: string }
  | { kind: 'group'; at: number; id: string; group: string }
  | { kind: 'goal' };

export interface BlocksReport {
  pass: boolean;
  /** 0…1: (n − d) / n, where n is the length of the nearest correct proof and d the edit distance to it. */
  score: number;
  /** Insertions and deletions that turn the answer into the nearest correct proof. */
  distance: number;
  /** The first wrong line, with the reason. */
  first?: BlocksError;
}

/** Alternative sets of line ids that satisfy a need (disjunctive normal form). */
export function dnf(n: Need | undefined): string[][] {
  if (n === undefined) return [[]];
  if (typeof n === 'string') return [[n]];
  if ('all' in n) {
    let acc: string[][] = [[]];
    for (const part of n.all) {
      const next: string[][] = [];
      for (const a of acc) for (const b of dnf(part)) next.push([...new Set([...a, ...b])]);
      acc = next.slice(0, 256);
    }
    return acc;
  }
  return n.any.flatMap((part) => dnf(part)).slice(0, 256);
}

/**
 * Checks an answer: the ids in the learner's order. Correct means no distractor,
 * every line's need satisfied by lines before it, every line needed for the
 * goal, groups together, and the goal last.
 */
export function checkBlocks(pb: BlocksProblem, answer: string[]): BlocksReport {
  const byId = new Map(pb.blocks.map((b) => [b.id, b]));
  const first = firstError(pb, answer, byId);
  const { distance, size } = nearest(pb, answer, byId);
  const score = first ? Math.max(0, (size - distance) / size) : 1;
  return { pass: !first, score: round3(score), distance: first ? distance : 0, first };
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

function firstError(pb: BlocksProblem, answer: string[], byId: Map<string, ProofBlock>): BlocksError | undefined {
  const seen = new Set<string>();
  const used: string[][] = [];
  for (let i = 0; i < answer.length; i++) {
    const b = byId.get(answer[i]);
    if (!b) continue;
    if (b.distractor) return { kind: 'distractor', at: i, id: b.id, why: b.distractor };
    const options = dnf(b.need);
    const ok = options.find((o) => o.every((x) => seen.has(x)));
    if (!ok) {
      const closest = options.map((o) => o.filter((x) => !seen.has(x))).sort((a, c) => a.length - c.length)[0] ?? [];
      return { kind: 'early', at: i, id: b.id, missing: closest };
    }
    if (b.group) {
      const prev = answer[i - 1] ? byId.get(answer[i - 1]) : undefined;
      const started = answer.slice(0, i).some((x) => byId.get(x)?.group === b.group);
      if (started && prev?.group !== b.group) return { kind: 'group', at: i, id: b.id, group: b.group };
    }
    used.push(ok);
    seen.add(b.id);
  }
  if (answer[answer.length - 1] !== pb.goal) return { kind: 'goal' };
  // Every line must be on the way to the goal: walk back from it through the needs each line used.
  const needed = new Set<string>([pb.goal]);
  for (let i = answer.length - 1; i >= 0; i--) if (needed.has(answer[i])) for (const x of used[i]) needed.add(x);
  const extra = answer.findIndex((x) => !needed.has(x));
  if (extra >= 0) return { kind: 'unused', at: extra, id: answer[extra] };
  return undefined;
}

/**
 * The edit distance (insertions and deletions) from the answer to the nearest
 * correct proof. For each choice of alternatives the lines of the proof and the
 * order they must keep are fixed; the longest part of the answer that can stay
 * is then a largest antichain of a partial order on the answer's positions
 * (position i is "before" j when i < j but line j must precede line i), which
 * Dilworth's theorem turns into a maximum bipartite matching, the method of the
 * 2023 paper. The proofs here are short, so the choices are enumerated.
 */
function nearest(pb: BlocksProblem, answer: string[], byId: Map<string, ProofBlock>): { distance: number; size: number } {
  let best = { distance: Infinity, size: 1 };
  for (const choice of choices(pb, byId)) {
    const lines = [...choice.keys()];
    // ancestors: line → every line that must precede it in this proof.
    const anc = new Map<string, Set<string>>();
    const visit = (id: string, stack: Set<string>): Set<string> => {
      if (anc.has(id)) return anc.get(id)!;
      const out = new Set<string>();
      if (stack.has(id)) return out; // a cycle in a malformed problem
      stack.add(id);
      for (const d of choice.get(id) ?? []) {
        out.add(d);
        for (const x of visit(d, stack)) out.add(x);
      }
      stack.delete(id);
      anc.set(id, out);
      return out;
    };
    lines.forEach((l) => visit(l, new Set()));
    // Positions of the answer that hold lines of this proof (each line counted once, the first time).
    const pos: string[] = [];
    const taken = new Set<string>();
    for (const id of answer) if (choice.has(id) && !taken.has(id)) { pos.push(id); taken.add(id); }
    const k = pos.length;
    // i ≺ j (incompatible, comparable in Q) when i < j and pos[j] must precede pos[i]; Q is transitive.
    const adj: number[][] = Array.from({ length: k }, () => []);
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (anc.get(pos[i])!.has(pos[j])) adj[i].push(j);
    // A line placed before the goal's position after the goal also must not follow the goal: the goal
    // is the last line, so every other line is its ancestor through the closure of `need` anyway.
    const antichain = k - maxMatching(k, adj);
    const distance = answer.length + lines.length - 2 * antichain;
    if (distance < best.distance) best = { distance, size: lines.length };
  }
  return best.distance === Infinity ? { distance: answer.length, size: 1 } : best;
}

/** Each way to pick alternatives: the lines of the resulting proof with the lines each one needs. */
function* choices(pb: BlocksProblem, byId: Map<string, ProofBlock>, limit = 512): Generator<Map<string, string[]>> {
  let count = 0;
  function* grow(open: string[], chosen: Map<string, string[]>): Generator<Map<string, string[]>> {
    if (count >= limit) return;
    const next = open.find((id) => !chosen.has(id));
    if (next === undefined) {
      count++;
      yield new Map(chosen);
      return;
    }
    for (const option of dnf(byId.get(next)?.need)) {
      if (option.some((x) => byId.get(x)?.distractor)) continue;
      chosen.set(next, option);
      yield* grow([...open, ...option.filter((x) => !open.includes(x))], chosen);
      chosen.delete(next);
    }
  }
  yield* grow([pb.goal], new Map());
}

/** Kuhn's algorithm on a DAG's transitive relation given as adjacency lists. */
function maxMatching(n: number, adj: number[][]): number {
  const matchR = new Array<number>(n).fill(-1);
  const tryK = (u: number, seen: boolean[]): boolean => {
    for (const v of adj[u]) {
      if (seen[v]) continue;
      seen[v] = true;
      if (matchR[v] < 0 || tryK(matchR[v], seen)) {
        matchR[v] = u;
        return true;
      }
    }
    return false;
  };
  let m = 0;
  for (let u = 0; u < n; u++) if (tryK(u, new Array<boolean>(n).fill(false))) m++;
  return m;
}

/** Every correct order (for tests and for the reference shown after the attempts); stops at `limit`. */
export function correctOrders(pb: BlocksProblem, limit = 2000): string[][] {
  const byId = new Map(pb.blocks.map((b) => [b.id, b]));
  const out: string[][] = [];
  const seen = new Set<string>();
  for (const choice of choices(pb, byId)) {
    const lines = [...choice.keys()];
    const rec = (prefix: string[], rest: Set<string>) => {
      if (out.length >= limit) return;
      if (!rest.size) {
        const key = prefix.join(',');
        if (!seen.has(key) && !firstError(pb, prefix, byId)) { seen.add(key); out.push(prefix); }
        return;
      }
      for (const id of rest) {
        if (id === pb.goal && rest.size > 1) continue;
        if (!(choice.get(id) ?? []).every((d) => prefix.includes(d))) continue;
        const r = new Set(rest);
        r.delete(id);
        rec([...prefix, id], r);
      }
    };
    rec([], new Set(lines));
  }
  return out;
}
