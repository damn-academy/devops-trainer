// Lesson 15.2 «Проблема остановки» (csintro.halting-problem): the learner
// writes `trouble(p)`, which asks the stub predictor `halts(p, p)` and does
// the opposite (checked by the layer csintro.halting with predictors that
// answer both ways), the scene «Спор с предсказателем», the proof step by
// step (an order item and an mcq; the full write-up for the experienced
// level), and why “run it and wait” does not solve the problem.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { uses } from '../m14/uses';
import { TROUBLE, WAIT } from './tasks';

export const PROOF_ORDER: QuizItem = {
  id: 'csintro.m15.q2-proof',
  kind: 'order',
  prompt: bi('Расставьте шаги доказательства того, что проблема остановки неразрешима, в правильном порядке.', 'Put the steps of the proof that the halting problem is undecidable in the right order.'),
  steps: [
    { id: 'assume', text: bi('Допустим, есть функция `halts(p, d)`, которая для любой программы p и входа d останавливается и верно отвечает, остановится ли p на d', 'Suppose there is a function `halts(p, d)` that, for any program p and input d, halts and answers correctly whether p halts on d') },
    { id: 'build', text: bi('Напишем `trouble(p)`: если `halts(p, p)` отвечает «остановится», уйти в бесконечный цикл, иначе остановиться', 'Write `trouble(p)`: if `halts(p, p)` answers “halts”, enter an endless loop, otherwise halt') },
    { id: 'self', text: bi('Запустим `trouble(trouble)`, дав программе её собственный текст', 'Run `trouble(trouble)`, giving the program its own text') },
    { id: 'case1', text: bi('Если `halts` ответит «остановится», `trouble(trouble)` зависнет, и ответ неверен', 'If `halts` answers “halts”, `trouble(trouble)` hangs, and the answer is wrong') },
    { id: 'case2', text: bi('Если `halts` ответит «зависнет», `trouble(trouble)` остановится, и ответ снова неверен', 'If `halts` answers “runs forever”, `trouble(trouble)` halts, and the answer is wrong again') },
    { id: 'end', text: bi('Оба ответа неверны, значит, предположение ложно: такой функции `halts` нет', 'Both answers are wrong, so the supposition is false: there is no such function `halts`') },
  ],
  concepts: ['csintro.halting-problem', 'csintro.self-reference', 'csintro.undecidable'],
};

export const L2_QUIZ: QuizItem[] = [
  PROOF_ORDER,
  mcq('csintro.m15.q2-where', bi('В каком месте доказательства используется то, что `halts` всегда отвечает верно?', 'At which point of the proof is it used that `halts` always answers correctly?'),
    options(
      [bi('Когда из ответа `halts(trouble, trouble)` делается вывод о том, что на самом деле сделает `trouble(trouble)`', 'When the answer of `halts(trouble, trouble)` is compared with what `trouble(trouble)` really does'), bi('Верно: противоречие возникает только потому, что ответ обязан совпасть с настоящим поведением программы, а `trouble` устроена так, чтобы её поведение с ответом не совпало.', 'Right: the contradiction arises only because the answer must match the real behaviour, and `trouble` is built so that it does not.')],
      [bi('Когда `trouble` получает на вход свой собственный текст', 'When `trouble` gets its own text as input'), bi('Передать программе её текст можно всегда, это не зависит от `halts`.', 'A program can always be given its own text; this does not depend on `halts`.')],
      [bi('Нигде: доказательство работает и для предсказателя, который иногда ошибается', 'Nowhere: the proof works for a predictor that is sometimes wrong too'), bi('Предсказатель, который иногда ошибается, существует: например, тот, что всегда отвечает «остановится». Противоречие возникает только для безошибочного предсказателя.', 'A predictor that is sometimes wrong does exist, for example one that always answers “halts”. The contradiction arises only for an infallible predictor.')],
    ), { concepts: ['csintro.halting-problem', 'csintro.undecidable'] }),
  mcq('csintro.m15.q2-wait', bi('Почему проверяльщик «запусти программу и подожди» не решает проблему остановки?', 'Why does the checker “run the program and wait” not solve the halting problem?'),
    options(
      [bi('Он верно ответит «остановится» для остановившихся программ, но для зависших не ответит никогда', 'It correctly answers “halts” for programs that halt, but for hanging ones it never answers'), bi('Сколько ни жди, нельзя отличить программу, которая зависла, от программы, которой нужно ещё немного времени.', 'However long you wait, you cannot tell a hung program from a program that needs a little more time.')],
      [bi('Он слишком медленный', 'It is too slow'), bi('Скорость тут ни при чём: на зависшей программе такой проверяльщик не останавливается вовсе.', 'Speed is not the point: on a hanging program such a checker does not halt at all.')],
      [bi('Он ошибается на остановившихся программах', 'It is wrong on programs that halt'), bi('На остановившихся программах такой проверяльщик как раз прав. Трудность в программах, которые не останавливаются: на них он не отвечает вовсе.', 'On programs that halt such a checker is right. The trouble is with programs that do not halt: on those it never answers at all.')],
    ), { concepts: ['csintro.halting-problem', 'csintro.decidable'] }),
];

export const L2: Lesson = {
  id: 'csintro.halting-problem',
  block: 'csintro',
  title: bi('Проблема остановки', 'The halting problem'),
  summary: bi(
    'Допустим, проверяльщик, который по любой программе и входу говорит, остановится ли она, всё-таки написан. Вы напишете программу, которая спрашивает его о себе самой и поступает наоборот, проследите в модели спор программы с предсказателем и соберёте по шагам доказательство, что такого проверяльщика быть не может. В конце урока станет ясно, почему «запустить и подождать» не спасает.',
    'Suppose the checker that tells for any program and input whether it halts has been written after all. You will write a program that asks it about itself and does the opposite, follow the argument between the program and the predictor in a model and put together step by step the proof that such a checker cannot exist. At the end of the lesson it will be clear why “run it and wait” does not help.'),
  introduces: ['csintro.halting-problem', 'csintro.self-reference', 'csintro.undecidable'],
  uses: uses('decision-problem', 'decidable', 'universal-turing-machine', 'turing-machine', 'halt', 'function', 'infinite-loop', 'while-loop', 'if-else', 'return-value'),
  tier: 'core',
  minutes: 50,
  sources: { ru: [R.turing1936, R.sepTuring], en: [R.turing1936, R.sepTuring] },
  sections: [
    text('hook',
      'Вернёмся к обещанию руководителя. Пусть программисты справились, и функция `halts(program, data)` существует: она получает текст любой программы и входные данные, всегда останавливается и отвечает `True`, если программа на этих данных остановится, и `False`, если зависнет. Вспомните универсальную машину из модуля 14: программу можно передать другой программе как данные. Значит, программу можно передать и ей самой. Этим приёмом, **самоприменением**, мы и воспользуемся.',
      'Let us return to the manager’s promise. Suppose the programmers succeeded, and the function `halts(program, data)` exists: it gets the text of any program and the input data, always halts and answers `True` if the program halts on that data and `False` if it hangs. Recall the universal machine of module 14: a program can be passed to another program as data. So a program can also be passed to itself. This trick, **self-reference**, is what we will use.',
      'hook'),
    text('task-intro',
      'Напишите программу-спорщика. Она получает программу `p`, спрашивает предсказателя, остановится ли `p`, если дать ей на вход её саму, и поступает наоборот. Настоящего предсказателя у нас нет, поэтому в редакторе стоит заглушка, а проверка по очереди подставит двух предсказателей: один говорит «остановится», а другой говорит «зависнет».',
      'Write the arguing program. It gets a program `p`, asks the predictor whether `p` halts when given itself as input, and does the opposite. We have no real predictor, so a stub stands in the editor, and the check puts in two predictors in turn: one says “halts”, the other “runs forever”.',
      'practice'),
    code('trouble', TROUBLE),
    howto('trouble-howto',
      'Проверка вызывает `trouble(trouble)` дважды. В первый раз предсказатель отвечает `False`, и программа должна остановиться; во второй раз он отвечает `True`, и программа должна работать бесконечно: проверка прерывает её через 20 000 шагов интерпретатора и засчитывает, что она не остановилась. Обе проверки заодно убеждаются, что `trouble` спросила предсказателя о самой себе.',
      'The check calls `trouble(trouble)` twice. The first time the predictor answers `False`, and the program must halt; the second time it answers `True`, and the program must run forever: the check interrupts it after 20,000 interpreter steps and counts that it did not halt. Both checks also make sure that `trouble` asked the predictor about itself.'),
    text('model-intro',
      'Что будет, если запустить `trouble(trouble)` с настоящим, всегда правым предсказателем? Модель ниже разыгрывает этот спор. Выберите, что скажет предсказатель, пройдите шаги, а затем выберите другой вердикт.',
      'What happens if `trouble(trouble)` is run with a real predictor that is always right? The model below acts out this argument. Choose what the predictor will say, step through, then choose the other verdict.',
      'look'),
    { id: 'oracle', kind: 'explainer', step: 'look', explainer: 'csintro.oracle',
      howto: bi('Ручка «Что скажет предсказатель» выбирает его вердикт. Кнопка «Шаг вперёд» показывает следующий ход спора: свиток с текстом `trouble` переходит к предсказателю, тот выносит вердикт на жёлтой карточке, а `trouble` поступает наоборот. Красная полоса в конце показывает, что вердикт и исход разошлись.', 'The knob “What the predictor will say” picks its verdict. The “Step forward” button shows the next move of the argument: the scroll with the text of `trouble` passes to the predictor, which gives its verdict on a yellow card, and `trouble` does the opposite. The red bar at the end shows that the verdict and the outcome differ.') },
    text('proof',
      'Модель показала оба случая, и в обоих предсказатель ошибся. Третьего ответа у него нет: он обязан остановиться и сказать либо «остановится», либо «зависнет». Значит, ошибка не в конкретном предсказателе, а в самом предположении, что безошибочный предсказатель существует.\n\nЗадачу «по программе и её входу узнать, остановится ли программа» называют **проблемой остановки**, и мы только что доказали, что решающего её алгоритма нет. Задачу распознавания, для которой не существует алгоритма, останавливающегося на любом входе с верным ответом, называют **неразрешимой**. Проблема остановки неразрешима, и это не вопрос мощности компьютеров или ума программистов: никакая программа на любом языке и любой машине её не решит, потому что, как мы знаем из тезиса Чёрча — Тьюринга, все они вычисляют одно и то же.\n\nТьюринг доказал этот факт в статье 1936 года, правда, в другой форме: он показал, что ни одна машина не может по описанию любой машины узнать, будет ли та печатать цифры бесконечно. Привычная формулировка про остановку появилась позже, но доказательство то же самое.',
      'The model showed both cases, and in both the predictor was wrong. It has no third answer: it must halt and say either “halts” or “runs forever”. So the fault is not in a particular predictor but in the supposition itself that an infallible predictor exists.\n\nThe problem of telling from a program and its input whether the program halts is called the **halting problem**, and we have just proved that no algorithm solves it. A decision problem for which no algorithm exists that halts on every input with the right answer is called **undecidable**. The halting problem is undecidable, and this is not a matter of the power of computers or the cleverness of programmers: no program in any language on any machine solves it, because, as we know from the Church–Turing thesis, they all compute the same things.\n\nTuring proved this fact in his paper of 1936, though in a different form: he showed that no machine can tell from the description of any machine whether that machine will go on printing digits forever. The familiar wording about halting appeared later, but the proof is the same.',
      'explain'),
    { id: 'proof-pro', kind: 'text', step: 'explain', levels: ['experienced'], title: bi('Доказательство целиком', 'The whole proof'),
      body: bi(
        'Пусть H — машина, которая для любой пары (⟨M⟩, w), где ⟨M⟩ — запись машины M, останавливается и принимает, если M останавливается на входе w, и отвергает в противном случае. Построим машину D, которая на входе ⟨M⟩ запускает H на паре (⟨M⟩, ⟨M⟩) и, если H приняла, уходит в бесконечный цикл, а если отвергла, останавливается. Рассмотрим D на входе ⟨D⟩. Если D останавливается на ⟨D⟩, то H принимает (⟨D⟩, ⟨D⟩), и по построению D зацикливается; если D не останавливается на ⟨D⟩, то H отвергает, и D останавливается. Оба случая противоречивы, поэтому машины H нет. Построение D из H — то самое преобразование, которое делает функция `trouble` из урока, а запись ⟨M⟩ — свиток из модели.',
        'Let H be a machine that, for any pair (⟨M⟩, w), where ⟨M⟩ is the record of a machine M, halts and accepts if M halts on input w and rejects otherwise. Build a machine D that, on input ⟨M⟩, runs H on the pair (⟨M⟩, ⟨M⟩) and, if H accepted, enters an endless loop, and if it rejected, halts. Consider D on input ⟨D⟩. If D halts on ⟨D⟩, then H accepts (⟨D⟩, ⟨D⟩), and by construction D loops; if D does not halt on ⟨D⟩, then H rejects, and D halts. Both cases are contradictory, so there is no machine H. Building D from H is exactly the transformation the function `trouble` of the lesson performs, and the record ⟨M⟩ is the scroll of the model.') },
    text('quiz-intro',
      'Соберите доказательство сами и проверьте, понятно ли, где в нём работает каждое предположение.',
      'Put the proof together yourself and check that it is clear where each supposition does its work.',
      'practice'),
    quiz('proof-quiz', [PROOF_ORDER.id, 'csintro.m15.q2-where'], bi('Доказательство по шагам', 'The proof step by step')),
    text('wait-intro',
      'Может быть, без предсказателя можно обойтись, если запустить программу и подождать, пока она остановится? Модуль `halting` выполняет программы крошечного языка и прекращает выполнение, когда число шагов достигает заданного предела. Попробуйте на нём три программы.',
      'Perhaps we can do without a predictor by running the program and waiting for it to halt? The module `halting` runs programs of a tiny language and stops them when the number of steps reaches a given limit. Try three programs with it.',
      'practice'),
    code('wait', WAIT),
    text('wait-meaning',
      'Программа `long` останавливается после 5000 проходов цикла, а это 15 001 шаг, и при пределе в 1000 шагов функция `run` ещё не может этого увидеть. Увеличив предел, вы её дождались. Программа `forever` уменьшает нечётное число на два и проскакивает нуль, поэтому не остановится никогда, но при любом пределе ответ один и тот же: «ещё работает». Ожидание может подтвердить, что программа остановилась, и никогда не может подтвердить, что она зависла. Такой проверяльщик отвечает «да», когда ответ «да», а в остальных случаях не отвечает никогда, и это не решение задачи распознавания.',
      'The program `long` halts after 5000 passes of its loop, which is 15,001 steps, and with a limit of 1000 steps the function `run` cannot see this yet. By raising the limit you waited for it. The program `forever` decreases an odd number by two and jumps over zero, so it never halts, but with any limit the answer is the same: “still running”. Waiting can confirm that a program halted and can never confirm that it hung. Such a checker answers yes when the answer is yes and otherwise never answers, and that is not a solution of a decision problem.',
      'explain'),
    quiz('exit', ['csintro.m15.q2-wait']),
  ],
};
