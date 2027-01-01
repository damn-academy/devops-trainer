// csintro.lamps — «Лампы» (plan, module 2, lesson 2.1). A row of lamps with
// a switch under each. The learner flips switches and the counter shows how
// many different combinations of lit and dark lamps have been seen with the
// current number of lamps: one lamp gives 2, two give 4, three give 8. The
// table beside the row doubles with each lamp added, and before the eighth
// lamp the model asks how many combinations eight lamps give.

import { h, s as svgEl } from '../../../../core/dom';
import { bi, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene, type SceneApi } from '../../../deep/explainers/kit';
import { bitsOf, fb, lamp } from './draw';
import './models.css';

export interface LS {
  n: number;
  bits: number;
  /** Distinct combinations seen with the current number of lamps. */
  found: number;
  total: number;
  /** Rows of the doubling table the learner has earned: every number of lamps up to four whose combinations were all found, and, once all four are earned, any larger number of lamps reached. */
  known: number[];
}

/** Masks seen so far, written as `n:mask` so that a change of the number of lamps starts the count afresh. */
export const seenOf = (p: Params): string[] => String(p.seen ?? '').split(',').filter(Boolean);

const combos = (n: number) => 2 ** n;
const W = (k: number) => pluralRu(k, ['комбинация', 'комбинации', 'комбинаций']);
const L = (k: number) => pluralRu(k, ['лампа', 'лампы', 'ламп']);
const lampsEn = (k: number) => (k === 1 ? 'lamp' : 'lamps');

function describe(bits: number, n: number): Bi {
  const lit = bitsOf(bits, n).map((b, i) => (b ? n - i : 0)).filter(Boolean).reverse();
  if (!lit.length) return bi('Все лампы погашены', 'All the lamps are dark');
  if (lit.length === n) return bi('Горят все лампы', 'All the lamps are lit');
  const list = lit.join(', ');
  return lit.length === 1 ? fb(bi('Горит лампа {l}', 'Lamp {l} is lit'), { l: list }) : fb(bi('Горят лампы {l}', 'Lamps {l} are lit'), { l: list });
}

export function lampsRun(p: Params): Frame<LS>[] {
  const n = Math.max(1, Math.min(16, Number(p.n ?? 1)));
  const bits = Number(p.bits ?? 0) & (combos(n) - 1);
  const seen = [...seenOf(p), `${n}:${bits}`];
  const found = Math.max(1, new Set(seen.filter((x) => x.startsWith(`${n}:`))).size);
  const total = combos(n);
  const earned = (k: number) => new Set(seen.filter((x) => x.startsWith(`${k}:`))).size >= combos(k);
  // Rows past four lamps open only once the first four were earned by hand: then the doubling rule is the learner's own.
  const rule = [1, 2, 3, 4].every(earned);
  const known = Array.from({ length: 16 }, (_, i) => i + 1).filter((k) => (k > 4 ? rule && k <= n : earned(k)));
  const code = bitsOf(bits, n).join('');
  const what = describe(bits, n);
  const caption = n > 4 && !rule
    ? fb(bi('{what}: это комбинация {c}. У {n} ламп {t} {w}, а строки таблицы для пяти и больше ламп откроются, когда вы найдёте все комбинации для одной, двух, трёх и четырёх ламп: тогда станет видно правило, по которому растёт это число.', '{what}: this is the combination {c}. {n} lamps have {t} combinations, and the table rows for five and more lamps open once you have found all combinations for one, two, three and four lamps: then the rule by which this number grows becomes visible.'), { what, c: code, n, t: total, w: W(total) })
    : n > 4
    ? fb(bi('{what}: это комбинация {c}. У {n} ламп {t} {w}: перебрать их щелчками долго, но таблица на схеме показывает, что с каждой новой лампой их число удваивается.', '{what}: this is the combination {c}. {n} lamps have {t} combinations: flipping through them all by hand would take long, but the table in the diagram shows that each new lamp doubles their number.'), { what, c: code, n, t: total, w: W(total) })
    : found >= total
      ? fb(bi('{what}: это комбинация {c}. Вы нашли все {t} {w} для {n} {ln}. Каждая новая лампа удваивает это число: любую прежнюю комбинацию можно повторить и с погашенной, и с горящей новой лампой.', '{what}: this is the combination {c}. You have found all {t} combinations for {n} {le}. Each new lamp doubles this number: any earlier combination can be repeated with the new lamp dark and with it lit.'), { what, c: code, t: total, w: W(total), n, ln: n === 1 ? 'лампы' : 'ламп', le: lampsEn(n) })
      : fb(bi('{what}: это комбинация {c}. С {n} {ln} вы нашли {f} из {t} комбинаций. Щёлкайте выключатели, пока не найдёте все.', '{what}: this is the combination {c}. With {n} {le} you have found {f} of {t} combinations. Flip the switches until you have found them all.'), { what, c: code, n, ln: n === 1 ? 'лампой' : 'лампами', f: found, t: total, w: W(total), le: lampsEn(n) });
  return [{ id: 'row', caption, focus: 'row', state: { n, bits, found, total, known } }];
}

const ROW = (narrow: boolean, n: number) => {
  const perRow = narrow ? 8 : 16;
  const gap = narrow ? 42 : 46;
  return { perRow, gap, x0: 34, y0: 70, rows: Math.ceil(n / perRow) };
};

const flipLamp = (st: LS, p: Params, api: SceneApi, i: number): void => {
  const bits = st.bits ^ (1 << i);
  const seen = [...new Set([...seenOf(p), `${st.n}:${st.bits}`, `${st.n}:${bits}`])].slice(-400).join(',');
  api.change({ kind: 'param', id: 'bits', value: bits }, { seen });
};

export const lampsScene: Scene<LS> = {
  id: 'csintro.lamps',
  title: bi('Лампы', 'Lamps'),
  summary: bi(
    'Ряд ламп с выключателями. Каждая лампа либо горит, либо нет, и ряд из нескольких ламп может показать разные комбинации. Модель считает, сколько разных комбинаций вы нашли, и показывает, как это число растёт с каждой новой лампой.',
    'A row of lamps with switches. Each lamp is either lit or dark, and a row of several lamps can show different combinations. The model counts how many different combinations you have found and shows how this number grows with each new lamp.',
  ),
  knobs: [
    // The number of lamps changes one lamp at a time (the actions below): a slider let a tap on its track jump to nine lamps.
    { id: 'n', label: bi('Число ламп в ряду', 'Number of lamps in the row'), kind: 'range', default: 1, min: 1, max: 16, step: 1, hidden: true },
    { id: 'bits', label: bi('Горящие лампы', 'Lit lamps'), kind: 'range', default: 0, hidden: true },
    { id: 'seen', label: bi('Найденные комбинации', 'Combinations found'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'more', label: bi('Добавить лампу', 'Add a lamp'), when: (p) => Number(p.n ?? 1) < 16, apply: (p) => ({ ...p, n: Number(p.n ?? 1) + 1 }) },
    { id: 'less', label: bi('Убрать лампу', 'Remove a lamp'), when: (p) => Number(p.n ?? 1) > 1, apply: (p) => { const n = Number(p.n ?? 1) - 1; return { ...p, n, bits: Number(p.bits ?? 0) & (combos(n) - 1) }; } },
    { id: 'all-off', label: bi('Погасить все лампы', 'Turn all lamps off'), apply: (p) => ({ ...p, bits: 0 }) },
  ],
  asks: [
    {
      id: 'eight',
      prompt: bi('В ряду теперь восемь ламп. Сколько разных комбинаций они могут показать?', 'The row now has eight lamps. How many different combinations can they show?'),
      options: [
        { id: '16', text: bi('16: по две на каждую лампу', '16: two for each lamp') },
        { id: '64', text: bi('64: восемь раз по восемь', '64: eight times eight') },
        { id: '256', text: bi('256', '256') },
        { id: '255', text: bi('255', '255') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'more' && Number(p.n) === 8,
      resolve: (f) => String((f[0].state as LS).total),
      why: bi('Каждая лампа удваивает число комбинаций: 2 · 2 · 2 · 2 · 2 · 2 · 2 · 2 = 2⁸ = 256. Числа удваиваются, а не складываются, поэтому 16 и 64 слишком малы.', 'Each lamp doubles the number of combinations: 2 · 2 · 2 · 2 · 2 · 2 · 2 · 2 = 2⁸ = 256. The numbers double rather than add up, so 16 and 64 are too small.'),
    },
  ],
  cards: {
    row: { title: bi('Ряд ламп', 'The row of lamps'), what: bi('Каждая лампа хранит выбор из двух состояний: горит или не горит. Под лампой написана её цифра: 1, если лампа горит, и 0, если не горит. Ряд этих цифр слева направо и есть комбинация.', 'Each lamp holds a choice of two states: lit or dark. Under each lamp is its digit: 1 if it is lit and 0 if it is dark. The row of these digits from left to right is the combination.'), who: bi('Лампы включают и гасят выключатели под схемой, по одному на каждую лампу.', 'The lamps are switched on and off by the switches under the diagram, one for each lamp.'), whoLabel: bi('Что их меняет', 'What changes them') },
    counter: { title: bi('Счётчик комбинаций', 'The combination counter'), what: bi('Счётчик показывает, сколько разных комбинаций вы уже видели при текущем числе ламп. Если изменить число ламп, счёт начинается заново.', 'The counter shows how many different combinations you have already seen with the current number of lamps. If you change the number of lamps, the count starts again.'), who: bi('Счётчик растёт, когда вы включаете комбинацию, которой ещё не было.', 'The counter grows when you switch on a combination that has not been there before.'), whoLabel: bi('Когда меняется', 'When it changes') },
    table: { title: bi('Таблица удвоения', 'The doubling table'), what: bi('Таблица показывает, сколько комбинаций у ряда из 1, 2, 3 и больше ламп. Строка заполняется, когда вы нашли все комбинации для этого числа ламп, а до тех пор в ней стоит знак «?». Число в каждой строке вдвое больше, чем в предыдущей, потому что новая лампа может гореть или не гореть при любой прежней комбинации.', 'The table shows how many combinations a row of 1, 2, 3 or more lamps has. A row is filled in once you have found all the combinations for that number of lamps; until then it shows “?”. The number in each row is twice the one before, because the new lamp can be lit or dark with any earlier combination.'), who: bi('Строка с текущим числом ламп подсвечена.', 'The row with the current number of lamps is highlighted.'), whoLabel: bi('Как читать', 'How to read it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 580 } : { w: 860, h: 330 }),
  run: (p) => lampsRun(p),
  draw(g, f, v) {
    const st = f.state;
    const R = ROW(v.narrow, st.n);
    const digits = bitsOf(st.bits, st.n);
    const row = el('row', lampsScene, '', text(R.x0 - 14, 30, t(fb(bi('{n} {l}', '{n} {le}'), { n: st.n, l: L(st.n), le: lampsEn(st.n) })), 'dx-small dx-muted'));
    digits.forEach((d, i) => {
      const x = R.x0 + (i % R.perRow) * R.gap;
      const y = R.y0 + Math.floor(i / R.perRow) * 80;
      // The lamp answers a tap: a transparent disc around it makes a finger-sized target.
      const bulb = svgEl('g', { 'data-tap': `lamp-${st.n - 1 - i}`, class: 'cs-tap' });
      bulb.append(svgEl('circle', { cx: x, cy: y, r: 22, class: 'cs-hit' }), ...lamp(x, y, d === 1));
      row.append(bulb, text(x, y + 36, String(d), 'dx-big dx-mono', 0, 'middle'), text(x, y - 22, String(st.n - i), 'dx-small dx-muted', 0, 'middle'));
    });
    g.append(row);
    const cy = R.y0 + R.rows * 80 + 10;
    const done = st.found >= st.total;
    g.append(el('counter', lampsScene, '',
      rect(R.x0 - 20, cy, v.narrow ? 330 : 360, 54, done ? 'box-ok' : 'box', 8),
      text(R.x0 - 8, cy + 20, t(bi('найдено комбинаций из возможных', 'combinations found of those possible')), 'dx-small dx-muted'),
      text(R.x0 - 8, cy + 42, `${st.found} / ${st.total}`, 'dx-big dx-mono')));
    // The legend on the canvas: what a lit and a dark lamp mean.
    const ly = cy + 84;
    g.append(...lamp(R.x0, ly, true, 9), text(R.x0 + 18, ly + 5, t(bi('горит: цифра 1', 'lit: the digit 1')), 'dx-small'),
      ...lamp(R.x0 + 150, ly, false, 9), text(R.x0 + 168, ly + 5, t(bi('погашена: цифра 0', 'dark: the digit 0')), 'dx-small'));
    const tx = v.narrow ? 30 : 640;
    const ty = v.narrow ? cy + 125 : 40;
    const rows = Array.from({ length: Math.min(16, Math.max(st.n + 1, 4)) }, (_, k) => k + 1).slice(0, v.narrow ? 8 : 12);
    const table = el('table', lampsScene, '', text(tx, ty, t(bi('ламп → комбинаций', 'lamps → combinations')), 'dx-small dx-muted'));
    rows.forEach((k, i) => {
      const y = ty + 22 + i * 22;
      if (k === st.n) table.append(rect(tx - 6, y - 15, 190, 21, 'box-proc', 4));
      const shown = st.known.includes(k);
      table.append(text(tx, y, `${String(k).padStart(2, ' ')}  →  ${shown ? combos(k) : '?'}`, `dx-mono${shown ? '' : ' dx-muted'}`));
    });
    g.append(table);
  },
  // A tap on a drawn lamp flips it, like its button under the drawing.
  tap(id, p, api, f) {
    const m = /^lamp-(\d+)$/.exec(id);
    if (!m || !api || !f) return null;
    flipLamp(f.state, p, api, Number(m[1]));
    return true;
  },
  below(f, p, api) {
    const st = f.state;
    const flip = (i: number) => flipLamp(st, p, api, i);
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Выключатели', 'Switches'))),
      h('div.cs-switches', {}, ...Array.from({ length: st.n }, (_, k) => st.n - 1 - k).map((i) =>
        h('button.cs-switch', { type: 'button', 'aria-pressed': String(((st.bits >> i) & 1) === 1), onclick: () => flip(i) }, t(fb(bi('Лампа {k}', 'Lamp {k}'), { k: i + 1 }))))));
  },
  delta(prev, next, c) {
    const a = prev[0].state, b = next[0].state;
    if (c.kind === 'action' && (c.id === 'more' || c.id === 'less')) return b.total >= a.total
      ? fb(bi('Ламп стало {n}, и комбинаций теперь {t}: в {r} раз больше, чем было.', 'There are now {n} lamps and {t} combinations: {r} times as many as before.'), { n: b.n, t: b.total, r: b.total / a.total })
      : fb(bi('Ламп стало {n}, и комбинаций теперь {t}: в {r} раз меньше, чем было.', 'There are now {n} lamps and {t} combinations: {r} times fewer than before.'), { n: b.n, t: b.total, r: a.total / b.total });
    if (c.kind === 'param' && c.id === 'bits' && b.found > a.found) return fb(bi('Такой комбинации ещё не было: вы нашли {f} из {t}.', 'This combination is new: you have found {f} of {t}.'), { f: b.found, t: b.total });
    if (c.kind === 'param' && c.id === 'bits') return bi('Эта комбинация уже встречалась, поэтому счётчик не изменился.', 'This combination has been seen before, so the counter has not changed.');
    return null;
  },
  done: bi('Добавьте лампу и снова найдите все комбинации: с тремя лампами их восемь, и половина из них повторяет комбинации двух ламп при погашенной третьей.', 'Add a lamp and find all the combinations again: three lamps have eight, and half of them repeat the combinations of two lamps with the third one dark.'),
};
