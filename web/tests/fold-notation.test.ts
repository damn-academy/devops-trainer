import { describe, expect, it } from 'vitest';
import { wireMessage } from '../src/engine/ai/client';
import { O2 } from '../src/engine/fold/axioms';
import { describeState, describeStep } from '../src/engine/fold/describe';
import { renderCreasePattern, renderSheet, renderState, renderStep, fromBehind } from '../src/engine/fold/notation/render';
import { contrast, drawSymbol, HALO, INK_DARK, INK_LIGHT, inkOn, PAPER, paperFill, SYMBOLS, type SymbolStyle } from '../src/engine/fold/notation/symbols';
import { collapse, foldUnfold, turnOver, valley, mountain } from '../src/engine/fold/ops';
import { L, P } from '../src/engine/fold/refs';
import { registerModels, timeline } from '../src/engine/fold/seq';
import type { ModelDef, Op, SymbolId } from '../src/engine/fold/types';
import { cutRun, describedCuts, predictCandidates, lookSignature } from '../src/engine/fold/widgets/predict';

const step = (op: Op, ru: string, en: string) => ({ do: [op], say: { ru, en }, check: { ru, en } });

const preliminary: ModelDef = {
  id: 'origami.demo.notation-test',
  title: { ru: 'Проба нотации', en: 'Notation test' },
  blurb: { ru: '', en: '' },
  origin: { kind: 'course', note: { ru: '', en: '' }, sources: [] },
  catalog: { category: 'demo', tags: [], sheets: 1, hidden: true },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' },
  difficulty: 1,
  minutes: 2,
  steps: [
    step(foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mv' }), 'Сложите пополам и разверните.', 'Fold in half and unfold.'),
    step(foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mh' }), 'Сложите пополам в другую сторону и разверните.', 'Fold in half the other way and unfold.'),
    step(turnOver(), 'Переверните.', 'Turn over.'),
    step(foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'da' }), 'Сложите по диагонали и разверните.', 'Fold along the diagonal and unfold.'),
    step(turnOver(), 'Переверните.', 'Turn over.'),
    step(collapse({ creases: [{ line: L.crease('mv') }, { line: L.crease('mh') }, { line: L.crease('da') }] }), 'Сложите по намеченным линиям.', 'Collapse along the creases.'),
  ],
  expect: { flat: { silhouette: [] } },
};

const triangle: ModelDef = {
  ...preliminary,
  id: 'origami.demo.notation-triangle',
  steps: [
    {
      ...step(valley({ line: L.diag('a'), moving: P.corner('br') }), 'Сложите по диагонали.', 'Fold along the diagonal.'),
      mistakes: [{ do: [mountain({ line: L.diag('a'), moving: P.corner('br') })], why: { ru: 'Сложили горой.', en: 'Folded as a mountain.' } }],
    },
  ],
};

registerModels([preliminary, triangle]);

const ST: SymbolStyle = { w: 2, ink: 'var(--fold-ink, #1b1b1f)', halo: HALO, lang: 'ru' };
const ALL = Object.keys(SYMBOLS).filter((k) => k !== 'landmark') as SymbolId[];

describe('notation symbols', () => {
  it('draws every symbol of §6 as a focusable group with its card in both languages', () => {
    for (const id of ALL) {
      const svg = drawSymbol(id, { a: [40, 40], b: [140, 60], bend: 1, points: [[90, 90]], value: 2, corner: [200, 20] }, ST);
      expect(svg, id).toContain(`data-symbol="${id}"`);
      expect(svg, id).toContain('tabindex="0"');
      expect(svg, id).toMatch(/data-ru="[^"]{20,}"/);
      expect(svg, id).toMatch(/data-en="[^"]{20,}"/);
      expect(svg, id).toMatch(/<title>[^<]{20,}<\/title>/);
      if (id !== 'result') expect(svg, id).toMatch(/<(path|circle)/);
    }
  });

  it('keeps the symbol library stable', () => {
    const out = ALL.map((id) => drawSymbol(id, { a: [40, 40], b: [140, 60], bend: -1, points: [[90, 90]], value: 3, corner: [200, 20] }, ST)).join('\n');
    expect(out).toMatchSnapshot();
  });

  it('chooses an ink with a contrast of at least 3:1 on every paper colour', () => {
    for (const [name, c] of Object.entries(PAPER)) expect(contrast(inkOn(c.hex), c.hex), name).toBeGreaterThanOrEqual(3);
    expect(contrast(INK_DARK, '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast(INK_LIGHT, INK_DARK)).toBeGreaterThanOrEqual(3);
  });

  it('maps paper tokens to CSS variables with fallbacks, or to plain colours for stills', () => {
    expect(paperFill('paper.red')).toBe(`var(--paper-red, ${PAPER.red.hex})`);
    expect(paperFill('paper.red', true)).toBe(PAPER.red.hex);
    expect(paperFill('#123456')).toBe('#123456');
  });
});

describe('step diagrams', () => {
  const tl = timeline(preliminary);

  it('draws the fold line, the arrow, the number and the result of a step', () => {
    const svg = renderStep(tl, 0, { resolve: true });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('data-symbol="valley-line"');
    expect(svg).toContain('data-symbol="arrow-fold-unfold"');
    expect(svg).toContain('data-symbol="result"');
    expect(svg).toContain('class="fold-num"');
    expect(svg).toContain(PAPER.white.hex);
  });

  it('paints faces in stacking order and shows the coloured side where it faces up', () => {
    const svg = renderState(tl.final, { front: 'paper.red', back: 'paper.white', resolve: true });
    expect((svg.match(/class="ff"/g) ?? []).length).toBe(tl.final.FV.length);
    expect(svg).toContain(PAPER.red.hex);
    const behind = renderState(fromBehind(tl.final), { front: 'paper.red', back: 'paper.white', resolve: true });
    expect(behind).not.toBe(svg);
  });

  it('renders the same SVG every time (stable snapshots)', () => {
    expect(renderStep(tl, 3, { resolve: true })).toBe(renderStep(tl, 3, { resolve: true }));
    expect(renderStep(tl, 1, { resolve: true, lang: 'en' })).toMatchSnapshot();
  });

  it('lays the whole diagram out as a sheet with every step and the result', () => {
    const html = renderSheet(tl, { lang: 'en', build: true });
    expect((html.match(/<li class="fold-step/g) ?? []).length).toBe(tl.steps.length + 1);
    expect(html).toContain('lang="en"');
    expect(html).toContain('Watch it fold');
    expect(html).toContain('Collapse along the creases.');
  });

  it('draws the crease pattern with valley and mountain lines', () => {
    const svg = renderCreasePattern(tl.final, { front: 'paper.red', back: 'paper.white', cm: 15 });
    expect(svg).toContain('data-symbol="valley-line"');
    expect(svg).toContain('data-symbol="mountain-line"');
    expect(svg).toContain('width="15cm"');
  });
});

describe('text alternative', () => {
  it('describes every step in both languages', () => {
    const tl = timeline(preliminary);
    const last = describeStep(tl.steps[tl.steps.length - 1]);
    expect(last.ru).toMatch(/^Шаг 6\. /);
    expect(last.ru).toContain('4 слоя');
    expect(last.en).toContain('4 layers');
    expect(describeState(tl.start).ru).toContain('квадрат');
    expect(describeState(timeline(triangle).final).en).toContain('a triangle');
  });
});

describe('fold.predict candidates', () => {
  it('offers the answer once among visibly different drawings, the step mistake included', () => {
    const tl = timeline(triangle);
    const c = predictCandidates(tl, 0);
    expect(c.filter((x) => x.correct).length).toBe(1);
    expect(c.length).toBeGreaterThanOrEqual(2);
    expect(c.some((x) => x.why.en === 'Folded as a mountain.')).toBe(true);
    const frame: [[number, number], [number, number]] = [
      [0, 0],
      [1, 1],
    ];
    const sigs = c.map((x) => lookSignature(x.state, frame));
    expect(new Set(sigs).size).toBe(sigs.length);
    expect(predictCandidates(tl, 0).map((x) => x.correct)).toEqual(c.map((x) => x.correct));
  });
});

describe('fold.predict on a cut model (P2-17d)', () => {
  it('offers the unfolded sheets of a wrong cut and of a cut left out, and draws the cuts on the folded wedge', async () => {
    const { snowflakeCutHexagon } = await import('../src/blocks/origami/models/new-year/snowflake-cut-hexagon');
    registerModels([snowflakeCutHexagon]);
    const tl = timeline(snowflakeCutHexagon);
    const last = tl.steps.length - 1;
    // The two cuts and the unfolding end the model.
    expect(cutRun(tl, last)).toEqual([last - 2, last - 1, last]);
    const c = predictCandidates(tl, last);
    expect(c.filter((x) => x.correct)).toHaveLength(1);
    // The answer, the first cut made as its mistake, each cut left out; no mirror image and no folded wedge.
    expect(c).toHaveLength(4);
    expect(c.some((x) => x.why.en.startsWith('This is the mirror image') || x.why.en.startsWith('This is the model before'))).toBe(false);
    const mistake = tl.steps[last - 2].def.mistakes![0].why.en;
    expect(c.some((x) => !x.correct && x.why.en === mistake)).toBe(true);
    expect(c.filter((x) => !x.correct && x.why.en.startsWith('This is the sheet you get if one of the cuts is left out'))).toHaveLength(2);
    // Every option is an unfolded sheet: no crease is folded.
    for (const x of c) expect(x.state.EA.every((a) => a !== 'M' && a !== 'V')).toBe(true);
    const frame: [[number, number], [number, number]] = [
      [0, 0],
      [1, 1],
    ];
    expect(new Set(c.map((x) => lookSignature(x.state, frame))).size).toBe(c.length);
    // The figure: the folded wedge before the first cut, with both cuts drawn on it.
    const fig = describedCuts(tl, [last - 2, last - 1], snowflakeCutHexagon.paper);
    const plain = renderState(tl.steps[last - 2].before, { front: snowflakeCutHexagon.paper.front, back: snowflakeCutHexagon.paper.back, size: 320 });
    expect(tl.steps[last - 2].plans.flatMap((p) => p.marks).filter((m) => m.symbol === 'cut')).toHaveLength(1);
    expect(tl.steps[last - 1].plans.flatMap((p) => p.marks).filter((m) => m.symbol === 'cut')).toHaveLength(1);
    expect(fig.length).toBeGreaterThan(plain.length);
  });

  it('offers only cut mistakes for a one-cut snowflake, not its turned mirror image', async () => {
    const { snowflakeCutSquare } = await import('../src/blocks/origami/models/new-year/snowflake-cut-square');
    registerModels([snowflakeCutSquare]);
    const tl = timeline(snowflakeCutSquare);
    const c = predictCandidates(tl, tl.steps.length - 1);
    expect(c.filter((x) => x.correct)).toHaveLength(1);
    // The answer, the slanting cut made straight, the cut left out.
    expect(c).toHaveLength(3);
    expect(c.some((x) => x.why.en.startsWith('This is the mirror image'))).toBe(false);
    for (const x of c) expect(x.state.EA.every((a) => a !== 'M' && a !== 'V')).toBe(true);
  });

  it('leaves a model without cuts as it was', () => {
    const tl = timeline(triangle);
    expect(cutRun(tl, tl.steps.length - 1)).toEqual([]);
  });
});

describe('AI images', () => {
  it('sends images in the provider formats and leaves plain messages as they were', () => {
    const url = 'data:image/png;base64,AAAA';
    expect(wireMessage({ role: 'user', content: 'hi' })).toEqual({ role: 'user', content: 'hi' });
    expect(wireMessage({ role: 'user', content: 'hi', images: [url] })).toEqual({ role: 'user', content: [{ type: 'text', text: 'hi' }, { type: 'image_url', image_url: { url } }] });
    expect(wireMessage({ role: 'user', content: 'hi', images: [url] }, 'anthropic')).toEqual({
      role: 'user',
      content: [{ type: 'text', text: 'hi' }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } }],
    });
  });
});
