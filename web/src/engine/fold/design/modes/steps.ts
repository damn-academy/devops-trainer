// The step editor of the final project (module 19): the learner writes the
// fold sequence of their own model as steps, each with an operation, a fold
// line built by one of the Huzita–Justin operations from named landmarks,
// and the step text in both languages. The editor previews the lines on the
// unfolded sheet, keeps the draft in the browser and exports a ModelDef in
// the shared format (FOLD-ENGINE.md §3), which the fold test then checks.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { add, clipLine, mul, norm, perp, sub, SQUARE } from '../geom';
import type { Vec } from '../types';
import { button, card, select, status } from '../ui/kit';
import { line, paper, sheetSvg, label as svgLabel } from '../ui/sheet';
import type { ModeApi, ModeCtx } from './types';

type Op = 'valley' | 'mountain' | 'foldUnfold' | 'turnOver' | 'rotate' | 'insideReverse' | 'outsideReverse' | 'squash' | 'petal' | 'rabbitEar' | 'sink';
type Ax = 'O1' | 'O2' | 'O3' | 'O4';
interface Step { op: Op; ax: Ax; a: string; b: string; tag: string; sayRu: string; sayEn: string; checkRu: string; checkEn: string }

const OPS: { id: Op; label: Bi }[] = [
  { id: 'valley', label: bi('сгиб долиной', 'valley fold') },
  { id: 'mountain', label: bi('сгиб горой', 'mountain fold') },
  { id: 'foldUnfold', label: bi('сложить и разогнуть', 'fold and unfold') },
  { id: 'turnOver', label: bi('перевернуть', 'turn over') },
  { id: 'rotate', label: bi('повернуть', 'rotate') },
  { id: 'insideReverse', label: bi('внутренняя обратная складка', 'inside reverse fold') },
  { id: 'outsideReverse', label: bi('наружная обратная складка', 'outside reverse fold') },
  { id: 'squash', label: bi('раскрыть и расплющить', 'squash fold') },
  { id: 'petal', label: bi('складка-лепесток', 'petal fold') },
  { id: 'rabbitEar', label: bi('складка «заячье ухо»', 'rabbit ear') },
  { id: 'sink', label: bi('утопить угол внутрь', 'sink') },
];
const AXES: { id: Ax; label: Bi }[] = [
  { id: 'O1', label: bi('О1: через две точки', 'O1: through two points') },
  { id: 'O2', label: bi('О2: совместить точку с точкой', 'O2: point onto point') },
  { id: 'O3', label: bi('О3: совместить линию с линией', 'O3: line onto line') },
  { id: 'O4', label: bi('О4: через точку перпендикулярно линии', 'O4: through a point, perpendicular to a line') },
];
const POINTS: Record<string, { v: Vec; code: string; label: Bi }> = {
  bl: { v: [0, 0], code: "P.corner('bl')", label: bi('левый нижний угол', 'bottom left corner') },
  br: { v: [1, 0], code: "P.corner('br')", label: bi('правый нижний угол', 'bottom right corner') },
  tr: { v: [1, 1], code: "P.corner('tr')", label: bi('правый верхний угол', 'top right corner') },
  tl: { v: [0, 1], code: "P.corner('tl')", label: bi('левый верхний угол', 'top left corner') },
  mb: { v: [0.5, 0], code: "P.mid('bottom')", label: bi('середина нижнего края', 'middle of the bottom edge') },
  mr: { v: [1, 0.5], code: "P.mid('right')", label: bi('середина правого края', 'middle of the right edge') },
  mt: { v: [0.5, 1], code: "P.mid('top')", label: bi('середина верхнего края', 'middle of the top edge') },
  ml: { v: [0, 0.5], code: "P.mid('left')", label: bi('середина левого края', 'middle of the left edge') },
  c: { v: [0.5, 0.5], code: 'P.center()', label: bi('центр листа', 'centre of the sheet') },
};
const LINES: Record<string, { a: Vec; b: Vec; code: string; label: Bi }> = {
  eb: { a: [0, 0], b: [1, 0], code: "L.edge('bottom')", label: bi('нижний край', 'bottom edge') },
  er: { a: [1, 0], b: [1, 1], code: "L.edge('right')", label: bi('правый край', 'right edge') },
  et: { a: [0, 1], b: [1, 1], code: "L.edge('top')", label: bi('верхний край', 'top edge') },
  el: { a: [0, 0], b: [0, 1], code: "L.edge('left')", label: bi('левый край', 'left edge') },
  da: { a: [0, 0], b: [1, 1], code: "L.diag('a')", label: bi('диагональ из левого нижнего угла', 'diagonal from the bottom left corner') },
  db: { a: [1, 0], b: [0, 1], code: "L.diag('b')", label: bi('диагональ из правого нижнего угла', 'diagonal from the bottom right corner') },
};

const KEY = 'fold.design.steps';

/** The fold line of a step on the unfolded sheet, for O1–O4. */
export function previewLine(s0: Pick<Step, 'ax' | 'a' | 'b'>): [Vec, Vec] | null {
  const P = (k: string) => POINTS[k]?.v;
  const Ln = (k: string) => LINES[k];
  if (s0.ax === 'O1' && P(s0.a) && P(s0.b)) return clipLine(P(s0.a)!, sub(P(s0.b)!, P(s0.a)!), SQUARE);
  if (s0.ax === 'O2' && P(s0.a) && P(s0.b)) { const m = mul(add(P(s0.a)!, P(s0.b)!), 0.5); return clipLine(m, perp(sub(P(s0.b)!, P(s0.a)!)), SQUARE); }
  if (s0.ax === 'O3' && Ln(s0.a) && Ln(s0.b)) {
    const A = Ln(s0.a), B = Ln(s0.b);
    const d1 = norm(sub(A.b, A.a)), d2 = norm(sub(B.b, B.a));
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) { const m = mul(add(A.a, B.a), 0.5); return clipLine(m, d1, SQUARE); }
    const tt = ((B.a[0] - A.a[0]) * d2[1] - (B.a[1] - A.a[1]) * d2[0]) / den;
    const x = add(A.a, mul(d1, tt));
    return clipLine(x, norm(add(d1, d2)), SQUARE);
  }
  if (s0.ax === 'O4' && P(s0.a) && Ln(s0.b)) { const L0 = Ln(s0.b); return clipLine(P(s0.a)!, perp(sub(L0.b, L0.a)), SQUARE); }
  return null;
}

const ref = (k: string) => POINTS[k]?.code ?? LINES[k]?.code ?? `L.crease('${k}')`;

/** The ModelDef source of the draft. */
export function exportModel(steps: Step[], slug: string, titleRu: string, titleEn: string): string {
  const q = (x: string) => JSON.stringify(x);
  const body = steps.map((s0) => {
    const ln = `${s0.ax}(${ref(s0.a)}, ${ref(s0.b)})`;
    const call = s0.op === 'turnOver' ? `turnOver({ axis: 'vertical' })` : s0.op === 'rotate' ? `rotate({ deg: 90 })` : ['valley', 'mountain', 'foldUnfold'].includes(s0.op) ? `${s0.op}({ line: ${ln}${s0.op === 'foldUnfold' && s0.tag ? `, as: ${q(s0.tag)}` : ''} })` : `${s0.op}({ line: ${ln} })`;
    return `    {\n      do: [${call}],\n      say: bi(${q(s0.sayRu)}, ${q(s0.sayEn)}),\n      check: bi(${q(s0.checkRu)}, ${q(s0.checkEn)}),\n    },`;
  }).join('\n');
  const cc = slug.replace(/-([a-z])/g, (_, x: string) => x.toUpperCase());
  return `export const ${cc}: ModelDef = {\n  id: 'origami.model.${slug}',\n  title: bi(${q(titleRu)}, ${q(titleEn)}),\n  blurb: bi('', ''),\n  origin: { kind: 'course', note: bi('', ''), sources: [] },\n  designNote: bi('', ''),\n  catalog: { category: 'design', tags: [], occasions: [], sheets: 1, bases: [], techniques: [] },\n  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },\n  difficulty: 2,\n  minutes: 15,\n  steps: [\n${body}\n  ],\n  expect: { flat: { silhouette: [], tol: 0.01 } },\n};\n`;
}

export function stepsMode(c: ModeCtx): ModeApi {
  let steps: Step[] = [];
  try { steps = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Step[]; } catch { steps = []; }
  let cur = Math.max(0, steps.length - 1);
  let slug = 'my-model', titleRu = 'Моя модель', titleEn = 'My model';
  const st = status();
  const cd = card();
  const svg = sheetSvg(t(bi('Линии сгибов на развёрнутом листе', 'Fold lines on the unfolded sheet')));
  const list = h('ol.fd-steps');
  const form = h('div.fd-form');
  const out = h('pre.fd-code');
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(steps)); } catch { /* private mode */ } };
  const blank = (): Step => ({ op: 'valley', ax: 'O1', a: 'bl', b: 'tr', tag: '', sayRu: '', sayEn: '', checkRu: '', checkEn: '' });
  function update() {
    svg.replaceChildren(paper());
    steps.forEach((s0, i) => {
      const l = previewLine(s0);
      if (l) svg.append(line(l[0], l[1], i === cur ? 'fd-crease fd-v fd-hi' : `fd-crease ${s0.op === 'mountain' ? 'fd-m' : 'fd-v'}`));
    });
    for (const k of Object.keys(POINTS)) svg.append(svgLabel(POINTS[k].v, '●', 'fd-pt'));
    list.replaceChildren(...steps.map((s0, i) => {
      const li = h('li' + (i === cur ? '.fd-sel' : ''), { tabindex: 0 }, `${t(OPS.find((o) => o.id === s0.op)!.label)} · ${s0.ax}${s0.sayRu || s0.sayEn ? ` — ${t({ ru: s0.sayRu, en: s0.sayEn })}` : ''}`);
      li.addEventListener('click', () => { cur = i; update(); });
      return li;
    }));
    form.replaceChildren();
    const s0 = steps[cur];
    if (s0) {
      const set = (patch: Partial<Step>) => { steps = steps.map((x, i) => (i === cur ? { ...x, ...patch } : x)); save(); update(); };
      const pointOpts = Object.entries(POINTS).map(([id, p]) => ({ id, label: p.label }));
      const lineOpts = Object.entries(LINES).map(([id, l]) => ({ id, label: l.label }));
      const firstIsLine = s0.ax === 'O3';
      const secondIsLine = s0.ax === 'O3' || s0.ax === 'O4';
      const txt = (lab: Bi, v: string, on: (x: string) => void) => { const i = h('input', { type: 'text', value: v, 'aria-label': t(lab) }) as HTMLInputElement; i.addEventListener('change', () => on(i.value)); return h('label.fd-select', {}, h('span.fd-lab', {}, t(lab)), i); };
      form.append(
        select(bi('Операция', 'Operation'), OPS, s0.op, (v) => set({ op: v })),
        select(bi('Линия сгиба', 'Fold line'), AXES, s0.ax, (v) => set({ ax: v, a: v === 'O3' ? 'eb' : 'bl', b: v === 'O3' || v === 'O4' ? 'el' : 'tr' })),
        select(bi('Первая опора', 'First landmark'), firstIsLine ? lineOpts : pointOpts, s0.a, (v) => set({ a: v })),
        select(bi('Вторая опора', 'Second landmark'), secondIsLine ? lineOpts : pointOpts, s0.b, (v) => set({ b: v })),
        txt(bi('Имя линии сгиба для следующих шагов', 'Name of the crease for later steps'), s0.tag, (v) => set({ tag: v })),
        txt(bi('Текст шага по-русски', 'Step text in Russian'), s0.sayRu, (v) => set({ sayRu: v })),
        txt(bi('Текст шага по-английски', 'Step text in English'), s0.sayEn, (v) => set({ sayEn: v })),
        txt(bi('Что проверить по-русски', 'What to check, in Russian'), s0.checkRu, (v) => set({ checkRu: v })),
        txt(bi('Что проверить по-английски', 'What to check, in English'), s0.checkEn, (v) => set({ checkEn: v })),
      );
    }
    out.textContent = exportModel(steps, slug, titleRu, titleEn);
    st.set(steps.length ? bi(`Шагов в черновике: ${steps.length}. Линии сгибов показаны на развёрнутом листе, а после первых шагов их настоящее положение покажет кнопка «Смотреть сборку».`, `Steps in the draft: ${steps.length}. The lines are shown on the unfolded sheet; after the first folds, the “Watch it fold” button shows where they really are.`) : bi('Добавьте первый шаг своей модели.', 'Add the first step of your model.'));
  }
  const meta = h('div.fd-controls');
  const mk = (lab: Bi, v: string, on: (x: string) => void) => { const i = h('input', { type: 'text', value: v, 'aria-label': t(lab) }) as HTMLInputElement; i.addEventListener('change', () => { on(i.value); update(); }); return h('label.fd-select', {}, h('span.fd-lab', {}, t(lab)), i); };
  meta.append(mk(bi('Короткое имя модели латиницей', 'Short name of the model in Latin letters'), slug, (v) => { slug = v.replace(/[^a-z0-9-]/g, '') || 'my-model'; }), mk(bi('Название по-русски', 'Title in Russian'), titleRu, (v) => { titleRu = v; }), mk(bi('Название по-английски', 'Title in English'), titleEn, (v) => { titleEn = v; }));
  const controls = h('div.fd-controls', {},
    button(bi('Добавить шаг', 'Add a step'), () => { steps = [...steps.slice(0, cur + 1), blank(), ...steps.slice(cur + 1)]; cur = Math.min(steps.length - 1, cur + 1); save(); update(); }),
    button(bi('Удалить шаг', 'Delete the step'), () => { steps = steps.filter((_, i) => i !== cur); cur = Math.max(0, cur - 1); save(); update(); }),
    button(bi('Шаг выше', 'Move up'), () => { if (cur > 0) { [steps[cur - 1], steps[cur]] = [steps[cur], steps[cur - 1]]; cur--; save(); update(); } }),
    button(bi('Скопировать файл модели', 'Copy the model file'), () => { void navigator.clipboard?.writeText(out.textContent ?? ''); cd.show(bi('Файл модели скопирован', 'Model file copied'), [bi('Вставьте скопированный текст в файл своей модели и запустите проверку складываемости: она сложит модель шаг за шагом и покажет, на каком шаге бумага рвётся или проходит сквозь саму себя.', 'Paste it into the file of your model and run the fold test: it folds the model step by step and says at which step the paper tears or passes through itself.')]); }),
  );
  c.host.append(st.el, meta, h('div.fd-row', {}, svg, h('div.fd-side', {}, list, form)), controls, h('details', {}, h('summary', {}, t(bi('Файл модели в общем формате', 'The model file in the shared format'))), out), cd.el);
  cd.clear();
  update();
  return { dispose() {}, describe: () => `steps: ${steps.length}` };
}
