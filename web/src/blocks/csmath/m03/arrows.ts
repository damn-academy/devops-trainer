// csmath.m03.arrows — «Стрелки из множества в множество» (lessons 3.3а and
// 3.3б). Two columns of points: the user ids of one service on the left and
// of the other on the right, with the arrows of the mapping between them.
// Lamps «инъекция», «сюръекция», «биекция» light up by the arrows, and an
// unlit lamp shows its reason (two arrows into one point, a point no arrow
// reaches). The button «Обратить» turns the arrows round and shows that the
// reversed picture is a function only for a bijection.

import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { arrow, circle, lamp } from './draw';
import { fnKind, reverseArrows, type FnKind } from './logic';

export const LEFT = ['u1', 'u2', 'u3', 'u4'];
export const RIGHT = ['k1', 'k2', 'k3', 'k4', 'k5'];

export interface AS {
  m: number;
  /** The outputs of each input (a broken mapping may give none or two). */
  outs: number[][];
  kind: FnKind;
  /** 0 arrows only, 1 function check, 2 injective, 3 surjective, 4 verdict. */
  checked: number;
  reversed: boolean;
  /** The reversed picture as a relation from B to A, when shown. */
  back?: number[][];
}

/** The mapping as targets of u1…u4, clamped to the size of B; breaks remove an arrow or add a second one. */
export function arrowsOuts(p: Params, broken: Set<string>): { m: number; outs: number[][] } {
  const m = Math.min(5, Math.max(3, Number(p.size ?? 4)));
  const f = String(p.f ?? '1,3,0,2').split(',').map((x) => Math.min(m - 1, Math.max(0, Number(x) || 0)));
  while (f.length < LEFT.length) f.push(0);
  const outs = f.slice(0, LEFT.length).map((y) => [y]);
  if (broken.has('lost')) outs[2] = [];
  if (broken.has('two')) outs[1] = [outs[1][0], (outs[1][0] + 1) % m];
  return { m, outs };
}

export function arrowsRun(p: Params, broken: Set<string>): Frame<AS>[] {
  const { m, outs } = arrowsOuts(p, broken);
  const kind = fnKind(m, outs);
  const base: AS = { m, outs, kind, checked: 0, reversed: false };
  const frames: Frame<AS>[] = [
    {
      id: 'start',
      caption: fmt(bi('Слева стоят четыре учётные записи первого сервиса, а справа стоят записи второго сервиса, всего {m}. Стрелка из u в k означает, что сопоставление переводит запись u в запись k. Такая картина задаёт функцию из A в B, если из каждой точки слева выходит ровно одна стрелка.', 'On the left are four accounts of the first service, on the right {m} accounts of the second. An arrow from u to k means the mapping sends account u to account k. The picture is a function from A to B if exactly one arrow leaves every point on the left.'), { m }),
      focus: 'a',
      state: base,
    },
  ];
  if (!kind.isFunction) {
    frames.push({
      id: 'not-function',
      caption: kind.noArrow !== undefined
        ? fmt(bi('Из точки {a} не выходит ни одной стрелки: сопоставление потеряло этого пользователя. Функция обязана дать выход каждому входу, поэтому такая картина не задаёт функцию, и спрашивать об инъекции и сюръекции бессмысленно.', 'No arrow leaves the point {a}: the mapping has lost this user. A function must give an output for every input, so this picture is not a function, and asking about injection and surjection makes no sense.'), { a: LEFT[kind.noArrow] })
        : fmt(bi('Из точки {a} выходят две стрелки: одному пользователю сопоставлены две учётные записи. У функции выход для каждого входа один, поэтому такая картина задаёт отношение, но не функцию.', 'Two arrows leave the point {a}: one user is mapped to two accounts. A function has one output for each input, so this is a relation but not a function.'), { a: LEFT[kind.twoArrows!] }),
      focus: 'a',
      state: { ...base, checked: 1 },
      stop: { tool: t(bi('проверка функции', 'the function check')), note: kind.noArrow !== undefined ? fmt(bi('У записи {a} нет стрелки.', 'Account {a} has no arrow.'), { a: LEFT[kind.noArrow] }) : fmt(bi('У записи {a} две стрелки.', 'Account {a} has two arrows.'), { a: LEFT[kind.twoArrows!] }) },
    });
    return frames;
  }
  frames.push({ id: 'function', caption: bi('Из каждой точки слева выходит ровно одна стрелка, значит, сопоставление задаёт функцию из A в B. Теперь можно спрашивать, склеивает ли эта функция людей и оставляет ли записи справа без хозяина.', 'Exactly one arrow leaves every point on the left, so the mapping is a function from A to B. Now we can ask whether the function glues people together and whether it leaves any account on the right without an owner.'), focus: 'arrows', state: { ...base, checked: 1 } });
  frames.push({
    id: 'inj',
    caption: kind.injective
      ? bi('Лампа «инъекция» горит: в каждую точку справа входит не больше одной стрелки, то есть разные записи слева переходят в разные записи справа, и никто не склеен.', 'The injection lamp is lit: at most one arrow enters each point on the right, so different accounts on the left go to different accounts on the right, and no one is glued together.')
      : fmt(bi('Лампа «инъекция» погасла: стрелки из {a} и из {b} входят в одну точку {y}. Два разных человека получили одну учётную запись, сопоставление их склеило.', 'The injection lamp is off: the arrows from {a} and {b} enter one point {y}. Two different people got one account; the mapping has glued them together.'), { a: LEFT[kind.clash![0]], b: LEFT[kind.clash![1]], y: RIGHT[kind.clash![2]] }),
    focus: 'lamp-i',
    state: { ...base, checked: 2 },
  });
  frames.push({
    id: 'surj',
    caption: kind.surjective
      ? bi('Лампа «сюръекция» горит: в каждую точку справа входит хотя бы одна стрелка, поэтому никакая запись второго сервиса не осталась без хозяина.', 'The surjection lamp is lit: at least one arrow enters each point on the right; no account of the second service is left without an owner.')
      : fmt(bi('Лампа «сюръекция» погасла: в точку {y} не входит ни одна стрелка. Запись второго сервиса осталась без хозяина.', 'The surjection lamp is off: no arrow enters the point {y}. An account of the second service is left without an owner.'), { y: RIGHT[kind.missed!] }),
    focus: 'lamp-s',
    state: { ...base, checked: 3 },
  });
  frames.push({
    id: 'verdict',
    caption: kind.bijective
      ? bi('Горят обе лампы, поэтому горит и третья: функция оказалась биекцией. Каждой записи слева соответствует своя запись справа, и каждая запись справа досталась ровно одной записи слева.', 'Both lamps are lit, so the third one is lit too: the function is a bijection. Each account on the left has its own account on the right, and each account on the right went to exactly one account on the left.')
      : bi('Хотя бы одна из двух ламп не горит, поэтому лампа «биекция» тоже погашена. Нажмите «Обратить», чтобы увидеть, что из этого следует для обратного сопоставления.', 'At least one of the two lamps is off, so the bijection lamp is off too. Press Turn round to see what this means for the reverse mapping.'),
    focus: 'lamp-b',
    state: { ...base, checked: 4 },
  });
  if (p.rev === true || p.rev === 'yes') {
    const back = reverseArrows(m, outs.map((o) => o[0]));
    const bk = fnKind(LEFT.length, back);
    frames.push({
      id: 'reversed',
      caption: bk.isFunction
        ? bi('Стрелки развёрнуты: теперь они идут справа налево, и из каждой точки справа выходит ровно одна стрелка. Развёрнутая картина тоже задаёт функцию: она возвращает каждой записи второго сервиса её владельца. Такую функцию называют обратной.', 'The arrows are turned round: they now go from right to left, and exactly one arrow leaves every point on the right. The reversed picture is a function too: it returns each account of the second service to its owner. This is the inverse function.')
        : bk.twoArrows !== undefined
          ? fmt(bi('Стрелки развёрнуты, и из точки {y} теперь выходят две стрелки: у записи два возможных владельца. Развёрнутая картина не задаёт функцию, потому что исходная функция не была инъекцией.', 'The arrows are turned round, and two arrows now leave the point {y}: the account has two possible owners. The reversed picture is not a function, because the original function was not an injection.'), { y: RIGHT[bk.twoArrows] })
          : fmt(bi('Стрелки развёрнуты, и из точки {y} не выходит ни одной стрелки: этой записи вернуть некого. Развёрнутая картина не задаёт функцию, потому что исходная функция не была сюръекцией.', 'The arrows are turned round, and no arrow leaves the point {y}: there is no one to return this account to. The reversed picture is not a function, because the original function was not a surjection.'), { y: RIGHT[bk.noArrow!] }),
      focus: 'arrows',
      state: { ...base, checked: 4, reversed: true, back },
    });
  }
  return frames;
}

const posL = (i: number, narrow: boolean): Pt => (narrow ? [80, 70 + i * 62] : [120, 70 + i * 72]);
const posR = (j: number, m: number, narrow: boolean): Pt => (narrow ? [300, 70 + j * (m > 4 ? 48 : 62)] : [440, 60 + j * (m > 4 ? 66 : 82)]);

export const arrowsScene: Scene<AS> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m03.arrows',
  title: bi('Стрелки из множества в множество', 'Arrows from one set to another'),
  summary: bi(
    'Слева в столбике A стоят учётные записи первого сервиса, справа в столбике B стоят записи второго сервиса, а стрелки показывают сопоставление записей. Три лампы показывают, инъекция ли это, сюръекция ли и биекция ли; у погасшей лампы красным выделена причина: две стрелки в одну точку или точка, в которую не входит ни одна стрелка. Кнопка «Обратить» разворачивает стрелки.',
    'Column A on the left holds the accounts of the first service, column B on the right holds the accounts of the second, and the arrows show the mapping of accounts. Three lamps show whether it is an injection, a surjection and a bijection; for an unlit lamp the reason is in red: two arrows into one point, or a point no arrow enters. The Turn round button reverses the arrows.',
  ),
  legend: [
    { cls: 'sw-m3-lamp', text: bi('лампа горит: свойство выполнено', 'a lit lamp: the property holds') },
    { cls: 'sw-m3-bad', text: bi('причина, по которой лампа погасла', 'the reason a lamp is off') },
  ],
  knobs: [
    {
      id: 'size',
      label: bi('Сколько записей во втором сервисе', 'How many accounts the second service has'),
      kind: 'choice',
      default: '4',
      options: [
        { id: '3', label: bi('Три', 'Three') },
        { id: '4', label: bi('Четыре', 'Four') },
        { id: '5', label: bi('Пять', 'Five') },
      ],
    },
    { id: 'f', label: bi('Куда ведут стрелки', 'Where the arrows go'), kind: 'choice', default: '1,3,0,2', hidden: true },
    { id: 'rev', label: bi('Стрелки развёрнуты', 'Arrows turned round'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    { id: 'reverse', label: bi('Обратить', 'Turn round'), when: (p) => !p.rev, apply: (p) => ({ ...p, rev: true }) },
    { id: 'back', label: bi('Вернуть стрелки', 'Turn the arrows back'), when: (p) => !!p.rev, apply: (p) => ({ ...p, rev: false }) },
  ],
  breaks: [
    { id: 'lost', label: bi('При выгрузке потерялся пользователь u3: у него нет пары', 'User u3 was lost in the export and has no counterpart') },
    { id: 'two', label: bi('Пользователю u2 выдали две учётные записи', 'User u2 was given two accounts') },
  ],
  breakTitle: bi('Сломать: сопоставление перестаёт быть функцией', 'Break it: the mapping stops being a function'),
  asks: [
    {
      id: 'reverse',
      prompt: bi('Стрелки сейчас развернут справа налево. Будет ли развёрнутая картина функцией из B в A, то есть будет ли из каждой точки справа выходить ровно одна стрелка?', 'The arrows are about to be turned from right to left. Will the reversed picture be a function from B to A, that is, will exactly one arrow leave every point on the right?'),
      options: [
        { id: 'yes', text: bi('Да, будет функцией', 'Yes, it will be a function') },
        { id: 'no', text: bi('Нет, не будет', 'No, it will not') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'reverse',
      resolve: (f) => (f[0].state.kind.bijective ? 'yes' : 'no'),
      why: bi('Развёрнутая картина — функция тогда и только тогда, когда в каждую точку справа входила ровно одна стрелка: не больше одной (инъекция) и не меньше одной (сюръекция). Поэтому обратная функция есть только у биекции.', 'The reversed picture is a function exactly when exactly one arrow entered each point on the right: at most one (injection) and at least one (surjection). So only a bijection has an inverse function.'),
    },
    {
      id: 'five',
      prompt: bi('Во втором сервисе стало пять записей, а в первом их по-прежнему четыре. Может ли сопоставление при этом остаться сюръекцией?', 'The second service now has five accounts, while the first still has four. Can the mapping still be a surjection?'),
      options: [
        { id: 'no', text: bi('Нет, при любых стрелках', 'No, whatever the arrows') },
        { id: 'maybe', text: bi('Да, если правильно провести стрелки', 'Yes, if the arrows are drawn well') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'size' && String(c.value) === '5',
      resolve: (f) => (f.some((x) => x.state.kind.surjective) ? 'maybe' : 'no'),
      why: bi('Из четырёх точек выходят четыре стрелки, и они попадают не больше чем в четыре точки справа. Пятая точка обязательно останется без стрелки.', 'Four points send out four arrows, and they hit at most four points on the right. The fifth point is bound to stay without an arrow.'),
    },
  ],
  cards: {
    a: { title: bi('Множество A', 'The set A'), what: bi('В множестве A собраны учётные записи первого сервиса. Оно служит областью определения сопоставления: для каждой записи из A функция обязана указать запись из B.', 'The accounts of the first service. This is the domain of the mapping: for every account in A the function must name an account in B.'), who: bi('Записи берутся из выгрузки первого сервиса.', 'The accounts come from the export of the first service.') },
    b: { title: bi('Множество B', 'The set B'), what: bi('В множестве B собраны учётные записи второго сервиса, в которые ведут стрелки. Размер этого множества меняет ручка «Сколько записей во втором сервисе».', 'The accounts of the second service, where the arrows lead. The knob “How many accounts the second service has” changes its size.'), who: bi('Записи берутся из выгрузки второго сервиса.', 'The accounts come from the export of the second service.') },
    arrows: { title: bi('Стрелки сопоставления', 'Arrows of the mapping'), what: bi('Каждая стрелка изображает пару (u, k) отношения из A в B, а функцией называют отношение, в котором у каждого u ровно одна пара.', 'Each arrow is a pair (u, k) of a relation from A to B. A function is a relation in which each u has exactly one pair.'), who: bi('Стрелки выбираете вы в полях под схемой; переключатели «Сломать» убирают или добавляют стрелку.', 'You choose the arrows in the fields under the diagram; the Break it switches remove or add an arrow.') },
    'lamp-i': { title: bi('Инъекция', 'Injection'), what: bi('Инъекция переводит разные входы в разные выходы, поэтому в каждую точку B входит не больше одной стрелки.', 'Different inputs give different outputs: at most one arrow enters each point of B.'), who: bi('Гасит лампу любая точка B, в которую входят две стрелки.', 'Any point of B with two arrows coming in turns the lamp off.') },
    'lamp-s': { title: bi('Сюръекция', 'Surjection'), what: bi('У сюръекции каждая точка B служит выходом хотя бы для одного входа, то есть в неё входит хотя бы одна стрелка.', 'Every point of B is the output of at least one input: at least one arrow enters it.'), who: bi('Гасит лампу точка B без входящих стрелок.', 'A point of B with no arrows coming in turns the lamp off.') },
    'lamp-b': { title: bi('Биекция', 'Bijection'), what: bi('Биекция одновременно инъективна и сюръективна, поэтому в каждую точку B входит ровно одна стрелка.', 'Injection and surjection at once: exactly one arrow enters each point of B.'), who: bi('Лампа «биекция» горит, только когда горят две другие лампы.', 'It is lit only when the other two lamps are.') },
  },
  size: (n) => (n ? { w: 380, h: 420 } : { w: 860, h: 380 }),
  run: (p, broken) => arrowsRun(p, broken),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    g.append(el('a', arrowsScene, f.focus === 'a' ? 'dx-focus' : '', rect(n ? 40 : 70, 30, n ? 80 : 100, n ? 260 : 300, 'box', 30), text(n ? 80 : 120, 24, 'A', 'dx-big', 0, 'middle')));
    g.append(el('b', arrowsScene, '', rect(n ? 260 : 390, 30, n ? 80 : 100, n ? 260 : 340, 'box', 30), text(n ? 300 : 440, 24, 'B', 'dx-big', 0, 'middle')));
    const ar = el('arrows', arrowsScene, f.focus === 'arrows' ? 'dx-focus' : '');
    const clash = st.checked >= 2 && st.kind.clash ? st.kind.clash : null;
    st.outs.forEach((o, i) =>
      o.forEach((y) => {
        const badArrow = !!clash && (clash[0] === i || clash[1] === i) && st.checked === 2;
        const a = posL(i, n), b = posR(y, st.m, n);
        ar.append(st.reversed ? arrow(b, a, 'm3-arrow', 16) : arrow(a, b, badArrow ? 'm3-arrow-bad' : 'm3-arrow', 16));
      }),
    );
    g.append(ar);
    LEFT.forEach((nm, i) => {
      const [x, y] = posL(i, n);
      const lost = (st.kind.noArrow === i || st.kind.twoArrows === i) && st.checked >= 1;
      g.append(el('a', arrowsScene, '', circle(x, y, 16, lost ? 'm3-dot-bad' : 'm3-dot'), text(x, y + 4, nm, 'dx-small dx-mono', 0, 'middle')));
    });
    for (let j = 0; j < st.m; j++) {
      const [x, y] = posR(j, st.m, n);
      const missed = st.kind.missed === j && st.checked === 3;
      const twoBack = st.reversed && st.back && st.back[j].length !== 1;
      g.append(el('b', arrowsScene, '', circle(x, y, 16, missed || twoBack ? 'm3-dot-bad' : 'm3-dot'), text(x, y + 4, RIGHT[j], 'dx-small dx-mono', 0, 'middle')));
    }
    const lx = n ? 20 : 580, ly = n ? 330 : 80;
    g.append(rect(lx - 12, ly - 26, n ? 350 : 250, n ? 80 : 160, 'box', 6), text(lx, ly - 8, t(bi('Вид функции', 'Kind of function')), 'dx-small dx-muted'));
    const rows: [string, Bi, boolean, number][] = [
      ['lamp-i', bi('инъекция', 'injection'), st.kind.injective, 2],
      ['lamp-s', bi('сюръекция', 'surjection'), st.kind.surjective, 3],
      ['lamp-b', bi('биекция', 'bijection'), st.kind.bijective, 4],
    ];
    rows.forEach(([id, lab, ok, at], i) => {
      const known = st.checked >= at;
      const x = n ? lx + i * 115 : lx, y = n ? ly + 18 : ly + 18 + i * 40;
      g.append(el(id, arrowsScene, f.focus === id ? 'dx-focus' : known ? '' : 'pale', ...lamp(x + 8, y, t(lab), known && ok)));
    });
  },
  below(_f, p, api) {
    const { m } = arrowsOuts(p, new Set());
    const f = String(p.f ?? '1,3,0,2').split(',').map((x) => Math.min(m - 1, Math.max(0, Number(x) || 0)));
    const set = (i: number, y: number) => {
      const next = [...f];
      next[i] = y;
      api.change({ kind: 'param', id: 'f', value: next.join(',') });
    };
    return h(
      'div.dx-below',
      {},
      h('p.m3-note', {}, t(bi('Куда ведёт стрелка из каждой записи первого сервиса:', 'Where the arrow from each account of the first service leads:'))),
      h('div.m3-ctl', {}, ...LEFT.map((nm, i) => h('label', {}, `${nm} → `, h('select', { 'aria-label': t(fmt(bi('Стрелка из {a}', 'The arrow from {a}'), { a: nm })), onchange: (e: Event) => set(i, Number((e.target as HTMLSelectElement).value)) }, ...RIGHT.slice(0, m).map((k, j) => h('option', { value: String(j), selected: j === f[i] }, k)))))),
    );
  },
  delta(prev, next, c) {
    const a = prev[0].state.kind, b = next[0].state.kind;
    if (c.kind === 'param' && c.id === 'f') {
      const lamps = (k: FnKind) => `${k.injective ? 1 : 0}${k.surjective ? 1 : 0}`;
      if (lamps(a) === lamps(b)) return bi('Стрелка переехала, но лампы не переключились: вид функции остался прежним.', 'An arrow moved, but the lamps did not switch: the kind of function is the same.');
      const word = b.bijective ? bi('биекция', 'a bijection') : b.injective ? bi('инъекция, но не сюръекция', 'an injection but not a surjection') : b.surjective ? bi('сюръекция, но не инъекция', 'a surjection but not an injection') : bi('ни инъекция, ни сюръекция', 'neither an injection nor a surjection');
      return fmt(bi('Стрелка переехала, и лампы переключились. Теперь функция — {w}.', 'An arrow moved, and the lamps switched. The function is now {w}.'), { w: t(word) });
    }
    if (c.kind === 'break') return c.on ? bi('Сопоставление перестало быть функцией: проверка остановилась на первом вопросе, и лампы не загораются.', 'The mapping is no longer a function: the check stopped at the first question, and the lamps do not light.') : bi('Сопоставление снова стало функцией.', 'The mapping is a function again.');
    if (c.kind === 'param' && c.id === 'size') return fmt(bi('Во втором сервисе теперь {m} записей. Стрелки, которые вели в исчезнувшие записи, переехали в последнюю.', 'The second service now has {m} accounts. Arrows that led to vanished accounts moved to the last one.'), { m: next[0].state.m });
    return null;
  },
  done: bi('Сделайте так, чтобы горела только «инъекция», затем только «сюръекция», и каждый раз нажмите «Обратить». Потом подумайте, может ли при пяти записях справа гореть «сюръекция».', 'Make only “injection” light up, then only “surjection”, and press Turn round each time. Then think whether “surjection” can light up with five accounts on the right.'),
};
