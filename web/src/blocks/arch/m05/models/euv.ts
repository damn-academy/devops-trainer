// arch.m05.euv — «Источник EUV» (plan §6, module 5). A stream of tin droplets
// falls through the source; a weak laser pulse flattens a droplet into a
// pancake, a strong pulse turns it into plasma that flashes with light of
// 13.5 nm; a multilayer collector mirror gathers the light and a chain of
// mirrors carries it to the mask and the wafer. Each mirror reflects about
// 70 % (an order of magnitude for molybdenum–silicon mirrors: NIST; Bajt et
// al., LLNL), so the knob «число отражений» shows how little light reaches
// the wafer. The droplet figures are ASML's: about 25 µm, 70 m/s, 50 000
// times per second.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { num, pct } from './util';
import './m05.css';

/** Reflectivity of one Mo/Si mirror at 13.5 nm: an order of magnitude (NIST 2005: «about 70%»). */
export const MIRROR_R = 0.7;
/** ASML, Light & lasers: droplets of about 25 µm at 70 m/s, 50 000 times per second. */
export const DROPLET_UM = 25;
export const DROPLET_MS = 70;
export const PULSES_PER_S = 50_000;

/** The share of light left after n reflections. */
export const throughput = (n: number, r = MIRROR_R): number => r ** n;
/** The distance between two droplets in the stream, mm: speed over rate. */
export const dropletSpacingMm = (): number => (DROPLET_MS / PULSES_PER_S) * 1000;

export const MIRROR_COUNTS = [2, 4, 6, 8, 10, 12];

export interface EuvState { n: number; stage: number; share: number }

const STAGES: { id: string; focus: string; caption: (n: number) => Bi }[] = [
  { id: 'drop', focus: 'drop', caption: () => bi(`Из генератора летит капля расплавленного олова диаметром около ${DROPLET_UM} мкм со скоростью ${DROPLET_MS} м/с.`, `A droplet of molten tin about ${DROPLET_UM} µm across flies out of the generator at ${DROPLET_MS} m/s.`) },
  { id: 'pre', focus: 'pre', caption: () => bi('Слабый лазерный импульс бьёт по капле и расплющивает её в блин, чтобы у следующего импульса была большая мишень.', 'A weak laser pulse hits the droplet and flattens it into a pancake, so that the next pulse has a larger target.') },
  { id: 'main', focus: 'main', caption: () => bi('Мощный импульс испаряет блин, и олово превращается в плазму. Плазма вспыхивает светом, и среди прочего в нём есть нужная волна 13,5 нм.', 'A powerful pulse vaporises the pancake, and the tin turns into plasma. The plasma flashes with light, and among other waves it holds the needed 13.5 nm.') },
  { id: 'collect', focus: 'collector', caption: () => bi('Многослойное зеркало-коллектор собирает свет 13,5 нм и направляет его в оптику. Линзы здесь не годятся: почти всё вещество поглощает такой свет, поэтому вся оптика зеркальная и стоит в вакууме.', 'A multilayer collector mirror gathers the 13.5 nm light and sends it into the optics. Lenses will not do here: almost any material absorbs such light, so all the optics are mirrors standing in a vacuum.') },
  { id: 'chain', focus: 'chain', caption: (n) => bi(`Свет проходит ${n} отражений на пути к пластине, считая маску. Каждое зеркало отражает около 70 %, и до пластины доходит ${num(throughput(n) * 100, 1, 'ru')} % собранного света.`, `The light goes through ${n} reflections on its way to the wafer, counting the mask. Each mirror reflects about 70%, and ${num(throughput(n) * 100, 1, 'en')}% of the collected light reaches the wafer.`) },
  { id: 'again', focus: 'rate', caption: () => bi(`Всё это повторяется ${num(PULSES_PER_S, 0, 'ru')} раз в секунду: капли летят друг за другом на расстоянии около ${num(dropletSpacingMm(), 1, 'ru')} мм.`, `All of this repeats ${num(PULSES_PER_S, 0, 'en')} times a second: the droplets fly one after another about ${num(dropletSpacingMm(), 1, 'en')} mm apart.`) },
];

export function euvRun(p: Params): Frame<EuvState>[] {
  const n = Number(p.n ?? 6);
  return STAGES.map((s, k) => ({ id: s.id, focus: s.focus, caption: s.caption(n), state: { n, stage: k, share: throughput(n) } }));
}

const SIZE = (narrow: boolean) => (narrow ? { w: 380, h: 560 } : { w: 900, h: 330 });

export const euvScene: Scene<EuvState> = {
  id: 'arch.m05.euv',
  title: bi('Источник EUV', 'The EUV source'),
  summary: bi(
    'Слева генератор капель олова и два лазерных импульса, которые превращают каплю в плазму. Посередине зеркало-коллектор, справа цепочка зеркал, маска и пластина. Столбики над зеркалами показывают, сколько света осталось после каждого отражения.',
    'On the left are the tin droplet generator and the two laser pulses that turn a droplet into plasma. In the middle is the collector mirror; on the right, the chain of mirrors, the mask and the wafer. The bars above the mirrors show how much light is left after each reflection.'),
  legend: [
    { cls: 'sw-m5-tin', text: bi('капля олова', 'tin droplet') },
    { cls: 'sw-m5-laser', text: bi('лазерный импульс', 'laser pulse') },
    { cls: 'sw-m5-euv', text: bi('свет 13,5 нм', '13.5 nm light') },
  ],
  knobs: [
    { id: 'n', label: bi('Число отражений до пластины', 'Reflections before the wafer'), kind: 'choice', default: '6', options: MIRROR_COUNTS.map((x) => ({ id: String(x), label: bi(String(x), String(x)) })) },
  ],
  asks: [{
    id: 'twelve',
    prompt: bi('Отражений становится 12 вместо 6. Во сколько раз меньше света дойдёт до пластины?', 'There are 12 reflections instead of 6. How many times less light reaches the wafer?'),
    options: [
      { id: 'two', text: bi('Вдвое меньше', 'Half as much') },
      { id: 'eight', text: bi('Примерно в 8,5 раза меньше', 'About 8.5 times less') },
      { id: 'same', text: bi('Столько же', 'The same') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'n' && String(c.value) === '12' && String(p.n ?? '6') === '6',
    resolve: (f) => { const r = throughput(6) / (f[0].state as EuvState).share; return r > 6 ? 'eight' : r > 1.5 ? 'two' : 'same'; },
    why: bi('Потери умножаются, а не складываются: шесть лишних зеркал оставляют 0,7⁶ ≈ 0,12 света, то есть примерно в 8,5 раза меньше.', 'The losses multiply rather than add: six extra mirrors leave 0.7⁶ ≈ 0.12 of the light, that is, about 8.5 times less.'),
  }],
  cards: {
    drop: { title: bi('Капля олова', 'Tin droplet'), what: bi('Капля расплавленного олова около 25 мкм в диаметре. Генератор выпускает их потоком со скоростью 70 м/с.', 'A droplet of molten tin about 25 µm across. The generator releases them in a stream at 70 m/s.'), who: bi('ASML, страница «Light & lasers».', 'ASML, the page Light & lasers.'), whoLabel: bi('Откуда числа', 'Where the numbers come from') },
    pre: { title: bi('Предымпульс', 'Pre-pulse'), what: bi('Слабый лазерный импульс, который расплющивает каплю в блин.', 'A weak laser pulse that flattens the droplet into a pancake.'), who: bi('Первый из двух импульсов на каждую каплю.', 'The first of the two pulses for each droplet.'), whoLabel: bi('Какой это импульс', 'Which pulse it is') },
    main: { title: bi('Основной импульс и плазма', 'Main pulse and plasma'), what: bi('Мощный импульс испаряет блин, и получается плазма, которая излучает свет с длиной волны 13,5 нм.', 'A powerful pulse vaporises the pancake, and the plasma that forms emits light with a wavelength of 13.5 nm.'), who: bi('Второй импульс на ту же каплю.', 'The second pulse on the same droplet.'), whoLabel: bi('Какой это импульс', 'Which pulse it is') },
    collector: { title: bi('Зеркало-коллектор', 'Collector mirror'), what: bi('Многослойное зеркало, которое собирает свет плазмы. У зеркал EUV больше ста слоёв, подобранных так, чтобы отражать 13,5 нм как можно лучше.', 'A multilayer mirror that gathers the light of the plasma. EUV mirrors have over a hundred layers chosen to reflect 13.5 nm as well as possible.'), who: bi('ASML, страница «Lenses & mirrors».', 'ASML, the page Lenses & mirrors.'), whoLabel: bi('Откуда это', 'Where this comes from') },
    chain: { title: bi('Цепочка зеркал', 'Chain of mirrors'), what: bi('Зеркала освещают маску и переносят её рисунок на пластину. Маска в EUV тоже зеркальная. Каждое отражение оставляет около 70 % света: это порядок величины для зеркал молибден-кремний.', 'The mirrors light the mask and carry its pattern to the wafer. In EUV the mask is a mirror too. Each reflection keeps about 70% of the light: this is the order of magnitude for molybdenum–silicon mirrors.'), who: bi('Ручка «Число отражений до пластины».', 'The knob Reflections before the wafer.'), whoLabel: bi('Что его меняет', 'What changes it') },
    wafer: { title: bi('Пластина', 'Wafer'), what: bi('Пластина с резистом, до которой доходит малая доля собранного света. Чем меньше света, тем дольше нужно экспонировать каждое поле.', 'The wafer with resist, which a small share of the collected light reaches. The less light, the longer each field has to be exposed.'), who: bi('Отсюда борьба за мощность источника.', 'Hence the fight for source power.'), whoLabel: bi('Что из этого следует', 'What follows') },
    rate: { title: bi('50 000 раз в секунду', '50,000 times a second'), what: bi('Чтобы света хватило для производства, удар по капле повторяется 50 000 раз в секунду.', 'To give enough light for production, the hit on a droplet repeats 50,000 times a second.'), who: bi('ASML, страница «Light & lasers».', 'ASML, the page Light & lasers.'), whoLabel: bi('Откуда число', 'Where the number comes from') },
  },
  autoplay: true,
  firstTouch: 'knob-n',
  size: SIZE,
  run: euvRun,
  draw(g, f, v) {
    const s = f.state;
    const nw = v.narrow;
    const st = s.stage;
    // Source chamber
    const sx = nw ? 30 : 40, sy = nw ? 40 : 60;
    g.append(rect(sx - 10, sy - 20, nw ? 330 : 300, nw ? 200 : 240, 'm5-vac', 10));
    g.append(text(sx, sy - 4, t(bi('вакуумная камера источника', 'vacuum chamber of the source')), 'dx-small dx-muted'));
    const cx = sx + (nw ? 150 : 140), cy = sy + (nw ? 90 : 110);
    // Droplet stream
    const drops = el('drop', euvScene, f.focus === 'drop' ? 'dx-focus' : '');
    for (let k = 0; k < 4; k++) drops.append(s1('circle', { cx, cy: sy + 14 + k * 22, r: 4, class: 'm5-tin' }));
    drops.append(line([cx, sy + 6], [cx, cy - 10], 'm5-stream'));
    drops.append(text(cx + 10, sy + 20, `${DROPLET_UM}\u00a0${t(bi('мкм', 'µm'))}, ${DROPLET_MS}\u00a0${t(bi('м/с', 'm/s'))}`, 'dx-small'));
    g.append(drops);
    // Target at the focus
    if (st === 0) g.append(el('drop', euvScene, '', s1('circle', { cx, cy, r: 6, class: 'm5-tin' })));
    if (st === 1) g.append(el('pre', euvScene, 'dx-focus', s1('ellipse', { cx, cy, rx: 12, ry: 3, class: 'm5-tin' }), line([sx, cy], [cx - 14, cy], 'm5-laser-weak'), text(sx, cy - 8, t(bi('предымпульс', 'pre-pulse')), 'dx-small')));
    if (st >= 2) {
      const main = el('main', euvScene, st === 2 ? 'dx-focus' : '');
      main.append(s1('circle', { cx, cy, r: st === 2 ? 16 : 10, class: 'm5-plasma' }));
      if (st === 2) main.append(line([sx, cy + 2], [cx - 16, cy + 2], 'm5-laser'), text(sx, cy + 20, t(bi('основной импульс', 'main pulse')), 'dx-small'));
      g.append(main);
    }
    // Collector
    const colX = cx + (nw ? 90 : 100);
    g.append(el('collector', euvScene, f.focus === 'collector' ? 'dx-focus' : '', path(`M${colX} ${cy - 60} Q${colX + 24} ${cy} ${colX} ${cy + 60}`, 'm5-mirror'), text(colX - 10, cy + 78, t(bi('коллектор', 'collector')), 'dx-small', 0, 'middle')));
    if (st >= 3) g.append(path(`M${cx + 10} ${cy - 8} L${colX} ${cy - 40} M${cx + 10} ${cy + 8} L${colX} ${cy + 40}`, 'm5-euv'));
    // Mirror chain with bars
    const chainX0 = nw ? 30 : 380, chainY = nw ? 330 : 200, chainW = nw ? 320 : 380;
    const n = s.n;
    const stepX = chainW / (n + 1);
    const chain = el('chain', euvScene, f.focus === 'chain' ? 'dx-focus' : '');
    let left = 1;
    for (let k = 0; k < n; k++) {
      const x = chainX0 + (k + 0.5) * stepX;
      left *= MIRROR_R;
      chain.append(rect(x - 10, chainY, 20, 6, k === n - 1 ? 'm5-maskm' : 'm5-mirror-b', 2));
      const bh = 100 * left;
      if (st >= 4) chain.append(rect(x - 6, chainY - 8 - bh, 12, bh, 'm5-bar', 1));
      if (st >= 4 && (k === 0 || k === n - 1 || n <= 6)) chain.append(text(x, chainY - 12 - bh, pct(left * 100), 'dx-small', 0, 'middle'));
    }
    chain.append(text(chainX0, chainY + 24, t(bi('зеркала; последнее перед пластиной — маска', 'mirrors; the last before the wafer is the mask')), 'dx-small dx-muted'));
    g.append(chain);
    const wx = chainX0 + chainW - 10;
    if (st >= 3) {
      // The beam: from the collector to the first mirror, then a zigzag from mirror to mirror and down to the wafer;
      // each segment fades with the light that is left after the reflections before it.
      const pts: [number, number][] = [[colX + 8, cy], ...Array.from({ length: n }, (_, k) => [chainX0 + (k + 0.5) * stepX, chainY] as [number, number])];
      const beam = el('chain', euvScene, '');
      let share = 1;
      const seg = (a: [number, number], b: [number, number]) => { const l = line(a, b, 'm5-euv'); l.setAttribute('stroke-opacity', String(Math.max(0.12, share))); beam.append(l); };
      seg(pts[0], pts[1]);
      for (let k = 1; k < n; k++) { share *= MIRROR_R; const mid: [number, number] = [(pts[k][0] + pts[k + 1][0]) / 2, chainY - 34]; seg(pts[k], mid); seg(mid, pts[k + 1]); }
      share *= MIRROR_R;
      seg(pts[n], [wx, chainY + 40]);
      g.append(beam);
    }
    g.append(el('wafer', euvScene, '', rect(wx - 30, chainY + 40, 60, 8, 'm5-si-p', 2), text(wx, chainY + 64, st >= 4 ? `${t(bi('дошло', 'arrived'))} ${pct(s.share * 100, 1)}` : t(bi('пластина', 'wafer')), 'dx-small', 0, 'middle')));
    if (st >= 5) g.append(el('rate', euvScene, 'dx-focus', text(sx, (nw ? 250 : 300), `${num(PULSES_PER_S, 0)} ${t(bi('вспышек в секунду', 'flashes a second'))}`, 'dx-big')));
  },
  delta(prev, next, c) {
    if (c.kind !== 'param') return null;
    const a = prev[0].state, b = next[0].state;
    return bi(`Отражений было ${a.n}, стало ${b.n}: до пластины доходит ${num(b.share * 100, 1, 'ru')} % света вместо ${num(a.share * 100, 1, 'ru')} %.`, `There were ${a.n} reflections and now there are ${b.n}: ${num(b.share * 100, 1, 'en')}% of the light reaches the wafer instead of ${num(a.share * 100, 1, 'en')}%.`);
  },
  done: bi('Поставьте 2 и 12 отражений и сравните: разница больше чем в 50 раз. Поэтому каждое лишнее зеркало в EUV стоит мощности источника.', 'Set 2 and then 12 reflections and compare: the difference is over 50 times. This is why every extra mirror in EUV costs source power.'),
};

function s1(tag: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

export const euvDescribe = (f: Frame<EuvState>): Bi => bi(`Отражений до пластины: ${f.state.n}; доходит ${num(f.state.share * 100, 1, 'ru')} % собранного света.`, `Reflections before the wafer: ${f.state.n}; ${num(f.state.share * 100, 1, 'en')}% of the collected light arrives.`);
