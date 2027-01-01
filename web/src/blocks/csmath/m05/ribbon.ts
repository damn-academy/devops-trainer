// csmath.m05.ribbon — «Нарезка ленты» (lesson 5.1). A ribbon of length a and
// a measure of length b: the model cuts off whole measures one by one, and
// the piece that is left, shorter than the measure, is the remainder. The
// counter of measures is the quotient, and the model writes a = b·q + r. The
// toggle «лента в долг» turns a negative: the ribbon is a debt, measures are
// laid over it until they cover it, and the part that sticks out is the
// remainder, still between 0 and b. The break «мерка нулевой длины» cuts
// forever: division by 0 has no remainder.

import { bi, fmt } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { divmod } from './logic';
import '../csmath.css';

export interface RibbonState {
  a: number;
  b: number;
  /** Measures laid so far. */
  cut: number;
  q: number;
  r: number;
  zero: boolean;
  done: boolean;
}

const eq = (a: number, b: number, q: number, r: number) => `${a} = ${b}·${q < 0 ? `(−${-q})` : q} + ${r}`.replace(/^-/, '−');

export function ribbonRun(p: Params, broken: Set<string>): Frame<RibbonState>[] {
  const len = Math.round(Number(p.a) || 47);
  const a = p.debt ? -len : len;
  const zero = broken.has('zero');
  const b = zero ? 0 : Math.round(Number(p.b) || 6);
  const st = (cut: number, done = false): RibbonState => {
    const d = b > 0 ? divmod(a, b) : { q: 0, r: 0 };
    return { a, b, cut, q: d.q, r: d.r, zero, done };
  };
  const frames: Frame<RibbonState>[] = [
    {
      id: 'start',
      caption: a >= 0
        ? fmt(bi('Лента длиной {a} см и мерка длиной {b} см. Модель будет отрезать от ленты целые мерки, пока остаток не станет короче мерки.', 'A ribbon {a} cm long and a measure {b} cm long. The model will cut whole measures off the ribbon until what is left is shorter than the measure.'), { a: String(a), b: String(b) })
        : fmt(bi('Лента в долг: её длина {a} см, то есть не хватает {n} см. Модель кладёт мерки по {b} см поверх долга, пока они его не покроют.', 'A ribbon in debt: its length is {a} cm, that is, {n} cm are missing. The model lays measures of {b} cm over the debt until they cover it.'), { a: String(a).replace('-', '−'), n: String(-a), b: String(b) }),
      focus: 'ribbon',
      state: st(0),
    },
  ];
  if (zero) {
    for (let k = 1; k <= 6; k++) frames.push({ id: `cut-${k}`, caption: fmt(bi('Отрезана мерка номер {k}, но её длина 0, и лента не укоротилась ни на сантиметр.', 'Measure number {k} is cut off, but its length is 0, and the ribbon has not become a centimetre shorter.'), { k: String(k) }), focus: 'count', state: st(k) });
    frames.push({
      id: 'stuck',
      caption: bi('Сколько мерок ни отрезай, лента остаётся прежней, и остатка, который меньше мерки, не будет никогда. Поэтому теорема о делении с остатком требует b > 0, а Python на `47 % 0` отвечает ошибкой ZeroDivisionError.', 'However many measures are cut, the ribbon stays the same, and a remainder shorter than the measure never appears. That is why the division theorem requires b > 0, and Python answers `47 % 0` with a ZeroDivisionError.'),
      focus: 'count',
      state: st(6),
      stop: { tool: 'python', note: bi('ZeroDivisionError: integer modulo by zero', 'ZeroDivisionError: integer modulo by zero') },
    });
    return frames;
  }
  const { q, r } = divmod(a, b);
  const total = Math.abs(q);
  const show = total <= 12 ? [...Array(total).keys()].map((k) => k + 1) : [1, 2, 3, Math.floor(total / 2), total - 1, total];
  for (const k of show)
    frames.push({
      id: `cut-${k}`,
      caption: a >= 0
        ? fmt(bi('Отрезано мерок: {k}. От ленты осталось {left} см, и это не меньше мерки, поэтому модель режет дальше.', 'Measures cut: {k}. {left} cm of the ribbon is left, which is not less than the measure, so the model cuts on.'), { k: String(k), left: String(a - k * b) })
        : fmt(bi('Положено мерок: {k}. Они покрывают {c} см из {n} см долга.', 'Measures laid: {k}. They cover {c} cm of the {n} cm debt.'), { k: String(k), c: String(Math.min(k * b, -a)), n: String(-a) }),
      focus: 'count',
      state: st(k),
    });
  frames.push({
    id: 'end',
    caption: a >= 0
      ? fmt(bi('Осталось {r} см: это меньше мерки в {b} см, и отрезать больше нечего. Мерок отрезано {q}, поэтому {eq}. Частное q считает мерки, остаток r лежит между 0 и {bm}.', '{r} cm is left: that is less than the {b} cm measure, and nothing more can be cut. {q} measures were cut, so {eq}. The quotient q counts the measures, and the remainder r lies between 0 and {bm}.'), { r: String(r), b: String(b), q: String(q), eq: eq(a, b, q, r), bm: String(b - 1) })
      : fmt(bi('Мерки покрыли долг и выступают за него на {r} см. Мерок {n}, но они закрывают долг, поэтому в равенство они входят со знаком минус: {eq}. Остаток снова между 0 и {bm}, и Python даёт то же самое: `{a} % {b}` равно {r}.', 'The measures have covered the debt and stick out by {r} cm. There are {n} measures, but they close a debt, so they enter the equation with a minus sign: {eq}. The remainder is again between 0 and {bm}, and Python gives the same: `{a} % {b}` is {r}.'), { r: String(r), n: String(total), eq: eq(a, b, q, r), bm: String(b - 1), a: String(a), b: String(b) }),
    focus: 'rest',
    state: st(total, true),
  });
  return frames;
}

export const ribbonScene: Scene<RibbonState> = {
  id: 'csmath.m05.ribbon',
  title: bi('Нарезка ленты', 'Cutting a ribbon'),
  summary: bi(
    'Длинная полоса — лента длиной a сантиметров, короткая полоса над ней — мерка длиной b. Отрезанные мерки окрашены попеременно, остаток, который короче мерки, выделен янтарным. Под лентой модель записывает равенство a = b·q + r.',
    'The long strip is a ribbon a centimetres long, and the short strip above it is a measure b long. The measures cut off are shaded in turn, and the remainder, shorter than the measure, is amber. Under the ribbon the model writes the equation a = b·q + r.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('отрезанные мерки', 'measures cut off') },
    { cls: 'sw-warn', text: bi('остаток r, короче мерки', 'the remainder r, shorter than the measure') },
    { cls: 'sw-err', text: bi('лента в долг (отрицательная длина)', 'a ribbon in debt (negative length)') },
  ],
  knobs: [
    { id: 'a', label: bi('Длина ленты, см', 'Ribbon length, cm'), kind: 'range', default: 47, min: 1, max: 60, step: 1 },
    { id: 'b', label: bi('Длина мерки, см', 'Measure length, cm'), kind: 'range', default: 6, min: 1, max: 15, step: 1 },
    { id: 'debt', label: bi('Лента в долг: длина −a', 'Ribbon in debt: length −a'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'zero', label: bi('Мерка нулевой длины: делим на 0', 'A measure of zero length: dividing by 0') }],
  breakTitle: bi('Сломайте деление', 'Break the division'),
  asks: [
    {
      id: 'debt',
      prompt: bi('Лента длиной −47 см, мерка 6 см. Теорема требует остаток от 0 до 5. Каким он будет?', 'The ribbon is −47 cm long and the measure is 6 cm. The theorem requires a remainder from 0 to 5. What will it be?'),
      options: [
        { id: '1', text: bi('1', '1') },
        { id: '5', text: bi('5', '5') },
        { id: '-5', text: bi('−5', '−5') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'debt' && c.value === true && Number(p.a) === 47 && Number(p.b) === 6,
      resolve: (f) => String(f[f.length - 1].state.r),
      why: bi('Восемь мерок дают 48 см и покрывают долг в 47 см с запасом в 1 см: −47 = 6·(−8) + 1. Ответ −5 даёт деление «к нулю», при котором остаток отрицательный; теорема и оператор % в Python выбирают q = −8, чтобы остаток был от 0 до 5.', 'Eight measures make 48 cm and cover the 47 cm debt with 1 cm to spare: −47 = 6·(−8) + 1. The answer −5 comes from division “towards zero”, which leaves a negative remainder; the theorem and Python’s % operator choose q = −8 so that the remainder is from 0 to 5.'),
    },
  ],
  cards: {
    ribbon: { title: bi('Лента', 'The ribbon'), what: bi('Делимое a: то, что делят. В режиме «в долг» длина отрицательная, и лента нарисована красной.', 'The dividend a: what is divided. In the debt mode the length is negative, and the ribbon is drawn red.'), who: bi('Ручки «Длина ленты» и «Лента в долг».', 'The knobs Ribbon length and Ribbon in debt.'), whoLabel: bi('Что управляет', 'What controls it') },
    measure: { title: bi('Мерка', 'The measure'), what: bi('Делитель b. Теорема требует b > 0: мерка нулевой длины не укорачивает ленту.', 'The divisor b. The theorem requires b > 0: a measure of zero length does not shorten the ribbon.'), who: bi('Ручка «Длина мерки».', 'The knob Measure length.'), whoLabel: bi('Что управляет', 'What controls it') },
    count: { title: bi('Счётчик мерок', 'The measure counter'), what: bi('Неполное частное q: сколько целых мерок поместилось. Для ленты в долг мерки закрывают долг, и q отрицательно.', 'The quotient q: how many whole measures fitted. For a ribbon in debt the measures close a debt, and q is negative.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
    rest: { title: bi('Остаток', 'The remainder'), what: bi('Остаток r: то, что осталось, когда следующая мерка уже не помещается. Всегда 0 ≤ r < b.', 'The remainder r: what is left when the next measure no longer fits. Always 0 ≤ r < b.'), who: bi('Получается сам после последнего разреза.', 'It appears by itself after the last cut.'), whoLabel: bi('Откуда', 'Where from') },
  },
  firstTouch: 'knob-debt',
  autoplay: true,
  size: (n) => (n ? { w: 380, h: 230 } : { w: 780, h: 200 }),
  run: ribbonRun,
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    const x0 = 20, w = n ? 340 : 740;
    const len = Math.abs(s.a);
    const span = Math.max(len, s.b > 0 ? Math.abs(s.q) * s.b : len, 1);
    const k = w / span;
    const y = 70, hgt = 26;
    // measure above
    g.append(el('measure', ribbonScene, '', rect(x0, 22, Math.max(s.b * k, 3), 14, 'box box-proc', 3), text(x0 + Math.max(s.b * k, 3) + 8, 33, s.zero ? 'b = 0' : `b = ${s.b}`, 'dx-small dx-mono')));
    const rib = el('ribbon', ribbonScene, f.focus === 'ribbon' ? 'dx-focus' : '');
    rib.append(rect(x0, y, len * k, hgt, s.a < 0 ? 'box box-err' : 'cm-sq-a', 3));
    rib.append(text(x0, y + hgt + 16, s.a < 0 ? `a = −${len}` : `a = ${len}`, 'dx-small dx-mono dx-muted'));
    g.append(rib);
    const cnt = el('count', ribbonScene, f.focus === 'count' ? 'dx-focus' : '');
    if (s.b > 0) {
      const shown = Math.min(s.cut, 60);
      for (let i = 0; i < shown; i++) cnt.append(rect(x0 + i * s.b * k, y, s.b * k, hgt, i % 2 ? 'box box-ok' : 'box box-proc', 2));
      if (s.a < 0 && shown) cnt.append(line([x0 + len * k, y - 6], [x0 + len * k, y + hgt + 6], 'wire-err'));
    } else {
      for (let i = 0; i < s.cut; i++) cnt.append(line([x0, y - 4 - i * 3], [x0, y + hgt + 4 + i * 3], 'wire-thin'));
    }
    cnt.append(text(x0 + w, 33, (s.b > 0 ? `q: ${s.a < 0 && s.cut ? '−' : ''}${s.cut}` : `${s.cut}`), 'dx-big', 0, 'end'));
    g.append(cnt);
    if (s.done && s.b > 0) {
      const rx = s.a >= 0 ? x0 + s.q * s.b * k : x0 + len * k;
      g.append(el('rest', ribbonScene, f.focus === 'rest' ? 'dx-focus' : '', rect(rx, y - 3, Math.max(s.r * k, 2), hgt + 6, 'box box-warn', 3), text(rx + (s.r * k) / 2, y + hgt + 30, `r = ${s.r}`, 'dx-small dx-mono', 0, 'middle')));
      g.append(text(x0, n ? 190 : 170, eq(s.a, s.b, s.q, s.r), 'dx-big dx-mono'));
    }
  },
  delta(prev, next, c) {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b || c.kind !== 'param' || b.zero) return null;
    return fmt(bi('Было {e1}, стало {e2}.', 'It was {e1}, and it is now {e2}.'), { e1: eq(a.a, a.b, a.q, a.r), e2: eq(b.a, b.b, b.q, b.r) });
  },
  done: bi('Поставьте длину ленты кратной мерке, например 48 и 6, и посмотрите, что остатка нет: это и есть делимость. Затем включите «ленту в долг» и сравните остатки для 47 и −47.', 'Set the ribbon length to a multiple of the measure, for example 48 and 6, and see that there is no remainder: that is divisibility. Then turn on the ribbon in debt and compare the remainders for 47 and −47.'),
};
