// @vitest-environment jsdom
// The beginner widgets of the origami course: the guided mode of fold.task
// (guided.ts), the valley and mountain explainer (fold.vm), the picture
// question (fold.pick) and the loop and watch modes of fold.player.
import { beforeAll, describe, expect, it } from 'vitest';
import type { NewEvent, WidgetCtx } from '../src/core/types';
import { loadAllModels } from '../src/engine/fold/models';
import { foldUnfold, mountain, valley } from '../src/engine/fold/ops';
import { L, P } from '../src/engine/fold/refs';
import { getModel, timeline } from '../src/engine/fold/seq';
import { planOf, pointName } from '../src/engine/fold/widgets/guided';
import { drawPic, widget as pickWidget } from '../src/engine/fold/widgets/pick';
import { widget as playerWidget } from '../src/engine/fold/widgets/player';
import { widget as taskWidget } from '../src/engine/fold/widgets/task';
import { widget as vmWidget } from '../src/engine/fold/widgets/vm';
import { firstFold } from '../src/blocks/origami/m01/first-fold';

const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
const ctxOf = (events: NewEvent[], done: { n: number }, extra: Partial<WidgetCtx> = {}): WidgetCtx => ({
  level: 'beginner',
  lessonId: 'origami.first-fold',
  complete: () => void done.n++,
  record: (e) => events.push(e),
  openDoc: () => undefined,
  ...extra,
});

beforeAll(async () => {
  // Calm mode: every animation jumps to its end, so the test walks the steps at once.
  document.documentElement.setAttribute('data-calm', '');
  await loadAllModels();
});

describe('guided folding plans', () => {
  it('reads every step of the cup as a fold with a point that moves and where it lands, or a single action', () => {
    const tl = timeline(getModel('origami.model.cup')!);
    const plans = tl.steps.map(planOf);
    expect(plans.map((p) => (p.do === 'fold' ? p.kind : p.do))).toEqual(['rotate', 'valley', 'valley', 'valley', 'valley', 'turn', 'valley']);
    const second = plans[1];
    if (second.do !== 'fold') throw new Error('step 2 is a fold');
    expect(pointName(tl.steps[1].before, second.from).ru).toBe('нижний угол');
    expect(pointName(tl.steps[1].before, second.to).ru).toBe('верхний угол');
  });
});

describe('fold.task in guided mode', () => {
  it('leads through the whole cup: wrong direction explained on the sheet, the diagram shown after each fold, the lesson section completed', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const events: NewEvent[] = [];
    const done = { n: 0 };
    const m = taskWidget.mount(el, { id: 'cup', start: 'square', goal: { model: 'origami.model.cup', step: 'last' } }, ctxOf(events, done));
    for (let k = 0; k < 40 && !el.querySelector('.fold-guide-bar'); k++) await settle();
    expect(el.querySelector('.fold-guide-bar')).not.toBeNull();
    const tap = (b: Element) => {
      b.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      b.dispatchEvent(new Event('pointerup', { bubbles: true }));
    };
    let wrongShown = false;
    for (let guard = 0; guard < 60; guard++) {
      const next = el.querySelector<HTMLButtonElement>('.fold-guide-next:not([hidden])');
      if (next) {
        next.click();
        continue;
      }
      const target = el.querySelector('.fold-guide-mark.is-target');
      if (target) {
        tap(target);
        continue;
      }
      const valleyBtn = el.querySelector<HTMLButtonElement>('.fold-guide-valley');
      if (valleyBtn) {
        // Choose mountain first: the bubble must explain why it is wrong.
        el.querySelector<HTMLButtonElement>('.fold-guide-mountain')!.click();
        const bubble = el.querySelector<HTMLElement>('.fold-guide-bubble')!;
        expect(bubble.hidden).toBe(false);
        expect(bubble.textContent).toMatch(/долин/);
        wrongShown = true;
        valleyBtn.click();
        expect(el.querySelector('.fold-watch-side svg')).not.toBeNull();
        continue;
      }
      const single = el.querySelector<HTMLButtonElement>('.fold-guide-choice');
      if (single) {
        single.click();
        continue;
      }
      break;
    }
    expect(wrongShown).toBe(true);
    expect(el.querySelector('.fold-guide-instr.ok')).not.toBeNull();
    expect(done.n).toBeGreaterThan(0);
    expect(events.some((e) => (e as { kind: string; solved?: boolean }).kind === 'x.fold.result' && (e as { solved?: boolean }).solved)).toBe(true);
    // The finish shows a caption and the finished model, not the promise of a picture.
    expect(el.querySelector('.fold-guide-instr')!.textContent).not.toBe('');
    expect(el.querySelector('.fold-watch-label')!.textContent).toMatch(/готовая модель/);
    expect(el.querySelector('.fold-watch-side svg')).not.toBeNull();
    m.dispose();
  });

  it('switches to the free sheet on request and stays free in an exam', async () => {
    const el = document.createElement('div');
    const done = { n: 0 };
    const m = taskWidget.mount(el, { start: 'square', goal: { model: 'origami.model.cup', step: 2 } }, ctxOf([], done));
    for (let k = 0; k < 40 && !el.querySelector('.fold-guide-bar'); k++) await settle();
    const free = [...el.querySelectorAll('button')].find((b) => /самостоятельно|on my own/.test(b.textContent ?? ''))!;
    free.click();
    expect(el.querySelector('.fold-guide-bar')).toBeNull();
    expect(el.querySelector('.fold-task-sheet')).not.toBeNull();
    // Beginners do not see the choice of layers.
    expect(el.querySelector<HTMLSelectElement>('select')?.hidden).toBe(true);
    m.dispose();
    const ex = document.createElement('div');
    const m2 = taskWidget.mount(ex, { start: 'square', goal: { model: 'origami.model.cup', step: 2 } }, ctxOf([], done, { exam: true }));
    for (let k = 0; k < 40 && !ex.querySelector('.fold-task-sheet'); k++) await settle();
    expect(ex.querySelector('.fold-guide-bar')).toBeNull();
    m2.dispose();
  });
});

describe('the explainer, the picture question and the player modes', () => {
  it('fold.vm draws both folds with their diagrams and says what each sheet shows after turning over', () => {
    const el = document.createElement('div');
    const done = { n: 0 };
    const m = vmWidget.mount(el, {}, ctxOf([], done));
    const titles = () => [...el.querySelectorAll('.fold-vm-title')].map((x) => x.textContent);
    expect(titles()).toEqual(['Долина', 'Гора']);
    expect(el.querySelectorAll('.fold-vm-pic svg').length).toBe(2);
    el.querySelector<HTMLButtonElement>('.fold-vm-flip')!.click();
    expect(titles()).toEqual(['Долина', 'Гора']);
    const badges = [...el.querySelectorAll('.fold-vm-badge')].map((x) => x.textContent);
    expect(badges[0]).toMatch(/гора/);
    expect(badges[1]).toMatch(/долина/);
    expect(done.n).toBe(1);
    expect(el.querySelector('.fold-vm-note')!.textContent).toMatch(/с обратной стороны/);
    m.dispose();
  });

  it('fold.pick draws every picture of lesson 1 and grades the answer', async () => {
    const picks = firstFold.sections.filter((s) => s.kind === 'widget' && s.widget === 'fold.pick');
    expect(picks.length).toBeGreaterThan(1);
    for (const s of picks) {
      const props = (s as { props: { options: { pic?: Parameters<typeof drawPic>[0] }[] } }).props;
      for (const o of props.options) if (o.pic) expect(await drawPic(o.pic)).toMatch(/^<svg/);
    }
    const el = document.createElement('div');
    const events: NewEvent[] = [];
    const done = { n: 0 };
    const MID = L.through(P.paper(0, 0.5), P.paper(1, 0.5));
    const m = pickWidget.mount(
      el,
      {
        id: 'q',
        prompt: { ru: 'Гора?', en: 'Mountain?' },
        options: [
          { pic: { ops: [mountain({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'diagram' }, correct: true, why: { ru: 'да', en: 'yes' } },
          { pic: { ops: [valley({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'diagram' }, why: { ru: 'нет', en: 'no' } },
          { pic: { ops: [foldUnfold({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'unfolded' }, why: { ru: 'нет', en: 'no' } },
        ],
      },
      ctxOf(events, done),
    );
    await settle();
    expect(el.querySelectorAll('.fold-pick-pic svg').length).toBe(3);
    expect(el.querySelector('.err')).toBeNull();
    const wrong = [...el.querySelectorAll<HTMLButtonElement>('.fold-pick-option')].find((b) => b.textContent?.includes('нет'))!;
    wrong.click();
    expect(el.querySelector('.fold-pick-verdict')!.className).toMatch(/err/);
    expect(done.n).toBe(0);
    m.dispose();
  });

  it('fold.player opens in watch mode in a lesson even when asked for the diagram, and loops the model in loop mode', async () => {
    const el = document.createElement('div');
    const m = playerWidget.mount(el, { model: 'origami.model.cup', mode: 'diagram' }, ctxOf([], { n: 0 }));
    for (let k = 0; k < 40 && !el.querySelector('.fold-build'); k++) await settle();
    expect(el.querySelector<HTMLElement>('.fold-build-host')!.hidden).toBe(false);
    // Advanced controls wait under «Ещё».
    expect(el.querySelector('.fold-more .fold-scrub')).not.toBeNull();
    m.dispose();
    const lp = document.createElement('div');
    const loopDone = { n: 0 };
    const m2 = playerWidget.mount(lp, { model: 'origami.model.cup', mode: 'loop' }, ctxOf([], loopDone));
    for (let k = 0; k < 40 && !lp.querySelector('.fold-loop'); k++) await settle();
    expect(loopDone.n).toBe(1);
    lp.querySelector<HTMLButtonElement>('.fold-loop-back')!.click();
    expect(lp.querySelector('.fold-loop-caption')!.textContent).toMatch(/^Шаг 7 из 7/);
    expect(lp.querySelector('.fold-loop-pause')!.getAttribute('aria-pressed')).toBe('true');
    expect(lp.querySelector('.fold-loop-caption')!.textContent).not.toBe('');
    expect(lp.querySelector('.fold-loop .fold-stage')).not.toBeNull();
    expect(lp.querySelector('.fold-bar')).toBeNull();
    m2.dispose();
  });
});
