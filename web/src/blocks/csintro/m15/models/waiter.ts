// csintro.waiter — «Проверка ожиданием» (module 15, lesson 15.1). The most
// obvious checker of halting: run the program and wait a fixed number of
// loop steps; if it halted, answer «остановится», otherwise «зависнет». The
// learner picks one of three tiny programs and the waiting limit and watches
// the checker answer. A countdown halts at once and the checker is right; a
// program that runs forever is judged «зависнет», right only by luck; the
// sequence of 27 (n // 2 when even, 3n + 1 when odd) halts after more steps
// than the short limit, so the checker gives up too early and is wrong. The
// step counts are computed here, not written by hand.

import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m15.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

type Prog = 'countdown' | 'collatz' | 'forever';

export interface WaitState {
  prog: Prog;
  limit: number;
  /** Loop steps made so far and the value of n after them. */
  ran: number;
  n: number;
  halted: boolean;
  verdict: 'halts' | 'loops' | null;
  /** Shown on the last frame of a run that hit the limit: what happens if one waits longer. */
  truth: boolean;
}

interface ProgDef { code: string[]; start: number; cond: (n: number) => boolean; step: (n: number) => number; title: Bi }

const PROGS: Record<Prog, ProgDef> = {
  countdown: { code: ['n = 10', 'while n > 0:', '    n = n - 1'], start: 10, cond: (n) => n > 0, step: (n) => n - 1, title: bi('обратный отсчёт с 10', 'a countdown from 10') },
  collatz: { code: ['n = 27', 'while n != 1:', '    if n % 2 == 0:', '        n = n // 2', '    else:', '        n = 3 * n + 1'], start: 27, cond: (n) => n !== 1, step: (n) => (n % 2 === 0 ? n / 2 : 3 * n + 1), title: bi('числа из 27', 'the numbers from 27') },
  forever: { code: ['n = 1', 'while n > 0:', '    n = n + 1'], start: 1, cond: (n) => n > 0, step: (n) => n + 1, title: bi('счёт вверх с 1', 'counting up from 1') },
};

/** Loop steps until the program halts, or null if it does not halt within `cap` steps (also used by the test). */
export function haltSteps(prog: Prog, cap = 100_000): number | null {
  const d = PROGS[prog];
  let n = d.start;
  for (let k = 0; k <= cap; k++) {
    if (!d.cond(n)) return k;
    n = d.step(n);
  }
  return null;
}

function runTo(prog: Prog, k: number): { n: number; ran: number; halted: boolean } {
  const d = PROGS[prog];
  let n = d.start;
  let ran = 0;
  while (ran < k && d.cond(n)) {
    n = d.step(n);
    ran++;
  }
  return { n, ran, halted: !d.cond(n) };
}

const stepsRu = (k: number) => pluralRu(k, ['шаг', 'шага', 'шагов']);
const stepsEn = (k: number) => (k === 1 ? 'step' : 'steps');

export function waiterRun(p: Params): Frame<WaitState>[] {
  const prog = (String(p.prog ?? 'collatz') as Prog);
  const limit = Number(p.limit ?? 20);
  const base: WaitState = { prog, limit, ran: 0, n: PROGS[prog].start, halted: false, verdict: null, truth: false };
  const frames: Frame<WaitState>[] = [{ id: 'start', focus: 'checker', state: base,
    caption: fmt(bi('Проверяльщик получил программу «{p}». Он запустит её и будет ждать не больше {l} {lr} цикла: если программа за это время остановится, он ответит «остановится», а если нет, ответит «зависнет».', 'The checker got the program “{p}”. It will run it and wait at most {l} loop {le}: if the program halts within that time, it answers “halts”, and if not, it answers “runs forever”.'), { p: t(PROGS[prog].title), l: limit, lr: stepsRu(limit), le: stepsEn(limit) }) }];
  const end = runTo(prog, limit);
  const mid = runTo(prog, Math.max(1, Math.floor(end.ran / 2)));
  if (mid.ran > 0 && mid.ran < end.ran)
    frames.push({ id: 'run', focus: 'program', state: { ...base, ran: mid.ran, n: mid.n },
      caption: fmt(bi('Программа сделала {k} {kr} цикла, и сейчас n = {n}. Она ещё работает, и проверяльщик ждёт.', 'The program has made {k} loop {ke}, and now n = {n}. It is still running, and the checker waits.'), { k: mid.ran, kr: stepsRu(mid.ran), ke: stepsEn(mid.ran), n: mid.n }) });
  if (end.halted) {
    frames.push({ id: 'answer', focus: 'verdict', state: { ...base, ran: end.ran, n: end.n, halted: true, verdict: 'halts' },
      caption: fmt(bi('После {k} {kr} цикла условие цикла стало ложным, и программа остановилась. Проверяльщик отвечает «остановится», и этот ответ верен.', 'After {k} loop {ke} the loop condition became false, and the program halted. The checker answers “halts”, and the answer is right.'), { k: end.ran, kr: stepsRu(end.ran), ke: stepsEn(end.ran) }) });
    return frames;
  }
  frames.push({ id: 'answer', focus: 'verdict', state: { ...base, ran: end.ran, n: end.n, verdict: 'loops' },
    caption: fmt(bi('Прошло {l} {lr} цикла, а программа всё ещё работает, и n = {n}. Дольше проверяльщик ждать не может, поэтому отвечает «зависнет».', '{l} loop {le} have passed, and the program is still running, with n = {n}. The checker cannot wait any longer, so it answers “runs forever”.'), { l: limit, lr: stepsRu(limit), le: stepsEn(limit), n: end.n }) });
  const real = haltSteps(prog);
  frames.push({ id: 'truth', focus: 'verdict', state: { ...base, ran: end.ran, n: end.n, verdict: 'loops', truth: true },
    caption: real !== null
      ? fmt(bi('Но если подождать дольше, программа останавливается после {s} {sr} цикла. Ответ «зависнет» оказался неверным: проверяльщик сдался слишком рано.', 'But if one waits longer, the program halts after {s} loop {se}. The answer “runs forever” was wrong: the checker gave up too early.'), { s: real, sr: stepsRu(real), se: stepsEn(real) })
      : bi('Здесь ответ «зависнет» верен: n начинается с 1 и только растёт, поэтому условие n > 0 никогда не станет ложным. Но проверяльщик узнал это не из ожидания: он ответил бы так же и программе, которой не хватило нескольких шагов.', 'Here the answer “runs forever” is right: n starts at 1 and only grows, so the condition n > 0 never becomes false. But the checker did not learn this by waiting: it would have answered the same to a program that needed a few more steps.') });
  return frames;
}

const VERDICT: Record<'halts' | 'loops', Bi> = { halts: bi('«остановится»', '“halts”'), loops: bi('«зависнет»', '“runs forever”') };

export const waiterScene: Scene<WaitState> = {
  id: 'csintro.waiter',
  title: bi('Проверка ожиданием', 'Checking by waiting'),
  summary: bi('Самый простой проверяльщик запускает программу и ждёт заданное число шагов. Выберите программу и время ожидания и посмотрите, когда его ответ верен, а когда нет.', 'The simplest checker runs the program and waits a set number of steps. Choose a program and the waiting time and see when its answer is right and when it is not.'),
  legend: [
    { cls: 'sw-ok', text: bi('ответ проверяльщика верен', 'the checker’s answer is right') },
    { cls: 'sw-err', text: bi('ответ проверяльщика неверен', 'the checker’s answer is wrong') },
  ],
  knobs: [
    { id: 'prog', label: bi('Программа', 'Program'), kind: 'choice', default: 'collatz', options: (['countdown', 'collatz', 'forever'] as Prog[]).map((id) => ({ id, label: PROGS[id].title })) },
    { id: 'limit', label: bi('Сколько шагов ждёт проверяльщик', 'How many steps the checker waits'), kind: 'choice', default: '20', options: [20, 200].map((k) => ({ id: String(k), label: bi(`${k} ${stepsRu(k)}`, `${k} steps`) })) },
  ],
  asks: [{
    id: 'gave-up',
    prompt: bi('Программа не остановилась, пока проверяльщик ждал. Значит ли это, что она не остановится никогда?', 'The program did not halt while the checker waited. Does this mean it will never halt?'),
    options: [{ id: 'no', text: bi('Нет: она может остановиться позже', 'No: it may halt later') }, { id: 'yes', text: bi('Да: раз не остановилась, значит, зависла', 'Yes: if it did not halt, it hangs') }],
    trigger: (c) => c.kind === 'frame' && c.id === 'truth',
    resolve: () => 'no',
    why: bi('Ожидание говорит только о прошедших шагах. Программа, которая не остановилась за 20 шагов, может остановиться на сотом, и по одному ожиданию этого не узнать.', 'Waiting tells only about the steps that have passed. A program that did not halt within 20 steps may halt on the hundredth, and waiting alone cannot tell.'),
  }],
  cards: {
    program: { title: bi('Программа', 'The program'), what: bi('Короткая программа с циклом. Проверяльщик не читает её текст, а только запускает её и смотрит, остановилась ли она.', 'A short program with a loop. The checker does not read its text; it only runs it and watches whether it halts.'), who: bi('Переключатель «Программа» выбирает одну из трёх.', 'The Program switch picks one of three.'), whoLabel: bi('Как выбрать', 'How to choose') },
    checker: { title: bi('Счётчик шагов', 'The step counter'), what: bi('Проверяльщик считает шаги цикла и ждёт не больше заданного предела.', 'The checker counts the loop steps and waits no longer than the set limit.'), who: bi('Предел задаёт переключатель «Сколько шагов ждёт проверяльщик».', 'The limit is set by the switch “How many steps the checker waits”.'), whoLabel: bi('Как изменить', 'How to change it') },
    verdict: { title: bi('Ответ', 'The answer'), what: bi('Ответ проверяльщика: «остановится» или «зависнет». Зелёный цвет значит, что ответ верен, а красный значит, что неверен.', 'The checker’s answer: “halts” or “runs forever”. Green means the answer is right, red means it is wrong.'), who: bi('Ответ появляется, когда программа остановилась или кончилось ожидание.', 'The answer appears when the program halts or the waiting runs out.'), whoLabel: bi('Когда появляется', 'When it appears') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 440 } : { w: 860, h: 250 }),
  run: (p) => waiterRun(p),
  draw(g, f, v) {
    const s = f.state;
    const d = PROGS[s.prog];
    const nw = v.narrow;
    // The program.
    const px = 14, py = 14, pw = nw ? 352 : 300, ph = nw ? 150 : 210;
    const progG = el('program', waiterScene, '');
    progG.append(rect(px, py, pw, ph, 'box', 6), text(px + 12, py + 24, t(bi('Программа', 'Program')), 'dx-big'));
    d.code.forEach((ln, i) => progG.append(text(px + 12, py + 50 + i * 18, ln.replace(/ /g, '\u00a0'), 'dx-mono m15-t13')));
    g.append(progG);
    // The counter of steps with a bar.
    const cx = nw ? 14 : 340, cy = nw ? 180 : 14, cw = nw ? 352 : 240;
    const chk = el('checker', waiterScene, '');
    chk.append(rect(cx, cy, cw, nw ? 110 : 210, 'box', 6), text(cx + 12, cy + 24, t(bi('Проверяльщик ждёт', 'The checker waits')), 'dx-big'));
    chk.append(text(cx + 12, cy + 52, t(fmt(bi('шагов цикла: {k} из {l}', 'loop steps: {k} of {l}'), { k: s.ran, l: s.limit })), 'm15-t13'));
    const bw = cw - 24;
    chk.append(rect(cx + 12, cy + 62, bw, 14, 'box-zombie', 3));
    if (s.ran) chk.append(rect(cx + 12, cy + 62, Math.max(4, (bw * Math.min(s.ran, s.limit)) / s.limit), 14, s.halted ? 'box-ok' : 'box-warn', 3));
    chk.append(text(cx + 12, cy + 98, `n = ${s.n}`, 'dx-mono m15-t13'));
    g.append(chk);
    // The verdict.
    const vx = nw ? 14 : 600, vy = nw ? 306 : 14, vw = nw ? 352 : 246;
    const right = s.verdict === 'halts' || (s.verdict === 'loops' && s.truth && haltSteps(s.prog) === null);
    const wrong = s.verdict === 'loops' && s.truth && haltSteps(s.prog) !== null;
    const ver = el('verdict', waiterScene, '');
    ver.append(rect(vx, vy, vw, nw ? 120 : 210, right ? 'box-ok' : wrong ? 'box-err' : 'box', 6), text(vx + 12, vy + 24, t(bi('Ответ проверяльщика', 'The checker’s answer')), 'dx-big'));
    ver.append(text(vx + 12, vy + 54, s.verdict ? t(VERDICT[s.verdict]) : t(bi('пока нет', 'none yet')), 'dx-big'));
    if (s.truth) {
      const real = haltSteps(s.prog);
      ver.append(text(vx + 12, vy + 82, real === null ? t(bi('на деле: не остановится', 'in fact: never halts')) : t(fmt(bi('на деле: остановится после {s} {sr}', 'in fact: halts after {s} {se}'), { s: real, sr: stepsRu(real), se: stepsEn(real) })), 'm15-t13', Math.floor((vw - 24) / 7.4), 'start', 17));
    } else if (s.verdict === 'halts') ver.append(text(vx + 12, vy + 82, t(bi('на деле: остановилась', 'in fact: it halted')), 'm15-t13'));
    g.append(ver);
  },
  jump: (c) => (c.kind === 'param' ? 0 : undefined),
  delta: (_a, _b, c) => (c.kind === 'param' ? bi('Проверка началась заново с новой программой или новым пределом ожидания.', 'The check started again with a new program or a new waiting limit.') : null),
  done: bi('Сравните предел 20 и 200 шагов для чисел из 27. Какой бы предел ни выбрал проверяльщик, найдётся программа, которой нужно на шаг больше, поэтому ожидание не решает задачу остановки.', 'Compare the limits of 20 and 200 steps for the numbers from 27. Whatever limit the checker chooses, there is a program that needs one step more, so waiting does not solve the halting problem.'),
};
