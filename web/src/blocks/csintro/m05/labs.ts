// The labs of module 5: 5.L1 «Турникеты депо» (csintro.m05.lab-depot) and
// 5.L2 «Угадай число» (csintro.m05.lab-guess).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import type { DialogTest } from '../layer';
import { code, howto, text, type CsTask } from '../shared';
import { S, both } from '../sources';
import { hiddenCases, shownCases } from './gen';

/** The reference of the depot lab: after every event, the number of people inside, or ERROR for an exit nobody entered for. */
export function depotRef(lines: string[]): string {
  const k = Number(lines[0]);
  let inside = 0;
  const out: string[] = [];
  for (const e of lines.slice(1, 1 + k)) {
    if (e === '+') inside++;
    else if (inside === 0) {
      out.push('ERROR');
      continue;
    } else inside--;
    out.push(String(inside));
  }
  return out.join('\n');
}

function stream(r: (lo: number, hi: number) => number, valid: boolean): string[] {
  const k = r(1, 12);
  const ev: string[] = [];
  let inside = 0;
  for (let i = 0; i < k; i++) {
    const plus = valid ? inside === 0 || r(0, 2) > 0 : r(0, 1) === 0;
    ev.push(plus ? '+' : '-');
    inside = Math.max(0, inside + (plus ? 1 : -1));
  }
  if (!valid && !depotRef([String(k), ...ev]).includes('ERROR')) ev[0] = '-';
  return [String(k), ...ev];
}

const DEPOT_GOOD = 'k = int(input())\ninside = 0\nfor i in range(k):\n    event = input()\n    if event == \'+\':\n        inside = inside + 1\n        print(inside)\n    elif inside == 0:\n        print(\'ERROR\')\n    else:\n        inside = inside - 1\n        print(inside)\n';

export const LAB_TASKS: CsTask[] = [
  {
    id: 'csintro.m05.lab-depot',
    title: bi('Счётчик салона по турникету', 'The car counter by the turnstile'),
    prompt: bi(
      'Программа получает в первой строке число событий k, а затем k строк: `+`, когда пассажир вошёл, и `-`, когда вышел. После каждого события она печатает, сколько человек сейчас внутри. Если приходит `-`, когда внутри никого нет, турникет ошибся: программа печатает `ERROR`, число людей остаётся нулём, и подсчёт продолжается со следующего события. При k, равном 0, программа ничего не печатает.',
      'The program gets the number of events k in the first line, and then k lines: `+` when a passenger got on and `-` when one got off. After every event it prints how many people are inside now. If a `-` comes when nobody is inside, the turnstile has made a mistake: the program prints `ERROR`, the number of people stays zero, and counting goes on with the next event. When k is 0, the program prints nothing.'),
    starter: { ru: 'k = int(input())\ninside = 0\n# прочитайте k событий и после каждого напечатайте число людей внутри\n', en: 'k = int(input())\ninside = 0\n# read k events and after each one print the number of people inside\n' },
    stdin: ['4', '+', '+', '-', '+'],
    tests: [
      { kind: 'io', id: 'stream', cases: [...shownCases([['0'], ['4', '+', '+', '-', '+'], ['1', '+']], depotRef), ...hiddenCases(5051, 24, (r) => stream(r, true), depotRef)] },
      { kind: 'io', id: 'error', cases: [...shownCases([['2', '-', '+'], ['5', '+', '-', '-', '+', '+']], depotRef), ...hiddenCases(5052, 6, (r) => stream(r, false), depotRef)] },
    ],
    pass: [DEPOT_GOOD, 'k = int(input())\ninside = 0\nn = 0\nwhile n < k:\n    event = input()\n    n += 1\n    if event == \'-\' and inside == 0:\n        print(\'ERROR\')\n    else:\n        if event == \'+\':\n            inside += 1\n        else:\n            inside -= 1\n        print(inside)\n'],
    fail: [
      'k = int(input())\ninside = 0\nfor i in range(k):\n    event = input()\n    if event == \'+\':\n        inside = inside + 1\n    else:\n        inside = inside - 1\n    print(inside)\n',
      'k = int(input())\ninside = 0\nfor i in range(k):\n    event = input()\n    if event == \'+\':\n        inside = inside + 1\n    elif inside == 0:\n        print(\'ERROR\')\n    else:\n        inside = inside - 1\nprint(inside)\n',
      'k = int(input())\ninside = 0\nfor i in range(k - 1):\n    event = input()\n    if event == \'+\':\n        inside = inside + 1\n        print(inside)\n    elif inside == 0:\n        print(\'ERROR\')\n    else:\n        inside = inside - 1\n        print(inside)\n',
      'k = int(input())\ninside = 0\nfor i in range(k):\n    event = input()\n    if event == \'+\':\n        inside = inside + 1\n    else:\n        inside = inside - 1\n    if inside < 0:\n        print(\'ERROR\')\n    else:\n        print(inside)\n',
    ],
  },
  {
    id: 'csintro.m05.lab-guess',
    title: bi('Угадай число', 'Guess the number'),
    prompt: bi(
      'Игрок задумал целое число от 1 до 100. Программа печатает свою догадку, а игрок отвечает одним знаком: `>`, если задуманное число больше, `<`, если меньше, и `=`, если программа угадала. Напишите программу, которая всегда угадывает не больше чем за 7 вопросов. Проверка сыграет с ней 50 раз, и подставной игрок будет отвечать честно. Догадку печатайте числом: догадкой игрок считает последнее число в напечатанной строке. Когда игрок ответил `=`, программа должна закончиться.',
      'The player has thought of a whole number from 1 to 100. The program prints its guess, and the player answers with one sign: `>` if the number is greater, `<` if it is smaller, and `=` if the program has guessed it. Write a program that always guesses it in at most 7 questions. The check will play 50 games with it, and the stand-in player will answer honestly. Print the guess as a number: the player takes the last number in the printed line as the guess. When the player has answered `=`, the program must end.'),
    starter: { ru: 'lo = 1\nhi = 100\n# задуманное число где-то между lo и hi включительно\nguess = 50\nprint(guess)\nanswer = input()\n', en: 'lo = 1\nhi = 100\n# the secret number is somewhere between lo and hi inclusive\nguess = 50\nprint(guess)\nanswer = input()\n' },
    layers: ['csintro'],
    tests: [{ kind: 'layer:csintro.dialog', id: 'game', lo: 1, hi: 100, limit: 7, secrets: [1, 100, 50, 64, 37], count: 45 } satisfies DialogTest],
    pass: [
      "lo = 1\nhi = 100\nanswer = ''\nwhile answer != '=':\n    guess = (lo + hi) // 2\n    print(guess)\n    answer = input()\n    if answer == '>':\n        lo = guess + 1\n    elif answer == '<':\n        hi = guess - 1\n",
      "lo, hi = 1, 100\nwhile True:\n    guess = (lo + hi + 1) // 2\n    print('Is it', guess)\n    a = input()\n    if a == '=':\n        break\n    if a == '>':\n        lo = guess + 1\n    else:\n        hi = guess - 1\n",
    ],
    fail: [
      "guess = 1\nwhile True:\n    print(guess)\n    if input() == '=':\n        break\n    guess = guess + 1\n",
      "lo = 1\nhi = 100\nanswer = ''\nwhile answer != '=':\n    guess = (lo + hi) // 2\n    print(guess)\n    answer = input()\n    if answer == '>':\n        lo = guess\n    elif answer == '<':\n        hi = guess\n",
      "guess = 50\nstep = 10\nwhile True:\n    print(guess)\n    a = input()\n    if a == '=':\n        break\n    if a == '>':\n        guess = guess + step\n    else:\n        guess = guess - 1\n",
    ],
  },
];

const [depot, guess] = LAB_TASKS;

export const LAB_DEPOT: Lesson = {
  id: 'csintro.m05.lab-depot',
  block: 'csintro',
  title: bi('Лабораторная: турникеты депо', 'Lab: the depot turnstiles'),
  summary: bi('Программа считает пассажиров в салоне по потоку событий турникета и замечает противоречивые данные.', 'A program counts the passengers in a car from the stream of turnstile events and notices contradictory data.'),
  introduces: [],
  uses: ['csintro.for-loop', 'csintro.while-loop', 'csintro.if-else', 'csintro.input', 'csintro.variable', 'csintro.off-by-one'],
  tier: 'core',
  minutes: 30,
  sources: both(S.pythonControl, S.pythonIntro),
  sections: [
    text('situation',
      'Турникет у дверей трамвая сообщает о каждом пассажире: `+` значит «вошёл», `-` значит «вышел». Диспетчеру депо нужно в любой момент знать, сколько человек едет в вагоне, поэтому программа печатает новое число после каждого события, а не только в конце. Турникеты иногда ошибаются и сообщают о выходе из пустого вагона. Отрицательное число пассажиров диспетчера запутает, поэтому на таком событии программа печатает `ERROR` и считает, что в вагоне по-прежнему никого нет.',
      'The turnstile at the door of a tram reports every passenger: `+` means “got on”, `-` means “got off”. The depot dispatcher needs to know at any moment how many people are riding in the car, so the program prints a new number after every event, not only at the end. Turnstiles sometimes make mistakes and report someone getting off an empty car. A negative number of passengers would confuse the dispatcher, so on such an event the program prints `ERROR` and assumes the car is still empty.',
      'hook'),
    howto('howto-goals',
      'У задания две цели, и проверка показывает каждую отдельно. Первая цель, «stream», проверяет подсчёт на правильных потоках событий: на трёх видимых и двух десятках скрытых, среди которых есть и пустой поток. Вторая цель, «error», проверяет потоки, в которых встречается выход из пустого вагона. Сначала добейтесь первой цели, потом второй, и не забудьте проверить границы: пустой поток и событие `-` самым первым.',
      'The task has two goals, and the check shows each of them separately. The first goal, “stream”, checks the counting on correct streams of events: on three visible ones and two dozen hidden ones, the empty stream among them. The second goal, “error”, checks streams in which someone gets off an empty car. Reach the first goal first, then the second, and do not forget to check the boundaries: the empty stream and a `-` as the very first event.'),
    code('depot', depot, { step: 'practice' }),
  ],
};

export const LAB_GUESS: Lesson = {
  id: 'csintro.m05.lab-guess',
  block: 'csintro',
  title: bi('Лабораторная: угадай число', 'Lab: guess the number'),
  summary: bi('Программа угадывает задуманное число от 1 до 100 не больше чем за семь вопросов, а проверка играет с ней пятьдесят раз.', 'A program guesses a secret number from 1 to 100 in at most seven questions, and the check plays fifty games with it.'),
  introduces: [],
  uses: ['csintro.while-loop', 'csintro.if-else', 'csintro.input', 'csintro.variable', 'csintro.condition'],
  tier: 'core',
  minutes: 25,
  sources: both(S.pythonControl, S.pythonBuiltins),
  sections: [
    text('situation',
      'В комнате отдыха депо водители играют в старую игру: один задумывает число от 1 до 100, другой угадывает, а первый отвечает только «больше», «меньше» или «угадал». Опытный игрок никогда не тратит больше семи вопросов. Ваша программа должна играть так же хорошо: в любой игре угадывать число не больше чем за семь вопросов.\n\nПрограмма не знает заранее, что ответит игрок, поэтому строки для `input()` нельзя заготовить списком, как в прошлых задачах: каждый ответ зависит от догадки. Проверка играет с программой сама. Она подменяет `print` и `input`: запоминает последнее число, которое напечатала программа, и на каждый вызов `input()` отвечает знаком `>`, `<` или `=`.',
      'In the rest room of the depot the drivers play an old game: one thinks of a number from 1 to 100, the other guesses, and the first answers only “greater”, “smaller” or “got it”. An experienced player never spends more than seven questions. Your program has to play just as well: in any game it must guess the number in at most seven questions.\n\nThe program does not know in advance what the player will answer, so the lines for `input()` cannot be prepared as a list, as in the earlier tasks: each answer depends on the guess. The check plays with the program itself. It replaces `print` and `input`: it remembers the last number the program printed and answers every call of `input()` with the sign `>`, `<` or `=`.',
      'hook'),
    howto('howto-play',
      'Нажмите «Запустить» и сыграйте с программой сами: задумайте число и отвечайте в поле ввода знаками `>`, `<` и `=`. Когда программа будет играть правильно, нажмите «Проверить». Если какая-то игра не уложилась в семь вопросов, в отчёте будет задуманное число и то, что программа успела напечатать.',
      'Press Run and play with the program yourself: think of a number and answer in the input field with the signs `>`, `<` and `=`. When the program plays correctly, press Check. If some game did not fit into seven questions, the report shows the secret number and what the program managed to print.'),
    { ...text('hint',
      'Эта подсказка пригодится, если решение не получается. Держите две границы: `lo` обозначает наименьшее число, которое ещё может быть задумано, а `hi` обозначает наибольшее. Каждый ответ игрока отрезает часть промежутка: после `>` числа до догадки включительно уже не подходят, после `<` не подходят числа от догадки и выше. Если каждый раз спрашивать середину промежутка и после ответа `>` или `<` отбрасывать и саму догадку, промежуток сокращается не меньше чем вдвое: из 100 чисел остаётся не больше 50, потом 25, 12, 6, 3 и 1. Поэтому седьмой вопрос задаётся уже про единственное оставшееся число. В модуле 9 этот приём получит своё имя, и вы посчитаете, сколько вопросов нужно для миллиона чисел.',
      'A hint, if you are stuck. Keep two bounds: `lo`, the smallest number that may still be the secret, and `hi`, the largest. Each answer of the player cuts away part of the range: after `>` the numbers up to and including the guess no longer fit, after `<` the numbers from the guess upward no longer fit. If you always ask the middle of the range and after the answer `>` or `<` also throw away the guess itself, the range shrinks at least by half: of 100 numbers no more than 50 remain, then 25, 12, 6, 3 and 1. So the seventh question is already asked about the only number left. In module 9 this technique will get its name, and you will work out how many questions a million numbers need.'), detail: true },
    code('guess', guess, { step: 'practice' }),
  ],
};
