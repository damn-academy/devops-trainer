// csmath.m04.dominoes — «Цепочка домино» (lesson 4.1). Thirty dominoes stand
// in a row. The toggle «база проверена» lets the hand push the first one;
// the toggle «шаг доказан для всех k» makes every domino tall enough to reach
// knock over the next. The break «шаг не работает при k = 17» moves the 18th
// domino away: the chain stops on the 17th. Each failure is tied to the part
// of the proof that is missing.

import { s as svg } from '../../../core/dom';
import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import './m04.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { fallen } from './logic';

export const N_DOMINOES = 30;
export const GAP = 17;

export interface DominoState {
  base: boolean;
  step: boolean;
  gap: boolean;
  /** Dominoes lying down in this frame. */
  down: number;
  /** Dominoes lying down before this frame: those from `from` to `down` fall in it. */
  from: number;
  /** Dominoes that fall by the end of the run. */
  total: number;
}

/**
 * The run is short (UX report 31.12.2026, #12): the first frame already shows the push, and one
 * more frame shows the whole fall, which the drawing plays as a wave of about two seconds
 * instead of jerky frames of five dominoes each that took half a minute.
 */
export function dominoRun(p: Params, broken: Set<string>): Frame<DominoState>[] {
  const base = Boolean(p.base), step = Boolean(p.step), gap = broken.has('gap');
  const total = fallen(N_DOMINOES, base, step, gap ? GAP : null);
  const s = (from: number, down: number): DominoState => ({ base, step, gap, down, from, total });
  if (!base)
    return [
      {
        id: 'push',
        caption: step
          ? bi('Рука не толкает первую костяшку, потому что база не проверена, и ни одна костяшка не упала. Все костяшки высокие, и каждая уронила бы следующую, но цепочке не с чего начаться: без базы шаг доказывает только «если P(k), то P(k + 1)», а ни одно P(k) не установлено.', 'The hand does not push the first domino, because the base is not checked, and no domino has fallen. All dominoes are tall, and each would knock over the next, but the chain has nowhere to start: without the base the step only proves “if P(k), then P(k + 1)”, and no P(k) is established.')
          : bi('Рука не толкает первую костяшку, и костяшки слишком низкие, чтобы достать до соседних. Нет ни базы, ни шага, поэтому не упала ни одна костяшка.', 'The hand does not push the first domino, and the dominoes are too short to reach their neighbours. There is neither a base nor a step, so no domino has fallen.'),
        focus: 'hand',
        state: s(0, 0),
      },
    ];
  const frames: Frame<DominoState>[] = [
    {
      id: 'push',
      caption: step
        ? bi('База проверена, и рука толкнула первую костяшку: P(1) верно.', 'The base is checked, and the hand has pushed the first domino: P(1) holds.')
        : bi('База проверена, и рука толкнула первую костяшку: P(1) верно. Но костяшки низкие, и первая не достаёт до второй.', 'The base is checked, and the hand has pushed the first domino: P(1) holds. But the dominoes are short, and the first does not reach the second.'),
      focus: 'hand',
      state: s(0, 1),
    },
  ];
  if (!step) {
    frames.push({
      id: 'end',
      caption: bi('Первая костяшка лежит, а вторая стоит: падение дальше не передалось. База без шага доказывает только P(1) и ничего не говорит о P(2).', 'The first domino lies down and the second stands: the fall did not go on. A base without a step proves P(1) alone and says nothing about P(2).'),
      focus: 'spacing',
      state: s(1, 1),
    });
    return frames;
  }
  frames.push(
    gap
      ? {
          id: 'end',
          caption: fmt(bi('Упали первые {g} костяшек, а 18-я костяшка стоит: её отодвинули, и между 17-й и 18-й появился зазор. Шаг доказан для всех k, кроме k = {g}, и из P(17) не следует P(18). Одного сломанного шага хватает, чтобы цепочка остановилась, поэтому шаг индукции нужно доказывать для произвольного k.', 'The first {g} dominoes fell, and the 18th stands: it was moved away, and there is now a gap between the 17th and the 18th. The step is proved for every k except k = {g}, and P(17) does not imply P(18). One broken step is enough to stop the chain, which is why the inductive step has to be proved for an arbitrary k.'), { g: String(GAP) }),
          focus: 'gap',
          state: s(1, total),
        }
      : {
          id: 'end',
          caption: fmt(bi('Упали все {n} костяшек: каждая упавшая костяшка уронила следующую, потому что между ними работает шаг, из P(k) следует P(k + 1). В доказательстве ряд бесконечен, и так же падает каждая костяшка: P(n) верно для всех n ≥ 1.', 'All {n} dominoes are down: each falling domino knocked over the next, because the step works between them, P(k) implies P(k + 1). In a proof the row is infinite, and every domino falls in the same way: P(n) holds for all n ≥ 1.'), { n: String(N_DOMINOES) }),
          focus: 'row',
          state: s(1, total),
        },
  );
  return frames;
}

/** Milliseconds between two neighbours falling in the wave. */
export const WAVE_MS = 70;
/** The signature of the last frame drawn: a new frame plays its fall, a redraw of the same one does not. */
let lastDrawn = '';

export const dominoesScene: Scene<DominoState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m04.dominoes',
  title: bi('Цепочка домино', 'A chain of dominoes'),
  summary: bi(
    'В модели тридцать костяшек стоят в ряд, и костяшка номер n падает тогда, когда верно утверждение P(n). Рука у первой костяшки изображает базу индукции, а высота костяшек изображает шаг: если каждая костяшка достаёт до следующей, падение каждой роняет следующую.',
    'A row of thirty dominoes. Domino number n falls when the statement P(n) holds. The hand by the first domino is the base case, and the height of the dominoes is the inductive step: when each domino reaches the next, each falling one knocks over the next.',
  ),
  legend: [
    { cls: 'sw-idle', text: bi('стоящая костяшка: P(n) пока не доказано', 'a standing domino: P(n) is not proved yet') },
    { cls: 'sw-ok', text: bi('упавшая костяшка: P(n) доказано', 'a fallen domino: P(n) is proved') },
    { cls: 'sw-err', text: bi('зазор: здесь шаг не работает', 'a gap: the step fails here') },
  ],
  knobs: [
    { id: 'base', label: bi('База проверена (рука толкает первую костяшку)', 'Base checked (the hand pushes the first)'), kind: 'toggle', default: true },
    { id: 'step', label: bi('Шаг доказан для всех k (каждая костяшка достаёт до следующей)', 'Step proved for every k (each domino reaches the next)'), kind: 'toggle', default: true },
  ],
  breaks: [{ id: 'gap', label: bi('Шаг не работает при k = 17: 18-я костяшка отодвинута', 'The step fails at k = 17: the 18th domino is moved away') }],
  breakTitle: bi('Сломайте доказательство', 'Break the proof'),
  asks: [
    {
      id: 'gap',
      prompt: bi('База проверена, шаг доказан, но 18-ю костяшку отодвинули. Сколько костяшек упадёт?', 'The base is checked and the step is proved, but the 18th domino has been moved away. How many dominoes fall?'),
      options: [
        { id: '17', text: bi('17', '17') },
        { id: '18', text: bi('18', '18') },
        { id: '30', text: bi('Все 30', 'All 30') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'gap' && c.on && Boolean(p.base) && Boolean(p.step),
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Падение доходит до 17-й костяшки, а до отодвинутой 18-й костяшки 17-я не достаёт: из P(17) не следует P(18). Костяшки после зазора тоже стоят, хотя между ними шаг работает, потому что до них падение не дошло.', 'The fall reaches the 17th domino, and it does not reach the 18th, which was moved away: P(17) does not imply P(18). The dominoes after the gap stand too, although the step works between them, because the fall never reached them.'),
    },
    {
      id: 'no-base',
      prompt: bi('Вы убираете базу, а шаг оставляете включённым. Сколько костяшек упадёт теперь?', 'You take the base away and leave the step on. How many dominoes fall now?'),
      options: [
        { id: '0', text: bi('Ни одной', 'None') },
        { id: '1', text: bi('Одна', 'One') },
        { id: '30', text: bi('Все 30', 'All 30') },
      ],
      trigger: (c, p) => (c.kind === 'param' && c.id === 'base' && c.value === false && Boolean(p.step)) || (c.kind === 'param' && c.id === 'step' && c.value === true && !p.base),
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Шаг говорит только, что если упала k-я костяшка, то упадёт и (k + 1)-я. Пока не упала ни одна костяшка, шагу нечего передавать дальше.', 'The step only says “if the k-th has fallen, the (k + 1)-th falls too”. While none has fallen, it has nothing to pass on.'),
    },
  ],
  cards: {
    row: { title: bi('Ряд костяшек', 'The row of dominoes'), what: bi('Костяшка номер n изображает утверждение P(n). Если костяшка упала, P(n) доказано. Ряд в модели короткий, а в доказательстве он бесконечен.', 'Domino number n is the statement P(n). Fallen means P(n) is proved. The row in the model is short, but in a proof it is infinite.'), who: bi('Вы задаёте, проверена ли база и доказан ли шаг.', 'You set whether the base is checked and whether the step is proved.'), whoLabel: bi('Что управляет', 'What controls it') },
    hand: { title: bi('Рука: база индукции', 'The hand: the base case'), what: bi('Рука толкает первую костяшку. В доказательстве это проверка P(1) прямым вычислением.', 'The hand pushes the first domino. In a proof this is checking P(1) by direct computation.'), who: bi('Ручка «База проверена».', 'The knob Base checked.'), whoLabel: bi('Что управляет', 'What controls it') },
    spacing: { title: bi('Высота костяшек: шаг индукции', 'The height of the dominoes: the inductive step'), what: bi('Если каждая костяшка достаёт до следующей, падение k-й роняет (k + 1)-ю. В доказательстве это вывод P(k + 1) из P(k) для произвольного k.', 'When each domino reaches the next, the k-th falling knocks over the (k + 1)-th. In a proof this is deriving P(k + 1) from P(k) for an arbitrary k.'), who: bi('Ручка «Шаг доказан для всех k».', 'The knob Step proved for every k.'), whoLabel: bi('Что управляет', 'What controls it') },
    gap: { title: bi('Зазор', 'The gap'), what: bi('Между 17-й и 18-й костяшками расстояние больше, чем нужно. Так выглядит шаг, который верен для многих k, но не для всех.', 'The distance between the 17th and the 18th dominoes is larger than it should be. This is what a step looks like that holds for many k, but not for all.'), who: bi('Режим поломки «Шаг не работает при k = 17».', 'The break The step fails at k = 17.'), whoLabel: bi('Что управляет', 'What controls it') },
    count: { title: bi('Счётчик', 'The counter'), what: bi('Счётчик показывает, сколько костяшек упало к этому кадру.', 'How many dominoes are down by this frame.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  size: (n) => (n ? { w: 380, h: 330 } : { w: 860, h: 230 }),
  run: (p, broken) => dominoRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    const perRow = n ? 15 : 30;
    // On a phone the last domino of a row, fallen and shifted by the gap, still ends inside the 380 wide drawing.
    const dx = n ? 19 : 25, w = 8;
    const h = s.step ? 44 : 16;
    const x0 = n ? 40 : 64;
    const base0 = n ? 120 : 150;
    const pos = (i: number) => {
      const r = Math.floor(i / perRow), c = i % perRow;
      const shift = s.gap && i >= GAP && Math.floor(i / perRow) === Math.floor((GAP - 1) / perRow) ? 12 : 0;
      return { x: x0 + c * dx + shift, y: base0 + r * 120 };
    };
    // A domino falls by turning about its bottom right corner towards the next one. The final
    // position is set by its class, so reduced motion shows the result; the animation plays the
    // wave only when a new frame is drawn (UX report 31.12.2026, #12).
    const sig = `${s.base}|${s.step}|${s.gap}|${s.from}|${s.down}`;
    const play = sig !== lastDrawn;
    lastDrawn = sig;
    const row = el('row', dominoesScene, f.focus === 'row' ? 'dx-focus' : '');
    for (let i = 0; i < N_DOMINOES; i++) {
      const { x, y } = pos(i);
      const down = i < s.down;
      const piece = rect(x, y - h, w, h, down ? 'box box-ok m4-dom-down' : 'box box-proc', 2);
      if (down && play && i >= s.from) {
        piece.classList.add('m4-dom-fall');
        piece.setAttribute('style', `animation-delay:${(i - s.from) * WAVE_MS}ms`);
      }
      row.append(piece);
      if (!n || i % 2 === 0 || i === GAP - 1 || i === GAP) row.append(text(x + w / 2, y + 16, String(i + 1), 'dx-small dx-mono dx-muted', 0, 'middle'));
    }
    g.append(row);
    const label = s.step ? bi('каждая костяшка достаёт до следующей: из P(k) следует P(k + 1)', 'each domino reaches the next: P(k) implies P(k + 1)') : bi('костяшки низкие: шаг не доказан', 'the dominoes are short: the step is not proved');
    // On a phone the long label goes on two lines at its colon, so it is not cut at the right edge.
    const cls = s.step ? 'dx-small' : 'dx-small dx-errt';
    const [l1, l2] = n ? t(label).split(/(?<=:) /) : [t(label)];
    g.append(el('spacing', dominoesScene, f.focus === 'spacing' ? 'dx-focus' : '', text(x0, base0 - 68, l1, cls), ...(l2 ? [text(x0, base0 - 54, l2, cls)] : [])));
    const p0 = pos(0);
    g.append(el('hand', dominoesScene, f.focus === 'hand' ? 'dx-focus' : '', rect(p0.x - 30, p0.y - h / 2 - 8, 22, 16, s.base ? 'box box-ok' : 'box box-warn', 4), text(p0.x - 30, p0.y + 34, t(s.base ? bi('база', 'base') : bi('нет базы', 'no base')), s.base ? 'dx-small' : 'dx-small dx-errt', 0, 'start')));
    if (s.gap) {
      const a = pos(GAP - 1), b = pos(GAP);
      const gx = a.y === b.y ? (a.x + w + b.x) / 2 : b.x - 6;
      g.append(el('gap', dominoesScene, f.focus === 'gap' ? 'dx-focus' : '', line([gx, b.y - 50], [gx, b.y + 4], 'wire-err'), text(gx, b.y + 32, t(bi('зазор', 'gap')), 'dx-small dx-errt', 0, 'middle')));
    }
    // The counter keeps pace with the wave: each number covers the one before it at its domino's moment.
    const count = el('count', dominoesScene, '');
    const countLabel = (d: number) => t(fmt(bi('упало: {d} из {n}', 'down: {d} of {n}'), { d: String(d), n: String(N_DOMINOES) }));
    const counts = play && s.down > s.from ? Array.from({ length: s.down - s.from + 1 }, (_, k) => s.from + k) : [s.down];
    for (const d of counts) {
      const node = svg('g', counts.length > 1 && d > s.from ? { class: 'm4-count', style: `animation-delay:${(d - s.from - 1) * WAVE_MS + 250}ms` } : {});
      node.append(rect(x0 - 4, 12, 190, 30, 'm4-count-bg', 0), text(x0, 34, countLabel(d), 'dx-big'));
      count.append(node);
    }
    g.append(count);
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    const result = s.total === 0
      ? bi('Не упала ни одна костяшка.', 'No domino has fallen.')
      : s.total === N_DOMINOES
        ? bi('Падение прошло по всему ряду, и упали все 30 костяшек.', 'The fall went along the whole row, and all 30 dominoes are down.')
        : fmt(bi('Упало костяшек: {d} из 30.', 'Dominoes down: {d} of 30.'), { d: String(s.total) });
    const why = c.kind === 'break'
      ? (c.on ? bi('18-я костяшка отодвинута, и шаг от 17 к 18 больше не работает.', 'The 18th domino has been moved away, and the step from 17 to 18 no longer works.') : bi('Зазор убран, и шаг снова работает для каждого k.', 'The gap is gone, and the step works for every k again.'))
      : c.kind === 'param' && c.id === 'base'
        ? (c.value ? bi('База проверена, и рука толкнула первую костяшку.', 'The base is checked, and the hand has pushed the first domino.') : bi('База больше не проверена, и рука не толкает первую костяшку.', 'The base is no longer checked, and the hand does not push the first domino.'))
        : c.kind === 'param' && c.id === 'step'
          ? (c.value ? bi('Костяшки стали высокими, и каждая достаёт до следующей.', 'The dominoes are tall now, and each reaches the next.') : bi('Костяшки стали низкими, и падение одной не достаёт до следующей.', 'The dominoes are short now, and one falling does not reach the next.'))
          : null;
    return why ? fmt(bi('{why} {result}', '{why} {result}'), { why: t(why), result: t(result) }) : null;
  },
  // A knob or the break lands on the last frame, so the drawing shows its result at once and the delta line is true.
  jump: (_c, frames) => frames.length - 1,
  done: bi('Теперь включите поломку при k = 17, и цепочка остановится на 17-й костяшке, а потом выключите базу и посмотрите, что упадёт без неё. Доказательство по индукции требует обеих частей, и шаг должен работать для каждого k.', 'Now turn on the break at k = 17, and the chain stops on the 17th domino; then turn off the base and see what falls without it. A proof by induction needs both parts, and the step must work for every k.'),
};
