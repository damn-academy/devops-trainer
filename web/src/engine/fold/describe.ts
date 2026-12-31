// The generated text alternative of a step (contract §7, «Text alternative»):
// what the step does, in words built from the operation plans, and what the
// model looks like afterwards (outline, thickest stack, visible side). The
// player points the canvas's aria-describedby at it, next to the author's
// `say`.

import type { Bi } from '../../core/i18n';
import { area, bbox, centroid, hull, pointInPolygon } from './geom';
import { foldedPoly } from './state';
import type { FlatState, Timeline, TimelineStep, Vec2 } from './types';

const SHAPES: Record<number, Bi> = {
  3: { ru: 'треугольник', en: 'a triangle' },
  4: { ru: 'четырёхугольник', en: 'a quadrilateral' },
  5: { ru: 'пятиугольник', en: 'a pentagon' },
  6: { ru: 'шестиугольник', en: 'a hexagon' },
};

function outlineName(s: FlatState): Bi {
  const pts: Vec2[] = [];
  s.FV.forEach((_, f) => pts.push(...foldedPoly(s, f)));
  // Drop hull corners that are straight within rounding.
  const h = hull(pts.map((p) => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6] as Vec2)).filter((p, i, all) => {
    const a = all[(i + all.length - 1) % all.length];
    const c = all[(i + 1) % all.length];
    return Math.abs((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) > 1e-7;
  });
  if (h.length === 4) {
    const side = h.map((p, i) => Math.hypot(h[(i + 1) % 4][0] - p[0], h[(i + 1) % 4][1] - p[1]));
    const right = h.every((p, i) => {
      const a = h[(i + 3) % 4];
      const c = h[(i + 1) % 4];
      return Math.abs((a[0] - p[0]) * (c[0] - p[0]) + (a[1] - p[1]) * (c[1] - p[1])) < 1e-6;
    });
    const eq = side.every((x) => Math.abs(x - side[0]) < 1e-6);
    if (right && eq) return { ru: 'квадрат', en: 'a square' };
    if (right) return { ru: 'прямоугольник', en: 'a rectangle' };
    if (eq) return { ru: 'ромб', en: 'a rhombus' };
    if (Math.abs(side[0] - side[1]) < 1e-6 && Math.abs(side[2] - side[3]) < 1e-6) return { ru: 'дельтоид, похожий на воздушного змея', en: 'a kite shape' };
    if (Math.abs(side[1] - side[2]) < 1e-6 && Math.abs(side[3] - side[0]) < 1e-6) return { ru: 'дельтоид, похожий на воздушного змея', en: 'a kite shape' };
  }
  return SHAPES[h.length] ?? { ru: `многоугольник с ${h.length} углами`, en: `a polygon with ${h.length} corners` };
}

/** The largest number of layers stacked at one point of the model (sampled at face centroids). */
export function maxLayers(s: FlatState): number {
  let best = 1;
  const polys = s.FV.map((_, f) => foldedPoly(s, f));
  for (const p of polys) {
    if (Math.abs(area(p)) < 1e-9) continue;
    const c = centroid(p);
    let n = 0;
    for (const q of polys) if (pointInPolygon(c, q)) n++;
    if (n > best) best = n;
  }
  return best;
}

function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 100;
  const b = n % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

/** What the model looks like, in one sentence per language. */
export function describeState(s: FlatState): Bi {
  const shape = outlineName(s);
  const n = maxLayers(s);
  const [[x0, y0], [x1, y1]] = bbox(s.Vf);
  const c: Vec2 = [(x0 + x1) / 2, (y0 + y1) / 2];
  let top = -1;
  s.FV.forEach((_, f) => {
    if (pointInPolygon(c, foldedPoly(s, f)) && (top < 0 || s.z[f] > s.z[top])) top = f;
  });
  if (top < 0) top = s.z.indexOf(Math.max(...s.z));
  const front = s.up[top] === s.colourUp;
  if (n <= 1)
    return {
      ru: `Лист лежит развёрнутым, ${front ? 'цветной' : 'белой'} стороной вверх; по очертанию это ${shape.ru}.`,
      en: `The sheet lies open as ${shape.en}, with the ${front ? 'coloured' : 'white'} side up.`,
    };
  return {
    ru: `Модель сложена в ${shape.ru}; в самом толстом месте у неё ${n} ${plural(n, 'слой', 'слоя', 'слоёв')}, а посередине сверху видна ${front ? 'цветная' : 'белая'} сторона бумаги.`,
    en: `The model's outline is ${shape.en}, ${n} layers thick at most; the ${front ? 'coloured' : 'white'} side shows in the middle.`,
  };
}

/** The text alternative of one step: the operations in words, then the state after it. */
export function describeStep(st: TimelineStep): Bi {
  const ops = st.plans.map((p) => p.words);
  const ru = ops.map((w) => w.ru).join('; ');
  const en = ops.map((w) => w.en).join('; ');
  const after = describeState(st.after);
  return {
    ru: `Шаг ${st.index + 1}. ${ru ? ru.charAt(0).toUpperCase() + ru.slice(1) + '. ' : ''}${after.ru}`,
    en: `Step ${st.index + 1}. ${en ? en.charAt(0).toUpperCase() + en.slice(1) + '. ' : ''}${after.en}`,
  };
}

/** The text alternative of the whole model: every step in order. */
export function describeTimeline(tl: Timeline): Bi {
  const parts = tl.steps.map(describeStep);
  return { ru: parts.map((p) => p.ru).join(' '), en: parts.map((p) => p.en).join(' ') };
}
