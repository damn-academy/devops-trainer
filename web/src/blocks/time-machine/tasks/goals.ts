// Evaluates a stop's goals over the facts of the running cluster (facts.ts).
// Each result says whether the goal is met now and what was seen, so the
// page can show "2 of 3 running" instead of a bare cross.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts, ObjectView } from './facts';
import type { Goal, GoalCheck, LabelMatch, Labels } from './types';

export interface GoalResult {
  met: boolean;
  seen?: Bi;
  /** The goal was met in this or an earlier round. */
  ever?: boolean;
  /** What a stateful check (recovers) remembers between rounds. */
  memo?: { names: string[]; lost: boolean };
}

export function matchesLabels(view: ObjectView, labels?: LabelMatch): boolean {
  if (!labels) return true;
  if (Array.isArray(labels)) return labels.some((set) => matchesLabels(view, set));
  return Object.entries(labels).every(([k, v]) => view.labels[k] === v);
}

/** Reads a dotted path (spec.template.spec.containers.0.image) from an object. */
export function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const part of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = (cur as Record<string, unknown>)[/^\d+$/.test(part) ? Number(part) : part];
  }
  return cur;
}

/** Every value at a path where * stands for any element of an array. */
export function getPaths(obj: unknown, path: string): unknown[] {
  const i = path.indexOf('*');
  if (i < 0) return [getPath(obj, path)];
  const head = path.slice(0, Math.max(0, i - 1));
  const rest = path.slice(i + 2);
  const arr = head ? getPath(obj, head) : obj;
  if (!Array.isArray(arr)) return [];
  return arr.flatMap((el) => (rest ? getPaths(el, rest) : [el]));
}

export const isCommandCheck = (c: GoalCheck): boolean => c.type === 'output' || c.type === 'exit';

/** A command line as the learner typed it, with runs of spaces collapsed. */
export const normalizeLine = (line: string): string => line.trim().replace(/\s+/g, ' ');

/** Lists each kind once per evaluation round, however many goals name it. */
function cached(facts: Facts): Facts {
  const lists = new Map<string, Promise<ObjectView[]>>();
  return {
    list: (kind) => {
      if (!lists.has(kind)) lists.set(kind, facts.list(kind));
      return lists.get(kind)!;
    },
    run: (line) => facts.run(line),
  };
}

const terminating = (v: ObjectView) => !!(v.raw as { metadata?: { deletionTimestamp?: string } }).metadata?.deletionTimestamp;

/** Parses the labels of a {pod:key=value,...} placeholder. */
function parseLabels(s: string): Labels {
  return Object.fromEntries(s.split(',').filter(Boolean).map((p) => p.split('=') as [string, string]));
}

/**
 * Puts the names of running pods into the {pod:key=value,...} placeholders
 * of a command line; a placeholder with no matching pod stays as it is.
 */
export async function fillPods(cmd: string, facts: Facts): Promise<string> {
  const holes = [...cmd.matchAll(/\{pod:([^}]*)\}/g)];
  if (!holes.length) return cmd;
  const pods = (await facts.list('Pod')).filter((p) => p.phase === 'Running' && !terminating(p)).sort((a, b) => a.name.localeCompare(b.name));
  let out = cmd;
  for (const [hole, sel] of holes) {
    const pod = pods.find((p) => matchesLabels(p, parseLabels(sel)));
    if (pod) out = out.replace(hole, pod.name);
  }
  return out;
}

export async function evaluate(check: GoalCheck, facts: Facts, prev?: GoalResult): Promise<GoalResult> {
  const inNs = (v: ObjectView, ns?: string) => !ns || (v.namespace ?? 'default') === ns;
  switch (check.type) {
    case 'exists': {
      const found = (await facts.list(check.kind)).filter((v) => (!check.name || v.name === check.name) && (!check.namePattern || new RegExp(check.namePattern).test(v.name)) && inNs(v, check.namespace) && matchesLabels(v, check.labels));
      return { met: found.length > 0, seen: found.length ? bi(`найдено: ${found.map((v) => v.name).join(', ')}`, `found: ${found.map((v) => v.name).join(', ')}`) : bi('пока нет', 'not yet') };
    }
    case 'running': {
      const phase = check.phase ?? 'Running';
      const where = check.where;
      const pods = (await facts.list('Pod')).filter((v) => inNs(v, check.namespace) && matchesLabels(v, check.labels) && !terminating(v));
      const running = pods.filter((p) => p.phase === phase && (!where || getPath(p.raw, where.path) === where.equals)).length;
      const met = check.atLeast ? running >= check.count : running === check.count;
      if (phase !== 'Running') return { met, seen: bi(`в фазе ${phase}: ${running} из ${pods.length}`, `${running} of ${pods.length} in phase ${phase}`) };
      if (where) return { met, seen: bi(`с ${where.equals}: ${running} из ${pods.length}`, `${running} of ${pods.length} with ${where.equals}`) };
      return { met, seen: bi(`работает ${running} из ${pods.length}`, `${running} of ${pods.length} running`) };
    }
    case 'spread': {
      const per = new Map<string, number>();
      for (const v of await facts.list('Pod'))
        if (inNs(v, check.namespace) && matchesLabels(v, check.labels) && v.phase === 'Running' && v.node && !terminating(v)) per.set(v.node, (per.get(v.node) ?? 0) + 1);
      const most = Math.max(0, ...per.values());
      const total = [...per.values()].reduce((a, b) => a + b, 0);
      const met = per.size >= check.nodes && (check.maxPerNode === undefined || most <= check.maxPerNode) && (check.count === undefined || total === check.count);
      if (check.maxPerNode === undefined) return { met, seen: bi(`узлов: ${per.size}`, `nodes: ${per.size}`) };
      const counts = [...per.values()].join('/') || '0';
      return { met, seen: bi(`по узлам: ${counts}`, `per node: ${counts}`) };
    }
    case 'field': {
      const obj = (await facts.list(check.kind)).find((v) => v.name === check.name && inNs(v, check.namespace));
      if (!obj) return { met: false, seen: bi('объекта пока нет', 'no such object yet') };
      const values = getPaths(obj.raw, check.path);
      const value = values.length === 1 ? values[0] : values;
      // The API omits a false boolean (omitempty), so a missing field reads as false.
      if (check.equals === false && values.every((x) => x === undefined))
        return { met: true, seen: bi(`${check.path} не задано, то есть false`, `${check.path} unset, that is false`) };
      return { met: values.includes(check.equals), seen: bi(`${check.path} = ${JSON.stringify(value)}`, `${check.path} = ${JSON.stringify(value)}`) };
    }
    case 'length': {
      const obj = (await facts.list(check.kind)).find((v) => v.name === check.name && inNs(v, check.namespace));
      if (!obj) return { met: false, seen: bi('объекта пока нет', 'no such object yet') };
      const arr = getPath(obj.raw, check.path);
      const n = Array.isArray(arr) ? arr.length : 0;
      return { met: n >= check.atLeast, seen: bi(`элементов: ${n}`, `items: ${n}`) };
    }
    case 'output': {
      const r = await facts.run(check.cmd);
      const m = new RegExp(check.matches, 'm').exec(r.out);
      if (m) {
        const line = r.out.split('\n').find((l) => new RegExp(check.matches).test(l))?.trim() ?? m[0];
        const shown = line.length > 60 ? `${line.slice(0, 57)}…` : line;
        return { met: true, seen: bi(`вывод: ${shown}`, `output: ${shown}`) };
      }
      return { met: false, seen: bi(`код выхода ${r.code}`, `exit code ${r.code}`) };
    }
    case 'exit': {
      const r = await facts.run(check.cmd);
      return { met: r.code === check.code, seen: bi(`код выхода ${r.code}`, `exit code ${r.code}`) };
    }
    case 'recovers': {
      const live = (await facts.list('Pod')).filter((v) => inNs(v, check.namespace) && matchesLabels(v, check.labels) && !terminating(v));
      // By uid, not name: a StatefulSet brings db-0 back under the same name.
      const names = live.map((v) => String((v.raw as { metadata?: { uid?: string }; uid?: string }).metadata?.uid ?? (v.raw as { uid?: string }).uid ?? v.name));
      const before = prev?.memo ?? { names: [], lost: false };
      const lost = before.lost || before.names.some((n) => !names.includes(n));
      const memo = { names: [...new Set([...before.names, ...names])], lost };
      const running = live.filter((v) => v.phase === 'Running').length;
      if (prev?.met) return { ...prev, memo };
      if (!lost) return { met: false, memo, seen: bi('ни одна копия пока не удалена', 'no copy has been deleted yet') };
      return {
        met: running >= check.count,
        memo,
        seen: running >= check.count ? bi(`после удаления снова работает ${running}`, `${running} running again after the deletion`) : bi(`после удаления работает ${running} из ${check.count}`, `${running} of ${check.count} running after the deletion`),
      };
    }
  }
}

/**
 * One round over the goals. Command checks run a command in the control
 * plane, so the page runs them only after the learner's own commands
 * (commands: true); object checks are cheap and run on a timer.
 */
export async function evaluateGoals(goals: Goal[], facts: Facts, o: { commands: boolean; ran?: ReadonlySet<string> }, previous?: Map<string, GoalResult>): Promise<Map<string, GoalResult>> {
  const f = cached(facts);
  const out = new Map<string, GoalResult>();
  // A goal that a later goal waits for (after) is a step of a sequence, such
  // as "the new image is out" before "rolled back": once met it stays met, so
  // the rollback does not untick it.
  const steps = new Set(goals.map((g) => g.after).filter((id): id is string => !!id));
  for (const g of goals) {
    if (isCommandCheck(g.check) && !o.commands) {
      out.set(g.id, previous?.get(g.id) ?? { met: false });
      continue;
    }
    // A command check counts once the learner has run that command: the page
    // repeats it to read the answer, but the goal is the learner's own step.
    const cmd = (g.check as { cmd?: string }).cmd;
    if (o.ran && cmd && !o.ran.has(normalizeLine(cmd)) && !previous?.get(g.id)?.met) {
      out.set(g.id, { met: false, seen: bi(`отметится, когда вы запустите в терминале ${cmd}`, `ticks once you run ${cmd} in the terminal`) });
      continue;
    }
    const prev = previous?.get(g.id);
    let r: GoalResult;
    try {
      r = await evaluate(g.check, f, prev);
    } catch (e) {
      r = { met: false, seen: bi(`не удалось проверить: ${String(e)}`, `could not check: ${String(e)}`) };
    }
    if (steps.has(g.id) && prev?.met) r = { ...r, met: true, seen: prev.seen };
    if (g.after) {
      // Stays met once met; counts only after the other goal was met.
      if (prev?.met) r = { ...r, met: true, seen: prev.seen };
      else if (!(out.get(g.after)?.ever || previous?.get(g.after)?.ever)) r = { ...r, met: false, seen: bi('сначала нужна предыдущая цель', 'complete the previous goal first') };
    }
    r.ever = r.met || !!prev?.ever;
    out.set(g.id, r);
  }
  return out;
}
