// csmath.m06.necklace — «Ожерелья» (lesson 6.3), after S. W. Golomb's
// combinatorial proof of Fermat's little theorem (1956). Strings of p beads
// in a colours: there are aᵖ of them, a choice of colour for each bead in
// turn. Turning a string into a ring groups strings that differ by a
// rotation. One-colour strings stay alone (there are a of them), and every
// other group has exactly p strings when p is prime, so p divides aᵖ − a.
// The break «p составное» takes p = 4 or 6, and groups of 2 or 3 appear.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { necklaces } from './logic';
import '../csmath.css';

export interface NecklaceState {
  p: number;
  a: number;
  /** Groups of strings that are rotations of each other. */
  groups: string[][];
  shown: number;
  composite: boolean;
}

const COLORS = ['box box-proc', 'box box-warn', 'box box-ok'];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');

export function necklaceRun(prm: Params, broken: Set<string>): Frame<NecklaceState>[] {
  const composite = broken.has('composite');
  const p0 = Number(prm.p) || 5;
  const p = composite ? (p0 <= 5 ? 4 : 6) : p0;
  const a = Number(prm.a) || 2;
  const all = necklaces(p, a);
  const by = new Map<string, string[]>();
  for (const { word, cls } of all) (by.get(cls) ?? by.set(cls, []).get(cls)!).push(word);
  const groups = [...by.values()].sort((x, y) => x.length - y.length || x[0].localeCompare(y[0]));
  const mono = groups.filter((gr) => gr.length === 1).length;
  const sizes = [...new Set(groups.map((gr) => gr.length))].sort((x, y) => x - y);
  const st = (shown: number): NecklaceState => ({ p, a, groups, shown, composite });
  const total = a ** p;
  return [
    { id: 'strings', caption: fmt(bi('Строк из {p} {pn} {a} цветов: цвет каждой бусины выбирают по очереди из {a}, поэтому строк {a}{sp} = {total}.', 'Strings of {p} beads in {a} colours: the colour of each bead is chosen in turn out of {a}, so there are {a}{sp} = {total} strings.'), { p: String(p), pn: pluralRu(p, ['бусины', 'бусин', 'бусин']), a: String(a), sp: sup(p), total: String(total) }), focus: 'groups', state: st(-1) },
    { id: 'mono', caption: fmt(bi('Свяжем концы строки в кольцо. Одноцветные кольца при повороте не меняются, их {m}: по одному на цвет.', 'Join the ends of each string into a ring. One-colour rings do not change when turned, and there are {m} of them: one per colour.'), { m: String(mono) }), focus: 'mono', state: st(mono) },
    {
      id: 'rest',
      caption: !composite
        ? fmt(bi('Каждое из остальных колец даёт ровно {p} {pd} — по одной на поворот. Значит, {total} − {a} = {d} {dn} делятся на кучки по {p}: {a}{sp} − {a} делится на {p}. Это малая теорема Ферма.', 'Each of the other rings gives exactly {p} different strings, one per rotation. So the {total} − {a} = {d} strings split into heaps of {p}: {a}{sp} − {a} is divisible by {p}. This is Fermat’s little theorem.'), { p: String(p), pd: pluralRu(p, ['разную строку', 'разные строки', 'разных строк']), sp: sup(p), total: String(total), a: String(a), d: String(total - a), dn: pluralRu(total - a, ['строка', 'строки', 'строк']) })
        : fmt(bi('При p = {p} кучки бывают размера {sizes}: строка вроде {ex} совпадает с собой уже после поворота на часть круга. Поэтому {total} − {a} = {d} на {p} делиться не обязано{div}.', 'For p = {p} heaps come in sizes {sizes}: a string like {ex} matches itself after turning part of the way. So {total} − {a} = {d} need not be divisible by {p}{div}.'), { p: String(p), sizes: sizes.join(', '), ex: groups.find((gr) => gr.length > 1 && gr.length < p)?.[0] ?? '', total: String(total), a: String(a), d: String(total - a), div: (total - a) % p === 0 ? '' : t(bi(', и здесь не делится', ', and here it is not')) }),
      focus: 'groups',
      state: st(groups.length),
    },
  ];
}

export const necklaceScene: Scene<NecklaceState> = {
  id: 'csmath.m06.necklace',
  title: bi('Ожерелья', 'Necklaces'),
  summary: bi(
    'Каждая строчка из p цветных квадратиков — строка бусин. Строки, которые получаются друг из друга поворотом кольца, собраны в одну кучку и обведены. Слева одноцветные кольца: каждое образует кучку из одной строки. Справа модель пишет, на сколько кучек каждого размера распались строки.',
    'Each row of p coloured squares is a string of beads. Strings that turn into each other when the ring is rotated are gathered in one heap and outlined. On the left are the one-colour rings: each forms a heap of one string. On the right the model writes how many heaps of each size the strings fell into.',
  ),
  legend: [
    { cls: 'sw-idle', text: bi('бусина первого цвета', 'a bead of the first colour') },
    { cls: 'sw-warn', text: bi('бусина второго цвета', 'a bead of the second colour') },
    { cls: 'sw-ok', text: bi('бусина третьего цвета', 'a bead of the third colour') },
  ],
  knobs: [
    { id: 'p', label: bi('Бусин в ожерелье p (простое)', 'Beads in a necklace p (prime)'), kind: 'choice', default: '5', options: ['3', '5', '7'].map((x) => ({ id: x, label: bi(x, x) })) },
    { id: 'a', label: bi('Цветов a', 'Colours a'), kind: 'choice', default: '2', options: ['2', '3'].map((x) => ({ id: x, label: bi(x, x) })) },
  ],
  breaks: [{ id: 'composite', label: bi('Составное число бусин: 4 или 6 вместо простого', 'A composite number of beads: 4 or 6 instead of a prime') }],
  breakTitle: bi('Сломайте ожерелья', 'Break the necklaces'),
  asks: [
    {
      id: 'heaps',
      prompt: bi('Пять бусин, три цвета: 243 строки. На сколько кучек по 5 строк распадутся все строки, кроме одноцветных?', 'Five beads, three colours: 243 strings. Into how many heaps of 5 strings do all strings except the one-colour ones fall?'),
      options: [{ id: '48', text: bi('48', '48') }, { id: '81', text: bi('81', '81') }, { id: '49', text: bi('48,6 — не делится', '48.6, not divisible') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'a' && c.value === '3' && String(p.p) === '5' && !broken?.has('composite'),
      resolve: (f) => String(f[f.length - 1].state.groups.filter((gr: string[]) => gr.length === 5).length),
      why: bi('243 − 3 = 240 строк, и каждая кучка — это 5 поворотов одного кольца, поэтому кучек 240 / 5 = 48. Деление получилось без остатка не случайно: 5 простое, и строка из 5 бусин совпадает с собой при повороте, только если она одноцветная.', '243 − 3 = 240 strings, and each heap is the 5 rotations of one ring, so there are 240 / 5 = 48 heaps. The division comes out even for a reason: 5 is prime, and a string of 5 beads matches itself under a rotation only if it has one colour.'),
    },
  ],
  cards: {
    mono: { title: bi('Одноцветные кольца', 'One-colour rings'), what: bi('Их ровно a, и поворот их не меняет. Именно их вычитают в aᵖ − a.', 'There are exactly a of them, and rotation does not change them. These are what a is subtracted for in aᵖ − a.'), who: bi('Ручка «Цветов a».', 'The knob Colours a.'), whoLabel: bi('Что управляет', 'What controls it') },
    groups: { title: bi('Кучки поворотов', 'Heaps of rotations'), what: bi('Строки одного кольца. Если p простое и кольцо не одноцветное, все p поворотов дают разные строки, и кучка состоит из p строк.', 'The strings of one ring. If p is prime and the ring has more than one colour, all p rotations give different strings, and the heap has p strings.'), who: bi('Ручка «Бусин в ожерелье p».', 'The knob Beads in a necklace p.'), whoLabel: bi('Что управляет', 'What controls it') },
  },
  firstTouch: 'knob-a',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 350 } : { w: 760, h: 420 }),
  run: necklaceRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const total = s.a ** s.p;
    const bead = total > 64 ? (nw ? 6 : 7) : nw ? 11 : 12;
    const gw = s.p * bead + 10, x0 = 14, y0 = 14;
    const W = nw ? 360 : 520;
    let x = x0, y = y0, rowH = 0, bottom = y0;
    const monoG = el('mono', necklaceScene, f.focus === 'mono' ? 'dx-focus' : '');
    const restG = el('groups', necklaceScene, f.focus === 'groups' ? 'dx-focus' : '');
    const limit = nw ? 24 : 44;
    if (s.shown < 0) {
      const words = s.groups.flat().sort();
      const cap = nw ? 60 : 120, cols = Math.max(1, Math.floor((W - x0) / gw));
      const allG = el('groups', necklaceScene, f.focus === 'groups' ? 'dx-focus' : '');
      words.slice(0, cap).forEach((w, i) => {
        const cx = x0 + (i % cols) * gw, cy = y0 + Math.floor(i / cols) * (bead + 3);
        w.split('').forEach((ch, j) => allG.append(rect(cx + j * bead, cy, bead - 1, bead, COLORS[Number(ch)], 1)));
      });
      g.append(allG);
      bottom = y0 + Math.ceil(Math.min(cap, words.length) / cols) * (bead + 3);
      if (words.length > cap) {
        g.append(text(x0, bottom + 16, t(fmt(bi('и ещё строк: {k}', 'and {k} more strings'), { k: String(words.length - cap) })), 'dx-small dx-muted'));
        bottom += 16;
      }
    }
    s.groups.slice(0, Math.min(Math.max(s.shown, 0), limit)).forEach((gr) => {
      const h = gr.length * (bead + 1) + 8;
      if (x + gw > W) { x = x0; y += rowH + 6; rowH = 0; }
      const target = gr.length === 1 ? monoG : restG;
      target.append(rect(x - 3, y - 3, gw - 4, h - 2, gr.length === 1 ? 'box box-ok' : gr.length === s.p ? 'cm-sq-a' : 'box box-err', 3));
      gr.forEach((w, i) => w.split('').forEach((ch, j) => target.append(rect(x + j * bead, y + i * (bead + 1), bead - 1, bead, COLORS[Number(ch)], 1))));
      x += gw;
      rowH = Math.max(rowH, h);
      bottom = Math.max(bottom, y + rowH);
    });
    g.append(monoG, restG);
    if (s.shown > limit) {
      g.append(text(x0, y + rowH + 18, t(fmt(bi('и ещё кучек: {k}', 'and {k} more heaps'), { k: String(s.shown - limit) })), 'dx-small dx-muted'));
      bottom = y + rowH + 18;
    }
    const sizes = new Map<number, number>();
    for (const gr of s.groups.slice(0, Math.max(s.shown, 0))) sizes.set(gr.length, (sizes.get(gr.length) ?? 0) + 1);
    // Narrow: the count goes right under the strings instead of the bottom edge, so no empty band opens between them.
    const tx = nw ? 20 : 560, ty = nw ? Math.min(Math.max(bottom + 32, 60), 335) : 40;
    g.append(text(tx, ty, `${s.a}${sup(s.p)} = ${total}`, 'dx-big dx-mono'));
    if (!nw) [...sizes.entries()].sort((a, b) => a[0] - b[0]).forEach(([len, cnt], i) => g.append(text(tx, ty + 30 + i * 24, t(fmt(bi('кучек по {l}: {c}', 'heaps of {l}: {c}'), { l: String(len), c: String(cnt) })), 'dx-small')));
    else g.append(text(tx + 150, ty, [...sizes.entries()].map(([l, c]) => `${c}×${l}`).join(' + '), 'dx-small dx-mono'));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('{a}{sp} − {a} = {d}, и это {div} на {p}.', '{a}{sp} − {a} = {d}, which is {div} by {p}.'), { a: String(s.a), p: String(s.p), sp: sup(s.p), d: String(s.a ** s.p - s.a), div: (s.a ** s.p - s.a) % s.p === 0 ? t(bi('делится', 'divisible')) : t(bi('не делится', 'not divisible')) });
  },
  done: bi('Пройдите p = 3, 5 и 7 при двух и трёх цветах и проверьте, что кучки всегда по p строк. Затем включите составное число бусин и найдите кучку из двух строк.', 'Go through p = 3, 5 and 7 with two and three colours and check that the heaps always have p strings. Then turn on the composite number of beads and find a heap of two strings.'),
};
