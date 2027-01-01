// csintro.oracle — «Спор с предсказателем» (plan, module 15, lesson 15.2).
// On the left stands the predictor `halts`, on the right the program
// `trouble`, and between them the scroll with the text of `trouble`. Step by
// step: `trouble` gets its own scroll as input, hands it to the predictor
// with the question “will this program halt on this input?”, the predictor
// reads it and gives a verdict on a card, and `trouble` does the opposite:
// on “halts” it walks into an endless loop (an arrow going round), on “runs
// forever” it stops at once. The last frame puts the verdict next to what
// happened: they differ. The knob chooses the verdict, and either verdict
// turns out wrong.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import '../../m14/models/m14.css';
import { el, line, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../deep/explainers/kit';

export interface OS {
  /** 0 start, 1 scroll to trouble, 2 question, 3 verdict, 4 action, 5 clash. */
  stage: number;
  verdict: 'halts' | 'loops';
}

const VERDICT: Record<OS['verdict'], Bi> = { halts: bi('«остановится»', '“halts”'), loops: bi('«зависнет»', '“runs forever”') };

const CODE = ['answer = halts(p, p)', 'if answer:', '    while True: pass', 'return "stopped"'];

/** Where everything stands: the predictor and the program side by side on a wide screen, one above the other on a phone. */
function layout(narrow: boolean) {
  if (narrow) {
    const W = 380;
    return {
      W, ox: 20, oy: 16, ow: 340, oh: 70, tx: 20, ty: 220, tw: 340, th: 128, sw: 150,
      scroll: [[200, 360], [200, 180], [110, 130], [200, 94]] as Pt[],
      askFrom: [190, 220] as Pt, askTo: [190, 90] as Pt,
      vw: 200, verdict: [[20, 130], [160, 180]] as Pt[],
      outY: 400, clashY: 448,
    };
  }
  const W = 860;
  return {
    W, ox: 20, oy: 20, ow: 260, oh: 110, tx: 560, ty: 20, tw: 280, th: 128, sw: 170,
    scroll: [[640, 160], [370, 30], [320, 80], [100, 92]] as Pt[],
    askFrom: [560, 60] as Pt, askTo: [282, 60] as Pt,
    vw: 220, verdict: [[40, 150], [320, 110]] as Pt[],
    outY: 162, clashY: 250,
  };
}

export function oracleRun(p: Params): Frame<OS>[] {
  const verdict = p.verdict === 'loops' ? 'loops' : 'halts';
  const v = VERDICT[verdict];
  const act = verdict === 'halts'
    ? bi('Предсказатель сказал «остановится», поэтому `trouble` входит в цикл `while True` и больше из него не выходит.', 'The predictor said “halts”, so `trouble` enters the loop `while True` and never leaves it.')
    : bi('Предсказатель сказал «зависнет», поэтому `trouble` сразу возвращает `"stopped"` и останавливается.', 'The predictor said “runs forever”, so `trouble` returns `"stopped"` at once and halts.');
  const clash = verdict === 'halts'
    ? bi('Предсказатель обещал, что `trouble(trouble)` остановится, а она зависла. Предсказатель ошибся, хотя должен был отвечать верно на любой программе.', 'The predictor promised that `trouble(trouble)` would halt, and it hung. The predictor was wrong, although it was supposed to answer correctly on every program.')
    : bi('Предсказатель обещал, что `trouble(trouble)` зависнет, а она остановилась. Предсказатель снова ошибся: какой бы вердикт он ни вынес, `trouble` поступает наоборот.', 'The predictor promised that `trouble(trouble)` would run forever, and it halted. The predictor is wrong again: whatever verdict it gives, `trouble` does the opposite.');
  const st = (stage: number): OS => ({ stage, verdict });
  return [
    { id: 'start', focus: 'trouble', state: st(0), caption: bi('Слева предсказатель `halts`, который якобы по тексту любой программы и её входу говорит, остановится ли она. Справа программа `trouble`, которую вы написали в редакторе выше. Свиток посередине содержит собственный текст программы `trouble`.', 'On the left is the predictor `halts`, which supposedly tells from the text of any program and its input whether the program halts. On the right is the program `trouble` you wrote in the editor above. The scroll in the middle is its own text.') },
    { id: 'input', focus: 'scroll', state: st(1), caption: bi('Запускаем `trouble(trouble)`: программа получает на вход свиток со своим собственным текстом.', 'We run `trouble(trouble)`: the program gets the scroll with its own text as input.') },
    { id: 'ask', focus: 'scroll', state: st(2), caption: bi('`trouble` передаёт предсказателю свиток дважды, как программу и как вход, и спрашивает: «остановится ли эта программа на этом входе?»', '`trouble` hands the scroll to the predictor twice, as the program and as the input, and asks: “will this program halt on this input?”') },
    { id: 'verdict', focus: 'oracle', state: st(3), caption: bi(`Предсказатель читает свиток и выносит вердикт ${v.ru}.`, `The predictor reads the scroll and gives the verdict ${v.en}.`) },
    { id: 'act', focus: 'trouble', state: st(4), caption: act },
    { id: 'clash', focus: 'verdict', state: st(5), caption: clash },
  ];
}

export const oracleScene: Scene<OS> = {
  id: 'csintro.oracle',
  title: bi('Спор с предсказателем', 'An argument with the predictor'),
  summary: bi('Программа `trouble` спрашивает предсказателя о себе самой и поступает наоборот. Какой бы вердикт ни вынес предсказатель, он оказывается неверным, поэтому предсказателя, который всегда прав, не существует.', 'The program `trouble` asks the predictor about itself and does the opposite. Whatever verdict the predictor gives turns out wrong, so a predictor that is always right does not exist.'),
  legend: [
    { cls: 'sw-warn', text: bi('вердикт предсказателя', 'the predictor’s verdict') },
    { cls: 'sw-err', text: bi('противоречие', 'the contradiction') },
  ],
  knobs: [{ id: 'verdict', label: bi('Что скажет предсказатель', 'What the predictor will say'), kind: 'choice', default: 'halts', options: [{ id: 'halts', label: bi('«остановится»', '“halts”') }, { id: 'loops', label: bi('«зависнет»', '“runs forever”') }] }],
  asks: [{
    id: 'opposite',
    prompt: bi('Предсказатель сказал «зависнет». Что сделает `trouble`?', 'The predictor said “runs forever”. What will `trouble` do?'),
    options: [{ id: 'stop', text: bi('остановится', 'halt') }, { id: 'loop', text: bi('зависнет', 'run forever') }, { id: 'ask', text: bi('спросит предсказателя ещё раз', 'ask the predictor again') }],
    trigger: (c) => c.kind === 'param' && c.id === 'verdict' && c.value === 'loops',
    resolve: () => 'stop',
    why: bi('`trouble` всегда поступает наперекор вердикту: на «зависнет» она останавливается.', '`trouble` always goes against the verdict: on “runs forever” it halts.'),
  }],
  cards: {
    oracle: { title: bi('Предсказатель `halts`', 'The predictor `halts`'), what: bi('Воображаемая функция, которая по тексту программы и её входу всегда верно отвечает, остановится ли программа. Урок допускает, что она существует, чтобы прийти к противоречию.', 'An imaginary function that, from the text of a program and its input, always answers correctly whether the program halts. The lesson supposes it exists in order to reach a contradiction.'), who: bi('Такую функцию обещал руководитель из урока 15.1.', 'The manager of lesson 15.1 promised it.'), whoLabel: bi('Откуда он', 'Where it comes from') },
    trouble: { title: bi('Программа `trouble`', 'The program `trouble`'), what: bi('Программа спрашивает `halts(p, p)` и делает обратное: на ответ «остановится» она уходит в бесконечный цикл, а на ответ «зависнет» останавливается.', 'The program asks `halts(p, p)` and does the opposite: on “halts” it enters an endless loop, and on “runs forever” it halts.'), who: bi('Эту программу вы написали в редакторе выше.', 'You wrote it in the editor above.'), whoLabel: bi('Откуда она', 'Where it comes from') },
    scroll: { title: bi('Свиток', 'The scroll'), what: bi('Текст программы `trouble`. Программу можно передать как данные, как универсальной машине в модуле 14, и здесь её передают ей самой.', 'The text of the program `trouble`. A program can be passed as data, as to the universal machine in module 14, and here it is passed to itself.'), who: bi('Свиток переходит от `trouble` к предсказателю.', 'It passes from `trouble` to the predictor.'), whoLabel: bi('Как движется', 'How it moves') },
    verdict: { title: bi('Вердикт и исход', 'The verdict and the outcome'), what: bi('Здесь показано, что сказал предсказатель и что случилось на самом деле. Вердикт и исход всегда расходятся.', 'This shows what the predictor said and what really happened. The verdict and the outcome always differ.'), who: bi('Вердикт меняет ручка «Что скажет предсказатель».', 'The verdict is set by the knob “What the predictor will say”.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 500 } : { w: 860, h: 330 }),
  run: (p) => oracleRun(p),
  draw(g, f, v) {
    const s = f.state;
    const L = layout(v.narrow);
    const verdictText = t(VERDICT[s.verdict]);
    // The predictor, with what it is reading once the scroll has reached it.
    g.append(el('oracle', oracleScene, '', rect(L.ox, L.oy, L.ow, L.oh, 'box-proc', 8),
      text(L.ox + 14, L.oy + 26, 'halts(p, d)', 'dx-mono'),
      text(L.ox + 14, L.oy + 46, t(bi('предсказатель: остановится ли p на входе d?', 'the predictor: will p halt on input d?')), 'dx-small dx-muted', v.narrow ? 46 : 34)));
    // The program with its own code; the line it is executing is highlighted.
    const live = s.stage === 0 ? -1 : s.stage <= 3 ? 0 : s.verdict === 'halts' ? 2 : 3;
    g.append(el('trouble', oracleScene, '', rect(L.tx, L.ty, L.tw, L.th, s.stage >= 4 && s.verdict === 'halts' ? 'box-err' : 'box-ok', 8),
      text(L.tx + 14, L.ty + 24, 'trouble(p)', 'dx-mono'),
      text(L.tx + L.tw - 14, L.ty + 24, t(bi('программа', 'the program')), 'dx-small dx-muted', 0, 'end'),
      ...CODE.flatMap((c, i) => [
        live === i ? rect(L.tx + 8, L.ty + 34 + i * 22, L.tw - 16, 20, 'box-warn', 3) : null,
        text(L.tx + 16, L.ty + 48 + i * 22, c, 'dx-mono dx-small'),
      ]).filter((x): x is SVGElement => !!x)));
    // The scroll with the text of trouble travels: beside the program, as its input, on the way to the predictor, in the predictor.
    const label = s.stage === 0 ? 'trouble' : s.stage === 1 ? 'p = trouble' : 'trouble, trouble';
    const at = L.scroll[Math.min(s.stage, 3)];
    const was = s.stage > 0 ? L.scroll[Math.min(s.stage - 1, 3)] : undefined;
    g.append(el('scroll', oracleScene, '', mover(was, at, v, rect(0, 0, L.sw, 30, 'box', 14), text(L.sw / 2, 20, label, 'dx-mono dx-small', 0, 'middle'))));
    if (s.stage === 2) g.append(line(L.askFrom, L.askTo, 'beam'));
    // The verdict card: born at the predictor, then carried to the program's `if`.
    if (s.stage >= 3) {
      const vAt = s.stage === 3 ? L.verdict[0] : L.verdict[1];
      const vWas = s.stage === 4 ? L.verdict[0] : undefined;
      g.append(el('verdict', oracleScene, s.stage === 3 ? 'dx-pop' : '', mover(vWas, vAt, v, rect(0, 0, L.vw, 32, 'box-warn', 6), text(L.vw / 2, 21, `${t(bi('вердикт', 'verdict'))}: ${verdictText}`, 'dx-small', 0, 'middle'))));
    }
    if (s.stage >= 4) {
      const outcome = s.verdict === 'halts' ? t(bi('исход: бесконечный цикл ⟳', 'outcome: endless loop ⟳')) : t(bi('исход: return "stopped", остановилась', 'outcome: return "stopped", halted'));
      g.append(el('trouble', oracleScene, 'dx-pop', rect(L.tx, L.outY, L.tw, 32, s.verdict === 'halts' ? 'box-err' : 'box-ok', 6), text(L.tx + L.tw / 2, L.outY + 21, outcome, 'dx-small', 0, 'middle')));
    }
    if (s.stage === 5) g.append(el('verdict', oracleScene, 'dx-pop', rect(20, L.clashY, L.W - 40, v.narrow ? 44 : 34, 'box-err', 6), text(L.W / 2, L.clashY + (v.narrow ? 18 : 22), t(bi(`обещано ${VERDICT[s.verdict].ru}, а вышло наоборот: предсказатель ошибся`, `promised ${VERDICT[s.verdict].en}, and the opposite happened: the predictor is wrong`)), 'dx-small', v.narrow ? 50 : 0, 'middle')));
  },
  delta: (_a, next, c) => (c.kind === 'param' ? (next[0].state.verdict === 'halts' ? bi('Теперь предсказатель скажет «остановится».', 'Now the predictor will say “halts”.') : bi('Теперь предсказатель скажет «зависнет».', 'Now the predictor will say “runs forever”.')) : null),
  done: bi('Переключите вердикт и пройдите спор ещё раз: предсказатель ошибётся и во втором случае. Третьего ответа у него нет, значит, предсказателя, который прав на любой программе, не бывает.', 'Switch the verdict and go through the argument again: the predictor is wrong in the second case too. It has no third answer, so a predictor that is right on every program does not exist.'),
};
