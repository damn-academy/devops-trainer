// Lab 15.L «Проверяльщик, которого не может быть» (csintro.m15.lab-halting):
// goal 1, an approximate halting analyser for the tiny language, checked on
// 30 programs drawn from the seed; goal 2, a program on which a planted
// analyser (one of five, chosen by the learner and the task) is wrong. Both
// are judged by the layer csintro.halting (layer.ts).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, text } from '../shared';
import { R } from '../m14/refs';
import { uses } from '../m14/uses';
import { LAB_ANALYSE, LAB_FOOL } from './tasks';

export const LAB: Lesson = {
  id: 'csintro.m15.lab-halting',
  block: 'csintro',
  title: bi('Лабораторная: проверяльщик, которого не может быть', 'Lab: the checker that cannot exist'),
  summary: bi('Точного проверяльщика зависаний не бывает, но приближённый написать можно. Вы напишете анализатор для крошечного языка, который никогда не ошибается, а когда не уверен, говорит «не знаю», а затем построите программу, на которой ошибается чужой, слишком самоуверенный анализатор.', 'An exact checker for hanging does not exist, but an approximate one can be written. You will write an analyser for a tiny language that is never wrong and says “I don’t know” when it is not sure, and then build a program on which someone else’s overconfident analyser is wrong.'),
  introduces: [],
  uses: uses('halting-problem', 'undecidable', 'self-reference', 'reduction-undecidability', 'rice-theorem', 'decidable', 'function', 'string', 'if-else', 'while-loop', 'infinite-loop'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.turing1936, R.rice1953], en: [R.turing1936, R.rice1953] },
  sections: [
    text('situation',
      'Руководитель из урока 15.1 смирился: точного проверяльщика не будет. Но расписание табло пишут на крошечном языке, где есть только присваивания целых чисел, `if` и `else`, цикл `while True:` и `break`, и для таких программ кое-что можно сказать наверняка. В первой задаче вы напишете приближённый анализатор, который не ошибается никогда, а когда не уверен, отвечает «не знаю». Вторая задача обратная: в команде уже есть пять наивных анализаторов, и каждый из них слишком уверен в себе. Один из них достанется вам, и вам нужно построить программу, на которой он ошибётся, так же как `trouble` из урока 15.2 ставила в тупик предсказателя.',
      'The manager of lesson 15.1 has accepted it: there will be no exact checker. But the timetable of the displays is written in a tiny language with only assignments of whole numbers, `if` and `else`, the loop `while True:` and `break`, and for such programs some things can be said for certain. Your first task is an approximate analyser that is never wrong and answers “I don’t know” when it is not sure. The second task is the reverse: the team already has five naive analysers, each too sure of itself. One of them will be yours, and you need to build a program on which it is wrong, just as `trouble` in lesson 15.2 cornered the predictor.',
      'hook'),
    howto('goals',
      'В лабораторной две цели. Первая засчитывается, когда функция `analyse` на 30 программах, выбранных случайно, ни разу не ошибается, а на программах без цикла, на циклах без `break` и на коротких обратных отсчётах даёт определённый ответ `"halts"` или `"loops"`. Вторая засчитывается, когда функция `fool` возвращает программу крошечного языка, на которой доставшийся вам анализатор отвечает неверно. Какой анализатор достался, проверка сообщит после первой попытки, и при следующих попытках он не меняется. Правило любого анализатора печатает функция `help`, например `help(ANALYSERS[0])`.',
      'The lab has two goals. The first counts when the function `analyse` is never wrong on 30 programs chosen at random and gives a definite answer `"halts"` or `"loops"` on programs without a loop, on loops without `break` and on short countdowns. The second counts when the function `fool` returns a program of the tiny language on which the analyser you got answers wrongly. The check tells you which analyser you got after the first attempt, and it does not change on later attempts. `help` prints the rule of each analyser, for example `help(ANALYSERS[0])`.'),
    code('analyse', LAB_ANALYSE, { step: 'practice' }),
    text('fool-intro',
      'Теперь перейдите к обратной задаче. Подумайте, на какой признак смотрит ваш анализатор и какую программу этот признак описывает неверно: цикл с `break`, который никогда не срабатывает, или долгий счёт, который всё-таки кончается.',
      'Now turn to the reverse task. Think about which feature your analyser looks at and which program that feature describes wrongly: a loop with a `break` that never fires, or a long count that does end after all.',
      'practice'),
    code('fool', LAB_FOOL, { step: 'practice' }),
    text('meaning',
      'Ваш анализатор ни разу не ошибается, потому что может ответить «не знаю». Анализаторы, которые всегда отвечают определённо, обязательно на чём-то ошибаются, и вы это показали на практике. Проблема остановки говорит, что так будет с любым анализатором для полного языка: можно ошибаться реже, можно чаще отвечать определённо, но нельзя одновременно никогда не ошибаться и всегда отвечать.',
      'Your analyser is never wrong because it can say “I don’t know”. Analysers that always answer definitely are bound to be wrong on something, and you have shown this in practice. The halting problem says this holds for any analyser of a full language: one can be wrong less often, one can answer definitely more often, but one cannot both never be wrong and always answer.',
      'explain'),
  ],
};
