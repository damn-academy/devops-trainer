// Lesson 4.1 «Истина как значение» (csintro.boolean): the switches model,
// True and False in Python, AND, OR, NOT and the truth table.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { T41_NAND, T41_OR, T41_RUN } from './tasks';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L1_QUIZ: QuizItem[] = [
  predict('csintro.m04.q1-predict', ask, 'print(True and not False)\nprint(False or not True)\n', {
    options: options('True\nFalse', ['False\nFalse', bi('В первой строке `not False` даёт True, а формула True and True тоже даёт True, поэтому первая строка напечатает True.', 'In the first line `not False` gives True, and True and True is True as well.')], ['True\nTrue', bi('Во второй строке `not True` даёт False, а формула False or False тоже даёт False, потому что ни одна из её частей не истинна.', 'In the second line `not True` gives False, and False or False is False: neither part is true.')]),
    concepts: ['csintro.and-or-not', 'csintro.boolean-value'],
  }),
  mcq('csintro.m04.q1-series', bi('Два выключателя стоят на одном проводе один за другим. При каком положении выключателей горит лампа?', 'Two switches sit on one wire one after the other. In which position of the switches is the lamp lit?'),
    options(
      [bi('Только когда замкнуты оба выключателя', 'Only when both switches are closed'), bi('Верно: току нужно пройти через оба выключателя по очереди, поэтому такое соединение работает как И.', 'Correct: the current has to pass through both switches in turn, so this circuit works as AND.')],
      [bi('Когда замкнут хотя бы один выключатель', 'When at least one switch is closed'), bi('Так работают выключатели на параллельных путях. Здесь путь у тока один, и любой разомкнутый выключатель его разрывает.', 'That is how switches on parallel paths work. Here the current has only one path, and any open switch breaks it.')],
      [bi('Когда замкнут ровно один выключатель', 'When exactly one switch is closed'), bi('Если замкнут один выключатель, второй всё ещё разрывает провод, и лампа не горит.', 'If one switch is closed, the other still breaks the wire, and the lamp stays dark.')],
    ),
    { concepts: ['csintro.and-or-not'] }),
  mcq('csintro.m04.q1-rows', bi('Сколько строк в таблице истинности формулы с тремя буквами a, b и c?', 'How many rows are in the truth table of a formula with three letters a, b and c?'),
    options(
      [bi('8', '8'), bi('Каждая буква бывает True или False, и сочетания удваиваются с каждой новой буквой: 2 · 2 · 2 = 8.', 'Each letter is True or False, and the combinations double with each new letter: 2 · 2 · 2 = 8.')],
      [bi('6', '6'), bi('Число 6 получается сложением 2 + 2 + 2, но сочетания не складываются, а умножаются: каждая строка для a и b превращается в две, с c = True и с c = False.', '6 is 2 + 2 + 2, but combinations multiply rather than add: each row for a and b gets c = True and c = False.')],
      [bi('3', '3'), bi('Одной строки на каждую букву не хватит, потому что строка таблицы описывает целое сочетание значений всех трёх букв.', 'One row per letter is not enough: a row of the table is a whole combination of the values of all the letters.')],
    ),
    { concepts: ['csintro.truth-table'] }),
];

export const L1: Lesson = {
  id: 'csintro.boolean',
  block: 'csintro',
  title: bi('Истина как значение', 'Truth as a value'),
  summary: bi(
    'Выключатели и лампа показывают три основные логические операции: И, ИЛИ и НЕ. Урок вводит логические значения True и False, таблицу истинности и первые формулы на Python.',
    'Switches and a lamp show the three basic logical operations: AND, OR and NOT. The lesson introduces the Boolean values True and False, the truth table and the first formulas in Python.',
  ),
  introduces: ['csintro.boolean-value', 'csintro.and-or-not', 'csintro.truth-table'],
  uses: ['csintro.program', 'csintro.print', 'csintro.computation', 'csintro.bit'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pyBool, R.pyCompare], en: [R.pyBool, R.pyCompare] },
  sections: [
    text('situation',
      'Библиотека Брегенца-на-Лете меняет освещение читального зала, и электрику дали правило: «Свет включается, если в зале кто-то есть и на улице темно, или если нажат ручной выключатель, но никогда во время ночной охраны». Электрик прочитал его трижды и задал вопросы, на которые правило не отвечает с первого взгляда. Горит ли свет, если нажат выключатель, а на улице день? А если идёт охрана и кто-то нажал выключатель?\n\nСлова «и», «или» и «не» в обычной речи звучат по-разному в разных фразах, и человек достраивает смысл по догадке. Схема из проводов и выключателей ничего не достраивает: она либо пропускает ток, либо нет. В этом модуле мы научимся записывать такие правила так же точно, как работает схема, затем упрощать их по законам и наконец собирать из них устройство, которое складывает числа. Начнём с трёх самых простых схем.',
      'The library of Bregenz-on-Lethe is changing the lighting of its reading room, and the electrician has been given a rule: “The light comes on if someone is in the room and it is dark outside, or if the manual switch is pressed, but never during the night guard.” The electrician read it three times and asked questions the rule does not answer at first sight. Is the light on if the switch is pressed and it is daytime? And if the guard is on and someone presses the switch?\n\nThe words “and”, “or” and “not” sound different in different everyday sentences, and a person fills in the meaning by guessing. A circuit of wires and switches guesses nothing: it either lets current through or it does not. In this module we learn to write such rules as exactly as a circuit works, then to simplify them by laws, and finally to build from them a device that adds numbers. We start with the three simplest circuits.',
      'hook'),
    text('model-intro',
      'На схеме ниже батарея, лампа и выключатели. Ток может дойти от батареи до лампы только по замкнутому пути, и тогда схема показывает его точками, которые бегут по проводу. Выключатели можно соединить тремя способами: один за другим на одном проводе, на двух параллельных путях или заменить кнопкой, которую пружина держит замкнутой, пока на неё не нажали. Для каждого способа попробуйте все положения выключателей и следите за таблицей справа: каждое сочетание, которое вы попробовали, заполняет свою строку.',
      'The diagram below has a battery, a lamp and switches. Current can get from the battery to the lamp only along a closed path, and then the diagram shows it as dots running along the wire. The switches can be joined in three ways: one after the other on one wire, on two parallel paths, or replaced with a button that a spring keeps closed until it is pressed. For each way, try every position of the switches and watch the table on the right: each combination you try fills its own row.',
      'look'),
    { id: 'switches', kind: 'explainer', step: 'look', explainer: 'csintro.switches',
      howto: bi('Кнопки «Щёлкнуть выключателем A» и «Щёлкнуть выключателем B» над схемой переключают выключатели, а кнопка «Шаг вперёд» показывает, дойдёт ли ток до лампы. Переключатель «Как соединены выключатели» собирает другую цепь. Перед некоторыми щелчками схема спросит, что будет с лампой. Щелчок по любой части схемы открывает карточку с её объяснением.', 'The buttons “Flip switch A” and “Flip switch B” above the diagram flip the switches, and “Step forward” shows whether the current reaches the lamp. The control “How the switches are joined” builds another circuit. Before some flips the diagram asks what will happen to the lamp. A click on any part of the diagram opens a card that explains it.') },
    text('values',
      'Каждый выключатель и лампа в этих схемах бывают только в двух положениях: замкнут или разомкнут, горит или не горит. Удобно записывать их как 1 и 0 или как «истина» и «ложь»: «выключатель A замкнут» либо истинно, либо ложно, третьего не дано. Величина, у которой есть только эти два варианта, называется **логическим значением**. В Python их два, и пишутся они с большой буквы: `True` (истина) и `False` (ложь). Логические значения получаются, например, при сравнении чисел: `3 > 2` даёт `True`, а `2 > 3` даёт `False`.\n\nТри схемы показали три операции над логическими значениями. Когда выключатели стоят один за другим, лампа горит, только если замкнуты оба. Такая операция называется **И** (в Python `and`): `a and b` истинно, только когда истинны и `a`, и `b`. Когда выключатели стоят на параллельных путях, лампе хватает одного замкнутого выключателя. Эта операция называется **ИЛИ** (`or`): `a or b` истинно, когда истинно хотя бы одно из двух значений, в том числе оба сразу. Кнопка с пружиной переворачивает сигнал: когда кнопка нажата, лампа не горит, а когда отпущена, горит. Эта операция называется **НЕ** (`not`): `not a` истинно, когда `a` ложно.\n\nСамый надёжный способ описать такую операцию — перечислить все сочетания входов и ответ для каждого из них. Такой перечень называется **таблицей истинности**, и вы заполняли её щелчками: в таблице по строке на каждое сочетание, а в последнем столбце стоит ответ. У двух входов четыре сочетания, у трёх входов их восемь, и с каждым новым входом сочетаний становится вдвое больше. Обычная речь иногда понимает «или» как «одно из двух, но не оба», а таблица ИЛИ на этот счёт однозначна: при двух замкнутых выключателях лампа горит.',
      'Every switch and the lamp in these circuits have only two positions: closed or open, lit or dark. It is handy to write them as 1 and 0, or as “true” and “false”: “switch A is closed” is either true or false, with no third option. A quantity that has only these two options is called a **Boolean value**. Python has two of them, written with a capital letter: `True` and `False`. Boolean values come, for example, from comparing numbers: `3 > 2` gives `True`, and `2 > 3` gives `False`.\n\nThe three circuits showed three operations on Boolean values. When the switches stand one after the other, the lamp is lit only if both are closed: this is **AND** (in Python `and`), and `a and b` is true only when both `a` and `b` are true. When the switches stand on parallel paths, one is enough: this is **OR** (`or`), and `a or b` is true when at least one of the two is true, both at once included. The button with a spring turns the signal over: pressed, the lamp is dark; released, it is lit. This is **NOT** (`not`), and `not a` is true when `a` is false.\n\nThe surest way to describe such an operation is to list every combination of inputs and the answer for each. This is the **truth table** you filled in by clicking: one row per combination and the answer in the last column. Two inputs have four combinations, three have eight, and each new input doubles them. Everyday speech sometimes takes “or” as “one of the two but not both”, but the table of OR is clear on this point: with both switches closed, the lamp is lit.',
      'explain'),
    text('predict-intro',
      'Теперь посмотрим на те же операции в Python. Прежде чем запускать программу ниже, предскажите, что напечатают две её строки. Python вычисляет сначала `not`, а потом `and` и `or`, поэтому `True and not False` значит `True and (not False)`.',
      'Now let us look at the same operations in Python. Before running the program below, predict what its two lines print. Python works out `not` first and then `and` and `or`, so `True and not False` means `True and (not False)`.',
      'try'),
    quiz('predict', ['csintro.m04.q1-predict'], bi('Предскажите', 'Predict')),
    code('run', T41_RUN, { step: 'try' }),
    text('tables-intro',
      'Таблицу истинности можно напечатать программой. В заготовках ниже первые две строки уже перебирают все четыре сочетания `a` и `b`, а как они это делают, курс объяснит в модуле 5; менять их не нужно. От вас требуется написать формулу в третьей строке. Проверка сравнит всю напечатанную таблицу с эталоном.',
      'A truth table can be printed by a program. In the templates below the first two lines already go through all four combinations of `a` and `b`; how they do it, the course explains in module 5, and you do not need to change them. Your part is the formula in the third line. The check compares the whole printed table with the reference.',
      'practice'),
    code('table-or', T41_OR, { step: 'practice' }),
    code('table-not-and', T41_NAND, { step: 'practice' }),
    text('next',
      'Правило читального зала теперь можно было бы записать формулой из `and`, `or` и `not`, но первая попытка обычно выходит длинной и запутанной. В следующем уроке мы увидим, что с такими формулами можно обращаться как с алгебраическими: у них есть законы, по которым одну запись можно заменить другой, более короткой, и при этом таблица истинности не изменится.',
      'The rule of the reading room could now be written as a formula of `and`, `or` and `not`, but the first attempt usually comes out long and tangled. In the next lesson we see that such formulas can be handled like algebra: they have laws by which one form can be replaced with another, shorter one, while the truth table stays the same.'),
    quiz('exit', ['csintro.m04.q1-series', 'csintro.m04.q1-rows']),
  ],
};
