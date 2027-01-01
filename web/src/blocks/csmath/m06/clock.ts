// csmath.m06.clock — «Циферблат» (lesson 6.1). A dial with n marks: the
// learner adds, subtracts or multiplies, the hand walks around the dial, and
// a counter of full turns shows the quotient. The result is the remainder,
// and the caption writes a ∘ b ≡ r (mod n). The break «остаток как в C»
// makes subtraction keep the sign of the dividend, and the hand points at a
// mark the dial does not have.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { mod } from './logic';
import '../csmath.css';

export interface ClockState {
  n: number;
  /** The number the hand has walked so far, before reduction. */
  raw: number;
  shown: number;
  turns: number;
  expr: string;
  done: boolean;
  cstyle: boolean;
}

const OPS: Record<string, string> = { add: '+', sub: '−', mul: '·' };

export function clockRun(p: Params, broken: Set<string>): Frame<ClockState>[] {
  const num = (v: unknown, d: number) => (v === undefined || v === '' ? d : Math.round(Number(v)));
  const n = num(p.n, 12), a = num(p.a, 9), b = num(p.b, 5);
  const op = String(p.op ?? 'add');
  const cstyle = broken.has('cstyle') && op === 'sub';
  const expr = `${a} ${OPS[op]} ${b}`;
  const st = (raw: number, done = false): ClockState => {
    const shown = cstyle ? raw % n : mod(raw, n);
    return { n, raw, shown, turns: Math.floor(raw / n), expr, done, cstyle };
  };
  const frames: Frame<ClockState>[] = [{ id: 'start', caption: fmt(bi('Циферблат с {n} делениями, от 0 до {m}. Стрелка стоит на 0; будем считать {e}.', 'A dial with {n} marks, from 0 to {m}. The hand is at 0; we shall compute {e}.'), { n: String(n), m: String(n - 1), e: expr }), focus: 'dial', state: st(0) }];
  frames.push({ id: 'a', caption: fmt(bi('Стрелка прошла {a} {an} и стоит на {r}.', 'The hand has gone {a} marks and stands at {r}.'), { a: String(a), an: pluralRu(a, ['деление', 'деления', 'делений']), r: String(mod(a, n)) }), focus: 'hand', state: st(a) });
  let raw = a;
  if (op === 'mul') {
    const reps = Math.max(b, 0);
    raw = 0;
    const shown = reps <= 8 ? [...Array(reps).keys()].map((k) => k + 1) : [1, 2, 3, reps - 1, reps];
    frames.pop();
    for (const k of shown) {
      raw = a * k;
      frames.push({ id: `m-${k}`, caption: fmt(bi('Шаг {a} повторён {k} {kn}: стрелка прошла {raw} {rn}, сделала полных оборотов {t} и стоит на {r}.', 'The step of {a} has been repeated {k} times: the hand has gone {raw} marks, made {t} full turns and stands at {r}.'), { a: String(a), k: String(k), kn: pluralRu(k, ['раз', 'раза', 'раз']), raw: String(raw), rn: pluralRu(raw, ['деление', 'деления', 'делений']), t: String(Math.floor(raw / n)), tn: pluralRu(Math.floor(raw / n), ['полный оборот', 'полных оборота', 'полных оборотов']), r: String(mod(raw, n)) }), focus: 'hand', state: st(raw) });
    }
    raw = a * b;
  } else {
    raw = op === 'add' ? a + b : a - b;
    frames.push({ id: 'b', caption: op === 'add'
      ? fmt(bi('Ещё {b} {bn} вперёд: всего {raw}, это {t} {tn} и ещё {r}.', '{b} more marks forward: {raw} in all, which is {t} full turns and {r} more.'), { b: String(b), bn: pluralRu(b, ['деление', 'деления', 'делений']), raw: String(raw), t: String(Math.floor(raw / n)), tn: pluralRu(Math.floor(raw / n), ['полный оборот', 'полных оборота', 'полных оборотов']), r: String(mod(raw, n)) })
      : fmt(bi('{b} {bn} назад: всего {raw}.', '{b} marks back: {raw} in all.'), { b: String(b), bn: pluralRu(b, ['деление', 'деления', 'делений']), raw: String(raw).replace('-', '−') }), focus: 'hand', state: st(raw) });
  }
  const r = mod(raw, n);
  frames.push({
    id: 'end',
    caption: cstyle && raw < 0
      ? fmt(bi('Остаток взят как в C и Java: {raw} % {n} = {s}. Такого деления на циферблате нет, и стрелке некуда указать. По теореме о делении остаток от 0 до {m}: {raw} = {n}·({q}) + {r}, то есть {e} ≡ {r} (mod {n}).', 'The remainder is taken as in C and Java: {raw} % {n} = {s}. The dial has no such mark, and the hand has nowhere to point. By the division theorem the remainder is from 0 to {m}: {raw} = {n}·({q}) + {r}, that is, {e} ≡ {r} (mod {n}).'), { raw: String(raw).replace('-', '−'), n: String(n), s: String(raw % n).replace('-', '−'), m: String(n - 1), q: String(Math.floor(raw / n)).replace('-', '−'), r: String(r), e: expr })
      : fmt(bi('Итог: {e} = {raw}, это {t} {tn} и остаток {r}. На циферблате {e} ≡ {r} (mod {n}): числа {raw} и {r} дают одинаковый остаток при делении на {n}.', 'The result: {e} = {raw}, which is {t} full turns and the remainder {r}. On the dial {e} ≡ {r} (mod {n}): the numbers {raw} and {r} leave the same remainder when divided by {n}.'), { e: expr, raw: String(raw).replace('-', '−'), t: String(Math.floor(raw / n)).replace('-', '−'), tn: pluralRu(Math.floor(raw / n), ['полный оборот', 'полных оборота', 'полных оборотов']), r: String(r), n: String(n) }),
    focus: 'turns',
    state: st(raw, true),
  });
  return frames;
}

export const clockScene: Scene<ClockState> = {
  id: 'csmath.m06.clock',
  title: bi('Циферблат', 'The dial'),
  summary: bi(
    'Циферблат с n делениями от 0 до n − 1 и стрелка. Стрелка проходит столько делений, сколько даёт выражение, а справа счётчик полных оборотов — это частное. Деление, на котором остановилась стрелка, — остаток; оно выделено янтарным.',
    'A dial with n marks from 0 to n − 1 and a hand. The hand walks as many marks as the expression gives, and the counter of full turns on the right is the quotient. The mark where the hand stops is the remainder; it is amber.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('где остановилась стрелка: остаток', 'where the hand stops: the remainder') },
    { cls: 'sw-err', text: bi('стрелка указывает мимо циферблата (при поломке)', 'the hand points off the dial (with the break)') },
  ],
  knobs: [
    { id: 'n', label: bi('Делений на циферблате n', 'Marks on the dial n'), kind: 'range', default: 12, min: 2, max: 24, step: 1 },
    { id: 'op', label: bi('Действие', 'Operation'), kind: 'choice', default: 'add', options: [{ id: 'add', label: bi('сложить', 'add') }, { id: 'sub', label: bi('вычесть', 'subtract') }, { id: 'mul', label: bi('умножить', 'multiply') }] },
    { id: 'a', label: bi('Первое число a', 'First number a'), kind: 'range', default: 9, min: 0, max: 30, step: 1 },
    { id: 'b', label: bi('Второе число b', 'Second number b'), kind: 'range', default: 5, min: 0, max: 30, step: 1 },
  ],
  breaks: [{ id: 'cstyle', label: bi('Остаток как в C: знак остатка равен знаку делимого', 'The remainder as in C: the remainder takes the sign of the dividend') }],
  breakTitle: bi('Сломайте остаток', 'Break the remainder'),
  actions: [
    { id: 'five', label: bi('Умножить 5 на 7 на циферблате из 12 делений', 'Multiply 5 by 7 on a dial of 12 marks'), apply: (p) => ({ ...p, n: 12, op: 'mul', a: 5, b: 7 }) },
    { id: 'turn', label: bi('Прибавить к a полный оборот', 'Add one full turn to a'), apply: (p) => ({ ...p, a: Number(p.a) + Number(p.n) }), when: (p) => String(p.op) === 'mul' && Number(p.a) + Number(p.n) <= 30 },
  ],
  asks: [
    {
      id: 'mul',
      prompt: bi('Циферблат на 12 делений, умножение, b = 7. При a = 5 стрелка остановилась на 11. Теперь a = 17, то есть к a прибавлен ровно один полный оборот. Где остановится стрелка?', 'A dial of 12 marks, multiplication, b = 7. With a = 5 the hand stopped at 11. Now a = 17, that is, exactly one full turn was added to a. Where will the hand stop?'),
      options: [{ id: 'same', text: bi('Там же, на 11', 'At the same place, 11') }, { id: 'six', text: bi('На 6: результат сдвинется на b = 7 делений', 'At 6: the result moves by b = 7 marks') }, { id: 'zero', text: bi('На 0: результат сдвинется на одно деление', 'At 0: the result moves by one mark') }],
      trigger: (c, p) => ((c.kind === 'action' && c.id === 'turn') || (c.kind === 'param' && c.id === 'a')) && Number(p.a) === 17 && String(p.op) === 'mul' && Number(p.n) === 12 && Number(p.b) === 7,
      resolve: (f) => { const v = Number(f[f.length - 1].state.shown); return v === 11 ? 'same' : v === 6 ? 'six' : 'zero'; },
      why: bi('17·7 = 119 = 12·9 + 11. Лишний оборот в a превращается в 7 лишних оборотов произведения, а полные обороты стрелке безразличны: 17 ≡ 5 (mod 12), поэтому и 17·7 ≡ 5·7. Счётчик оборотов вырос с 2 до 9, а деление осталось тем же.', '17·7 = 119 = 12·9 + 11. The extra turn in a becomes 7 extra turns of the product, and full turns do not matter to the hand: 17 ≡ 5 (mod 12), so 17·7 ≡ 5·7 as well. The turn counter grew from 2 to 9, while the mark stayed the same.'),
    },
  ],
  cards: {
    dial: { title: bi('Циферблат', 'The dial'), what: bi('Остатки от деления на n: 0, 1, …, n − 1. Все числа, которые дают один остаток, попадают на одно деление.', 'The remainders on division by n: 0, 1, …, n − 1. All numbers that leave the same remainder land on the same mark.'), who: bi('Ручка «Делений на циферблате».', 'The knob Marks on the dial.'), whoLabel: bi('Что управляет', 'What controls it') },
    hand: { title: bi('Стрелка', 'The hand'), what: bi('Проходит делений столько, сколько даёт выражение; где она стоит — остаток.', 'It walks as many marks as the expression gives; where it stands is the remainder.'), who: bi('Ручки «Действие», a и b.', 'The knobs Operation, a and b.'), whoLabel: bi('Что управляет', 'What controls it') },
    turns: { title: bi('Счётчик оборотов', 'The turn counter'), what: bi('Полные обороты — это частное. Остатку они безразличны: прибавить к числу n — значит сделать лишний оборот.', 'Full turns are the quotient. The remainder does not care about them: adding n to a number means one more turn.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'act-five',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 380 } : { w: 760, h: 330 }),
  run: clockRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const cx = nw ? 190 : 200, cy = nw ? 170 : 165, R = nw ? 130 : 135;
    const dial = el('dial', clockScene, f.focus === 'dial' ? 'dx-focus' : '');
    for (let k = 0; k < s.n; k++) {
      const ang = (2 * Math.PI * k) / s.n - Math.PI / 2;
      const x = cx + R * Math.cos(ang), y = cy + R * Math.sin(ang);
      const here = s.done && !(s.cstyle && s.raw < 0) && k === s.shown;
      dial.append(rect(x - 13, y - 11, 26, 22, here ? 'box box-warn' : 'cm-sq-a', 11));
      dial.append(text(x, y + 5, String(k), 'dx-small dx-mono', 0, 'middle'));
    }
    g.append(dial);
    const off = s.cstyle && s.raw < 0 && s.done;
    const k = s.shown;
    const ang = (2 * Math.PI * k) / s.n - Math.PI / 2;
    const L = off ? R + 40 : R - 22;
    g.append(el('hand', clockScene, f.focus === 'hand' ? 'dx-focus' : '', line([cx, cy], [cx + L * Math.cos(ang), cy + L * Math.sin(ang)], off ? 'wire-err' : 'wire'), rect(cx - 5, cy - 5, 10, 10, 'box box-proc', 5)));
    if (off) g.append(text(cx + (L + 14) * Math.cos(ang), cy + (L + 14) * Math.sin(ang), String(s.shown).replace('-', '−'), 'dx-big dx-errt', 0, 'middle'));
    const tx = nw ? 20 : 420, ty = nw ? 340 : 80;
    g.append(el('turns', clockScene, f.focus === 'turns' ? 'dx-focus' : '', text(tx, ty, t(fmt(bi('оборотов: {t}', 'turns: {t}'), { t: String(s.turns).replace('-', '−') })), 'dx-big')));
    if (!nw) g.append(text(tx, ty + 34, s.done ? `${s.expr} = ${String(s.raw).replace('-', '−')}` : t(fmt(bi('пройдено делений: {r}', 'marks walked: {r}'), { r: String(s.raw).replace('-', '−') })), s.done ? 'dx-big dx-mono' : 'dx-small'));
    if (s.done && !off) g.append(text(tx + (nw ? 170 : 0), ty + (nw ? 0 : 68), `≡ ${s.shown} (mod ${s.n})`, 'dx-big dx-mono'));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь {e} ≡ {r} (mod {n}).', 'Now {e} ≡ {r} (mod {n}).'), { e: s.expr, r: String(s.shown), n: String(s.n) });
  },
  done: bi('Попробуйте вычитание с поломкой «Остаток как в C»: при a меньше b стрелке будет некуда указать. Затем умножьте другие числа и прибавьте к a полный оборот ещё раз: стрелка снова не сдвинется.', 'Try subtraction with the break “The remainder as in C”: with a less than b the hand has nowhere to point. Then multiply other numbers and add a full turn to a again: the hand does not move this time either.'),
};
