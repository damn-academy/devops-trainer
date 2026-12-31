// csintro.ring — «Числовое кольцо» (plan, module 2, lesson 2.5). All sixteen
// four-bit codes stand round a dial like the hours of a clock. A switch says
// how to read the codes: without a sign (0…15) or in two's complement
// (−8…7). The pointer stands on one code; «+1» moves it one place
// clockwise, and in two's complement the step after 7 lands on −8. «Subtract
// k» is shown as adding 16 − k: the arrow goes clockwise the long way round
// and stops where subtraction would have brought it, so no separate
// subtraction is needed.

import { bi, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { circle, fb } from './draw';
import './models.css';

export const signed4 = (code: number): number => (code >= 8 ? code - 16 : code);
export const code4 = (v: number): string => (((v % 16) + 16) % 16).toString(2).padStart(4, '0');

export interface RS {
  signed: boolean;
  pos: number;
  /** The last move: from code, by how many steps clockwise, and what it stood for. */
  move: { from: number; steps: number; op: 'inc' | 'sub'; k: number } | null;
}

const read = (code: number, signed: boolean) => (signed ? signed4(code) : code);
const show = (n: number) => (n < 0 ? `−${-n}` : String(n));

export function ringRun(p: Params): Frame<RS>[] {
  const signed = String(p.mode ?? 'signed') === 'signed';
  const pos = ((Number(p.pos ?? 0) % 16) + 16) % 16;
  const from = ((Number(p.from ?? pos) % 16) + 16) % 16;
  const op = String(p.op ?? '') as 'inc' | 'sub' | '';
  const k = Number(p.k ?? 3);
  const here = (c: number) => fb(bi('код {c}, то есть {v}', 'the code {c}, that is {v}'), { c: code4(c), v: show(read(c, signed)) });
  const atCap = fb(bi('Стрелка стоит на коде {c}. {how}', 'The pointer stands on the code {c}. {how}'), {
    c: code4(pos),
    how: signed
      ? fb(bi('В дополнительном коде он означает {v}: коды со старшим битом 1 означают отрицательные числа.', 'In two’s complement it means {v}: codes with the highest bit 1 are negative numbers.'), { v: show(signed4(pos)) })
      : fb(bi('Без знака он означает {v}.', 'Without a sign it means {v}.'), { v: pos }),
  });
  const frames: Frame<RS>[] = [];
  if (!op || from === pos && op !== 'sub') {
    frames.push({ id: 'at', caption: atCap, focus: 'pointer', state: { signed, pos, move: null } });
    return frames;
  }
  const steps = op === 'inc' ? 1 : 16 - k;
  frames.push({ id: 'from', caption: fb(bi('Стрелка стоит на {h}.', 'The pointer stands on {h}.'), { h: here(from) }), focus: 'pointer', state: { signed, pos: from, move: null } });
  const a = read(from, signed), b = read(pos, signed);
  const wrapped = op === 'inc' && b < a;
  frames.push({
    id: 'moved',
    caption: op === 'inc'
      ? wrapped
        ? signed
          ? fb(bi('Прибавили единицу, и стрелка перешла с {a} на {b}. Коды идут по кругу: после 0111 идёт 1000, а в дополнительном коде код 1000 означает −8. Число 8 в четыре бита со знаком не помещается.', 'Adding one moved the pointer from {a} to {b}. The codes go round in a circle: after 0111 comes 1000, and in two’s complement that is −8. The number 8 does not fit into four bits with a sign.'), { a: show(a), b: show(b) })
          : fb(bi('Прибавили единицу, и стрелка перешла с {a} на {b}: после 1111 идёт 0000, потому что пятого бита для 16 нет.', 'Adding one moved the pointer from {a} to {b}: after 1111 comes 0000, because there is no fifth bit for 16.'), { a: show(a), b: show(b) })
        : fb(bi('Прибавили единицу: стрелка сделала один шаг по часовой стрелке, с {a} на {b}.', 'Adding one moved the pointer one step clockwise, from {a} to {b}.'), { a: show(a), b: show(b) })
      : fb(bi('Чтобы вычесть {k}, машина прибавляет {m} = 16 − {k}: стрелка идёт по часовой стрелке на {m} шагов, почти полный круг, и останавливается на {b}. Стрелка оказалась там же, куда привело бы вычитание: {a} − {k} = {r} в четырёх битах.', 'To subtract {k}, the machine adds {m} = 16 − {k}: the pointer goes clockwise {m} steps, almost a full circle, and stops at {b}. This is where subtraction would have brought it: {a} − {k} = {r} in four bits.'), { k, m: steps, b: show(b), a: show(a), r: show(b) }),
    focus: 'arc',
    state: { signed, pos, move: { from, steps, op, k } },
  });
  return frames;
}

const C = (narrow: boolean) => (narrow ? { cx: 190, cy: 200, r: 140 } : { cx: 260, cy: 190, r: 150 });
const ang = (code: number) => -Math.PI / 2 + (code / 16) * 2 * Math.PI;

export const ringScene: Scene<RS> = {
  id: 'csintro.ring',
  title: bi('Числовое кольцо', 'The number ring'),
  summary: bi(
    'Все шестнадцать четырёхбитных кодов стоят по кругу, как часы на циферблате. Переключатель решает, как читать коды: без знака или в дополнительном коде. Прибавление единицы двигает стрелку на шаг по часовой стрелке, а вычитание оказывается прибавлением на другое число шагов.',
    'All sixteen four-bit codes stand round a circle like the hours on a dial. A switch decides how to read the codes: without a sign or in two’s complement. Adding one moves the pointer one step clockwise, and subtraction turns out to be adding a different number of steps.',
  ),
  legend: [
    { cls: 'sw-kill', text: bi('шов: здесь число выходит за диапазон и прыгает на другой конец', 'the seam: here the number leaves the range and jumps to the other end') },
  ],
  knobs: [
    { id: 'mode', label: bi('Как читать коды', 'How to read the codes'), kind: 'choice', default: 'signed', options: [{ id: 'unsigned', label: bi('Без знака: 0…15', 'Without a sign: 0…15') }, { id: 'signed', label: bi('Дополнительный код: −8…7', 'Two’s complement: −8…7') }] },
    { id: 'k', label: bi('Сколько вычитать', 'How much to subtract'), kind: 'range', default: 3, min: 1, max: 7, step: 1 },
    { id: 'pos', label: bi('Код под стрелкой', 'The code under the pointer'), kind: 'range', default: 5, hidden: true },
    { id: 'from', label: bi('Откуда пошла стрелка', 'Where the pointer started'), kind: 'range', default: 5, hidden: true },
    { id: 'op', label: bi('Последнее действие', 'The last action'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'inc', label: bi('Прибавить 1', 'Add 1'), apply: (p) => ({ ...p, from: Number(p.pos), pos: (Number(p.pos) + 1) % 16, op: 'inc' }) },
    { id: 'sub', label: bi('Вычесть выбранное число', 'Subtract the chosen number'), apply: (p) => ({ ...p, from: Number(p.pos), pos: (Number(p.pos) + 16 - Number(p.k)) % 16, op: 'sub' }) },
    { id: 'zero', label: bi('Поставить стрелку на 0000', 'Put the pointer on 0000'), apply: (p) => ({ ...p, from: 0, pos: 0, op: '' }) },
  ],
  asks: [
    {
      id: 'after-seven',
      prompt: bi('Коды читаются в дополнительном коде, стрелка стоит на 0111, то есть на 7. Что покажет стрелка, если прибавить единицу?', 'The codes are read in two’s complement, and the pointer stands on 0111, that is 7. What will the pointer show after adding one?'),
      options: [
        { id: '-8', text: bi('−8', '−8') },
        { id: '8', text: bi('8', '8') },
        { id: '0', text: bi('0', '0') },
        { id: 'err', text: bi('Машина откажется прибавлять', 'The machine will refuse to add') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'inc' && String(p.mode) === 'signed' && Number(p.from) === 7,
      resolve: (f) => String(signed4((f[f.length - 1].state as RS).pos)),
      why: bi('Кольцо не знает о знаке: после кода 0111 всегда идёт 1000. В дополнительном коде старший бит 1 значит отрицательное число, и 1000 читается как −8. Восьмёрке в четырёх битах со знаком места нет.', 'The ring knows nothing about the sign: the code 0111 is always followed by 1000. In two’s complement a highest bit of 1 means a negative number, and 1000 reads as −8. There is no room for eight in four bits with a sign.'),
    },
  ],
  cards: {
    dial: { title: bi('Кольцо кодов', 'The ring of codes'), what: bi('На кольце по порядку стоят все шестнадцать комбинаций четырёх битов. Снаружи написан сам код, а внутри написано, какое число он означает при выбранном способе чтения. Сами коды от способа чтения не меняются, меняются только подписи.', 'The ring holds all sixteen combinations of four bits in order. The code itself is written outside, and inside is the number it means in the chosen way of reading. The codes do not change with the way of reading; only the labels do.'), who: bi('Подписи меняет переключатель «Как читать коды».', 'The labels are changed by the How to read the codes switch.'), whoLabel: bi('Что меняет подписи', 'What changes the labels') },
    pointer: { title: bi('Стрелка', 'The pointer'), what: bi('Стрелка показывает код, который сейчас хранят четыре бита.', 'The pointer shows the code the four bits hold now.'), who: bi('Стрелку двигают кнопки «Прибавить 1» и «Вычесть выбранное число».', 'The pointer is moved by the Add 1 and Subtract the chosen number buttons.'), whoLabel: bi('Что её двигает', 'What moves it') },
    arc: { title: bi('Путь стрелки', 'The path of the pointer'), what: bi('Дуга показывает, сколько шагов по часовой стрелке сделала стрелка. Прибавление всегда идёт в эту сторону, и вычитание тоже: вычесть k — значит прибавить 16 − k и пройти почти полный круг.', 'The arc shows how many steps clockwise the pointer took. Addition always goes this way, and so does subtraction: to subtract k is to add 16 − k and go almost a full circle.'), who: bi('Дугу рисует последнее действие: прибавление или вычитание.', 'The arc is drawn by the last action, an addition or a subtraction.'), whoLabel: bi('Что его рисует', 'What draws it') },
    seam: { title: bi('Шов', 'The seam'), what: bi('Шов отмечает место, где соседние коды означают числа с разных концов диапазона: 7 и −8 в дополнительном коде, 15 и 0 без знака. Шаг через шов — это переполнение.', 'The seam marks the place where neighbouring codes mean numbers from opposite ends of the range: 7 and −8 in two’s complement, 15 and 0 without a sign. A step across the seam is an overflow.'), who: bi('Положение шва зависит от способа чтения кодов.', 'Its position depends on the way the codes are read.'), whoLabel: bi('Где он', 'Where it is') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 860, h: 390 }),
  run: (p) => ringRun(p),
  draw(g, f, v) {
    const st = f.state;
    const { cx, cy, r } = C(v.narrow);
    const dial = el('dial', ringScene, '', circle(cx, cy, r, 'cs-ring'));
    for (let c = 0; c < 16; c++) {
      const a = ang(c);
      const xo = cx + Math.cos(a) * (r + (v.narrow ? 18 : 24)), yo = cy + Math.sin(a) * (r + (v.narrow ? 18 : 24));
      const xi = cx + Math.cos(a) * (r - 26), yi = cy + Math.sin(a) * (r - 26);
      const val = read(c, st.signed);
      dial.append(circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4, c === st.pos ? 'fill-ok' : 'fill-idle'));
      dial.append(text(xo, yo + 4, code4(c), 'dx-small dx-mono', 0, 'middle'));
      dial.append(text(xi, yi + 5, show(val), `dx-big ${val < 0 ? 'cs-neg' : ''}`, 0, 'middle'));
    }
    g.append(dial);
    // the seam between the two ends of the range
    const seamAt = st.signed ? 7.5 : 15.5;
    const sa = ang(seamAt);
    g.append(el('seam', ringScene, '', line([cx + Math.cos(sa) * (r - 50), cy + Math.sin(sa) * (r - 50)], [cx + Math.cos(sa) * (r + 10), cy + Math.sin(sa) * (r + 10)], 'cs-seam')));
    if (st.move) {
      const rr = r - 56;
      const a0 = ang(st.move.from), a1 = a0 + (st.move.steps / 16) * 2 * Math.PI;
      const large = st.move.steps > 8 ? 1 : 0;
      const x0 = cx + Math.cos(a0) * rr, y0 = cy + Math.sin(a0) * rr, x1 = cx + Math.cos(a1) * rr, y1 = cy + Math.sin(a1) * rr;
      g.append(el('arc', ringScene, 'dx-pop', path(`M${x0} ${y0} A${rr} ${rr} 0 ${large} 1 ${x1} ${y1}`, 'cs-arc'), text(cx, cy + 46, t(fb(bi('шагов по часовой стрелке: {s}', 'steps clockwise: {s}'), { s: st.move.steps })), 'dx-small dx-muted', 0, 'middle')));
    }
    const pa = ang(st.pos);
    g.append(el('pointer', ringScene, '', line([cx, cy], [cx + Math.cos(pa) * (r - 44), cy + Math.sin(pa) * (r - 44)], 'wire'), circle(cx, cy, 6, 'fill-ok')));
    // readout
    const tx = v.narrow ? 20 : 520, ty = v.narrow ? 400 : 120;
    const val = read(st.pos, st.signed);
    g.append(el('pointer', ringScene, '', rect(tx - 10, ty - 34, v.narrow ? 340 : 300, 70, 'box', 8),
      text(tx, ty - 12, t(bi('под стрелкой', 'under the pointer')), 'dx-small dx-muted'),
      text(tx, ty + 18, `${code4(st.pos)}  =  ${show(val)}`, 'dx-big dx-mono')));
  },
  delta(_prev, next, c) {
    if (c.kind === 'param' && c.id === 'mode') {
      const st = next[next.length - 1].state;
      return st.signed
        ? bi('Коды остались теми же, но теперь коды со старшим битом 1 читаются как отрицательные числа от −8 до −1, и шов теперь стоит между 7 и −8.', 'The codes are the same, but now the codes with the highest bit 1 read as negative numbers from −8 to −1, and the seam now stands between 7 and −8.')
        : bi('Коды остались теми же, но теперь все они читаются как числа от 0 до 15, и шов стоит между 15 и 0.', 'The codes are the same, but now they all read as numbers from 0 to 15, and the seam stands between 15 and 0.');
    }
    return null;
  },
  done: bi('Поставьте стрелку на 0000 и вычтите 1: стрелка пройдёт пятнадцать шагов и встанет на 1111. В дополнительном коде код 1111 означает −1, а без знака он означает 15: биты одни и те же, а прочитать их можно двумя способами.', 'Put the pointer on 0000 and subtract 1: the pointer will take fifteen steps and stop at 1111. In two’s complement that code means −1, and without a sign it means 15: the bits are the same, but there are two ways of reading them.'),
};
