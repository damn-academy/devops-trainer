// arch.m05.wafer — «Пластина» (plan §6, module 5). A round 300 mm wafer cut
// into square dies; random point defects fall on it in four batches, and a
// die with a defect goes dark. The knobs set the die area and the defect
// density; beside the wafer the Poisson yield and the cost of a good die are
// drawn against the die area, with the reticle field of 26 × 33 mm as a
// dashed wall: a die larger than that cannot be printed in one exposure.
// The wafer cost is the fictional quote of the lesson's working case.

import { bi, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { RETICLE_MM2, WAFER_MM, defects, diesOnWafer, killed, waferCalc, type Die, type WaferCalc } from './wafer-core';
import { num, pct, type TaskModel } from './util';
import './m05.css';

/** The foundry's quote for one processed wafer in the working case, in units (fictional). */
export const WAFER_COST = 20_000;
/** The startup's budget for one good die in the task, units. */
export const BUDGET = 150;
export const AREAS = [25, 50, 100, 200, 300, 400, 600, 800, 900];
export const D0S = [0.05, 0.1, 0.2, 0.5, 1];

export interface WaferState {
  c: WaferCalc;
  dies: Die[];
  dead: boolean[];
  pts: [number, number][];
  /** How many of the four batches of defects have fallen. */
  batch: number;
}

export function waferRun(p: Params): Frame<WaferState>[] {
  const area = Number(p.area ?? 100), d0 = Number(p.d0 ?? 0.2);
  const c = waferCalc(area, d0, WAFER_COST);
  const dies = diesOnWafer(area);
  const all = defects(d0, 7 + Math.round(d0 * 100));
  const frames: Frame<WaferState>[] = [];
  for (let b = 0; b <= 4; b++) {
    const pts = all.slice(0, Math.round((all.length * b) / 4));
    const dead = killed(dies, pts);
    const lost = dead.filter(Boolean).length;
    const caption = b === 0
      ? bi(`На пластине 300 мм помещается ${c.dies} целых кристаллов по ${area} мм². Кристаллы у края, которые вылезли бы за круг, не считаются.`, `A 300 mm wafer holds ${c.dies} whole dies of ${area} mm². The dies at the edge that would stick out of the circle do not count.`)
      : b < 4
        ? bi(`Падают случайные дефекты: пылинки, царапины, пузырьки в плёнке. Каждый кристалл, в который попал дефект, гаснет; погасло уже ${lost}.`, `Random defects fall: dust specks, scratches, bubbles in a film. Every die a defect hits goes dark; ${lost} have gone dark so far.`)
        : bi(`Все дефекты упали: погасло ${lost} кристаллов из ${c.dies}, годных ${c.dies - lost}. Формула Пуассона обещает в среднем ${num(c.good, 0, 'ru')} годных, и годный кристалл обходится в ${num(c.cost, 0, 'ru')} у. е.`, `All defects have fallen: ${lost} of ${c.dies} dies went dark, ${c.dies - lost} are good. The Poisson formula promises ${num(c.good, 0, 'en')} good dies on average, and a good die costs ${num(c.cost, 0, 'en')} units.`);
    frames.push({ id: `b${b}`, caption, focus: b === 0 ? 'wafer' : b < 4 ? 'defect' : 'chart', state: { c, dies, dead, pts, batch: b } });
  }
  if (!c.fits) frames[frames.length - 1].caption = bi(`${frames.at(-1)!.caption.ru} Но кристалл больше поля 26 × 33 мм, и за одну экспозицию его не напечатать.`, `${frames.at(-1)!.caption.en} But the die is larger than the 26 × 33 mm field and cannot be printed in one exposure.`);
  return frames;
}

const SIZE = (narrow: boolean) => (narrow ? { w: 380, h: 640 } : { w: 900, h: 380 });

export const waferScene: Scene<WaferState> = {
  id: 'arch.m05.wafer',
  title: bi('Пластина', 'The wafer'),
  summary: bi(
    'Слева пластина диаметром 300 мм, разрезанная на квадратные кристаллы; красные точки — дефекты, тёмные квадраты — кристаллы, которые дефект испортил. Справа график: доля годных кристаллов и цена одного годного кристалла в зависимости от его площади. Пунктир отмечает поле 26 × 33 мм, больше которого один кристалл за одну экспозицию не напечатать.',
    'On the left is a wafer 300 mm across cut into square dies; the red dots are defects, the dark squares are the dies a defect has spoilt. On the right is a chart: the share of good dies and the cost of one good die against its area. The dashed line marks the 26 × 33 mm field; one die larger than that cannot be printed in one exposure.'),
  legend: [
    { cls: 'sw-m5-die', text: bi('годный кристалл', 'good die') },
    { cls: 'sw-m5-dead', text: bi('кристалл с дефектом', 'die with a defect') },
    { cls: 'sw-m5-defect', text: bi('дефект', 'defect') },
    { cls: 'sw-m5-cost', text: bi('цена годного кристалла', 'cost of a good die') },
    { cls: 'sw-m5-yield', text: bi('доля годных по Пуассону', 'Poisson yield') },
  ],
  knobs: [
    { id: 'area', label: bi('Площадь кристалла', 'Die area'), kind: 'choice', default: '100', options: AREAS.map((a) => ({ id: String(a), label: bi(`${a} мм²`, `${a} mm²`) })) },
    { id: 'd0', label: bi('Плотность дефектов', 'Defect density'), kind: 'choice', default: '0.2', options: D0S.map((d) => ({ id: String(d), label: bi(`${num(d, 2, 'ru')} на см²`, `${num(d, 2, 'en')} per cm²`) })) },
  ],
  asks: [{
    id: 'double-area',
    prompt: bi('Площадь кристалла увеличивают со 100 до 200 мм² при той же плотности дефектов. Как изменится цена одного годного кристалла?', 'The die area goes up from 100 to 200 mm² at the same defect density. How will the cost of one good die change?'),
    options: [
      { id: 'more', text: bi('Вырастет больше чем вдвое', 'It will more than double') },
      { id: 'two', text: bi('Вырастет ровно вдвое', 'It will exactly double') },
      { id: 'less', text: bi('Вырастет меньше чем вдвое', 'It will less than double') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'area' && String(c.value) === '200' && String(p.area ?? '100') === '100',
    resolve: (f, p) => { const now = (f[0].state as WaferState).c.cost; const was = waferCalc(100, Number(p.d0 ?? 0.2), WAFER_COST).cost; const r = now / was; return r > 2.05 ? 'more' : r < 1.95 ? 'less' : 'two'; },
    why: bi('Цена растёт по двум причинам сразу. Крупных кристаллов на пластине помещается вдвое меньше, а у края теряется ещё больше места. К тому же каждый крупный кристалл ловит дефект чаще: доля годных падает по экспоненте от площади.', 'The cost grows for two reasons at once. Half as many large dies fit on the wafer, and even more room is lost at the edge. On top of that each large die catches a defect more often: the yield falls exponentially with the area.'),
  }],
  cards: {
    wafer: { title: bi('Пластина 300 мм', '300 mm wafer'), what: bi('Круглая пластина кремния диаметром 300 мм, самого распространённого размера. Кристаллы квадратные, поэтому у края часть площади пропадает.', 'A round silicon wafer 300 mm across, the most common size. The dies are square, so part of the area is lost at the edge.'), who: bi('ASML: 300 мм — размер, который чаще всего используют в производстве.', 'ASML: 300 mm is the size most often used in manufacturing.'), whoLabel: bi('Откуда размер', 'Where the size comes from') },
    die: { title: bi('Кристалл', 'Die'), what: bi('Один будущий чип. Если в него не попал ни один дефект, он годный.', 'One future chip. If no defect has hit it, it is good.'), who: bi('Ручка «Площадь кристалла».', 'The knob Die area.'), whoLabel: bi('Что его меняет', 'What changes it') },
    defect: { title: bi('Дефект', 'Defect'), what: bi('Пылинка, царапина или сбой шага, который портит кристалл. В модели дефекты падают случайно и равномерно, и каждый губит кристалл, в который попал.', 'A dust speck, a scratch or a faulty step that spoils a die. In the model defects fall randomly and evenly, and each one kills the die it hits.'), who: bi('Ручка «Плотность дефектов»: их среднее число на квадратный сантиметр.', 'The knob Defect density: their mean number per square centimetre.'), whoLabel: bi('Что его меняет', 'What changes it') },
    chart: { title: bi('График цены и выхода', 'Cost and yield chart'), what: bi('Доля годных по модели Пуассона Y = e^(−A·D0) и цена годного кристалла: цена пластины, делённая на число годных кристаллов. Точка — текущая площадь.', 'The Poisson yield Y = e^(−A·D0) and the cost of a good die: the wafer cost divided by the number of good dies. The dot is the current area.'), who: bi('Модель Пуассона из курса IEOR 130 Калифорнийского университета; формула цены из учебника Паттерсона и Хеннесси.', 'The Poisson model from the IEOR 130 course of the University of California; the cost formula from Patterson and Hennessy.'), whoLabel: bi('Откуда формулы', 'Where the formulas come from') },
    reticle: { title: bi('Предел поля', 'Field limit'), what: bi('Одна экспозиция печатает поле не больше 26 × 33 мм, то есть 858 мм². Кристалл крупнее за одну экспозицию не напечатать.', 'One exposure prints a field of at most 26 × 33 mm, that is, 858 mm². A larger die cannot be printed in one exposure.'), who: bi('IEEE Spectrum, статья Яна ван Схота из ASML.', 'IEEE Spectrum, an article by Jan van Schoot of ASML.'), whoLabel: bi('Откуда число', 'Where the number comes from') },
  },
  autoplay: true,
  firstTouch: 'knob-area',
  size: SIZE,
  run: waferRun,
  draw(g, f, v) {
    const s = f.state;
    const nw = v.narrow;
    const R = nw ? 150 : 165;
    const cx = nw ? 190 : 190, cy = nw ? 170 : 190;
    const k = R / (WAFER_MM / 2);
    const wafer = el('wafer', waferScene, f.focus === 'wafer' ? 'dx-focus' : '');
    wafer.append(s1('circle', { cx, cy, r: R, class: 'm5-wafer' }));
    g.append(wafer);
    const good = el('die', waferScene, '');
    const bad = el('defect', waferScene, f.focus === 'defect' ? 'dx-focus' : '');
    s.dies.forEach((d, i) => (s.dead[i] ? bad : good).append(rect(cx + d.x * k, cy + d.y * k, d.s * k - 0.6, d.s * k - 0.6, s.dead[i] ? 'm5-dead' : 'm5-die', 0)));
    for (const [x, y] of s.pts) bad.append(s1('circle', { cx: cx + x * k, cy: cy + y * k, r: 2.2, class: 'm5-defect' }));
    g.append(good, bad);
    const lost = s.dead.filter(Boolean).length;
    g.append(text(cx, cy + R + 22, `${t(bi('годных', 'good'))} ${s.dies.length - lost} ${t(bi('из', 'of'))} ${s.dies.length}`, 'dx-small', 0, 'middle'));
    // Chart
    const gx = nw ? 50 : 420, gy = nw ? 380 : 40, gw = nw ? 285 : 420, gh = nw ? 190 : 240;
    const maxA = 900;
    const X = (a: number) => gx + (a / maxA) * gw;
    const lmin = Math.log10(5), lmax = Math.log10(3000);
    const Yc = (c: number) => gy + gh - ((Math.log10(Math.max(5, c)) - lmin) / (lmax - lmin)) * gh;
    const Yy = (y: number) => gy + gh - y * gh;
    const chart = el('chart', waferScene, f.focus === 'chart' ? 'dx-focus' : '');
    chart.append(line([gx, gy], [gx, gy + gh], 'm2-axis'), line([gx, gy + gh], [gx + gw, gy + gh], 'm2-axis'));
    const pts = AREAS.map((a) => waferCalc(a, s.c.d0, WAFER_COST));
    chart.append(path(`M${pts.map((c) => `${X(c.area).toFixed(1)} ${Yc(c.cost).toFixed(1)}`).join(' L')}`, 'm5-costc'));
    chart.append(path(`M${pts.map((c) => `${X(c.area).toFixed(1)} ${Yy(c.yield).toFixed(1)}`).join(' L')}`, 'm5-yieldc'));
    chart.append(s1('circle', { cx: X(s.c.area), cy: Yc(s.c.cost), r: 5, class: 'm5-dot' }));
    chart.append(s1('circle', { cx: X(s.c.area), cy: Yy(s.c.yield), r: 4, class: 'm5-dot2' }));
    for (const c of [10, 100, 1000]) chart.append(text(gx - 4, Yc(c) + 4, String(c), 'dx-small dx-muted', 0, 'end'));
    for (const y of [0, 0.5, 1]) chart.append(text(gx + gw + 4, Yy(y) + 4, pct(y * 100), 'dx-small m5-yieldt'));
    chart.append(line([gx, Yc(BUDGET)], [gx + gw, Yc(BUDGET)], 'm5-budget'));
    chart.append(text(gx + 6, Yc(BUDGET) - 4, `${t(bi('бюджет задачи', 'task budget'))}: ${BUDGET}`, 'dx-small dx-muted'));
    for (const a of [0, 300, 600, 900]) chart.append(text(X(a), gy + gh + 16, String(a), 'dx-small dx-muted', 0, 'middle'));
    chart.append(text(gx + gw, gy + gh + 30, t(bi('площадь кристалла, мм²', 'die area, mm²')), 'dx-small dx-muted', 0, 'end'));
    chart.append(text(gx + 4, gy - 8, `${t(bi('цена годного, у. е.', 'cost of a good die, units'))}: ${num(s.c.cost, 0)}`, 'dx-small m5-costt'));
    chart.append(text(gx + 4, gy + 8, `${t(bi('доля годных', 'yield'))}: ${pct(s.c.yield * 100)}`, 'dx-small m5-yieldt'));
    g.append(chart);
    g.append(el('reticle', waferScene, '', line([X(RETICLE_MM2), gy], [X(RETICLE_MM2), gy + gh], 'm5-wall'), text(X(RETICLE_MM2) - 4, gy + gh - 8, t(bi('поле 26 × 33 мм', 'field 26 × 33 mm')), 'dx-small', 0, 'end')));
  },
  delta(prev, next, c) {
    if (c.kind !== 'param') return null;
    const a = prev.at(-1)!.state.c, b = next.at(-1)!.state.c;
    return bi(
      `Кристаллов на пластине было ${a.dies}, стало ${b.dies}; доля годных была ${num(a.yield * 100, 0, 'ru')} %, стала ${num(b.yield * 100, 0, 'ru')} %; годный кристалл стоил ${num(a.cost, 0, 'ru')} у. е., стал стоить ${num(b.cost, 0, 'ru')} у. е.`,
      `There were ${a.dies} dies on the wafer and now there are ${b.dies}; the yield was ${num(a.yield * 100, 0, 'en')}% and is now ${num(b.yield * 100, 0, 'en')}%; a good die cost ${num(a.cost, 0, 'en')} units and now costs ${num(b.cost, 0, 'en')} units.`);
  },
  done: bi('Сравните кристаллы 300 и 600 мм² при плотности 0,2 на см²: площадь вдвое больше, а годный кристалл дороже почти вчетверо.', 'Compare dies of 300 and 600 mm² at a density of 0.2 per cm²: the area is twice as large, while a good die costs almost four times as much.'),
};

function s1(tag: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, val] of Object.entries(attrs)) e.setAttribute(k, String(val));
  return e;
}

/** The largest area from the list whose good die costs no more than the budget at a density. */
export const largestWithin = (d0: number, budget = BUDGET): number | undefined => [...AREAS].reverse().find((a) => waferCalc(a, d0, WAFER_COST).cost <= budget);

export const WAFER_MODEL: TaskModel<WaferState> = {
  scene: waferScene,
  tasks: [{
    id: 'budget',
    label: bi(`При плотности дефектов 0,1 на см² найдите самый большой кристалл, годный экземпляр которого стоит не больше ${BUDGET} у. е.`, `At a defect density of 0.1 per cm², find the largest die whose good copy costs no more than ${BUDGET} units.`),
    pass: (f) => f.state.c.d0 === 0.1 && f.state.c.area === largestWithin(0.1),
    hint: bi('Поставьте плотность 0,1 и увеличивайте площадь, пока цена годного кристалла не перейдёт бюджет; ответ — последняя площадь перед этим.', 'Set the density to 0.1 and increase the area until the cost of a good die goes over the budget; the answer is the last area before that.'),
  }],
  describe: (f) => {
    const c = f.state.c;
    return bi(`Кристалл ${c.area} мм², плотность дефектов ${num(c.d0, 2, 'ru')} на см²: ${c.dies} кристаллов на пластине, доля годных ${num(c.yield * 100, 0, 'ru')} %, годный кристалл стоит ${num(c.cost, 0, 'ru')} у. е.`, `Die of ${c.area} mm², defect density ${num(c.d0, 2, 'en')} per cm²: ${c.dies} dies on the wafer, yield ${num(c.yield * 100, 0, 'en')}%, a good die costs ${num(c.cost, 0, 'en')} units.`);
  },
  concepts: ['arch.yield', 'arch.die-cost', 'arch.reticle-limit'],
};
