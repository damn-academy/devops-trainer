// csmath.m04.dominoes — «Цепочка домино» (lesson 4.1). Thirty dominoes stand
// in a row. The toggle «база проверена» lets the hand push the first one;
// the toggle «шаг доказан для всех k» makes every domino tall enough to reach
// knock over the next. The break «шаг не работает при k = 17» moves the 18th
// domino away: the chain stops on the 17th. Each failure is tied to the part
// of the proof that is missing.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { fallen } from './logic';

export const N_DOMINOES = 30;
export const GAP = 17;

export interface DominoState {
  base: boolean;
  step: boolean;
  gap: boolean;
  /** Dominoes lying down in this frame. */
  down: number;
  /** Dominoes that fall by the end of the run. */
  total: number;
}

export function dominoRun(p: Params, broken: Set<string>): Frame<DominoState>[] {
  const base = Boolean(p.base), step = Boolean(p.step), gap = broken.has('gap');
  const total = fallen(N_DOMINOES, base, step, gap ? GAP : null);
  const s = (down: number): DominoState => ({ base, step, gap, down, total });
  const frames: Frame<DominoState>[] = [
    {
      id: 'stand',
      caption: bi('Тридцать костяшек стоят в ряд. Утверждение P(n) означает, что костяшка номер n упадёт. Пока не упала ни одна костяшка, потому что доказательства ещё нет.', 'Thirty dominoes stand in a row. Domino number n falls: that is the statement P(n). None has fallen yet: there is no proof so far.'),
      focus: 'row',
      state: s(0),
    },
  ];
  if (!base) {
    frames.push({
      id: 'push',
      caption: step
        ? bi('Рука не толкает первую костяшку: база не проверена. Все костяшки высокие, и каждая уронила бы следующую, но цепочке не с чего начаться. Без базы шаг доказывает только «если P(k), то P(k + 1)», а ни одно P(k) не установлено.', 'The hand does not push the first domino: the base is not checked. All dominoes are tall, and each would knock over the next, but the chain has nowhere to start. Without the base the step only proves “if P(k), then P(k + 1)”, and no P(k) is established.')
        : bi('Рука не толкает первую костяшку, и костяшки слишком низкие, чтобы достать до соседних. Нет ни базы, ни шага, поэтому не падает ничего.', 'The hand does not push the first domino, and the dominoes are too short to reach their neighbours. There is neither a base nor a step, so nothing falls.'),
      focus: 'hand',
      state: s(0),
    });
    return frames;
  }
  frames.push({
    id: 'push',
    caption: bi('Рука толкает первую костяшку, потому что база проверена и P(1) верно.', 'The hand pushes the first domino: the base is checked, P(1) holds.'),
    focus: 'hand',
    state: s(1),
  });
  if (!step) {
    frames.push({
      id: 'end',
      caption: bi('Первая костяшка упала, но она слишком низкая, чтобы достать до второй, и падение дальше не передаётся. База без шага доказывает только P(1) и ничего не говорит о P(2).', 'The first domino has fallen, but it is too short to reach the second, and the chain does not go on. A base without a step proves P(1) alone and says nothing about P(2).'),
      focus: 'spacing',
      state: s(1),
    });
    return frames;
  }
  for (let k = 6; k < total; k += 5)
    frames.push({
      id: `fall-${k}`,
      caption: fmt(bi('Число упавших костяшек дошло до {k}. Каждая из них упала потому, что упала предыдущая костяшка, а между ними работает шаг: из P(k) следует P(k + 1).', '{k} dominoes are down. Each falls because the one before fell and the step between them holds: P(k) implies P(k + 1).'), { k: String(k) }),
      focus: 'spacing',
      state: s(k),
    });
  frames.push(
    gap
      ? {
          id: 'end',
          caption: fmt(bi('Упали первые {g} костяшек, а 18-я костяшка стоит: её отодвинули, и между 17-й и 18-й появился зазор. Шаг доказан для всех k, кроме k = {g}, и из P(17) не следует P(18). Одного сломанного шага хватает, чтобы цепочка остановилась, поэтому шаг индукции нужно доказывать для произвольного k.', 'The first {g} dominoes fell, and the 18th stands: it was moved away, and there is now a gap between the 17th and the 18th. The step is proved for every k except k = {g}, and P(17) does not imply P(18). One broken step is enough to stop the chain, which is why the inductive step has to be proved for an arbitrary k.'), { g: String(GAP) }),
          focus: 'gap',
          state: s(total),
        }
      : {
          id: 'end',
          caption: fmt(bi('Упали все {n} костяшек. База уронила первую костяшку, а шаг передал падение от каждой костяшки к следующей. В доказательстве ряд бесконечен, и так же падает каждая костяшка: P(n) верно для всех n ≥ 1.', 'All {n} dominoes are down. The base knocked over the first, and the step passed the fall from each to the next. In a proof the row is infinite, and every domino falls in the same way: P(n) holds for all n ≥ 1.'), { n: String(N_DOMINOES) }),
          focus: 'row',
          state: s(total),
        },
  );
  return frames;
}

export const dominoesScene: Scene<DominoState> = {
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
    { id: 'base', label: bi('База проверена (рука толкает первую костяшку)', 'Base checked (the hand pushes the first)'), kind: 'toggle', default: false },
    { id: 'step', label: bi('Шаг доказан для всех k (каждая костяшка достаёт до следующей)', 'Step proved for every k (each domino reaches the next)'), kind: 'toggle', default: false },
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
      prompt: bi('Шаг доказан для всех k, а базу не проверили. Сколько костяшек упадёт?', 'The step is proved for every k, but the base is not checked. How many dominoes fall?'),
      options: [
        { id: '0', text: bi('Ни одной', 'None') },
        { id: '1', text: bi('Одна', 'One') },
        { id: '30', text: bi('Все 30', 'All 30') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'step' && c.value === true && !p.base,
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
    const dx = n ? 22 : 25, w = 8;
    const h = s.step ? 44 : 16;
    const x0 = n ? 34 : 64;
    const base0 = n ? 120 : 150;
    const pos = (i: number) => {
      const r = Math.floor(i / perRow), c = i % perRow;
      const shift = s.gap && i >= GAP && Math.floor(i / perRow) === Math.floor((GAP - 1) / perRow) ? 12 : 0;
      return { x: x0 + c * dx + shift, y: base0 + r * 120 };
    };
    const row = el('row', dominoesScene, f.focus === 'row' ? 'dx-focus' : '');
    for (let i = 0; i < N_DOMINOES; i++) {
      const { x, y } = pos(i);
      const piece =
        i < s.down
          ? path(`M${x} ${y} L${x + 5} ${y - 6} L${x + 5 + h * 0.75} ${y - 6 - h * 0.2} L${x + h * 0.75} ${y} Z`, 'box box-ok')
          : rect(x, y - h, w, h, 'box box-proc', 2);
      row.append(piece);
      if (!n || i % 2 === 0 || i === GAP - 1 || i === GAP) row.append(text(x + w / 2, y + 16, String(i + 1), 'dx-small dx-mono dx-muted', 0, 'middle'));
    }
    g.append(row);
    const label = s.step ? bi('каждая костяшка достаёт до следующей: из P(k) следует P(k + 1)', 'each domino reaches the next: P(k) implies P(k + 1)') : bi('костяшки низкие: шаг не доказан', 'the dominoes are short: the step is not proved');
    g.append(el('spacing', dominoesScene, f.focus === 'spacing' ? 'dx-focus' : '', text(x0, base0 - 66, t(label), s.step ? 'dx-small' : 'dx-small dx-errt', n ? 320 : 0)));
    const p0 = pos(0);
    g.append(el('hand', dominoesScene, f.focus === 'hand' ? 'dx-focus' : '', rect(p0.x - 30, p0.y - h / 2 - 8, 22, 16, s.base ? 'box box-ok' : 'box box-warn', 4), text(p0.x - 19, p0.y + 16, t(s.base ? bi('база', 'base') : bi('нет базы', 'no base')), s.base ? 'dx-small' : 'dx-small dx-errt', 0, 'end')));
    if (s.gap) {
      const a = pos(GAP - 1), b = pos(GAP);
      const gx = a.y === b.y ? (a.x + w + b.x) / 2 : b.x - 6;
      g.append(el('gap', dominoesScene, f.focus === 'gap' ? 'dx-focus' : '', line([gx, b.y - 50], [gx, b.y + 4], 'wire-err'), text(gx, b.y + 32, t(bi('зазор', 'gap')), 'dx-small dx-errt', 0, 'middle')));
    }
    g.append(el('count', dominoesScene, '', text(x0, 34, t(fmt(bi('упало: {d} из {n}', 'down: {d} of {n}'), { d: String(s.down), n: String(N_DOMINOES) })), 'dx-big')));
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'break') return c.on ? bi('18-я костяшка отодвинута: шаг от 17 к 18 больше не работает.', 'The 18th domino has been moved away: the step from 17 to 18 no longer works.') : bi('Зазор убран: шаг снова работает для каждого k.', 'The gap is gone: the step works for every k again.');
    if (c.kind === 'param' && c.id === 'base') return c.value ? bi('Рука теперь толкает первую костяшку: база проверена.', 'The hand now pushes the first domino: the base is checked.') : bi('Рука больше не толкает первую костяшку, а без базы не падает ни одна костяшка.', 'The hand no longer pushes the first domino: without the base nothing falls.');
    if (c.kind === 'param' && c.id === 'step') return c.value ? bi('Костяшки стали высокими: каждая достанет до следующей и уронит её.', 'The dominoes are tall now: each will reach the next and knock it over.') : bi('Костяшки стали низкими: падение одной больше не достаёт до следующей.', 'The dominoes are short now: one falling no longer reaches the next.');
    return null;
  },
  done: bi('Включите базу и шаг, а затем поломку при k = 17, и цепочка остановится на 17-й костяшке. Доказательство по индукции требует обеих частей, и шаг должен работать для каждого k.', 'Turn on the base and the step, then the break at k = 17: the chain stops on the 17th domino. A proof by induction needs both parts, and the step must work for every k.'),
};
