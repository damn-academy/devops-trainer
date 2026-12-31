// Lab 4.L «Свет в читальном зале» (csintro.m04.lab-light): the light rule
// written as a formula (checked over all 16 combinations), then built as a
// circuit of at most six gates.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, text } from '../shared';
import { gates } from './models/gates';
import { R } from './refs';
import { LAB_FORMULA } from './tasks';

export const LAB: Lesson = {
  id: 'csintro.m04.lab-light',
  block: 'csintro',
  title: bi('Лабораторная: свет в читальном зале', 'Lab: the light in the reading room'),
  summary: bi('Правило освещения библиотеки записывается формулой, которую проверка сверяет с правилом на всех 16 сочетаниях, а затем собирается схемой не больше чем из шести вентилей.', 'The lighting rule of the library is written as a formula, which the check compares with the rule on all 16 combinations, and then built as a circuit of at most six gates.'),
  introduces: [],
  uses: ['csintro.and-or-not', 'csintro.truth-table', 'csintro.boolean-algebra-laws', 'csintro.de-morgan', 'csintro.logic-gate'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pyBool], en: [R.pyBool] },
  sections: [
    text('situation',
      'Электрик библиотеки Брегенца-на-Лете ждёт от вас две вещи. Во-первых, ему нужна формула, по которой он проверит, верно ли понимает правило: «Свет включается, если в зале кто-то есть и на улице темно, или если нажат ручной выключатель, но никогда во время ночной охраны». Во-вторых, ему нужна схема для щитка. Щиток маленький, и в него помещается не больше шести вентилей, поэтому схему придётся упростить до того, как её собирать.',
      'The electrician of the library of Bregenz-on-Lethe expects two things from you. The first is a formula by which he can check his understanding of the rule: “The light comes on if someone is in the room and it is dark outside, or if the manual switch is pressed, but never during the night guard.” The second is a circuit for the switchboard. The switchboard is small and holds at most six gates, so the circuit has to be simplified before it is built.',
      'hook'),
    howto('howto-goals',
      'В лабораторной три цели. Первая засчитывается, когда формула в редакторе проходит проверку: проверка подставляет в первые строки программы все 16 сочетаний единиц и нулей и сравнивает напечатанный ответ с правилом. Вторая засчитывается, когда схема в редакторе вентилей зажигает лампу L в тех и только в тех строках таблицы, где этого требует правило. Третья засчитывается, если в схеме не больше шести вентилей. Под редактором вентилей видна таблица из 16 строк, и строки, в которых схема расходится с правилом, отмечены.',
      'The lab has three goals. The first counts when the formula in the editor passes the check: the check puts all 16 combinations of ones and zeros into the first lines of the program and compares the printed answer with the rule. The second counts when the circuit in the gate editor lights lamp L in exactly the rows of the table where the rule requires it. The third counts if the circuit has at most six gates. Under the gate editor you see a table of 16 rows, and the rows where the circuit disagrees with the rule are marked.'),
    code('formula', LAB_FORMULA, { step: 'practice' }),
    text('circuit-intro',
      'Если формула прошла проверку, её можно перевести в схему напрямую: каждая операция `and`, `or` и `not` становится одним вентилем, а скобки показывают, какой вентиль получает сигнал от какого. Чем короче формула, тем меньше вентилей понадобится, поэтому длинную формулу сначала упростите по законам из урока 4.2.',
      'If the formula has passed the check, it can be turned straight into a circuit: each operation `and`, `or` and `not` becomes one gate, and the brackets show which gate gets its signal from which. The shorter the formula, the fewer the gates, so simplify a long formula first by the laws of lesson 4.2.',
      'practice'),
    gates('light', {
      id: 'csintro.m04.gates-light',
      task: 'light',
      title: bi('Схема для щитка', 'A circuit for the switchboard'),
      prompt: bi('Соберите схему по правилу читального зала не больше чем из шести вентилей. Переключатель P включён, когда в зале есть люди, D включён, когда на улице темно, M включён, когда нажат ручной выключатель, а G включён во время ночной охраны. Лампа L изображает свет в зале.', 'Build a circuit for the rule of the reading room from at most six gates. Switch P is on when people are in the room, D is on when it is dark outside, M is on when the manual switch is pressed, and G is on during the night guard. Lamp L stands for the light in the room.'),
      names: { P: bi('люди в зале', 'people in the room'), D: bi('темно', 'dark'), M: bi('выключатель', 'switch'), G: bi('охрана', 'guard'), L: bi('свет', 'light') },
    }, 'practice'),
  ],
};
