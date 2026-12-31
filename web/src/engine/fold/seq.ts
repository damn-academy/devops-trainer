// ModelDef → Timeline (contract §2 seq.ts): every intermediate state, the
// plan of every step (what the diagram draws, how the 3D view animates),
// cached by the model's hash. `use()` steps expand to the steps of the base
// or model they name, looked up in the model registry.

import { applyOp } from './ops/apply';
import { initialState } from './state';
import { FoldError, type AlternativeDef, type FlatState, type ModelDef, type OpPlan, type Step, type StepDef, type Timeline, type TimelineStep } from './types';

const models = new Map<string, ModelDef>();

/** Registers models so `use()` can find them (the catalogue registers every model it loads). */
export function registerModels(list: Iterable<ModelDef>): void {
  for (const m of list) models.set(m.id, m);
}

export function getModel(id: string): ModelDef | undefined {
  return models.get(id);
}

export function allModels(): ModelDef[] {
  return [...models.values()];
}

/** The flat list of steps with `use()` expanded; `from` names the base a step came from. */
export function expandSteps(steps: Step[], seen: string[] = []): { def: StepDef; from?: string }[] {
  const out: { def: StepDef; from?: string }[] = [];
  for (const s of steps) {
    if ('use' in s) {
      if (seen.includes(s.use)) throw new FoldError(`use('${s.use}') refers to itself`);
      const m = models.get(s.use);
      if (!m) throw new FoldError(`use('${s.use}'): no model or base with that id is registered`);
      const inner = expandSteps(m.steps, [...seen, s.use]);
      for (const x of s.upTo === undefined ? inner : inner.slice(0, s.upTo)) out.push({ def: x.def, from: x.from ?? s.use });
    } else out.push({ def: s });
  }
  return out;
}

/** Applies a list of steps to a state; returns every step with its plans. */
export function foldSteps(start: FlatState, steps: { def: StepDef; from?: string }[], offset = 0): TimelineStep[] {
  const out: TimelineStep[] = [];
  let s = start;
  steps.forEach(({ def, from }, i) => {
    const index = offset + i;
    const before = s;
    const plans: OpPlan[] = [];
    for (const op of def.do) {
      try {
        const r = applyOp(s, op, index);
        s = r.state;
        plans.push(r.plan);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        throw new FoldError(`step ${index + 1} (${op.op}): ${msg}`, index);
      }
    }
    s = { ...s, step: index + 1 };
    out.push({ index, def, before, after: s, plans, from });
  });
  return out;
}

const cache = new Map<string, Timeline>();

/** A stable hash of a model's steps and paper (FNV-1a over its JSON). */
export function modelHash(m: ModelDef | AlternativeDef, paper?: ModelDef['paper']): string {
  const json = JSON.stringify([m.steps, paper ?? ('paper' in m ? m.paper : undefined)]);
  let h = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    h ^= json.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** The model's timeline (or one alternative's), computed once per model hash. */
export function timeline(model: ModelDef, alternative?: string): Timeline {
  const alt = alternative ? model.alternatives?.find((a) => a.id === alternative) : undefined;
  if (alternative && !alt) throw new FoldError(`${model.id}: no alternative '${alternative}'`);
  const key = `${model.id}/${alternative ?? ''}/${modelHash(alt ?? model, model.paper)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const start = initialState(model.paper);
  const steps = foldSteps(start, expandSteps(alt ? alt.steps : model.steps));
  const tl: Timeline = { model, start, steps, final: steps.length ? steps[steps.length - 1].after : start };
  cache.set(key, tl);
  return tl;
}

/** The state after applying a step's mistake instead of the step. */
export function mistakeState(tl: Timeline, stepIndex: number, mistake: number): FlatState {
  const st = tl.steps[stepIndex];
  const m = st.def.mistakes?.[mistake];
  if (!m) throw new FoldError(`step ${stepIndex + 1} has no mistake ${mistake}`);
  return foldSteps(st.before, [{ def: { do: m.do, say: st.def.say } }], stepIndex)[0].after;
}

export function clearTimelineCache(): void {
  cache.clear();
}
