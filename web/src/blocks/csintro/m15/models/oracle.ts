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
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface OS {
  /** 0 start, 1 scroll to trouble, 2 question, 3 verdict, 4 action, 5 clash. */
  stage: number;
  verdict: 'halts' | 'loops';
}

const VERDICT: Record<OS['verdict'], Bi> = { halts: bi('«остановится»', '“halts”'), loops: bi('«зависнет»', '“runs forever”') };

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
    { id: 'start', focus: 'trouble', state: st(0), caption: bi('Слева предсказатель `halts`, который якобы по тексту любой программы и её входу говорит, остановится ли она. Справа программа `trouble`, которую вы написали в редакторе выше. Свиток посередине — её собственный текст.', 'On the left is the predictor `halts`, which supposedly tells from the text of any program and its input whether the program halts. On the right is the program `trouble` you wrote in the editor above. The scroll in the middle is its own text.') },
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
    oracle: { title: bi('Предсказатель `halts`', 'The predictor `halts`'), what: bi('Воображаемая функция, которая по тексту программы и её входу всегда верно отвечает, остановится ли программа. Урок допускает, что она существует, чтобы прийти к противоречию.', 'An imaginary function that, from the text of a program and its input, always answers correctly whether the program halts. The lesson supposes it exists in order to reach a contradiction.'), who: bi('Его обещал руководитель из урока 15.1.', 'The manager of lesson 15.1 promised it.'), whoLabel: bi('Откуда он', 'Where it comes from') },
    trouble: { title: bi('Программа `trouble`', 'The program `trouble`'), what: bi('Спрашивает `halts(p, p)` и делает обратное: на «остановится» уходит в бесконечный цикл, на «зависнет» останавливается.', 'Asks `halts(p, p)` and does the opposite: on “halts” it enters an endless loop, on “runs forever” it halts.'), who: bi('Вы написали её в редакторе выше.', 'You wrote it in the editor above.'), whoLabel: bi('Откуда она', 'Where it comes from') },
    scroll: { title: bi('Свиток', 'The scroll'), what: bi('Текст программы `trouble`. Программу можно передать как данные, как универсальной машине в модуле 14, и здесь её передают ей самой.', 'The text of the program `trouble`. A program can be passed as data, as to the universal machine in module 14, and here it is passed to itself.'), who: bi('Передаётся от `trouble` к предсказателю.', 'It passes from `trouble` to the predictor.'), whoLabel: bi('Как движется', 'How it moves') },
    verdict: { title: bi('Вердикт и исход', 'The verdict and the outcome'), what: bi('Что сказал предсказатель и что случилось на самом деле. Они всегда расходятся.', 'What the predictor said and what really happened. They always differ.'), who: bi('Ручка «Что скажет предсказатель».', 'The knob “What the predictor will say”.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 330 } : { w: 860, h: 250 }),
  run: (p) => oracleRun(p),
  draw(g, f, v) {
    const s = f.state;
    const W = v.narrow ? 380 : 860;
    const ox = 20, tx = W - (v.narrow ? 150 : 220), bw = v.narrow ? 130 : 200, top = 30;
    const verdictText = t(VERDICT[s.verdict]);
    g.append(el('oracle', oracleScene, '', rect(ox, top, bw, 70, 'box-proc', 8), text(ox + bw / 2, top + 28, 'halts(p, d)', 'dx-mono', 0, 'middle'), text(ox + bw / 2, top + 50, t(bi('предсказатель', 'the predictor')), 'dx-small dx-muted', 0, 'middle')));
    g.append(el('trouble', oracleScene, '', rect(tx, top, bw, 70, s.stage === 4 && s.verdict === 'halts' ? 'box-err' : 'box-ok', 8), text(tx + bw / 2, top + 28, 'trouble(p)', 'dx-mono', 0, 'middle'), text(tx + bw / 2, top + 50, t(bi('программа', 'the program')), 'dx-small dx-muted', 0, 'middle')));
    const sw = bw;
    const sx = s.stage >= 2 ? ox : tx;
    const scrollText = s.stage >= 2 ? 'trouble, trouble' : 'trouble';
    g.append(el('scroll', oracleScene, '', rect(sx, top + 90, sw, 30, 'box', 12), text(sx + sw / 2, top + 110, scrollText, 'dx-mono dx-small', 0, 'middle')));
    if (s.stage === 2) g.append(line([tx, top + 35], [ox + bw, top + 35], 'dx-mv'));
    if (s.stage >= 3) g.append(el('verdict', oracleScene, '', rect(ox, top + 140, bw, 34, 'box-warn', 6), text(ox + bw / 2, top + 162, verdictText, 'dx-small', 0, 'middle')));
    if (s.stage >= 4) {
      const outcome = s.verdict === 'halts' ? t(bi('бесконечный цикл ⟳', 'endless loop ⟳')) : t(bi('return "stopped"', 'return "stopped"'));
      g.append(el('trouble', oracleScene, '', rect(tx, top + 140, bw, 34, s.verdict === 'halts' ? 'box-err' : 'box-ok', 6), text(tx + bw / 2, top + 162, outcome, 'dx-small dx-mono', 0, 'middle')));
    }
    if (s.stage === 5) g.append(el('verdict', oracleScene, '', rect(ox, top + 190, W - 40, 30, 'box-err', 6), text(W / 2, top + 210, t(bi('вердикт ≠ исход: предсказатель ошибся', 'verdict ≠ outcome: the predictor is wrong')), 'dx-small', 0, 'middle')));
  },
  delta: (_a, next, c) => (c.kind === 'param' ? (next[0].state.verdict === 'halts' ? bi('Теперь предсказатель скажет «остановится».', 'Now the predictor will say “halts”.') : bi('Теперь предсказатель скажет «зависнет».', 'Now the predictor will say “runs forever”.')) : null),
  done: bi('Переключите вердикт и пройдите спор ещё раз: предсказатель ошибётся и во втором случае. Третьего ответа у него нет, значит, предсказателя, который прав на любой программе, не бывает.', 'Switch the verdict and go through the argument again: the predictor is wrong in the second case too. It has no third answer, so a predictor that is right on every program does not exist.'),
};
