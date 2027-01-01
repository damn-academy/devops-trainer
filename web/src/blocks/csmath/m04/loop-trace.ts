// csmath.m04.loop-trace — «Трассировщик инварианта» (lesson 4.5). Binary
// search code beside a sorted array. The learner steps through the loop; on
// every step the model checks the invariant the learner has chosen («x, if
// it is in the array, lies in a[lo:hi]» or a weaker or a false statement)
// and shows the decreasing measure hi − lo. The break «lo = mid» puts the
// classic bug in: the model shows the step at which the measure stops
// decreasing and the loop would run forever.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { searchTrace, type SearchStep } from './logic';

export const ARRAY = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];

export type InvChoice = 'range' | 'order' | 'mid';
export const INVARIANTS: Record<InvChoice, Bi> = {
  range: bi('x, если он есть в массиве, лежит в a[lo:hi]', 'x, if it is in the array, lies in a[lo:hi]'),
  order: bi('0 ≤ lo ≤ hi ≤ len(a)', '0 ≤ lo ≤ hi ≤ len(a)'),
  mid: bi('a[lo] = x', 'a[lo] = x'),
};

/** Does the chosen statement hold at this step? */
export function holds(choice: InvChoice, a: number[], x: number, s: SearchStep): boolean {
  if (choice === 'range') return s.inv;
  if (choice === 'order') return 0 <= s.lo && s.lo <= s.hi && s.hi <= a.length;
  return a[s.lo] === x;
}

export interface TraceState {
  step: SearchStep;
  x: number;
  choice: InvChoice;
  ok: boolean;
  broken: boolean;
  /** The code line the step executed (0-based). */
  lineNo: number;
  /** The measure at every step so far. */
  measures: number[];
}

const CODE = (broken: boolean) => [
  'lo, hi = 0, len(a)',
  'while lo < hi:',
  '    mid = (lo + hi) // 2',
  '    if a[mid] == x: return mid',
  broken ? '    if a[mid] < x: lo = mid' : '    if a[mid] < x: lo = mid + 1',
  '    else: hi = mid',
  'return -1',
];
const LINE: Record<SearchStep['note'], number> = { start: 0, found: 3, right: 4, left: 5, stuck: 4, empty: 6 };

export function traceRun(p: Params, broken: Set<string>): Frame<TraceState>[] {
  const x = Number(p.x ?? 36);
  const choice = (String(p.inv ?? 'range') as InvChoice) in INVARIANTS ? (String(p.inv ?? 'range') as InvChoice) : 'range';
  const bad = broken.has('lo-mid');
  const { steps } = searchTrace(ARRAY, x, bad);
  const measures: number[] = [];
  return steps.map((s, i) => {
    measures.push(s.measure);
    const ok = holds(choice, ARRAY, x, s);
    const check = ok ? bi('утверждение верно', 'the statement holds') : bi('утверждение нарушено', 'the statement fails');
    const v = { lo: String(s.lo), hi: String(s.hi), mid: String(s.mid), am: String(s.mid === null ? '' : ARRAY[s.mid]), x: String(x), m: String(s.measure), c: t(check) };
    const caption: Bi =
      s.note === 'start'
        ? fmt(bi('Перед циклом lo = 0 и hi = {hi}, так что отрезок поиска совпадает со всем массивом. Проверка выбранного утверждения показывает: {c}. Убывающая величина hi − lo равна {m}.', 'Before the loop lo = 0 and hi = {hi}: the search range is the whole array. Check of the chosen statement: {c}. The decreasing measure hi − lo = {m}.'), v)
        : s.note === 'found'
          ? fmt(bi('mid = {mid} и a[mid] = {am} = x, поэтому функция возвращает {mid}. Инвариант гарантировал, что x не выпал из отрезка, поэтому найти его было можно.', 'mid = {mid}, a[mid] = {am} = x: the function returns {mid}. The invariant guaranteed that x never left the range, so it could be found.'), v)
          : s.note === 'right'
            ? fmt(bi('mid = {mid} и a[mid] = {am} < {x}, значит, все элементы до mid включительно меньше x, поэтому lo = mid + 1 = {lo}. Отрезок теперь равен [{lo}, {hi}), и величина hi − lo = {m} уменьшилась. Проверка показывает: {c}.', 'mid = {mid}, a[mid] = {am} < {x}: everything up to and including mid is less than x, so lo = mid + 1 = {lo}. The range is now [{lo}, {hi}), hi − lo = {m}: the measure went down. Check: {c}.'), v)
            : s.note === 'left'
              ? fmt(bi('mid = {mid} и a[mid] = {am} > {x}, значит, все элементы начиная с mid больше x, поэтому hi = mid = {hi}. Отрезок теперь равен [{lo}, {hi}), и величина hi − lo = {m} уменьшилась. Проверка показывает: {c}.', 'mid = {mid}, a[mid] = {am} > {x}: everything from mid on is greater than x, so hi = mid = {hi}. The range is now [{lo}, {hi}), hi − lo = {m}: the measure went down. Check: {c}.'), v)
              : s.note === 'stuck'
                ? fmt(bi('mid = {mid} и a[mid] = {am} < {x}, но строка lo = mid оставила lo = {lo}. Отрезок [{lo}, {hi}) не изменился, hi − lo = {m} перестала убывать, и следующий шаг повторит этот же: цикл никогда не закончится. Инвариант при этом верен, а ошибку выдаёт убывающая величина.', 'mid = {mid}, a[mid] = {am} < {x}, and the line lo = mid left lo = {lo}. The range [{lo}, {hi}) did not change, hi − lo = {m} stopped decreasing, and the next step will repeat this one: the loop never ends. The invariant still holds: the bug shows in the decreasing measure.'), v)
                : fmt(bi('lo = hi = {lo}, поэтому отрезок пуст, цикл закончился и функция возвращает −1. По инварианту x мог быть только в пустом отрезке, значит, его нет в массиве.', 'lo = hi = {lo}: the range is empty, the loop has ended, and the function returns −1. By the invariant x could only be in the empty range, so it is not in the array.'), v);
    return {
      id: s.note === 'stuck' ? 'stuck' : i === steps.length - 1 ? 'end' : `step-${i}`,
      caption,
      focus: s.note === 'stuck' ? 'measure' : ok ? 'array' : 'check',
      state: { step: s, x, choice, ok, broken: bad, lineNo: LINE[s.note], measures: measures.slice() },
      ...(s.note === 'stuck' ? { stop: { tool: 'python', note: bi('Цикл не завершается: hi − lo больше не убывает.', 'The loop is stuck: hi − lo no longer decreases.') } } : {}),
    };
  });
}

export const loopTraceScene: Scene<TraceState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m04.loop-trace',
  title: bi('Трассировщик инварианта', 'The invariant tracer'),
  summary: bi(
    'Слева показан код двоичного поиска, и текущая строка в нём подсвечена. Справа показан отсортированный массив из двенадцати чисел; скобки lo и hi отмечают отрезок поиска [lo, hi), где lo входит, а hi нет. Под массивом модель выводит результат проверки выбранного утверждения на этом шаге и столбики величины hi − lo по шагам.',
    'On the left is the binary search code with the current line highlighted. On the right is a sorted array of twelve numbers; the brackets lo and hi mark the search range [lo, hi), where lo is included and hi is not. Under the array are the check of the chosen statement at this step and bars of the measure hi − lo, step by step.',
  ),
  legend: [
    { cls: 'sw-upper', text: bi('отрезок поиска [lo, hi)', 'the search range [lo, hi)') },
    { cls: 'sw-warn', text: bi('элемент a[mid], с которым сравнивают x', 'the element a[mid] that x is compared with') },
    { cls: 'sw-ok', text: bi('утверждение верно на этом шаге', 'the statement holds at this step') },
    { cls: 'sw-err', text: bi('утверждение нарушено или величина не убыла', 'the statement fails or the measure did not decrease') },
  ],
  knobs: [
    { id: 'x', label: bi('Искомое число x', 'The number x to find'), kind: 'choice', default: '36', options: ['13', '36', '2', '37', '4'].map((v) => ({ id: v, label: bi(v, v) })) },
    { id: 'inv', label: bi('Утверждение, которое проверяет модель', 'The statement the model checks'), kind: 'choice', default: 'range', options: (Object.keys(INVARIANTS) as InvChoice[]).map((k) => ({ id: k, label: INVARIANTS[k] })) },
  ],
  breaks: [{ id: 'lo-mid', label: bi('Ошибка в коде: lo = mid вместо lo = mid + 1', 'A bug in the code: lo = mid instead of lo = mid + 1') }],
  breakTitle: bi('Сломайте программу', 'Break the program'),
  asks: [
    {
      id: 'stuck',
      prompt: bi('В коде теперь lo = mid вместо lo = mid + 1, а искомое число равно 36. Что сделает цикл?', 'The code now has lo = mid instead of lo = mid + 1, and we look for 36. What will the loop do?'),
      options: [
        { id: 'stuck', text: bi('Зациклится, потому что отрезок перестанет сужаться', 'Get stuck: the range stops shrinking') },
        { id: 'wrong', text: bi('Вернёт неверный индекс', 'Return a wrong index') },
        { id: 'fine', text: bi('Отработает как прежде и вернёт −1', 'Run as before and return −1') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'lo-mid' && c.on && String(p.x ?? '36') === '36',
      resolve: (f) => (f.some((x) => x.state.step.note === 'stuck') ? 'stuck' : f[f.length - 1].state.step.note === 'empty' ? 'fine' : 'wrong'),
      why: bi('Когда в отрезке остаётся один элемент и он меньше x, mid = lo, и строка lo = mid ничего не меняет. Величина hi − lo перестаёт убывать, а без убывающей величины нет и завершения. Инвариант при этом остаётся верным: он отвечает за правильность ответа, а за завершение отвечает величина.', 'When one element is left in the range and it is less than x, mid = lo, and the line lo = mid changes nothing. The measure hi − lo stops decreasing, and without a decreasing measure there is no termination. The invariant still holds: it is responsible for a correct answer, and the measure is responsible for termination.'),
    },
  ],
  cards: {
    code: { title: bi('Код', 'The code'), what: bi('Код выполняет двоичный поиск на полуоткрытом отрезке [lo, hi). Подсвечена строка, которую выполнил этот шаг.', 'Binary search on the half-open range [lo, hi). The line this step executed is highlighted.'), who: bi('Режим поломки меняет строку с lo.', 'The break changes the line with lo.'), whoLabel: bi('Что меняется', 'What changes') },
    array: { title: bi('Массив и отрезок', 'The array and the range'), what: bi('Массив отсортирован по возрастанию. Подсвеченная полоса отмечает отрезок [lo, hi), и по инварианту x может находиться только в нём.', 'A sorted array. The highlighted strip is the range [lo, hi), the only place where, by the invariant, x can be.'), who: bi('Ручка «Искомое число x».', 'The knob The number x to find.'), whoLabel: bi('Что управляет', 'What controls it') },
    check: { title: bi('Проверка утверждения', 'The statement check'), what: bi('Модель проверяет выбранное утверждение на каждом шаге. Инвариант цикла должен быть верен перед циклом и после каждой итерации и вместе с условием выхода давать ответ.', 'The model checks the chosen statement at every step. A loop invariant must hold before the loop and after every iteration and, together with the exit condition, give the answer.'), who: bi('Ручка «Утверждение, которое проверяет модель».', 'The knob The statement the model checks.'), whoLabel: bi('Что управляет', 'What controls it') },
    measure: { title: bi('Убывающая величина hi − lo', 'The decreasing measure hi − lo'), what: bi('Величина hi − lo — целое число, которое не бывает отрицательным и уменьшается на каждой итерации, поэтому цикл не может работать вечно. Если столбик не стал ниже, завершение не доказано.', 'A whole number that is never negative and decreases on every iteration, so the loop cannot run forever. If a bar did not get lower, termination is not proved.'), who: bi('Считает модель на каждом шаге.', 'The model computes it at every step.'), whoLabel: bi('Кто считает', 'Who computes it') },
  },
  size: (n) => (n ? { w: 380, h: 430 } : { w: 860, h: 330 }),
  run: (p, broken) => traceRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow, s = f.state, st = s.step;
    const code = CODE(s.broken);
    const cx = 16, cy = 24, lh = 22;
    const cg = el('code', loopTraceScene, '', rect(cx - 6, cy - 16, n ? 352 : 310, code.length * lh + 14, 'sheet', 4));
    code.forEach((ln, i) => {
      if (i === s.lineNo) cg.append(rect(cx - 4, cy + i * lh - 14, n ? 348 : 306, lh - 2, i === 4 && s.broken ? 'box box-err' : 'box box-warn', 2));
      cg.append(text(cx, cy + i * lh, ln, 'dx-small dx-mono'));
    });
    g.append(cg);
    const ax = n ? 16 : 350, ay = n ? cy + code.length * lh + 50 : 50;
    const w = n ? 29 : 40;
    const ag = el('array', loopTraceScene, f.focus === 'array' ? 'dx-focus' : '');
    if (st.hi > st.lo) ag.append(rect(ax + st.lo * w, ay - 4, (st.hi - st.lo) * w, w + 8, 'sheet-upper', 4));
    ARRAY.forEach((val, i) => {
      ag.append(rect(ax + i * w + 2, ay, w - 4, w, i === st.mid ? 'box box-warn' : 'box', 3));
      ag.append(text(ax + i * w + w / 2, ay + w / 2 + 5, String(val), 'dx-small dx-mono', 0, 'middle'));
      ag.append(text(ax + i * w + w / 2, ay + w + 18, String(i), 'dx-small dx-mono dx-muted', 0, 'middle'));
    });
    ag.append(line([ax + st.lo * w, ay - 12], [ax + st.lo * w, ay + w + 4], 'line-high'), text(ax + st.lo * w, ay - 16, 'lo', 'dx-small', 0, 'middle'));
    ag.append(line([ax + st.hi * w, ay - 12], [ax + st.hi * w, ay + w + 4], 'line-max'), text(ax + st.hi * w, ay - 16, 'hi', 'dx-small', 0, 'middle'));
    ag.append(text(ax, ay - 32, `x = ${s.x}`, 'dx-big'));
    g.append(ag);
    const ky = ay + w + 50;
    g.append(el('check', loopTraceScene, f.focus === 'check' ? 'dx-focus' : '', text(ax, ky, t(INVARIANTS[s.choice]), 'dx-small', n ? 350 : 480), text(ax, ky + 22, s.ok ? t(bi('верно на этом шаге', 'holds at this step')) : t(bi('нарушено на этом шаге', 'fails at this step')), s.ok ? 'dx-big' : 'dx-big dx-errt')));
    const my = ky + 50;
    const mg = el('measure', loopTraceScene, f.focus === 'measure' ? 'dx-focus' : '', text(ax, my, t(fmt(bi('hi − lo = {m}', 'hi − lo = {m}'), { m: String(st.measure) })), 'dx-big'));
    s.measures.forEach((m, i) => {
      const hgt = m * 4;
      const stalled = i > 0 && m >= s.measures[i - 1];
      mg.append(rect(ax + i * 18, my + 60 - hgt, 12, Math.max(hgt, 1), stalled ? 'box box-err' : 'box box-ok', 1));
    });
    g.append(mg);
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1]?.state;
    if (!last) return null;
    if (c.kind === 'break') return c.on ? bi('В коде теперь lo = mid: когда a[mid] < x и в отрезке один элемент, lo не сдвигается.', 'The code now has lo = mid: when a[mid] < x and one element is left in the range, lo does not move.') : bi('Код снова верный: lo = mid + 1 всегда сужает отрезок.', 'The code is correct again: lo = mid + 1 always shrinks the range.');
    if (c.kind === 'param' && c.id === 'inv') return fmt(bi('Модель теперь проверяет утверждение «{s}».', 'The model now checks the statement “{s}”.'), { s: t(INVARIANTS[last.choice]) });
    if (c.kind === 'param' && c.id === 'x') return fmt(bi('Теперь модель ищет число {x}.', 'Now looking for {x}.'), { x: String(last.x) });
    return null;
  },
  done: bi('Выберите утверждение «a[lo] = x», и вы увидите, что оно нарушается сразу. Утверждение «0 ≤ lo ≤ hi ≤ len(a)» верно всегда, но про ответ ничего не говорит. Инвариантом цикла служит утверждение «x, если он есть в массиве, лежит в a[lo:hi]»: вместе с условием выхода lo = hi оно даёт правильный ответ −1.', 'Pick the statement “a[lo] = x”: it fails at once. The statement “0 ≤ lo ≤ hi ≤ len(a)” always holds but says nothing about the answer. The loop invariant is “x, if present, lies in a[lo:hi]”: together with the exit condition lo = hi it gives the correct answer −1.'),
};
