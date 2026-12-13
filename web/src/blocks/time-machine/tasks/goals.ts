// Evaluates a stop's goals over the facts of the running cluster (facts.ts).
// Each result says whether the goal is met now and what was seen, so the
// page can show "2 of 3 running" instead of a bare cross.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts, ObjectView } from './facts';
import type { Goal, GoalCheck, Labels } from './types';

export interface GoalResult {
  met: boolean;
  seen?: Bi;
}

export function matchesLabels(view: ObjectView, labels?: Labels): boolean {
  if (!labels) return true;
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

export const isCommandCheck = (c: GoalCheck): boolean => c.type === 'output' || c.type === 'exit';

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

export async function evaluate(check: GoalCheck, facts: Facts): Promise<GoalResult> {
  const inNs = (v: ObjectView, ns?: string) => !ns || (v.namespace ?? 'default') === ns;
  switch (check.type) {
    case 'exists': {
      const found = (await facts.list(check.kind)).filter((v) => (!check.name || v.name === check.name) && inNs(v, check.namespace) && matchesLabels(v, check.labels));
      return { met: found.length > 0, seen: found.length ? bi(`найдено: ${found.map((v) => v.name).join(', ')}`, `found: ${found.map((v) => v.name).join(', ')}`) : bi('пока нет', 'not yet') };
    }
    case 'running': {
      const pods = (await facts.list('Pod')).filter((v) => inNs(v, check.namespace) && matchesLabels(v, check.labels));
      const running = pods.filter((p) => p.phase === 'Running').length;
      return {
        met: check.atLeast ? running >= check.count : running === check.count,
        seen: bi(`работает ${running} из ${pods.length}`, `${running} of ${pods.length} running`),
      };
    }
    case 'spread': {
      const nodes = new Set((await facts.list('Pod')).filter((v) => inNs(v, check.namespace) && matchesLabels(v, check.labels) && v.phase === 'Running' && v.node).map((v) => v.node));
      return { met: nodes.size >= check.nodes, seen: bi(`узлов: ${nodes.size}`, `nodes: ${nodes.size}`) };
    }
    case 'field': {
      const obj = (await facts.list(check.kind)).find((v) => v.name === check.name && inNs(v, check.namespace));
      if (!obj) return { met: false, seen: bi('объекта пока нет', 'no such object yet') };
      const value = getPath(obj.raw, check.path);
      return { met: value === check.equals, seen: bi(`${check.path} = ${JSON.stringify(value)}`, `${check.path} = ${JSON.stringify(value)}`) };
    }
    case 'output': {
      const r = await facts.run(check.cmd);
      return { met: new RegExp(check.matches, 'm').test(r.out), seen: bi(`код выхода ${r.code}`, `exit code ${r.code}`) };
    }
    case 'exit': {
      const r = await facts.run(check.cmd);
      return { met: r.code === check.code, seen: bi(`код выхода ${r.code}`, `exit code ${r.code}`) };
    }
  }
}

/**
 * One round over the goals. Command checks run a command in the control
 * plane, so the page runs them only after the learner's own commands
 * (commands: true); object checks are cheap and run on a timer.
 */
export async function evaluateGoals(goals: Goal[], facts: Facts, o: { commands: boolean }, previous?: Map<string, GoalResult>): Promise<Map<string, GoalResult>> {
  const f = cached(facts);
  const out = new Map<string, GoalResult>();
  for (const g of goals) {
    if (isCommandCheck(g.check) && !o.commands) {
      out.set(g.id, previous?.get(g.id) ?? { met: false });
      continue;
    }
    try {
      out.set(g.id, await evaluate(g.check, f));
    } catch (e) {
      out.set(g.id, { met: false, seen: bi(`не удалось проверить: ${String(e)}`, `could not check: ${String(e)}`) });
    }
  }
  return out;
}
