// csmath.m03.venn — «Диаграмма Венна, которая считает» (lesson 3.1). Two or
// three circles A, B, C inside a frame U hold twelve dots, the users of three
// services of one company. The model opens on an expression already shaded
// (A ∪ B by default) and then computes it step by step: the parts of a single
// operation, or the operations of a longer expression from the inside out.
// The learner picks other ready expressions (or types one where the mount
// allows it) and drags a dot to another region, so De Morgan's law can be
// checked on the learner's own data.

import { h, s } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Pt, type Scene, type SceneApi } from '../../deep/explainers/kit';
import { circle } from './draw';
import { inSet, parseSetExpr, regionsOf, setSteps, showSetExpr, type Mask, type SetExpr } from './logic';

/** Where each of the twelve users is at the start: every region of three circles has someone. */
export const VENN_START: Mask[] = [1, 1, 3, 3, 2, 2, 7, 5, 6, 4, 0, 4];

/**
 * The ready expressions under the drawing. The first mount of lesson 3.1 offers only the
 * operations its captions explain, each with its meaning in words, so no sign is used before it
 * is explained (UX report 31.12.2026, #10); the complement and the laws come in the second mount,
 * after the lesson text has introduced the prime.
 */
const BASIC: [string, Bi][] = [
  ['A ∪ B', bi('в A или в B', 'in A or in B')],
  ['A ∩ B', bi('и в A, и в B', 'in A and in B')],
  ['A \\ B', bi('в A, но не в B', 'in A but not in B')],
  ['B \\ A', bi('в B, но не в A', 'in B but not in A')],
];
const LAWS: [string, Bi | null][] = [
  ['A′', bi('не в A', 'not in A')],
  ['B′', bi('не в B', 'not in B')],
  ['(A ∪ B)′', null],
  ['A′ ∩ B′', null],
  ['(A ∩ B)′', null],
  ['A′ ∪ B′', null],
  ['(A ∪ B) \\ C', null],
  ['A ∩ (B ∪ C)', null],
];

const presetList = (p: Params): [string, Bi | null][] => {
  const mode = String(p.presets ?? 'all');
  const sets = Number(p.sets) === 3 ? 3 : 2;
  const list = mode === 'basic' ? BASIC : mode === 'laws' ? LAWS : [...BASIC, ...LAWS];
  return list.filter(([x]) => sets === 3 || !x.includes('C'));
};

/** The ready expressions a mount offers. */
export const presetsOf = (p: Params): string[] => presetList(p).map(([x]) => x);

export interface VS {
  sets: 2 | 3;
  masks: Mask[];
  expr: string;
  /** The intermediate result shown: its text and the regions it covers. */
  shown?: { label: string; regions: Mask[] };
  error?: Bi;
}

const SERVICES: Record<'A' | 'B' | 'C', Bi> = { A: bi('почта', 'mail'), B: bi('календарь', 'calendar'), C: bi('диск', 'drive') };

/** The name of a region in words. */
export function regionName(m: Mask, sets: 2 | 3): Bi {
  const names = (['A', 'B', 'C'] as const).slice(0, sets);
  const inn = names.filter((_, i) => m & (1 << i));
  const out = names.filter((_, i) => !(m & (1 << i)));
  if (!inn.length) return bi(`вне всех кругов`, `outside every circle`);
  if (!out.length) return bi(`во всех кругах`, `in every circle`);
  return bi(`в ${inn.join(' и ')}, но не в ${out.join(' и ')}`, `in ${inn.join(' and ')} but not in ${out.join(' or ')}`);
}

export function readMoves(p: Params): Mask[] {
  const masks = [...VENN_START];
  for (const part of String(p.moves ?? '').split(',').filter(Boolean)) {
    const [i, m] = part.split(':').map(Number);
    if (i >= 0 && i < masks.length && m >= 0 && m < 8) masks[i] = m;
  }
  return masks;
}

const effective = (m: Mask, sets: 2 | 3) => (sets === 2 ? m & 3 : m);

/** The users (numbers from 1) inside an expression. */
export function membersOf(e: SetExpr, masks: Mask[], sets: 2 | 3): number[] {
  return masks.flatMap((m, i) => (inSet(e, effective(m, sets)) ? [i + 1] : []));
}

const ERR: Record<string, Bi> = {
  char: bi('В выражении встретился знак, которого модель не знает. Пишите буквы A, B, C, знаки ∪ (или |), ∩ (или &), \\ (или -), штрих ′ для дополнения и скобки.', 'The expression has a sign the model does not know. Write the letters A, B, C, the signs ∪ (or |), ∩ (or &), \\ (or -), a prime ′ for the complement, and brackets.'),
  letter: bi('Буква C есть только на схеме с тремя кругами. Переключите «Сколько сервисов сравниваем» на три или уберите C из выражения.', 'The letter C exists only on the diagram with three circles. Switch “How many services we compare” to three or remove C from the expression.'),
  bracket: bi('Скобки в выражении не сходятся: у каждой открывающей скобки должна быть своя закрывающая.', 'The brackets in the expression do not pair up: every opening bracket needs its own closing one.'),
  end: bi('Выражение оборвалось: после знака операции должно стоять множество или скобка.', 'The expression stops short: a set or a bracket must follow the sign of an operation.'),
  mixed: bi('В выражении подряд стоят разные операции без скобок, например A ∪ B ∩ C. Такая запись читается двумя способами, поэтому расставьте скобки: (A ∪ B) ∩ C или A ∪ (B ∩ C).', 'The expression has different operations in a row without brackets, such as A ∪ B ∩ C. Such a line reads in two ways, so add brackets: (A ∪ B) ∩ C or A ∪ (B ∩ C).'),
};

function opCaption(e: SetExpr, members: number[]): Bi {
  const n = members.length;
  const list = n ? members.join(', ') : t(bi('ни одного', 'none'));
  const label = showSetExpr(e);
  if (e.k === 'not')
    return fmt(bi('Дополнение {x} закрашивает всё, что лежит в рамке U, но не входит в {a}. Внутри оказалось точек: {n} ({list}).', 'The complement {x}: everything inside the frame U that is not in {a} is shaded. Dots inside: {n} ({list}).'), { x: label, a: showSetExpr(e.a), n, list });
  if (e.k === 'bin' && e.op === 'union')
    return fmt(bi('Объединение {x} закрашивает всё, что лежит хотя бы в одном из двух множеств. Внутри оказалось точек: {n} ({list}).', 'The union {x}: everything that lies in at least one of the two sets is shaded. Dots inside: {n} ({list}).'), { x: label, n, list });
  if (e.k === 'bin' && e.op === 'inter')
    return fmt(bi('Пересечение {x} закрашивает только то, что лежит в обоих множествах сразу. Внутри оказалось точек: {n} ({list}).', 'The intersection {x}: only what lies in both sets at once is shaded. Dots inside: {n} ({list}).'), { x: label, n, list });
  if (e.k === 'bin') return fmt(bi('Разность {x} убирает из первого множества всё, что лежит во втором. Осталось точек: {n} ({list}).', 'The difference {x}: everything that lies in the second set is removed from the first. Dots left: {n} ({list}).'), { x: label, n, list });
  return bi('', '');
}

/** What an expression means, in words: «всё, что лежит в A или в B». */
function meaning(e: SetExpr): Bi {
  if (e.k === 'set') return fmt(bi('круг {x}', 'the circle {x}'), { x: e.name });
  if (e.k === 'not') return fmt(bi('всё в рамке U, что не лежит в {a}', 'everything in the frame U that is not in {a}'), { a: showSetExpr(e.a) });
  const a = showSetExpr(e.a), b = showSetExpr(e.b);
  if (e.op === 'union') return fmt(bi('всё, что лежит в {a} или в {b}', 'everything that lies in {a} or in {b}'), { a, b });
  if (e.op === 'inter') return fmt(bi('только то, что лежит и в {a}, и в {b}', 'only what lies both in {a} and in {b}'), { a, b });
  return fmt(bi('то, что лежит в {a}, но не лежит в {b}', 'what lies in {a} but not in {b}'), { a, b });
}

const KIND: Record<string, Bi> = {
  union: bi('объединение', 'the union'),
  inter: bi('пересечение', 'the intersection'),
  diff: bi('разность', 'the difference'),
  not: bi('дополнение', 'the complement'),
  set: bi('множество', 'the set'),
};
const kindOf = (e: SetExpr) => KIND[e.k === 'bin' ? e.op : e.k];

export function vennRun(p: Params): Frame<VS>[] {
  const sets = (Number(p.sets) === 3 ? 3 : 2) as 2 | 3;
  const masks = readMoves(p);
  const expr = String(p.expr ?? 'A ∪ B');
  const base: VS = { sets, masks, expr };
  const who = sets === 3
    ? bi('Точки изображают двенадцать пользователей компании, круг A собирает пользователей почты, круг B собирает пользователей календаря, а круг C собирает пользователей диска.', 'The dots are the twelve users of the company; circle A gathers the mail users, circle B the calendar users and circle C the drive users.')
    : bi('Точки изображают двенадцать пользователей компании, круг A собирает пользователей почты, а круг B собирает пользователей календаря.', 'The dots are the twelve users of the company; circle A gathers the mail users and circle B the calendar users.');
  const parsed = parseSetExpr(expr, sets);
  if (!parsed.ok) {
    // One frame: the dots stay on screen and the caption names the place of the error, instead of
    // the red «Остановилось» plate that replaced the drawing (persona rerun, 01.01.2027).
    const rest = expr.replace(/\s+/g, '').slice(parsed.at);
    const at = rest
      ? fmt(bi('Модель не прочитала выражение «{e}», начиная с «{r}». ', 'The model could not read the expression “{e}” from “{r}” on. '), { e: expr, r: rest })
      : fmt(bi('Модель не прочитала выражение «{e}». ', 'The model could not read the expression “{e}”. '), { e: expr });
    const caption = { ru: at.ru + ERR[parsed.why].ru, en: at.en + ERR[parsed.why].en };
    return [{ id: 'error', caption, focus: 'expr', state: { ...base, error: caption } }];
  }
  const whole = parsed.e;
  const shownOf = (e: SetExpr) => ({ label: showSetExpr(e), regions: regionsOf(e, sets) });
  const total = membersOf(whole, masks, sets);
  const list = (ms: number[]) => (ms.length ? ms.join(', ') : t(bi('ни одной', 'none')));
  // The first frame already shows the answer, shaded, with one sentence about it (UX report 31.12.2026, #10).
  const frames: Frame<VS>[] = [
    {
      id: 'start',
      caption: fmt(bi('{who} Закрашено {kind} {x}: {m}. В него попали точки {list}.', '{who} Shaded is {kind} {x}: {m}. It holds the dots {list}.'), { who: t(who), kind: t(kindOf(whole)), x: showSetExpr(whole), m: t(meaning(whole)), list: list(total) }),
      focus: 'shade',
      state: { ...base, shown: shownOf(whole) },
    },
  ];
  // The steps: a single operation shows its parts first, a longer expression its operations from the inside out.
  let steps = setSteps(whole);
  if (steps.length <= 1) steps = whole.k === 'bin' ? [whole.a, whole.b, whole] : whole.k === 'not' ? [whole.a, whole] : [whole];
  steps.forEach((e, i) => {
    const members = membersOf(e, masks, sets);
    const last = i === steps.length - 1;
    const what = e.k === 'set'
      ? fmt(bi('Модель закрасила круг {x}: в нём точек {n} ({list}).', 'The model has shaded the circle {x}: it holds {n} dots ({list}).'), { x: e.name, n: members.length, list: list(members) })
      : opCaption(e, members);
    frames.push({
      id: last ? 'count' : `op-${i}`,
      caption: last && steps.length > 1
        ? fmt(bi('{what} Это и есть ответ: множество {x} содержит {n} из двенадцати пользователей.', '{what} This is the answer: the set {x} holds {n} of the twelve users.'), { what: t(what), x: showSetExpr(whole), n: total.length })
        : what,
      focus: last ? 'count' : 'shade',
      state: { ...base, shown: shownOf(e) },
    });
  });
  return frames;
}

// ── drawing ──

let uid = 0;

interface Geo {
  k: number;
  o: Pt;
  centre: Record<'A' | 'B' | 'C', Pt>;
  r: number;
  u: [number, number, number, number];
  anchor: Record<number, Pt>;
  panel: Pt;
}

function geo(sets: 2 | 3, narrow: boolean): Geo {
  const k = narrow ? 0.72 : 1;
  const o: Pt = narrow ? [4, 8] : [16, 14];
  const P = (x: number, y: number): Pt => [o[0] + k * x, o[1] + k * y];
  if (sets === 3)
    return {
      k, o, r: 100 * k,
      centre: { A: P(190, 140), B: P(320, 140), C: P(255, 245) },
      u: [o[0], o[1], 500 * k, 380 * k],
      anchor: { 1: P(140, 110), 2: P(370, 110), 3: P(255, 95), 4: P(255, 300), 5: P(190, 215), 6: P(320, 215), 7: P(255, 178), 0: P(55, 330) },
      panel: narrow ? [12, 300] : [540, 30],
    };
  return {
    k, o, r: 110 * k,
    centre: { A: P(195, 180), B: P(320, 180), C: P(-999, -999) },
    u: [o[0], o[1], 500 * k, 380 * k],
    anchor: { 0: P(55, 330), 1: P(140, 180), 2: P(375, 180), 3: P(258, 180) },
    panel: narrow ? [12, 300] : [540, 30],
  };
}

const SPOTS: Pt[] = [[0, 0], [26, 0], [-26, 0], [0, 26], [0, -26], [26, 26]];

const MOVE_EVENT = 'm3-venn-move';

/** The `moves` parameter with dot `i` put into region `m`. */
function withMove(p: Params, i: number, m: Mask): string {
  const kept = String(p.moves ?? '').split(',').filter((x) => x && !x.startsWith(`${i}:`));
  return [...kept, `${i}:${m}`].join(',');
}

/** The region of a point of the drawing: a bit for every circle that contains it. */
/**
 * Runs a change and scrolls the page back by as much as the control moved: a new caption, the delta
 * line or an opened prediction changes the height of the step bar above the drawing, the buttons
 * below jumped, and the next tap on a phone missed (persona rerun, 01.01.2027). The control is found
 * again by its text, because the change renders the panel anew.
 */
function keepInPlace(btn: HTMLElement, run: () => void): void {
  const host = btn.closest('.lsec') ?? document.body;
  const label = btn.textContent;
  const before = btn.getBoundingClientRect().top;
  run();
  const settle = () => {
    const again = [...host.querySelectorAll<HTMLElement>('.m3-ctl .btn')].find((b) => b.textContent === label);
    const moved = again ? again.getBoundingClientRect().top - before : 0;
    if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' as ScrollBehavior });
  };
  // Once after the new panel is drawn and once more after the caption and the delta line settle.
  requestAnimationFrame(settle);
  setTimeout(settle, 200);
}

export function regionAt(x: number, y: number, centre: Geo['centre'], r: number, sets: 2 | 3): Mask {
  return (['A', 'B', 'C'] as const).slice(0, sets).reduce((m, nm, i) => (Math.hypot(x - centre[nm][0], y - centre[nm][1]) < r ? m | (1 << i) : m), 0);
}

/**
 * A dot follows a finger or the mouse and, dropped in another region, moves there. Pointer
 * events with `touch-action: none` (m03.css) keep the page from scrolling and selecting text
 * under the finger (UX report 31.12.2026, #15); a press without a drag still opens the card.
 */
function draggable(dot: SVGGElement, i: number, m0: Mask, G: Geo, sets: 2 | 3): void {
  let start: { x: number; y: number; id: number } | null = null;
  let moved = false;
  const toSvg = (e: PointerEvent): [number, number] | null => {
    const svg = dot.ownerSVGElement;
    const ctm = svg?.getScreenCTM?.();
    if (!svg || !ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return [pt.x, pt.y];
  };
  let origin: [number, number] | null = null;
  dot.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    origin = toSvg(e);
    moved = false;
    dot.setPointerCapture?.(e.pointerId);
  });
  dot.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
    moved = true;
    e.preventDefault();
    const at = toSvg(e);
    if (at && origin) dot.setAttribute('transform', `translate(${at[0] - origin[0]} ${at[1] - origin[1]})`);
    dot.classList.add('m3-dragging');
  });
  const end = (e: PointerEvent, drop: boolean) => {
    if (!start || e.pointerId !== start.id) return;
    start = null;
    dot.classList.remove('m3-dragging');
    if (!moved) return;
    const at = toSvg(e);
    dot.removeAttribute('transform');
    if (!drop || !at) return;
    const m = regionAt(at[0], at[1], G.centre, G.r, sets) | (sets === 2 ? m0 & 4 : 0);
    if (m !== m0) dot.dispatchEvent(new CustomEvent(MOVE_EVENT, { bubbles: true, detail: { i, m } }));
  };
  // Chrome ignores `touch-action` on SVG shapes and cancels the pointer to scroll the page, so a
  // touch that starts on a dot is kept from scrolling here; a tap still opens the card, below.
  dot.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  dot.addEventListener('pointerup', (e) => {
    const tap = !moved && e.pointerType === 'touch' && start?.id === e.pointerId;
    end(e, true);
    if (tap) dot.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  dot.addEventListener('pointercancel', (e) => end(e, false));
  // A drag is not a press: the card opens only on a press without movement.
  dot.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); moved = false; } });
}

export const vennScene: Scene<VS> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m03.venn',
  title: bi('Диаграмма Венна, которая считает', 'A Venn diagram that counts'),
  summary: bi(
    'Круги внутри рамки U изображают множества пользователей сервисов компании, а точки с номерами изображают самих пользователей. Закрашенная область показывает результат текущего шага, а залитая точка показывает пользователя, который в этот результат попал.',
    'The circles inside the frame U show the sets of users of the company’s services, and the numbered dots show the users themselves. A shaded region is the result of the current step, and a filled dot is a user who is in that result.',
  ),
  legend: [
    { cls: 'sw-m3-shade', text: bi('области, которые входят в результат текущего шага', 'regions that belong to the result of the current step') },
    { cls: 'sw-m3-dot', text: bi('пользователь, который попал в результат', 'a user who is in the result') },
  ],
  knobs: [
    {
      id: 'sets',
      label: bi('Сколько сервисов сравниваем', 'How many services we compare'),
      kind: 'choice',
      default: '2',
      options: [
        { id: '2', label: bi('Два: почта и календарь', 'Two: mail and calendar') },
        { id: '3', label: bi('Три: почта, календарь и диск', 'Three: mail, calendar and drive') },
      ],
    },
    { id: 'expr', label: bi('Выражение', 'Expression'), kind: 'choice', default: 'A ∪ B', hidden: true },
    { id: 'presets', label: bi('Готовые выражения', 'Ready expressions'), kind: 'choice', default: 'all', hidden: true },
    { id: 'moves', label: bi('Перенесённые точки', 'Moved dots'), kind: 'choice', default: '', hidden: true },
  ],
  asks: [
    {
      id: 'demorgan',
      prompt: bi('Сравните выражение A′ ∩ B′ с выражением (A ∪ B)′, которое есть среди готовых. Какие точки закрасит A′ ∩ B′?', 'Compare the expression A′ ∩ B′ with the expression (A ∪ B)′, which is among the ready ones. Which dots will A′ ∩ B′ fill?'),
      options: [
        { id: 'same', text: bi('Те же самые точки, что и (A ∪ B)′', 'Exactly the same dots as (A ∪ B)′') },
        { id: 'more', text: bi('Больше точек, чем (A ∪ B)′', 'More dots than (A ∪ B)′') },
        { id: 'fewer', text: bi('Меньше точек, чем (A ∪ B)′', 'Fewer dots than (A ∪ B)′') },
      ],
      trigger: (c, p) => p.presets !== 'basic' && c.kind === 'param' && c.id === 'expr' && String(c.value).replace(/\s+/g, '').replace(/'/g, '′') === 'A′∩B′',
      resolve: (_f, p) => {
        const sets = (Number(p.sets) === 3 ? 3 : 2) as 2 | 3;
        const masks = readMoves(p);
        const a = parseSetExpr('A′ ∩ B′', sets), b = parseSetExpr('(A ∪ B)′', sets);
        if (!a.ok || !b.ok) return 'same';
        const x = membersOf(a.e, masks, sets).join(','), y = membersOf(b.e, masks, sets);
        return x === y.join(',') ? 'same' : x.split(',').length > y.length ? 'more' : 'fewer';
      },
      why: bi(
        'Точка не лежит ни в A, ни в B тогда и только тогда, когда она лежит вне A и вне B. Поэтому дополнение объединения совпадает с пересечением дополнений на любых данных: это закон де Моргана, тот же, что для отрицания «или» в логике высказываний.',
        'A dot lies in neither A nor B exactly when it lies outside A and outside B. So the complement of a union equals the intersection of the complements on any data: this is De Morgan’s law, the same as for the negation of “or” in propositional logic.',
      ),
    },
    {
      id: 'move',
      prompt: bi('Вы переносите точку в другую область. Останутся ли выражения (A ∪ B)′ и A′ ∩ B′ равными на новых данных?', 'You move a dot to another region. Will the expressions (A ∪ B)′ and A′ ∩ B′ stay equal on the new data?'),
      options: [
        { id: 'yes', text: bi('Да, они равны при любом расположении точек', 'Yes, they are equal however the dots lie') },
        { id: 'depends', text: bi('Зависит от того, куда перенести точку', 'It depends on where the dot goes') },
        { id: 'no', text: bi('Нет, после переноса они разойдутся', 'No, after the move they will differ') },
      ],
      trigger: (c, p) => p.presets !== 'basic' && c.kind === 'param' && c.id === 'moves',
      resolve: () => 'yes',
      why: bi(
        'Равенство двух выражений над множествами проверяется по областям, а не по точкам: (A ∪ B)′ и A′ ∩ B′ закрашивают одну и ту же область, поэтому любая точка либо попадает в оба множества, либо ни в одно.',
        'The equality of two set expressions is a matter of regions, not dots: (A ∪ B)′ and A′ ∩ B′ shade the same region, so any dot falls either into both sets or into neither.',
      ),
    },
  ],
  cards: {
    u: { title: bi('Рамка U', 'The frame U'), what: bi('Рамка изображает всех пользователей компании, о которых идёт речь. Дополнение множества считается внутри этой рамки: A′ — это пользователи компании, у которых нет почты.', 'The frame stands for all the users of the company under discussion. The complement of a set is taken inside this frame: A′ is the users of the company who have no mail.'), who: bi('Рамку задаёт задача: здесь это все двенадцать пользователей компании.', 'The problem sets the frame: here it is all twelve users of the company.') },
    a: { title: bi('Круг A', 'Circle A'), what: bi('Круг A изображает множество пользователей почты. Точка внутри круга означает, что человек есть в списке почтового сервиса.', 'The set of mail users. A dot inside the circle means the person is on the mail service’s list.'), who: bi('Состав множества берётся из выгрузки пользователей почты; точки можно переносить под схемой.', 'The members come from the export of mail users; the dots can be moved under the diagram.') },
    b: { title: bi('Круг B', 'Circle B'), what: bi('Круг B изображает множество пользователей календаря.', 'The set of calendar users.'), who: bi('Состав множества берётся из выгрузки пользователей календаря.', 'The members come from the calendar export.') },
    c: { title: bi('Круг C', 'Circle C'), what: bi('Круг C изображает множество пользователей диска и появляется, когда переключатель «Сколько сервисов сравниваем» стоит на трёх.', 'The set of drive users. It appears when “How many services we compare” is set to three.'), who: bi('Состав множества берётся из выгрузки пользователей диска.', 'The members come from the drive export.') },
    shade: { title: bi('Закрашенные области', 'Shaded regions'), what: bi('Закрашены области, которые входят в результат текущего шага. Модель вычисляет выражение изнутри наружу, как арифметику со скобками, и на каждом шаге закрашивает результат одной операции.', 'The regions that belong to the result of the current step. The model computes the expression from the inside out, like arithmetic with brackets, and at each step shades the result of one operation.'), who: bi('Области выбирает модель по выражению, которое вы набрали под схемой.', 'The model picks the regions from the expression you typed under the diagram.') },
    count: { title: bi('Счётчик', 'The counter'), what: bi('Счётчик показывает, сколько точек попало в результат, и их номера; это число равно числу элементов множества, которое задаёт выражение.', 'The number of dots in the result and their numbers. It is the number of elements of the set the expression defines.'), who: bi('Счётчик пересчитывает модель на каждом шаге.', 'The model recounts it at every step.') },
    expr: { title: bi('Выражение', 'The expression'), what: bi('Выражение записывает множество через A, B, C и операции ∪, ∩, \\ и ′, а скобки задают порядок операций.', 'A set written with A, B, C and the operations ∪, ∩, \\ and ′. Brackets set the order of operations.'), who: bi('Выражение выбирается кнопками готовых выражений под схемой, а если под схемой есть поле «Выражение», его можно и набрать.', 'The expression is picked with the ready-expression buttons under the diagram, and where there is an Expression field under the diagram it can also be typed.') },
    ...Object.fromEntries(
      VENN_START.map((_, i) => [
        `p${i + 1}`,
        { title: fmt(bi('Пользователь {n}', 'User {n}'), { n: i + 1 }), what: bi('Точка изображает одного пользователя из рамки U. Её положение показывает, какими сервисами человек пользуется: каждый круг, в котором лежит точка, означает сервис, который у человека есть.', 'One element of the frame U. Its position shows which services the person uses: a circle that contains the dot is a service the person has.'), who: bi('Точку можно перетащить в другую область пальцем или мышью, а можно перенести кнопкой «Перенести точку» под схемой: так вы меняете данные и проверяете законы на своих примерах.', 'You can drag the dot to another region with a finger or the mouse, or move it with the Move the dot button under the diagram: this changes the data and lets you test the laws on your own examples.') },
      ]),
    ),
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 860, h: 410 }),
  run: (p) => vennRun(p),
  draw(g, f, v) {
    const st = f.state;
    const G = geo(st.sets, v.narrow);
    const id = `m3v${++uid}`;
    const names = (['A', 'B', 'C'] as const).slice(0, st.sets);
    const defs = s('defs');
    for (const nm of names) {
      const [cx, cy] = G.centre[nm];
      defs.append(s('clipPath', { id: `${id}-in${nm}` }, circle(cx, cy, G.r)));
      const m = s('mask', { id: `${id}-out${nm}` });
      m.append(s('rect', { x: G.u[0], y: G.u[1], width: G.u[2], height: G.u[3], fill: 'white' }), s('circle', { cx, cy, r: G.r, fill: 'black' }));
      defs.append(m);
    }
    g.append(defs);
    g.append(el('u', vennScene, '', rect(G.u[0], G.u[1], G.u[2], G.u[3], 'm3-universe', 8)));
    // shading of the current result
    if (st.shown) {
      const shade = el('shade', vennScene, f.focus === 'shade' ? 'dx-focus' : '');
      for (const reg of st.shown.regions) {
        let node: SVGElement = s('rect', { x: G.u[0], y: G.u[1], width: G.u[2], height: G.u[3], class: 'm3-shade' });
        names.forEach((nm, i) => {
          const wrap = (reg & (1 << i)) ? s('g', { 'clip-path': `url(#${id}-in${nm})` }) : s('g', { mask: `url(#${id}-out${nm})` });
          wrap.append(node);
          node = wrap;
        });
        shade.append(node);
      }
      g.append(shade);
    }
    // The letter of the frame goes over the shading, so a shaded complement does not hide it.
    g.append(el('u', vennScene, '', text(G.u[0] + 10, G.u[1] + 18, 'U', 'dx-big dx-halo')));
    for (const nm of names) {
      const [cx, cy] = G.centre[nm];
      const lab: Pt = nm === 'A' ? [cx - G.r * 0.75, cy - G.r * 0.78] : nm === 'B' ? [cx + G.r * 0.7, cy - G.r * 0.78] : [cx + G.r * 0.78, cy + G.r * 0.72];
      g.append(el(nm.toLowerCase(), vennScene, '', circle(cx, cy, G.r, `m3-set m3-set-${nm.toLowerCase()}`), text(lab[0], lab[1], `${nm}: ${t(SERVICES[nm])}`, 'dx-small dx-halo', 0, nm === 'A' ? 'end' : 'start')));
    }
    // the dots
    const used = new Map<number, number>();
    const result = st.shown ? new Set(st.shown.regions) : null;
    st.masks.forEach((m0, i) => {
      const m = effective(m0, st.sets);
      const k = used.get(m) ?? 0;
      used.set(m, k + 1);
      const [ax, ay] = G.anchor[m];
      const [dx, dy] = SPOTS[k % SPOTS.length];
      const x = ax + dx * (v.narrow ? 0.8 : 1), y = ay + dy * (v.narrow ? 0.8 : 1);
      const lit = !!result?.has(m);
      const dot = el(`p${i + 1}`, vennScene, 'm3-drag', circle(x, y, v.narrow ? 9 : 11, lit ? 'm3-dot-in' : 'm3-dot'), text(x, y + 4, String(i + 1), 'dx-small', 0, 'middle'));
      draggable(dot, i, m0, G, st.sets);
      g.append(dot);
    });
    // the panel: expression, steps and counter
    const [px, py] = G.panel;
    const panel = el('count', vennScene, f.focus === 'count' ? 'dx-focus' : '');
    panel.append(rect(px, py, v.narrow ? 356 : 300, v.narrow ? 150 : 340, 'box', 6));
    panel.append(text(px + 10, py + 20, t(bi('Выражение', 'Expression')), 'dx-small dx-muted'));
    panel.append(text(px + 10, py + 40, st.expr, 'dx-big dx-mono'));
    if (st.error) panel.append(text(px + 10, py + 64, t(bi('Выражение не прочитано: подробности в подписи шага.', 'The expression could not be read: see the step caption.')), 'dx-small dx-errt', v.narrow ? 52 : 42));
    else if (st.shown) {
      const parsed = parseSetExpr(st.shown.label, st.sets);
      const members = parsed.ok ? membersOf(parsed.e, st.masks, st.sets) : [];
      panel.append(text(px + 10, py + 66, t(bi('Сейчас закрашено', 'Shaded now')), 'dx-small dx-muted'));
      panel.append(text(px + 10, py + 86, st.shown.label, 'dx-mono'));
      panel.append(text(px + 10, py + 110, t(fmt(bi('точек внутри: {n}', 'dots inside: {n}'), { n: members.length })), 'dx-big'));
      panel.append(text(px + 10, py + 130, members.length ? `{${members.join(', ')}}` : '∅', 'dx-mono dx-small', v.narrow ? 50 : 40));
    }
    g.append(panel);
  },
  below(_f, p, api) {
    const sets = (Number(p.sets) === 3 ? 3 : 2) as 2 | 3;
    const free = p.presets !== 'basic';
    const input = h('input', { type: 'text', value: String(p.expr ?? ''), 'aria-label': t(bi('Выражение над множествами', 'Expression over the sets')) }) as HTMLInputElement;
    const go = () => api.change({ kind: 'param', id: 'expr', value: input.value.trim() });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const who = h('select', { 'aria-label': t(bi('Какую точку перенести', 'Which dot to move')) }, ...VENN_START.map((_, i) => h('option', { value: String(i) }, t(fmt(bi('точку {n}', 'dot {n}'), { n: i + 1 }))))) as HTMLSelectElement;
    const where = h('select', { 'aria-label': t(bi('В какую область', 'To which region')) }, ...Array.from({ length: sets === 3 ? 8 : 4 }, (_, m) => h('option', { value: String(m) }, t(regionName(m, sets))))) as HTMLSelectElement;
    const move = () => api.change({ kind: 'param', id: 'moves', value: withMove(p, Number(who.value), Number(where.value)) });
    const root = h(
      'div.dx-below',
      {},
      h('div.m3-ctl', {}, t(bi('Готовые выражения:', 'Ready expressions:')), ...presetList(p).map(([x, words]) =>
        h('button.btn', { type: 'button', 'aria-pressed': String(String(p.expr) === x), onclick: (e: Event) => keepInPlace(e.currentTarget as HTMLElement, () => api.change({ kind: 'param', id: 'expr', value: x })) }, x, words ? h('span.m3-words', {}, ` · ${t(words)}`) : null))),
      free ? h('div.m3-ctl', {}, h('label', {}, t(bi('Выражение', 'Expression')), ' ', input), h('button.btn.primary', { type: 'button', onclick: go }, t(bi('Вычислить', 'Compute')))) : null,
      free ? h('p.m3-note', {}, t(bi('Знаки можно набирать и с обычной клавиатуры: | вместо ∪, & вместо ∩, - вместо \\ и апостроф вместо штриха.', 'You can type the signs on an ordinary keyboard too: | for ∪, & for ∩, - for \\ and an apostrophe for the prime.'))) : null,
      h('div.m3-ctl', {}, t(bi('Перенести', 'Move')), ' ', who, ' ', where, h('button.btn', { type: 'button', onclick: move }, t(bi('Перенести точку', 'Move the dot')))),
    );
    // A dot dragged on the drawing reports its new region with an event that bubbles up to the
    // model's frame; the frame keeps the current parameters and controls for it (UX report, #15).
    queueMicrotask(() => {
      const wrap = root.parentElement as (HTMLElement & { m3api?: SceneApi; m3p?: Params }) | null;
      if (!wrap) return;
      wrap.m3api = api;
      wrap.m3p = p;
      if (wrap.dataset.m3drag) return;
      wrap.dataset.m3drag = '1';
      wrap.addEventListener(MOVE_EVENT, (e) => {
        const { i, m } = (e as CustomEvent<{ i: number; m: Mask }>).detail;
        if (wrap.m3api && wrap.m3p) wrap.m3api.change({ kind: 'param', id: 'moves', value: withMove(wrap.m3p, i, m) });
      });
    });
    return root;
  },
  delta(prev, next, c, p0, p1) {
    const count = (fr: Frame<VS>[]) => {
      const last = fr[fr.length - 1].state;
      if (!last.shown) return null;
      const e = parseSetExpr(last.shown.label, last.sets);
      return e.ok ? membersOf(e.e, last.masks, last.sets).length : null;
    };
    if (c.kind === 'param' && c.id === 'expr') {
      const a = count(prev), b = count(next);
      // The same expression, or the same one typed with keyboard signs, changes nothing: no line about it.
      const same = (x: Params, y: Params) => {
        const ex = parseSetExpr(String(x.expr ?? ''), Number(x.sets) === 3 ? 3 : 2), ey = parseSetExpr(String(y.expr ?? ''), Number(y.sets) === 3 ? 3 : 2);
        return ex.ok && ey.ok ? showSetExpr(ex.e) === showSetExpr(ey.e) : String(x.expr) === String(y.expr);
      };
      if (same(p0, p1)) return null;
      if (b === null) return bi('Модель не прочитала новое выражение, поэтому точки остались на месте без закраски, а подпись шага показывает, где в выражении ошибка.', 'The model could not read the new expression, so the dots stay unshaded and the step caption shows where the expression goes wrong.');
      return fmt(bi('Выражение сменилось с {x} на {y}. Теперь в результате точек: {b}{was}.', 'The expression changed from {x} to {y}. The result now has {b} dots{was}.'), { x: String(p0.expr), y: String(p1.expr), b, was: a === null ? '' : t(fmt(bi(', а было {a}', ' where it had {a}'), { a })) });
    }
    if (c.kind === 'param' && c.id === 'moves') return Number(p1.sets) === 3
      ? bi('Точка перешла в другую область, поэтому изменился состав множеств A, B и C. Модель вычислила то же выражение заново на новых данных.', 'The dot moved to another region, so the members of A, B and C changed. The model computed the same expression again on the new data.')
      : bi('Точка перешла в другую область, поэтому изменился состав множеств A и B. Модель вычислила то же выражение заново на новых данных.', 'The dot moved to another region, so the members of A and B changed. The model computed the same expression again on the new data.');
    if (c.kind === 'param' && c.id === 'sets') return Number(p1.sets) === 2 ? bi('Круг C убран: точки, которые лежали только в C, оказались вне кругов, а выражения с буквой C модель больше не принимает.', 'Circle C is gone: the dots that lay only in C are now outside the circles, and the model no longer accepts expressions with C.') : bi('Появился круг C, и часть точек оказалась внутри него.', 'Circle C has appeared, and some dots are now inside it.');
    return null;
  },
  doneFor: (_f, p) => ({
    ok: true,
    text: p.presets === 'basic'
      ? bi('Нажмите другие готовые выражения и сравните, какие точки попадают в ответ. Точку можно перетащить в другую область, и модель пересчитает выражение.', 'Press the other ready expressions and compare which dots get into the answer. A dot can be dragged to another region, and the model recomputes the expression.')
      : bi('Нажмите (A ∪ B)′, затем A′ ∩ B′ и сравните закрашенные области. Потом перетащите любую точку и повторите сравнение.', 'Press (A ∪ B)′, then A′ ∩ B′ and compare the shaded regions. Then drag any dot and compare again.'),
  }),
  compactPhone: true,
};
