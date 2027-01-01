// @vitest-environment jsdom
// Picture questions of the origami course (fold.pick): every question in a
// lesson or a module exam board draws each of its pictures with the fold
// engine, has exactly one right option, a reason on every option and both
// languages; the questions of a lesson stand after the folding they ask about.
import { describe, expect, it } from 'vitest';
import origami from '../src/blocks/origami';
import type { Lesson, WidgetCtx } from '../src/core/types';
import { drawPic, widget as pickWidget, type Pic, type PickProps } from '../src/engine/fold/widgets/pick';
import { predictCandidates } from '../src/engine/fold/widgets/predict';
import { loadTimeline } from '../src/engine/fold/widgets/selfcheck';

type Found = { where: string; props: PickProps; lesson?: Lesson; index?: number };

const found: Found[] = [];
for (const l of origami.lessons ?? []) {
  l.sections.forEach((s, i) => {
    if (s.kind === 'widget' && s.widget === 'fold.pick') found.push({ where: `${l.id}#${s.id}`, props: s.props as PickProps, lesson: l, index: i });
  });
}
for (const ex of origami.exams ?? []) {
  const items = ((ex.inTab?.props as { items?: { id: string; fold: { widget: string; mount?: string; props?: unknown } }[] } | undefined)?.items ?? []);
  for (const it of items) if (it.fold.widget === 'fold.widget' && it.fold.mount === 'fold.pick') found.push({ where: `${ex.id}.${it.id}`, props: it.fold.props as PickProps });
}

// The model-step predictions of lessons and exam boards: each must offer the answer and at least two wrong pictures.
type Prediction = { where: string; model: string; step: number | 'last'; alternative?: string };
const predictions: Prediction[] = [];
for (const l of origami.lessons ?? []) {
  for (const s of l.sections) {
    const p = s.kind === 'widget' && s.widget === 'fold.predict' ? (s.props as { model?: string; step?: number | 'last'; alternative?: string }) : null;
    if (p?.model) predictions.push({ where: `${l.id}#${s.id}`, model: p.model, step: p.step ?? 0, alternative: p.alternative });
  }
}
for (const ex of origami.exams ?? []) {
  const items = ((ex.inTab?.props as { items?: { id: string; fold: { widget: string; model?: string; step?: number; count?: number } }[] } | undefined)?.items ?? []);
  for (const it of items)
    if (it.fold.widget === 'fold.predict' && it.fold.model)
      for (let k = 0; k < (it.fold.count ?? 1); k++) predictions.push({ where: `${ex.id}.${it.id}.${k + 1}`, model: it.fold.model, step: (it.fold.step ?? 0) + k });
}

const pics = (p: PickProps): Pic[] => [...(p.figure ? [p.figure] : []), ...p.options.flatMap((o) => (o.pic ? [o.pic] : []))];
const full = (b: { ru: string; en: string } | undefined) => !!b && b.ru.trim().length > 0 && b.en.trim().length > 0;
// fold.predict is itself a question, so it does not count as the folding a question must follow.
const FOLDING = new Set(['fold.task', 'fold.player', 'fold.selfcheck', 'fold.assembly', 'fold.photo']);
const ctx: WidgetCtx = { level: 'beginner', complete: () => undefined, record: () => undefined, openDoc: () => undefined };

describe('origami picture questions (fold.pick)', () => {
  it('exist in the course', () => {
    expect(found.length).toBeGreaterThan(20);
  });

  it.each(found.map((f) => [f.where, f] as const))('%s is well formed', (_w, f) => {
    const p = f.props;
    expect(full(p.prompt)).toBe(true);
    expect(p.options.length).toBeGreaterThanOrEqual(2);
    expect(p.options.filter((o) => o.correct).length).toBe(1);
    for (const o of p.options) {
      expect(full(o.why)).toBe(true);
      expect(!!o.pic || full(o.text)).toBe(true);
    }
    if (f.lesson && f.index !== undefined) {
      // A question follows the folding in its lesson, when the lesson has any.
      const firstFold = f.lesson.sections.findIndex((s) => s.kind === 'widget' && FOLDING.has(s.widget));
      if (firstFold >= 0) expect(f.index, `${f.where} stands before the lesson's first folding`).toBeGreaterThan(firstFold);
    }
  });

  it.each(found.map((f) => [f.where, f] as const))('%s draws every picture, and the option pictures differ', async (_w, f) => {
    for (const pic of pics(f.props)) {
      const svg = await drawPic(pic);
      expect(svg, JSON.stringify(pic).slice(0, 120)).toContain('<svg');
    }
    const drawn = await Promise.all(f.props.options.flatMap((o) => (o.pic ? [drawPic(o.pic)] : [])));
    expect(new Set(drawn).size, 'two options draw the same picture').toBe(drawn.length);
  });

  it('mounts a question with pictures without an error', async () => {
    const f = found.find((x) => pics(x.props).length > 0)!;
    const el = document.createElement('div');
    pickWidget.mount(el, f.props, ctx);
    await new Promise((r) => setTimeout(r, 300));
    expect(el.querySelector('.err')).toBeNull();
    expect(el.querySelectorAll('.fold-pick-option svg').length + el.querySelectorAll('.fold-pick-figure svg').length).toBeGreaterThan(0);
  });

  it.each(predictions.map((x) => [x.where, x] as const))(
    'prediction %s offers the answer and at least two wrong pictures',
    async (_w, x) => {
      const tl = await loadTimeline(x.model, x.alternative);
      const i = x.step === 'last' ? tl.steps.length - 1 : x.step;
      expect(i).toBeLessThan(tl.steps.length);
      expect(predictCandidates(tl, i).length, `${x.model} step ${i + 1}`).toBeGreaterThanOrEqual(3);
    },
  );
});
