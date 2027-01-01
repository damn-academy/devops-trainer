// csintro.machine-tour — the stored-program machine of the engine
// (engine/machine, widget `machine`) with a guided walk above it, for
// lessons 17.1 and 17.2. The bare widget opens on a machine that waits for a
// press; the owner asked that a model open already showing something happen
// and lead the learner one idea at a time. So the tour makes its first move
// on mount (one phase of the first instruction is already on the screen),
// and each press of «Дальше» makes the next move on the machine and says in
// one sentence what changed and why. The moves press the machine's own
// buttons, so the machine's caption, registers and memory show the real run;
// after the last step the learner has the whole machine for free play.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../../core/types';
import type { MachineWidgetProps } from '../../../../engine/machine/widget';
import { lazyWidget } from '../../../../engine/v86/lazy';
import './tour.css';

/** One move of the machine: a phase of an instruction, a whole instruction, several, or a run to the halt. */
export type TourMove = 'phase' | 'step' | 'halt' | 'reset' | { steps: number };

export interface TourStep {
  move?: TourMove;
  say: Bi;
}

export interface MachineTourProps {
  id: string;
  machine: MachineWidgetProps;
  steps: TourStep[];
  /** The line after the last step: what to try on one's own. */
  free: Bi;
}

const T = {
  next: bi('Дальше', 'Next'),
  again: bi('Пройти с начала', 'Start over'),
  of: bi('Шаг {k} из {n}', 'Step {k} of {n}'),
  free: bi('Дальше машина ваша', 'From here on the machine is yours'),
};

/** The labels of the machine's buttons in both languages (engine/machine/widget.ts). */
const LABELS: Record<'phase' | 'step' | 'halt' | 'reset', string[]> = {
  phase: ['Фаза такта', 'One phase'],
  step: ['Команда целиком', 'Whole instruction'],
  halt: ['До остановки', 'Run to halt'],
  reset: ['Сброс', 'Reset'],
};

export function mountTour(el: HTMLElement, props: MachineTourProps, ctx: WidgetCtx, mountMachine: (el: HTMLElement, p: unknown, c: WidgetCtx) => Mounted): Mounted {
  const counter = h('p.mt-count.muted.small', {});
  const say = h('p.mt-say', { 'aria-live': 'polite' });
  const bNext = h('button.btn.primary', { type: 'button', onclick: () => go(at + 1) }, t(T.next)) as HTMLButtonElement;
  const bAgain = h('button.btn', { type: 'button', onclick: () => restart() }, t(T.again)) as HTMLButtonElement;
  const panel = h('div.mt-panel', { 'data-tour': props.id }, counter, say, h('div.mt-bar', {}, bNext, bAgain));
  const host = h('div.mt-machine', {});
  el.append(h('div.mt', {}, panel, host));
  const inner = mountMachine(host, props.machine, ctx);
  let at = -1;

  const press = (kind: keyof typeof LABELS) => {
    const b = [...host.querySelectorAll<HTMLButtonElement>('.mc-toolbar button')].find((x) => LABELS[kind].includes(x.textContent?.trim() ?? ''));
    b?.click();
  };
  const apply = (m: TourMove | undefined) => {
    if (!m) return;
    if (typeof m === 'object') for (let i = 0; i < m.steps; i++) press('step');
    else press(m);
  };
  function show(): void {
    const n = props.steps.length;
    if (at >= n) {
      counter.textContent = t(T.free);
      say.textContent = t(props.free);
      bNext.hidden = true;
      return;
    }
    counter.textContent = t(T.of).replace('{k}', String(at + 1)).replace('{n}', String(n));
    say.textContent = t(props.steps[at].say);
    bNext.hidden = false;
  }
  function go(k: number): void {
    at = Math.min(k, props.steps.length);
    if (at < props.steps.length) apply(props.steps[at].move);
    show();
  }
  function restart(): void {
    press('reset');
    go(0);
  }
  // The machine widget renders synchronously, so the first move can be made at once.
  go(0);
  return {
    dispose: () => inner.dispose(),
    describe: () => `${say.textContent ?? ''}\n${inner.describe?.() ?? ''}`,
  };
}

export const machineTour = lazyWidget('csintro.machine-tour', async () => {
  const m = await import('../../../../engine/machine/widget');
  return (el, props, ctx) => mountTour(el, props as MachineTourProps, ctx, m.mountMachine);
});
