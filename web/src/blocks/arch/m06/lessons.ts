// Lessons of module 6 «Логика и булева алгебра» (plan §6, module 6): the
// truth table and the three basic gates on the press interlock, Boole's
// algebra and De Morgan's laws on the scales of formulas, everything from
// NAND, Karnaugh maps on one segment of a display, the multiplexer, the
// decoder and the shared line, delay, the critical path and glitches, the
// lab with the decimal display, and the module quiz. Every circuit task is
// checked by the logic engine against a spec (logic-specs.ts); on a phone
// the same task is to fill in the truth table.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { ex, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { BCD7_START, PARITY_CHAIN } from './logic-specs';
import { BUS, CRIT, DEMORGAN, DIGIT7, FINAL_IDS, GLITCH, GROUP4, MUX8, NOR_NOT, ROWS, SERIES, XOR_BUG } from './quiz';
import { both, M6, S } from './sources';

const NB = '\u00a0';

const editor = (id: string, props: LogicEditorProps, title?: [string, string]): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'logic.editor', props, ...(title ? { title: bi(...title) } : {}),
});

// ── the editors ──

export const PRESS_EDITOR: LogicEditorProps = {
  id: 'arch.m06.press',
  demo: 'arch.m06.press-demo',
  spec: 'arch.m06.press',
  palette: ['and', 'or', 'not'],
  phoneTask: 'table',
  task: bi(
    'Соберите схему блокировки пресса из вентилей И, ИЛИ и НЕ. Входы: l и r — кнопки левой и правой руки (1, когда нажата), o — датчик дверцы (1, когда дверца открыта), k — ключ наладки (1, когда повёрнут). Выход press должен быть 1, когда обе кнопки нажаты и дверца закрыта, а также всегда, когда повёрнут ключ.',
    'Build the press interlock from AND, OR and NOT gates. The inputs: l and r are the left and right hand buttons (1 when pressed), o is the guard sensor (1 when the guard is open), k is the setup key (1 when turned). Output press must be 1 when both buttons are pressed and the guard is closed, and always when the key is turned.',
  ),
};

export const SIMPLIFY_EDITOR: LogicEditorProps = {
  id: 'arch.m06.simplify',
  demo: 'arch.m06.simplify-demo',
  spec: 'arch.m06.simplify',
  palette: ['and', 'or', 'not'],
  phoneTask: 'table',
  task: bi(
    'Соберите схему с той же таблицей истинности, что у формулы ¬(¬a·¬b)·¬(a·¬c), но не больше чем из четырёх вентилей с двумя входами. Сначала упростите формулу законами де Моргана и распределительным законом.',
    'Build a circuit with the same truth table as the formula ¬(¬a·¬b)·¬(a·¬c), but from at most four gates of two inputs. First simplify the formula with De Morgan’s laws and the distributive law.',
  ),
};

export const NOT_EDITOR: LogicEditorProps = {
  id: 'arch.m06.not-nand',
  demo: 'arch.m06.nand-demo',
  spec: 'arch.m06.not-nand',
  palette: ['nand'],
  phoneTask: 'table',
  task: bi('Соберите НЕ из одного вентиля НЕ-И. Подсказка: подумайте, что выдаёт НЕ-И, когда на обоих его входах одно и то же.', 'Build NOT from one NAND gate. A hint: think about what NAND outputs when both its inputs carry the same signal.'),
};

export const AND_EDITOR: LogicEditorProps = {
  id: 'arch.m06.and-nand',
  demo: 'arch.m06.nand-demo',
  spec: 'arch.m06.and-nand',
  palette: ['nand'],
  library: ['NOT'],
  phoneTask: 'table',
  task: bi('Соберите И не больше чем из двух деталей: вентилей НЕ-И и вашей микросхемы NOT, если вы собрали её выше. Подскажем, что НЕ-И — это И с отрицанием на выходе, значит, отрицание надо снять.', 'Build AND from at most two parts: NAND gates and your NOT chip, if you built it above. A hint: NAND is AND with a negation at the output, so the negation has to be removed.'),
};

export const OR_EDITOR: LogicEditorProps = {
  id: 'arch.m06.or-nand',
  demo: 'arch.m06.nand-demo',
  spec: 'arch.m06.or-nand',
  palette: ['nand'],
  library: ['NOT'],
  phoneTask: 'table',
  task: bi('Соберите ИЛИ не больше чем из трёх деталей: вентилей НЕ-И и вашей микросхемы NOT. Подскажем, что по закону де Моргана a + b = ¬(¬a·¬b).', 'Build OR from at most three parts: NAND gates and your NOT chip. A hint: by De Morgan’s law a + b = ¬(¬a·¬b).'),
};

export const XOR_EDITOR: LogicEditorProps = {
  id: 'arch.m06.xor-nand',
  demo: 'arch.m06.nand-demo',
  spec: 'arch.m06.xor-nand',
  palette: ['nand'],
  phoneTask: 'table',
  task: bi('Соберите исключающее ИЛИ ровно из вентилей НЕ-И с двумя входами, не больше четырёх. На этот раз подсказки нет, но таблица справа покажет, на какой строке схема ошибается.', 'Build XOR from two-input NAND gates only, at most four of them. This time there is no hint: the table on the right shows on which row the circuit is wrong.'),
};

export const SEG_E_EDITOR: LogicEditorProps = {
  id: 'arch.m06.seg-e',
  demo: 'arch.m06.digits-demo',
  spec: 'arch.m06.seg-e',
  palette: ['and', 'or', 'not'],
  phoneTask: 'table',
  task: bi('Соберите схему сегмента e по формуле, которую вы получили на карте Карно: не больше пяти вентилей с двумя входами. Проверка перебирает коды цифр от 0 до 9, а коды 10–15 не проверяет, потому что их не бывает.', 'Build the circuit of segment e from the formula you got on the Karnaugh map: at most five gates of two inputs. The check goes through the codes of digits 0 to 9 and does not check the codes 10–15, because they never come.'),
};

export const MUX2_EDITOR: LogicEditorProps = {
  id: 'arch.m06.mux2',
  demo: 'arch.m06.mux-demo',
  spec: 'arch.m06.mux2',
  palette: ['and', 'or', 'not', 'nand', 'nor'],
  library: true,
  phoneTask: 'table',
  task: bi('Соберите мультиплексор 2 → 1 из вентилей: при s = 0 выход повторяет d0, при s = 1 повторяет d1.', 'Build a 2 → 1 multiplexer from gates: at s = 0 the output follows d0, at s = 1 it follows d1.'),
};

export const MUX4_EDITOR: LogicEditorProps = {
  id: 'arch.m06.mux4',
  demo: 'arch.m06.mux4-demo',
  spec: 'arch.m06.mux4',
  palette: ['and', 'or', 'not', 'nand', 'nor'],
  library: ['MUX2'],
  phoneTask: 'table',
  task: bi('Соберите мультиплексор 4 → 1: биты s1 s0 задают номер входа данных, который проходит на выход. Быстрее всего собрать его из трёх ваших мультиплексоров MUX2.', 'Build a 4 → 1 multiplexer: bits s1 s0 give the number of the data input that passes to the output. The quickest way is three of your MUX2 multiplexers.'),
};

export const DEC_EDITOR: LogicEditorProps = {
  id: 'arch.m06.dec2',
  demo: 'arch.m06.dec-demo',
  spec: 'arch.m06.dec2',
  palette: ['and', 'not', 'nor', 'nand', 'or'],
  phoneTask: 'table',
  task: bi('Соберите дешифратор 2 → 4: на выходе с номером, который записан битами s1 s0, должна быть единица, а на остальных трёх нули.', 'Build a 2 → 4 decoder: the output whose number is written in bits s1 s0 must carry 1, and the other three must carry 0.'),
};

export const BUS_EDITOR: LogicEditorProps = {
  id: 'arch.m06.bus',
  demo: 'arch.m06.bus-demo',
  spec: 'arch.m06.bus',
  palette: ['tri', 'not'],
  phoneTask: 'table',
  task: bi('Два датчика d0 и d1 делят одну линию line. Поставьте два буфера с третьим состоянием и один вентиль НЕ так, чтобы при s = 0 линию вёл d0, при s = 1 вёл d1, и ни при каком s оба буфера не были включены сразу.', 'Two sensors d0 and d1 share one line, line. Place two tri-state buffers and one NOT gate so that at s = 0 the line is driven by d0, at s = 1 by d1, and at no s are both buffers enabled at once.'),
};

export const PARITY_EDITOR: LogicEditorProps = {
  id: 'arch.m06.parity4',
  demo: 'arch.m06.chain-demo',
  spec: 'arch.m06.parity4',
  start: PARITY_CHAIN,
  palette: ['xor', 'xnor', 'not', 'and', 'or', 'nand', 'nor'],
  views: ['table', 'wave', 'counts'],
  phoneTask: 'table',
  task: bi('Схема считает чётность четырёх битов цепочкой из трёх вентилей, и её критический путь проходит через все три. Перестройте её так, чтобы самый длинный путь проходил через два вентиля с двумя входами. Вкладка «Счётчики» показывает задержку самого длинного пути.', 'The circuit computes the parity of four bits with a chain of three gates, and its critical path goes through all three. Rebuild it so that the longest path goes through two gates of two inputs. The “Counts” tab shows the delay of the longest path.'),
};

export const BCD7_EDITOR: LogicEditorProps = {
  id: 'arch.m06.bcd7',
  demo: 'arch.m06.digits-demo',
  spec: 'arch.m06.bcd7',
  start: BCD7_START,
  palette: ['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor'],
  library: true,
  phoneTask: 'table',
  task: bi('Соберите дешифратор десятичного индикатора: по коду b3 b2 b1 b0 от 0000 до 1001 выходы a–g должны зажечь сегменты цифры от 0 до 9, причём у 6 горит верхняя черта, у 9 нижняя, а у 7 только a, b и c. Индикатор уже подключён к выходам. В палитре есть вентили и все ваши микросхемы из библиотеки.', 'Build the decimal display decoder: for the code b3 b2 b1 b0 from 0000 to 1001 outputs a–g must light the segments of a digit from 0 to 9, with the top bar lit on 6, the bottom bar on 9, and only a, b and c on 7. The display is already wired to the outputs. The palette has the gates and every chip of your library.'),
};

// ── 6.1 ──

const L1: Lesson = {
  id: 'arch.truth-tables',
  block: 'arch',
  title: bi('Таблица истинности и три основных вентиля', 'The truth table and the three basic gates'),
  summary: bi(
    'Вы записываете правило безопасности пресса таблицей, переключаете кнопки на живой релейной схеме, видите, как последовательные контакты становятся вентилем И, а параллельные вентилем ИЛИ, и собираете блокировку пресса в редакторе схем.',
    'You write a press safety rule as a table, switch buttons on a living relay circuit, see series contacts become an AND gate and parallel ones an OR gate, and build the press interlock in the circuit editor.',
  ),
  introduces: ['arch.truth-table', 'arch.not-and-or', 'arch.shannon-thesis'],
  uses: ['arch.bit', 'arch.switch', 'arch.gate-idea'],
  tier: 'core',
  minutes: 30,
  sources: both(M6.shannon, M6.shannonScan, M6.shannonThesis, M6.boole, S.harrisRiscv),
  sections: [
    story(bi(
      'В 1930-х годах автоматические телефонные станции и пульты управления станками собирали из тысяч реле, и каждую такую схему инженер придумывал заново, рисуя контакты и проверяя их в уме. Клод Шеннон, студент MIT, заметил, что соединения контактов подчиняются алгебре, которую Джордж Буль описал в книге 1854 года «Исследование законов мышления». В 1938 году Шеннон напечатал статью об этом в журнале американских инженеров-электриков, и схему стало можно записать формулой, упростить на бумаге и только потом собрать.',
      'In the 1930s automatic telephone exchanges and machine tool control panels were built from thousands of relays, and an engineer invented each such circuit anew, drawing contacts and checking them in his head. Claude Shannon, a student at MIT, noticed that the connections of contacts obey the algebra George Boole had described in his 1854 book An Investigation of the Laws of Thought. In 1938 Shannon published a paper about it in the journal of American electrical engineers, and a circuit could now be written as a formula, simplified on paper and only then built.',
    )),
    text(
      'situation',
      `На заводе стоит пресс, и правило его безопасности записано в инструкции словами: пресс можно опускать, только если обе руки оператора лежат на кнопках и защитная дверца закрыта, либо если наладчик повернул ключ наладочного режима. Правило кажется понятным, но в словах легко упустить случай. Можно ли опускать пресс, когда дверца открыта, а ключ повёрнут? Ответ есть, но его приходится выводить.\n\nНадёжнее перебрать все случаи. У схемы четыре входа: кнопки L и R, датчик дверцы O и ключ K, и у каждого входа два значения, 0 или 1. Всего получается 2·2·2·2 = 16 сочетаний, и для каждого правило даёт один ответ: 1, если пресс разрешён, и 0, если нет. Список всех сочетаний с ответом для каждого называется [[arch.truth-table|таблицей истинности]]. В ней не бывает забытого случая: у схемы с n входами ровно 2ⁿ строк.\n\nМодель ниже показывает эту схему на реле и уже прошла её по шагам. Слева батарея, справа лампа «пресс разрешён», а таблица истинности на все 16 строк стоит справа, и в ней подсвечена строка, которая сейчас на схеме. Нажмите на кнопку «Дверца открыта», на которую укажет метка, и посмотрите, что станет с лампой и с подсвеченной строкой.`,
      `A factory has a press, and its safety rule is written in the manual in words: the press may go down only if both of the operator’s hands are on the buttons and the safety guard is closed, or if the setter has turned the setup key. The rule seems clear, but it is easy to miss a case in words. May the press go down when the guard is open and the key is turned? There is an answer, but it has to be worked out.\n\nIt is safer to go through every case. The circuit has four inputs: buttons L and R, guard sensor O and key K, and each input has two values, 0 or 1. That gives 2·2·2·2 = 16 combinations, and for each the rule gives one answer: 1 if the press is allowed, 0 if not. The list of every combination with the answer for each is called a [[arch.truth-table|truth table]]. It has no forgotten case: a circuit with n inputs has exactly 2ⁿ rows.\n\nThe model below shows this circuit on relays and has already gone through it step by step. The battery is on the left, the lamp “press allowed” on the right, and the truth table of all 16 rows stands at the right, with the row now on the drawing highlighted. Press the button “The guard is open” the marker points to, and see what happens to the lamp and to the highlighted row.`,
      'hook',
    ),
    ex('model', 'arch.m06.keys', {
      howto: bi('Кнопки над схемой нажимают и отпускают кнопки L и R, открывают дверцу и поворачивают ключ; то же делает нажатие на контакт на схеме. Переключатель «Показать как вентили» рисует ту же схему вентилями. Щёлкните по таблице или по любой детали, чтобы прочитать, что она делает.', 'The buttons above the drawing press and release buttons L and R, open the guard and turn the key; tapping a contact on the drawing does the same. The switch “Show as gates” draws the same circuit as gates. Tap the table or any part to read what it does.'),
      caption: bi('Последовательные контакты пропускают ток, только когда замкнуты все, а параллельные ветки пропускают его, когда замкнута хоть одна. Лампа на схеме всегда совпадает с подсвеченной строкой таблицы, потому что обе посчитал один и тот же движок.', 'Contacts in series pass current only when all of them are closed, and parallel branches pass it when at least one is closed. The lamp on the drawing always matches the highlighted row of the table, because one engine computed both.'),
    }),
    quiz('series', [SERIES.id], 'try', bi('Контакты и вентили', 'Contacts and gates')),
    text(
      'gates',
      `Переключатель «Показать как вентили» нарисовал ту же схему тремя значками. Это три основных [[arch.not-and-or|вентиля]], из которых собирают любую логическую схему. Вентиль И выдаёт 1, только когда на всех его входах 1: так работает верхняя ветка, где кнопки стоят одна за другой. Вентиль ИЛИ выдаёт 1, когда 1 хотя бы на одном входе: так работают две параллельные ветки. Вентиль НЕ выдаёт 1, когда на входе 0, и наоборот: так работает размыкающий контакт дверцы, который разрывает цепь, когда датчик выдаёт 1.\n\nЗапишем правило формулой, где точка означает И, плюс означает ИЛИ, а знак ¬ означает НЕ: press = L·R·¬O + K. Это и заметил [[arch.shannon-thesis|Шеннон в работе о релейных схемах]]: соединения контактов складываются и перемножаются по законам алгебры, поэтому формулу можно упрощать и проверять, не собирая реле. Его обозначения были обратными нашим: он считал 0 замкнутой цепью, а знаком плюс обозначал последовательное соединение, но суть та же.`,
      `The switch “Show as gates” drew the same circuit with three symbols. These are the three basic [[arch.not-and-or|gates]] from which any logic circuit is built. The AND gate outputs 1 only when all its inputs are 1: this is how the upper branch works, where the buttons stand one after the other. The OR gate outputs 1 when at least one input is 1: this is how the two parallel branches work. The NOT gate outputs 1 when its input is 0 and the other way round: this is how the guard’s break contact works, opening the circuit when the sensor gives 1.\n\nLet us write the rule as a formula, where a dot means AND, a plus means OR and the sign ¬ means NOT: press = L·R·¬O + K. This is what [[arch.shannon-thesis|Shannon noticed in his work on relay circuits]]: connections of contacts add and multiply by the laws of an algebra, so a formula can be simplified and checked without building relays. His notation was the reverse of ours: he took 0 for a closed circuit and used the plus for a series connection, but the idea is the same.`,
    ),
    text(
      'task-intro',
      `Теперь соберите ту же блокировку в редакторе логических схем. Редактор откроется готовой схемой, которая уже работает и перебирает случаи: посмотрите её, а потом нажмите «Собрать самому» и соедините вентили сами. Входы l, r, o и k стоят слева, выход press справа, а вентили И, ИЛИ и НЕ лежат в палитре.\n\nКогда нажмёте «Проверить», движок переберёт все 16 строк таблицы и сравнит выход вашей схемы с правилом. Если схема ошибётся, он назовёт первую строку, на которой выход не совпал. На телефоне собирать схему неудобно, поэтому там задание другое: заполнить выход press в таблице истинности.`,
      `Now build the same interlock in the logic circuit editor. The editor opens with a ready circuit that already works and goes through the cases: look at it, then press “Build it yourself” and connect the gates on your own. Inputs l, r, o and k are on the left, output press on the right, and the AND, OR and NOT gates are in the palette.\n\nWhen you press “Check”, the engine goes through all 16 rows of the table and compares your circuit’s output with the rule. If the circuit is wrong, it names the first row on which the output did not match. Building a circuit on a phone is awkward, so there the task is different: fill in output press in the truth table.`,
      'practice',
      bi('Блокировка пресса в редакторе', 'The press interlock in the editor'),
    ),
    editor('press', PRESS_EDITOR),
    quiz('exit', [ROWS.id], 'exit'),
  ],
};

// ── 6.2 ──

const L2: Lesson = {
  id: 'arch.boolean-algebra',
  block: 'arch',
  title: bi('Алгебра Буля и законы де Моргана', 'Boole’s algebra and De Morgan’s laws'),
  summary: bi(
    'Вы переписываете формулу законами алгебры на весах, которые проверяет движок, видите, как неверная замена перекашивает весы, и собираете схему из восьми вентилей в четыре.',
    'You rewrite a formula with the laws of the algebra on scales the engine checks, see a wrong rewrite tilt the scales, and build a circuit of eight gates in four.',
  ),
  introduces: ['arch.boolean-algebra', 'arch.de-morgan'],
  uses: ['arch.truth-table', 'arch.not-and-or', 'arch.shannon-thesis'],
  tier: 'core',
  minutes: 35,
  sources: both(M6.boole, M6.shannon, S.harrisRiscv),
  sections: [
    text(
      'why',
      `Схему можно собрать прямо по формуле: по вентилю на каждое отрицание, произведение и сумму. Но две разные формулы могут давать одну и ту же таблицу истинности, и тогда короткая формула даёт схему меньше, быстрее и дешевле. Чтобы переходить от длинной формулы к короткой, не перебирая каждый раз таблицу, нужны законы, которые меняют запись и не меняют таблицу.\n\nЭти законы собрал Джордж Буль. Во второй главе своей книги он выводит закон x·x = x и пишет в параграфе 15 об алгебре, в которой символы x, y, z «принимают только значения 0 и 1». Сегодня её называют [[arch.boolean-algebra|булевой алгеброй]]. Многие её законы похожи на школьные: A·(B + C) = A·B + A·C, A·1 = A. Другие непривычны: A + A = A, A + ¬A = 1, A·¬A = 0, потому что переменная не может быть ничем, кроме 0 и 1.`,
      `A circuit can be built straight from a formula: one gate for each negation, product and sum. But two different formulas can give the same truth table, and then the short formula gives a circuit that is smaller, faster and cheaper. To go from a long formula to a short one without checking the table every time, you need laws that change the notation and do not change the table.\n\nGeorge Boole collected these laws. In the second chapter of his book he derives the law x·x = x, and in paragraph 15 he writes of an algebra in which the symbols x, y, z “admit indifferently of the values 0 and 1, and of these values alone”. Today it is called [[arch.boolean-algebra|Boolean algebra]]. Many of its laws look like school ones: A·(B + C) = A·B + A·C, A·1 = A. Others are unusual: A + A = A, A + ¬A = 1, A·¬A = 0, because a variable can be nothing but 0 or 1.`,
      'hook',
    ),
    text(
      'scales-intro',
      `Два закона об отрицании особенно важны: ¬(A·B) = ¬A + ¬B и ¬(A + B) = ¬A·¬B. Их называют [[arch.de-morgan|законами де Моргана]]: отрицание, стоящее над скобкой, переворачивает каждую букву внутри и меняет знак между ними. Чаще всего ошибаются, переворачивая буквы и забывая про знак.\n\nМодель ниже представляет собой весы для формул. На левой чаше лежит исходная формула ¬(¬A + ¬B) + A·¬B, на правой та же формула, которую вы будете переписывать. Под чашами таблицы истинности: их считает движок логических схем, собирая из каждой формулы схему. Модель уже взвесила обе формулы. Нажмите кнопку закона де Моргана, на которую укажет метка, и доведите формулу до конца, а на одном из шагов нарочно выберите соседнюю, неверную замену.`,
      `Two laws about negation matter most: ¬(A·B) = ¬A + ¬B and ¬(A + B) = ¬A·¬B. They are called [[arch.de-morgan|De Morgan’s laws]]: a negation over brackets flips every letter inside and changes the sign between them. The most common mistake is to flip the letters and forget the sign.\n\nThe model below is a pair of scales for formulas. The left pan holds the original formula ¬(¬A + ¬B) + A·¬B, the right one the same formula, which you will rewrite. Under the pans are the truth tables: the logic engine computes them by building a circuit from each formula. The model has already weighed both formulas. Press the De Morgan button the marker points to and take the formula to the end, and on one of the steps choose the neighbouring, wrong rewrite on purpose.`,
    ),
    ex('scales', 'arch.m06.scales', {
      howto: bi('Под весами кнопки законов для текущего шага: одна применяет верный закон, другая соблазнительную ошибку. После ошибки появится кнопка «Вернуть шаг». Щёлкните по таблице или по весам, чтобы прочитать, что они показывают.', 'Under the scales are the buttons of the laws for the current step: one applies a true law, the other a tempting mistake. After a mistake the button “Undo the step” appears. Tap a table or the scales to read what they show.'),
      caption: bi('Каждый верный закон менял запись и сохранял таблицу, и формула из семи вентилей стала одним проводом A. Неверная замена показала себя сама, потому что весы перекосились, а таблицы разошлись на одной из строк.', 'Each true law changed the notation and kept the table, and the formula of seven gates became a single wire A. A wrong rewrite showed itself: the scales tilted, and the tables differed on a particular row.'),
    }),
    quiz('demorgan', [DEMORGAN.id], 'try', bi('Де Морган на новой формуле', 'De Morgan on a new formula')),
    text(
      'worked',
      `Разберём ещё один пример, тот, что понадобится в задании: ¬(¬a·¬b)·¬(a·¬c). По закону де Моргана ¬(¬a·¬b) = a + b, потому что отрицание переворачивает ¬a и ¬b в a и b, а произведение становится суммой. Так же ¬(a·¬c) = ¬a + c. Формула стала произведением двух сумм: (a + b)·(¬a + c).\n\nРаскроем скобки по распределительному закону: a·¬a + a·c + b·¬a + b·c. Слагаемое a·¬a равно нулю и выпадает. Остаётся a·c + ¬a·b + b·c, и последнее слагаемое тоже лишнее: когда b = c = 1, одно из первых двух уже равно единице, потому что a равно либо 1, либо 0. Итог a·c + ¬a·b собирается из четырёх вентилей: одного НЕ, двух И и одного ИЛИ, а исходная формула требовала восьми.`,
      `Let us work through one more example, the one the task needs: ¬(¬a·¬b)·¬(a·¬c). By De Morgan’s law ¬(¬a·¬b) = a + b, because the negation flips ¬a and ¬b into a and b, and the product becomes a sum. In the same way ¬(a·¬c) = ¬a + c. The formula has become a product of two sums: (a + b)·(¬a + c).\n\nLet us open the brackets by the distributive law: a·¬a + a·c + b·¬a + b·c. The term a·¬a is zero and drops out. What is left is a·c + ¬a·b + b·c, and the last term is redundant too: when b = c = 1, one of the first two is already 1, because a is either 1 or 0. The result a·c + ¬a·b is built from four gates, one NOT, two ANDs and one OR, while the original formula needed eight.`,
    ),
    text(
      'task-intro',
      `Редактор откроется схемой исходной формулы из восьми вентилей, которая уже работает. Посмотрите её, нажмите «Собрать самому» и соберите схему с той же таблицей не больше чем из четырёх вентилей с двумя входами. Проверка переберёт все восемь строк и сосчитает вентили: если их будет больше четырёх, она скажет об этом, даже когда таблица верна.`,
      `The editor opens with the circuit of the original formula, eight gates that already work. Look at it, press “Build it yourself” and build a circuit with the same table from at most four gates of two inputs. The check goes through all eight rows and counts the gates: if there are more than four, it says so even when the table is right.`,
      'practice',
      bi('Восемь вентилей в четыре', 'Eight gates into four'),
    ),
    editor('simplify', SIMPLIFY_EDITOR),
  ],
};

// ── 6.3 ──

const L3: Lesson = {
  id: 'arch.nand-universal',
  block: 'arch',
  title: bi('Всё из НЕ-И', 'Everything from NAND'),
  summary: bi(
    'Вы собираете НЕ, И и ИЛИ из одного вида вентиля, НЕ-И, и складываете их в свою библиотеку микросхем, а потом без подсказок собираете исключающее ИЛИ из четырёх вентилей НЕ-И.',
    'You build NOT, AND and OR from a single kind of gate, NAND, and put them into your chip library, and then build XOR from four NAND gates without hints.',
  ),
  introduces: ['arch.nand-nor-xor', 'arch.universal-gate'],
  uses: ['arch.not-and-or', 'arch.de-morgan', 'arch.truth-table'],
  tier: 'core',
  minutes: 30,
  sources: both(M6.hc00, S.harrisRiscv),
  sections: [
    text(
      'why',
      `В магазине электроники продаётся микросхема SN74HC00: в её корпусе четыре [[arch.nand-nor-xor|вентиля НЕ-И]], и больше ничего. Вентиль НЕ-И — это И с отрицанием на выходе: он выдаёт 0, только когда на обоих входах 1, а во всех остальных строках выдаёт 1. Его двойник НЕ-ИЛИ выдаёт 1, только когда на обоих входах 0. Третий полезный вентиль, исключающее ИЛИ, выдаёт 1, когда входы различаются.\n\nИз одних вентилей НЕ-И можно собрать любую схему, поэтому его называют [[arch.universal-gate|универсальным вентилем]]. Для этого хватит собрать из него НЕ, И и ИЛИ, ведь из них собирается всё остальное. Раньше это упрощало снабжение, потому что инженеру хватало одного вида микросхем. Сегодня это важно для кристалла, где вентиль НЕ-И — один из самых маленьких и быстрых.`,
      `An electronics shop sells the SN74HC00 chip: its package holds four [[arch.nand-nor-xor|NAND gates]] and nothing else. A NAND gate is AND with a negation at the output: it outputs 0 only when both inputs are 1 and outputs 1 on every other row. Its twin NOR outputs 1 only when both inputs are 0. A third useful gate, XOR, outputs 1 when its inputs differ.\n\nAny circuit can be built from NAND gates alone, which is why it is called a [[arch.universal-gate|universal gate]]. It is enough to build NOT, AND and OR from it, because everything else is built from those. This used to matter for a warehouse: an engineer needed a single kind of chip. Today it matters on a die, where a NAND gate is one of the smallest and fastest.`,
      'hook',
    ),
    text(
      'library',
      `Каждая схема этого урока, которая пройдёт проверку, попадёт в вашу библиотеку микросхем под коротким именем: NOT, AND, OR и XOR. В следующих заданиях они появятся в палитре как готовые детали, а в модулях о сложении, памяти и процессоре вы будете собирать из них схемы крупнее. Редактор ниже начинается с вентиля НЕ-И, у которого входы соединены вместе: посмотрите, что он делает, и соберите из одного НЕ-И вентиль НЕ.`,
      `Every circuit of this lesson that passes its check goes into your chip library under a short name: NOT, AND, OR and XOR. In the following tasks they appear in the palette as ready parts, and in the modules on addition, memory and the processor you will build larger circuits from them. The editor below starts with a NAND gate whose inputs are joined: see what it does, and build a NOT gate from one NAND.`,
      'practice',
      bi('НЕ, И и ИЛИ с подсказками', 'NOT, AND and OR with hints'),
    ),
    editor('not', NOT_EDITOR),
    editor('and', AND_EDITOR),
    editor('or', OR_EDITOR),
    quiz('nor', [NOR_NOT.id], 'try', bi('А из НЕ-ИЛИ?', 'And from NOR?')),
    text(
      'xor-intro',
      `Исключающее ИЛИ из НЕ-И собирают хитрее, чем через готовые НЕ, И и ИЛИ: так вышло бы пять вентилей, а хватает четырёх. Первый вентиль получает a и b, и его выход идёт сразу в два следующих: один сравнивает его с a, другой с b, а последний вентиль собирает обе половины.\n\nПодсказок больше не будет. Если схема ошибётся, откройте вкладку таблицы: движок покажет все четыре строки и отметит ту, где выход разошёлся с условием.`,
      `XOR from NAND is built more cleverly than through ready NOT, AND and OR: that way would take five gates, and four are enough. The first gate gets a and b, and its output goes straight into the next two: one compares it with a, the other with b, and the last gate joins both halves.\n\nThere are no more hints. If the circuit is wrong, open the table tab: the engine shows all four rows and marks the one where the output differs from the spec.`,
      'practice',
      bi('Исключающее ИЛИ без подсказок', 'XOR without hints'),
    ),
    editor('xor', XOR_EDITOR),
    quiz('exit', [XOR_BUG.id], 'exit'),
  ],
};

// ── 6.4 ──

const L4: Lesson = {
  id: 'arch.karnaugh',
  block: 'arch',
  title: bi('Карты Карно', 'Karnaugh maps'),
  summary: bi(
    'Вы раскладываете таблицу истинности одного сегмента индикатора квадратом, обводите группы соседних единиц и получаете короткую формулу, а затем собираете по ней схему не больше чем из пяти вентилей.',
    'You lay out the truth table of one display segment as a square, circle groups of neighbouring ones and get a short formula, and then build its circuit from at most five gates.',
  ),
  introduces: ['arch.sum-of-products', 'arch.karnaugh-map'],
  uses: ['arch.truth-table', 'arch.boolean-algebra', 'arch.not-and-or'],
  tier: 'core',
  minutes: 30,
  sources: both(M6.karnaugh, S.harrisRiscv),
  sections: [
    text(
      'why',
      `Законы алгебры упрощают формулу, но не подсказывают, какой закон применить следующим, и на формуле из четырёх входов легко заблудиться. Десятичный индикатор ставит такую задачу семь раз: у него семь сегментов a–g, и каждый зажигается на своём наборе цифр. Цифра приходит четырьмя битами b3 b2 b1 b0, от 0000 для нуля до 1001 для девятки, а коды от 1010 до 1111 не приходят никогда.\n\nЛюбую таблицу истинности можно записать как [[arch.sum-of-products|сумму произведений]]: по произведению на каждую строку с единицей. Сегмент e, нижний левый, горит на цифрах 0, 2, 6 и 8, и такая формула выйдет из четырёх произведений по четыре входа. Схема по ней собирается двумя слоями, И и потом ИЛИ, но вентилей в ней много.`,
      `The laws of the algebra simplify a formula, but they do not tell you which law to apply next, and with a formula of four inputs it is easy to get lost. A decimal display sets this problem seven times: it has seven segments a–g, and each lights on its own set of digits. A digit arrives as four bits b3 b2 b1 b0, from 0000 for zero to 1001 for nine, and the codes from 1010 to 1111 never arrive.\n\nAny truth table can be written as a [[arch.sum-of-products|sum of products]]: one product for each row with a 1. Segment e, the lower left one, lights on digits 0, 2, 6 and 8, and such a formula comes out as four products of four inputs each. Its circuit is built in two layers, AND and then OR, but it has many gates.`,
      'hook',
    ),
    text(
      'map-intro',
      `В 1953 году инженер Bell Telephone Laboratories Морис Карно опубликовал способ находить короткие произведения на глаз. [[arch.karnaugh-map|Карта Карно]] — та же таблица истинности, разложенная квадратом 4 × 4: строка карты задаёт биты b3 b2, столбец задаёт биты b1 b0. Столбцы идут в порядке 00, 01, 11, 10, поэтому соседние клетки отличаются одним битом. Если две соседние клетки обе равны 1, их произведения различаются одним входом, и этот вход можно выбросить: так группа из двух клеток даёт произведение из трёх входов, а группа из четырёх из двух.\n\nМодель ниже уже переписала в карту таблицу сегмента e и показала пунктиром самую большую группу. Нажмите «Обвести подсказанную группу», на которую укажет метка, и доведите формулу до конца. Потом начните заново и обведите группы сами, нажимая на клетки.`,
      `In 1953 Maurice Karnaugh, an engineer at Bell Telephone Laboratories, published a way to find short products by eye. A [[arch.karnaugh-map|Karnaugh map]] is the same truth table laid out as a 4 × 4 square: the row of the map gives bits b3 b2, the column gives bits b1 b0. The columns go in the order 00, 01, 11, 10, so neighbouring cells differ in one bit. If two neighbouring cells are both 1, their products differ in one input, and that input can be dropped: so a group of two cells gives a product of three inputs, and a group of four a product of two.\n\nThe model below has already copied the table of segment e into the map and shown the largest group with a dashed outline. Press “Circle the suggested group” the marker points to and take the formula to the end. Then start again and circle the groups yourself by tapping the cells.`,
    ),
    ex('kmap', 'arch.m06.kmap', {
      howto: bi('Нажатие на клетку выделяет её или снимает выделение. Кнопка «Обвести выделенные клетки» превращает выделение в группу, если это прямоугольник из 1, 2, 4 или 8 клеток без нулей; иначе карта объяснит, что не так. Переключатель над картой меняет сегмент.', 'Tapping a cell selects it or clears it. The button “Circle the selected cells” turns the selection into a group if it is a rectangle of 1, 2, 4 or 8 cells with no zeros; otherwise the map explains what is wrong. The switch above the map changes the segment.'),
      caption: bi('Клетки × помогли сделать группы крупнее: кодов 10–15 не бывает, поэтому неважно, что формула выдаёт на них. Две группы по четыре клетки дали формулу e = ¬b2·¬b0 + b1·¬b0 вместо четырёх длинных произведений.', 'The × cells helped make the groups larger: the codes 10–15 never come, so it does not matter what the formula gives on them. Two groups of four cells gave the formula e = ¬b2·¬b0 + b1·¬b0 instead of four long products.'),
    }),
    quiz('group', [GROUP4.id], 'try', bi('Размер группы', 'The size of a group')),
    text(
      'task-intro',
      `Формулу e = ¬b2·¬b0 + b1·¬b0 можно собрать из пяти вентилей: двух НЕ, двух И и одного ИЛИ. Если вынести ¬b0 за скобку, получится ¬b0·(¬b2 + b1), и вентилей станет четыре. Редактор откроется индикатором, который показывает цифры по их кодам: посмотрите, на каких цифрах горит нижний левый сегмент, и соберите его схему.`,
      `The formula e = ¬b2·¬b0 + b1·¬b0 can be built from five gates: two NOTs, two ANDs and one OR. If you take ¬b0 out of the brackets, you get ¬b0·(¬b2 + b1), and the gates drop to four. The editor opens with a display that shows digits by their codes: see on which digits the lower left segment lights, and build its circuit.`,
      'practice',
      bi('Сегмент e в редакторе', 'Segment e in the editor'),
    ),
    editor('seg-e', SEG_E_EDITOR),
  ],
};

// ── 6.5 ──

const L5: Lesson = {
  id: 'arch.mux-decoder',
  block: 'arch',
  title: bi('Мультиплексор, дешифратор и третье состояние', 'The multiplexer, the decoder and the third state'),
  summary: bi(
    'Вы собираете стрелочника, который выбирает один сигнал из нескольких, схему, которая по номеру включает один выход из четырёх, и общую линию, которую по очереди ведут два датчика.',
    'You build a switchman that picks one signal of several, a circuit that turns on one output of four by its number, and a shared line that two sensors drive in turn.',
  ),
  introduces: ['arch.mux', 'arch.decoder', 'arch.encoder', 'arch.tri-state'],
  uses: ['arch.not-and-or', 'arch.truth-table', 'arch.sum-of-products'],
  tier: 'core',
  minutes: 35,
  sources: both(M6.hc125, S.harrisRiscv),
  sections: [
    text(
      'mux',
      `Вычислительной машине постоянно приходится выбирать: какое из двух чисел пойдёт дальше, какой датчик прочитать сейчас. Схема, которая по битам выбора передаёт на выход один из нескольких входов, называется [[arch.mux|мультиплексором]]. Её удобно представлять стрелочником на развилке: вход выбора s переводит стрелку, и на выход проходит поезд только с одного пути.\n\nМультиплексор 2 → 1 записывается формулой y = ¬s·d0 + s·d1. Это сумма произведений, в которой вход выбора открывает ровно одно произведение: при s = 0 первое, при s = 1 второе. Редактор ниже откроется мультиплексором как готовой деталью: посмотрите, как он ведёт себя, и соберите такой же из вентилей. Собранный мультиплексор попадёт в библиотеку под именем MUX2.`,
      `A computing machine has to choose all the time: which of two numbers goes on, which sensor to read now. A circuit whose select bits pass one of several inputs to the output is called a [[arch.mux|multiplexer]]. It is convenient to think of it as a switchman at a junction: select input s moves the points, and a train passes to the output from one track only.\n\nA 2 → 1 multiplexer is written as the formula y = ¬s·d0 + s·d1. It is a sum of products in which the select input opens exactly one product: the first at s = 0, the second at s = 1. The editor below opens with a multiplexer as a ready part: see how it behaves and build the same from gates. The multiplexer you build goes into the library under the name MUX2.`,
      'practice',
      bi('Мультиплексор', 'The multiplexer'),
    ),
    editor('mux2', MUX2_EDITOR),
    text(
      'mux4-intro',
      `Мультиплексор на четыре входа выбирает по двум битам s1 s0. Его не нужно выводить заново: два мультиплексора MUX2 по биту s0 выбирают по одному входу из пар d0, d1 и d2, d3, а третий по биту s1 выбирает между их выходами. Так из маленьких схем собираются большие, и вы будете делать это весь курс.`,
      `A four-input multiplexer chooses by two bits s1 s0. It does not have to be derived anew: two MUX2 multiplexers choose by bit s0 one input from the pairs d0, d1 and d2, d3, and a third chooses between their outputs by bit s1. This is how large circuits are built from small ones, and you will do it throughout the course.`,
      'practice',
    ),
    editor('mux4', MUX4_EDITOR),
    quiz('mux8', [MUX8.id], 'try', bi('Биты выбора', 'Select bits')),
    text(
      'decoder',
      `[[arch.decoder|Дешифратор]] решает обратную задачу: у него n входов и 2ⁿ выходов, и единица появляется ровно на том выходе, чей номер записан на входах. Дешифратор 2 → 4 выбирает одну из четырёх ламп, одну из четырёх ячеек или одно из четырёх устройств. Каждый его выход — одно произведение: y0 = ¬s1·¬s0, y1 = ¬s1·s0 и так далее.\n\nСхему, которая делает обратное, называют [[arch.encoder|шифратором]]: из того, на каком из четырёх входов единица, она получает номер этого входа двумя битами. Так клавиатура с несколькими клавишами сообщает номер нажатой.`,
      `A [[arch.decoder|decoder]] solves the reverse problem: it has n inputs and 2ⁿ outputs, and a 1 appears on exactly the output whose number is on the inputs. A 2 → 4 decoder chooses one of four lamps, one of four cells or one of four devices. Each of its outputs is one product: y0 = ¬s1·¬s0, y1 = ¬s1·s0 and so on.\n\nA circuit that does the reverse is called an [[arch.encoder|encoder]]: from which of four inputs carries 1, it makes the number of that input as two bits. This is how a keyboard with several keys reports the number of the key pressed.`,
      'practice',
      bi('Дешифратор', 'The decoder'),
    ),
    editor('dec2', DEC_EDITOR),
    text(
      'tristate',
      `Иногда выбирать приходится не вентилями, а самим проводом: несколько устройств подключены к одной общей линии и говорят по очереди. Обычный выход так не умеет, потому что он всегда выдаёт 0 или 1 и будет спорить с соседом. Поэтому делают выход с [[arch.tri-state|третьим состоянием]]: кроме 0 и 1, он может отключиться от провода, будто его перерезали. В паспорте микросхемы SN74HC125 с четырьмя такими буферами сказано, что в этом состоянии выход не отдаёт и не принимает ток.\n\nРедактор ниже откроется двумя буферами на одной линии. Посмотрите, что бывает, когда включён один буфер, когда не включён ни один (линия в состоянии Z) и когда включены оба (конфликт X). Потом соберите схему выбора, при которой конфликт невозможен.`,
      `Sometimes the choice is made not by gates but by the wire itself: several devices are connected to one shared line and speak in turn. An ordinary output cannot do that, because it always drives 0 or 1 and would fight its neighbour. So outputs are made with a [[arch.tri-state|third state]]: besides 0 and 1, the output can disconnect from the wire as if it had been cut. The data sheet of the SN74HC125 chip, which holds four such buffers, says that in this state the output neither sources nor sinks current.\n\nThe editor below opens with two buffers on one line. See what happens when one buffer is enabled, when none is (the line is in state Z) and when both are (a conflict X). Then build the select logic that makes a conflict impossible.`,
      'practice',
      bi('Общая линия', 'The shared line'),
    ),
    editor('bus', BUS_EDITOR),
    quiz('exit', [BUS.id], 'exit'),
  ],
};

// ── 6.6 ──

const L6: Lesson = {
  id: 'arch.gate-delay',
  block: 'arch',
  title: bi('Задержка, критический путь и ложные импульсы', 'Delay, the critical path and glitches'),
  summary: bi(
    'Вы смотрите, как сигнал идёт по цепочке вентилей во времени, ловите ложный ноль на выходе, который появляется из-за разных задержек двух путей, и перестраиваете схему так, чтобы самый медленный путь стал короче.',
    'You watch a signal go through a chain of gates in time, catch a false 0 at the output caused by the different delays of two paths, and rebuild a circuit so that its slowest path becomes shorter.',
  ),
  introduces: ['arch.propagation-delay', 'arch.critical-path', 'arch.glitch', 'arch.fan-out'],
  uses: ['arch.not-and-or', 'arch.truth-table', 'arch.boolean-algebra'],
  tier: 'core',
  minutes: 30,
  sources: both(M6.hc00, S.harrisRiscv),
  sections: [
    text(
      'delay',
      `До сих пор вентиль отвечал мгновенно, а таблица истинности говорила только о том, что будет на выходе, когда всё успокоится. На самом деле после смены входа проходит время, пока выход вентиля переключится. Это время называется [[arch.propagation-delay|задержкой распространения]]. В паспорте микросхемы SN74HC00 при питании 4,5${NB}В и температуре 25${NB}°C она составляет 9${NB}нс обычно и не больше 18${NB}нс.\n\nТам же сказано, что один выход этой микросхемы может питать до 10 входов серии LSTTL. Это число называют [[arch.fan-out|коэффициентом разветвления]]: каждый лишний вход, подключённый к выходу, добавляет ему работы, и выход переключается медленнее. В модели курса задержка вентиля не зависит от того, сколько входов он питает, а в настоящей микросхеме зависит.`,
      `Until now a gate answered at once, and the truth table said only what the output would be once everything had settled. In reality time passes after an input changes before the gate’s output switches. This time is called the [[arch.propagation-delay|propagation delay]]. The data sheet of the SN74HC00 chip gives it at a 4.5${NB}V supply and 25${NB}°C as 9${NB}ns typically and at most 18${NB}ns.\n\nThe same data sheet says that one output of this chip can drive up to 10 inputs of the LSTTL series. This number is called the [[arch.fan-out|fan-out]]: each extra input connected to an output adds work for it, and the output switches more slowly. In the course model a gate’s delay does not depend on how many inputs it drives, while in a real chip it does.`,
      'hook',
    ),
    text(
      'race-intro',
      `Когда к выходу ведут несколько путей, сигнал приходит по ним в разное время. Самый медленный путь называют [[arch.critical-path|критическим путём]]: выход точно установится только после того, как дойдёт он, поэтому его задержка и есть задержка всей схемы.\n\nРазные задержки путей дают и другую беду. Модель ниже — схема y = A·B + ¬A·C, где B и C держат единицу. По таблице выход при любом A равен единице, но когда A падает с 1 на 0, движок показывает на выходе короткий ноль. Это [[arch.glitch|гонка сигналов]]: вентиль A·B уже погас, а вентиль ¬A·C ещё ждёт ответа инвертора. Модель уже прошла переключение по шагам. Сдвиньте ручку задержки инвертора, на которую укажет метка, и сравните ширину ложного нуля, а потом добавьте слагаемое B·C.`,
      `When several paths lead to an output, the signal arrives along them at different times. The slowest path is called the [[arch.critical-path|critical path]]: the output is sure to settle only after it has arrived, so its delay is the delay of the whole circuit.\n\nThe different delays of paths cause another trouble as well. The model below is the circuit y = A·B + ¬A·C with B and C holding 1. By the table the output is 1 for any A, but when A falls from 1 to 0, the engine shows a short 0 at the output. This is a [[arch.glitch|glitch]], a race of signals: gate A·B has already gone to 0, while gate ¬A·C is still waiting for the inverter’s answer. The model has already stepped through the switch. Move the inverter delay knob the marker points to and compare the width of the false 0, then add the product B·C.`,
    ),
    ex('race', 'arch.m06.race', {
      howto: bi('Ручка задаёт задержку инвертора в единицах времени, переключатель добавляет слагаемое B·C, а выбор «A переключается» меняет направление перехода. Кнопки шагов проходят переключение по одной единице времени; щёлкните по вентилю или по осциллограмме, чтобы прочитать о них.', 'The knob sets the inverter’s delay in time units, the switch adds the product B·C, and the choice “A switches” changes the direction of the transition. The step buttons go through the switch one time unit at a time; tap a gate or the waveform to read about it.'),
      caption: bi('Ложный ноль длится ровно столько, сколько задержка инвертора, и появляется только при переходе A с 1 на 0. Слагаемое B·C не меняет ни одной строки таблицы, но закрывает провал: пока B = C = 1, оно держит выход в единице.', 'The false 0 lasts exactly as long as the inverter’s delay, and it appears only when A goes from 1 to 0. The product B·C changes no row of the table, but it covers the gap: while B = C = 1, it holds the output at 1.'),
    }),
    quiz('glitch', [GLITCH.id], 'try', bi('Ширина ложного нуля', 'The width of the false 0')),
    text(
      'task-intro',
      `Критический путь можно сократить, не меняя таблицу. Чётность четырёх битов a ⊕ b ⊕ c ⊕ d можно считать цепочкой ((a ⊕ b) ⊕ c) ⊕ d: тогда бит a проходит через три вентиля. А можно посчитать обе пары одновременно и сложить результаты: (a ⊕ b) ⊕ (c ⊕ d), и тогда любой бит проходит через два вентиля.\n\nРедактор откроется цепочкой, и на осциллограмме будет видно, как изменение a ползёт через три вентиля. Нажмите «Собрать самому» и перестройте схему. Проверка прочитает задержку самого длинного пути из отчёта движка и не пропустит схему, в которой она больше двух единиц, или вентиль больше чем с двумя входами.`,
      `The critical path can be shortened without changing the table. The parity of four bits a ⊕ b ⊕ c ⊕ d can be computed as a chain ((a ⊕ b) ⊕ c) ⊕ d: then bit a passes through three gates. Or both pairs can be computed at the same time and the results combined: (a ⊕ b) ⊕ (c ⊕ d), and then any bit passes through two gates.\n\nThe editor opens with the chain, and the waveform shows the change of a creeping through three gates. Press “Build it yourself” and rebuild the circuit. The check reads the delay of the longest path from the engine’s report and does not accept a circuit where it is more than two units or where a gate has more than two inputs.`,
      'practice',
      bi('Короче критический путь', 'A shorter critical path'),
    ),
    editor('parity', PARITY_EDITOR),
    quiz('exit', [CRIT.id], 'exit'),
  ],
};

// ── 6.7 ──

const LAB: Lesson = {
  id: 'arch.m06.lab-seven-segment',
  block: 'arch',
  title: bi('Лабораторная: десятичный индикатор', 'Lab: the decimal display'),
  summary: bi(
    'Вы собираете целиком дешифратор десятичного индикатора: по четырём битам кода цифры зажигаете нужные сегменты из семи, пользуясь картами Карно и своей библиотекой микросхем.',
    'You build the whole decimal display decoder: from the four bits of a digit’s code you light the right segments of seven, using Karnaugh maps and your chip library.',
  ),
  introduces: [],
  uses: ['arch.karnaugh-map', 'arch.sum-of-products', 'arch.decoder', 'arch.universal-gate', 'arch.truth-table'],
  tier: 'core',
  minutes: 35,
  sources: both(M6.karnaugh, S.harrisRiscv),
  sections: [
    text(
      'lab',
      `Десятичный индикатор стоит на весах, в лифтах и на пультах, и за каждым стоит такая же схема, как та, что вы соберёте: четыре бита кода цифры на входе и семь сегментов на выходе. Сегмент e вы уже собрали в уроке о картах Карно. Остальные шесть строятся так же: выпишите для сегмента, на каких цифрах он горит, разложите таблицу на карте с клетками × на кодах 10–15 и соберите формулу.\n\nУдобно начать с сегментов, которые горят почти везде: сегмент c не горит только на двойке, и его формула получается из трёх вентилей. Можно идти и другим путём, через дешифратор: микросхема DEC2 из вашей библиотеки по двум битам выбирает одну четвёрку цифр, и формулы сегментов упрощаются. В палитре лабораторной есть вентили и все ваши микросхемы.`,
      `A decimal display stands on scales, in lifts and on control panels, and behind each one is a circuit like the one you are going to build: the four bits of a digit’s code at the input and seven segments at the output. You have already built segment e in the lesson on Karnaugh maps. The other six are built the same way: write down on which digits the segment lights, lay the table out on a map with × cells on the codes 10–15 and build the formula.\n\nIt helps to start with the segments that are lit almost everywhere: segment c is dark only on two, and its formula takes three gates. There is another way too, through a decoder: the DEC2 chip from your library picks one group of four digits by two bits, and the formulas of the segments become simpler. The lab’s palette has the gates and every chip of yours.`,
      'practice',
      bi('Дешифратор индикатора', 'The display decoder'),
    ),
    text(
      'check',
      `Индикатор уже подключён к семи выходам схемы, поэтому каждую строку видно сразу: переключайте входы b3 b2 b1 b0 и смотрите на цифру. Проверка переберёт десять кодов от 0000 до 1001 и для каждого сравнит все семь сегментов с образцом: цифра, у которой горит лишний сегмент, не засчитается, даже если её можно узнать. Коды 10–15 проверка не смотрит. Готовый дешифратор попадёт в библиотеку под именем BCD7.`,
      `The display is already wired to the seven outputs of the circuit, so every row is visible at once: switch inputs b3 b2 b1 b0 and watch the digit. The check goes through the ten codes from 0000 to 1001 and compares all seven segments with the sample for each: a digit with an extra lit segment does not count, even if it can be recognised. The check does not look at the codes 10–15. The finished decoder goes into the library under the name BCD7.`,
      'practice',
    ),
    editor('bcd7', BCD7_EDITOR),
    quiz('exit', [DIGIT7.id], 'exit'),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m06.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 6', 'Module 6 quiz'),
  summary: bi(
    'Пять вопросов по модулю: предсказать лампу пресса, сопоставить формулы с релейными схемами, применить закон де Моргана, исправить ложный импульс и найти ошибку в мультиплексоре.',
    'Five questions on the module: predict the press lamp, match formulas with relay circuits, apply De Morgan’s law, fix a glitch and find the mistake in a multiplexer.',
  ),
  introduces: [],
  uses: ['arch.truth-table', 'arch.not-and-or', 'arch.de-morgan', 'arch.glitch', 'arch.mux'],
  tier: 'core',
  minutes: 15,
  sources: both(M6.shannon, S.harrisRiscv),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы пользоваться тем, что собрали в модуле: таблицей истинности, законами алгебры, мультиплексором и знанием о задержках. Каждый вопрос построен на новой схеме или новой формуле, а после ответа вы увидите, почему верный вариант верен и чем ошибочны остальные.',
      'The quiz checks whether you can use what you built in the module: the truth table, the laws of the algebra, the multiplexer and what you know about delays. Each question is built on a new circuit or a new formula, and after you answer you will see why the right option is right and what is wrong with the others.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
    {
      id: 'exam-link',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы соберёте в редакторе схему по правилу, записанному словами, упростите формулу сегмента по карте Карно и найдёте критический путь схемы, а последний вопрос выходит за пределы курса: его ответ есть в статье Шеннона 1938 года. Проходной балл 70 из 100, схема по словесному правилу обязательна.',
        'In the exam you build a circuit from a rule written in words in the editor, simplify a segment’s formula with a Karnaugh map and find a circuit’s critical path, and the last question goes beyond the course: its answer is in Shannon’s 1938 paper. The pass mark is 70 out of 100, and the circuit from a rule in words is required.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/arch.exam.m06' },
    },
  ],
};

export const M06_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, LAB, FINAL];
