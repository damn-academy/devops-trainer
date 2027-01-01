// Questions of module 6: the exit questions of the lessons and the module
// quiz (plan §6, module 6): a prediction of the press lamp, a bug in a
// netlist of NAND gates, De Morgan on a new formula, a match of formulas and
// contact circuits, and a question on the false 0 of the race model. Every
// question comes after the lesson part where the learner did what it asks
// about; answers that depend on a circuit are checked by the module test on
// the logic engine.

import { bi } from '../../../core/i18n';
import type { BugfindItem, MatchItem, QuizItem } from '../../../core/types';
import { mcq, options } from '../m02/kit';

// ── lesson 1 ──

export const ROWS = mcq(
  'arch.m06.q.rows',
  bi('К прессу добавили второй датчик дверцы, и у схемы блокировки стало пять входов. Сколько строк будет в её таблице истинности?', 'A second guard sensor is added to the press, and the interlock circuit now has five inputs. How many rows will its truth table have?'),
  options(
    [bi('32', '32'), bi('Каждый новый вход удваивает число строк: 16 строк для четырёх входов становятся 32.', 'Each new input doubles the number of rows: 16 rows for four inputs become 32.')],
    [bi('20', '20'), bi('Строки не прибавляются по четыре: каждая старая строка раздваивается, потому что новый вход может быть и 0, и 1.', 'Rows are not added four at a time: each old row splits in two, because the new input can be 0 or 1.')],
    [bi('25', '25'), bi('Пять в квадрате здесь ни при чём: у каждого входа два значения, поэтому строк 2⁵.', 'Five squared has nothing to do with it: each input has two values, so there are 2⁵ rows.')],
    [bi('10', '10'), bi('Это пять входов по два значения, сложенные, а не перемноженные. Сочетания перемножаются: 2·2·2·2·2.', 'That is five inputs with two values each, added rather than multiplied. Combinations multiply: 2·2·2·2·2.')],
  ),
  { concepts: ['arch.truth-table'], slot: 2 },
);

export const SERIES = mcq(
  'arch.m06.q.series',
  bi('В модели «Ключи и лампы» кнопки L и R стоят в одной ветке одна за другой. Какому вентилю соответствует такое соединение?', 'In the model “Keys and lamps” buttons L and R sit one after the other in one branch. Which gate does such a connection correspond to?'),
  options(
    [bi('Вентилю И', 'The AND gate'), bi('Ток проходит через ветку, только если замкнуты оба контакта, а И выдаёт 1, только если на обоих входах 1.', 'Current passes through the branch only if both contacts are closed, and AND outputs 1 only if both inputs are 1.')],
    [bi('Вентилю ИЛИ', 'The OR gate'), bi('ИЛИ соответствует параллельным веткам: там хватает одного замкнутого контакта.', 'OR corresponds to parallel branches: one closed contact is enough there.')],
    [bi('Вентилю НЕ', 'The NOT gate'), bi('НЕ соответствует размыкающему контакту, как у датчика дверцы, а кнопки здесь замыкающие.', 'NOT corresponds to a break contact like the guard sensor’s, and the buttons here are make contacts.')],
  ),
  { concepts: ['arch.not-and-or'], slot: 0 },
);

// ── lesson 2 ──

export const DEMORGAN = mcq(
  'arch.m06.q.demorgan',
  bi('Чему равна формула ¬(A + ¬B·C) после законов де Моргана?', 'What does the formula ¬(A + ¬B·C) become after De Morgan’s laws?'),
  options(
    [bi('¬A·(B + ¬C)', '¬A·(B + ¬C)'), bi('Первый закон превращает отрицание суммы в произведение отрицаний: ¬A·¬(¬B·C). Второй превращает ¬(¬B·C) в B + ¬C.', 'The first law turns the negation of a sum into a product of negations: ¬A·¬(¬B·C). The second turns ¬(¬B·C) into B + ¬C.')],
    [bi('¬A + B·¬C', '¬A + B·¬C'), bi('Буквы перевёрнуты правильно, но знаки остались прежними, а закон меняет и их: + становится ·, а · становится +.', 'The letters are flipped correctly, but the signs stayed the same, and the law changes them too: + becomes · and · becomes +.')],
    [bi('¬A·B·¬C', '¬A·B·¬C'), bi('Внутреннее отрицание ¬(¬B·C) тоже меняет знак: получается сумма B + ¬C, а не произведение.', 'The inner negation ¬(¬B·C) changes its sign too: it gives the sum B + ¬C, not a product.')],
    [bi('A·(¬B + C)', 'A·(¬B + C)'), bi('Так выглядит формула без внешнего отрицания: буквы надо было перевернуть, а здесь они остались как были.', 'This is the formula without the outer negation: the letters had to be flipped, and here they stayed as they were.')],
  ),
  { concepts: ['arch.de-morgan', 'arch.boolean-algebra'], slot: 1 },
);

// ── lesson 3 ──

export const XOR_BUG: BugfindItem = {
  id: 'arch.m06.q.xor-bug',
  kind: 'bugfind',
  prompt: bi('Эта схема из четырёх вентилей НЕ-И должна быть исключающим ИЛИ, но при a = 1, b = 0 выдаёт 0. Нажмите на строку с ошибкой.', 'This circuit of four NAND gates should be XOR, but at a = 1, b = 0 it outputs 0. Tap the line with the mistake.'),
  code: bi(
    'n1 = НЕ-И(a, b)\nn2 = НЕ-И(a, n1)\nn3 = НЕ-И(b, b)\ny  = НЕ-И(n2, n3)',
    'n1 = NAND(a, b)\nn2 = NAND(a, n1)\nn3 = NAND(b, b)\ny  = NAND(n2, n3)',
  ),
  bug: [3],
  why: {
    1: bi('Первый вентиль общий для обеих половин схемы: он выдаёт 0, только когда a = b = 1.', 'The first gate is shared by both halves of the circuit: it outputs 0 only when a = b = 1.'),
    2: bi('Верно: n2 = ¬(a·n1), как в вашей схеме из урока.', 'Correct: n2 = ¬(a·n1), as in your circuit from the lesson.'),
    3: bi('Здесь ошибка: третий вентиль должен получать b и n1, как второй получает a и n1. С двумя входами b он стал вентилем НЕ, и при a = 1, b = 0 обе половины выдают по единице, а последний НЕ-И даёт 0.', 'This is the mistake: the third gate must get b and n1, as the second gets a and n1. With two inputs b it has become a NOT gate, and at a = 1, b = 0 both halves output 1, so the last NAND gives 0.'),
    4: bi('Последний вентиль собирает обе половины, и он подключён верно.', 'The last gate joins both halves, and it is wired correctly.'),
  },
  concepts: ['arch.nand-nor-xor', 'arch.universal-gate'],
};

export const NOR_NOT = mcq(
  'arch.m06.q.nor-not',
  bi('Как получить вентиль НЕ из одного вентиля НЕ-ИЛИ с двумя входами?', 'How do you get a NOT gate from one two-input NOR gate?'),
  options(
    [bi('Соединить оба входа и подать на них сигнал', 'Join both inputs and feed them the signal'), bi('НЕ-ИЛИ от двух одинаковых входов равен ¬(a + a) = ¬a.', 'NOR of two equal inputs is ¬(a + a) = ¬a.')],
    [bi('Подать на второй вход постоянную единицу', 'Tie the second input to a constant 1'), bi('С единицей на входе ИЛИ всегда равно 1, и НЕ-ИЛИ всегда выдаёт 0, что бы ни было на первом входе.', 'With a 1 at an input OR is always 1, and NOR always outputs 0, whatever the first input is.')],
    [bi('Поставить два вентиля НЕ-ИЛИ подряд', 'Put two NOR gates in a row'), bi('Два отрицания подряд возвращают исходный сигнал, так что два НЕ-ИЛИ с соединёнными входами дают провод, а не НЕ.', 'Two negations in a row give back the original signal, so two NORs with joined inputs make a wire, not a NOT.')],
  ),
  { concepts: ['arch.universal-gate', 'arch.nand-nor-xor'], slot: 2 },
);

// ── lesson 4 ──

export const GROUP4 = mcq(
  'arch.m06.q.group4',
  bi('На карте Карно четырёх входов вы обвели группу из четырёх клеток. Сколько входов будет в её произведении?', 'On a Karnaugh map of four inputs you have circled a group of four cells. How many inputs will its product have?'),
  options(
    [bi('Два', 'Two'), bi('Группа из четырёх клеток перебирает все сочетания двух входов, и они выпадают из произведения; остаются два входа, которые не меняются.', 'A group of four cells runs through every combination of two inputs, and they drop out of the product; the two inputs that do not change remain.')],
    [bi('Четыре', 'Four'), bi('Четыре входа даёт группа из одной клетки. Чем больше группа, тем короче произведение.', 'A group of one cell gives four inputs. The larger the group, the shorter the product.')],
    [bi('Один', 'One'), bi('Один вход остаётся у группы из восьми клеток, то есть у половины карты.', 'One input is left for a group of eight cells, that is, half the map.')],
    [bi('Три', 'Three'), bi('Три входа остаются у группы из двух соседних клеток.', 'Three inputs remain for a group of two neighbouring cells.')],
  ),
  { concepts: ['arch.karnaugh-map', 'arch.sum-of-products'], slot: 3 },
);

// ── lesson 5 ──

export const MUX8 = mcq(
  'arch.m06.q.mux8',
  bi('Сколько входов выбора нужно мультиплексору, который выбирает один из восьми входов данных?', 'How many select inputs does a multiplexer need to choose one of eight data inputs?'),
  options(
    [bi('Три', 'Three'), bi('Три бита выбора дают 2³ = 8 разных номеров, по одному на каждый вход данных.', 'Three select bits give 2³ = 8 different numbers, one for each data input.')],
    [bi('Восемь', 'Eight'), bi('Восемь проводов выбора понадобились бы, если бы каждый включал свой вход, но номер входа можно записать тремя битами.', 'Eight select wires would be needed if each enabled its own input, but the input’s number fits in three bits.')],
    [bi('Четыре', 'Four'), bi('Четыре бита дают 16 номеров, вдвое больше, чем нужно.', 'Four bits give 16 numbers, twice as many as needed.')],
    [bi('Два', 'Two'), bi('Двух битов хватает на четыре входа, как у мультиплексора 4 → 1 из урока.', 'Two bits are enough for four inputs, as in the 4 → 1 multiplexer of the lesson.')],
  ),
  { concepts: ['arch.mux'], slot: 0 },
);

export const BUS = mcq(
  'arch.m06.q.bus',
  bi('На общей линии два буфера с третьим состоянием. Схема выбора по ошибке включила оба, и один выдаёт 1, а другой 0. Что окажется на линии?', 'Two tri-state buffers share a line. By mistake the select logic has enabled both, and one drives 1 while the other drives 0. What will be on the line?'),
  options(
    [bi('Конфликт X и большой ток через оба выхода', 'A conflict X and a large current through both outputs'), bi('Один выход тянет линию к питанию, другой к земле: значение не определено, а через выходы идёт ток, который может их повредить.', 'One output pulls the line to the supply and the other to ground: the value is undefined, and a current flows through the outputs that can damage them.')],
    [bi('Третье состояние Z', 'The third state Z'), bi('Z бывает, когда линию не ведёт никто, а здесь её ведут сразу двое.', 'Z happens when nobody drives the line, and here two drive it at once.')],
    [bi('Единица, потому что 1 сильнее 0', 'A 1, because 1 is stronger than 0'), bi('Ни один уровень не сильнее другого: выходы одинаковые, и результат не определён.', 'Neither level is stronger: the outputs are the same kind, and the result is undefined.')],
  ),
  { concepts: ['arch.tri-state'], slot: 1 },
);

// ── lesson 6 ──

export const CRIT = mcq(
  'arch.m06.q.crit',
  bi('В схеме два пути к выходу: через НЕ, И и ИЛИ и через И и ИЛИ. У каждого вентиля задержка одна единица времени. Через сколько единиц после смены входа выход точно установится?', 'A circuit has two paths to its output: through NOT, AND and OR, and through AND and OR. Each gate has a delay of one time unit. How many units after an input change is the output sure to settle?'),
  options(
    [bi('Через 3', 'After 3'), bi('Выход установится, когда дойдёт самый медленный путь: три вентиля подряд, то есть три единицы.', 'The output settles when the slowest path arrives: three gates in a row, that is, three units.')],
    [bi('Через 2', 'After 2'), bi('Через две единицы придёт только быстрый путь, а медленный ещё в пути.', 'After two units only the fast path has arrived, and the slow one is still on its way.')],
    [bi('Через 5', 'After 5'), bi('Задержки путей не складываются: они идут одновременно, и ждать нужно самый длинный.', 'The delays of the paths do not add up: they run at the same time, and you wait for the longest.')],
  ),
  { concepts: ['arch.critical-path', 'arch.propagation-delay'], slot: 2 },
);

export const GLITCH = mcq(
  'arch.m06.q.glitch',
  bi('В модели «Гонка сигналов» вы замедлили инвертор с 2 до 4 единиц времени. Что стало с ложным нулём на выходе?', 'In the model “A race of signals” you slowed the inverter down from 2 to 4 time units. What happened to the false 0 at the output?'),
  options(
    [bi('Он стал вдвое длиннее', 'It became twice as long'), bi('Ложный ноль держится, пока ¬A·C ждёт ответа инвертора, поэтому его длина равна задержке инвертора.', 'The false 0 lasts while ¬A·C waits for the inverter’s answer, so its length equals the inverter’s delay.')],
    [bi('Он исчез', 'It disappeared'), bi('Исчезает он от слагаемого B·C, а медленный инвертор только удлиняет провал.', 'The product B·C makes it disappear, while a slow inverter only lengthens the gap.')],
    [bi('Он остался той же длины', 'It stayed the same length'), bi('Длина провала зависит от разницы путей, а путь через инвертор стал длиннее.', 'The gap’s length depends on the difference between the paths, and the path through the inverter has become longer.')],
  ),
  { concepts: ['arch.glitch'], slot: 0 },
);

// ── lesson 7 (the lab) ──

export const DIGIT7 = mcq(
  'arch.m06.q.digit7',
  bi('На индикаторе горят только сегменты a, b и c. Какую цифру он показывает?', 'Only segments a, b and c are lit on the display. Which digit does it show?'),
  options(
    [bi('7', '7'), bi('Верхняя черта a и правые сегменты b и c рисуют семёрку.', 'The top bar a and the right segments b and c draw a seven.')],
    [bi('1', '1'), bi('Единица — это только b и c, без верхней черты.', 'A one is only b and c, without the top bar.')],
    [bi('4', '4'), bi('Четвёрке нужны ещё f и g, а верхняя черта a ей не нужна.', 'A four needs f and g as well, and it does not need the top bar a.')],
  ),
  { concepts: ['arch.decoder'], slot: 1 },
);

// ── the module quiz ──

export const F_LAMP = mcq(
  'arch.m06.q.final-lamp',
  bi('Схема блокировки пресса: press = L·R·¬O + K. Нажата левая кнопка, правая отпущена, дверца закрыта, ключ наладки повёрнут. Горит ли лампа «пресс разрешён»?', 'The press interlock: press = L·R·¬O + K. The left button is pressed, the right one is released, the guard is closed, and the setup key is turned. Is the lamp “press allowed” lit?'),
  options(
    [bi('Горит, потому что ключ наладки даёт единицу сам', 'Lit, because the setup key gives a 1 on its own'), bi('L·R·¬O = 1·0·1 = 0, но K = 1, и сумма равна 1.', 'L·R·¬O = 1·0·1 = 0, but K = 1, and the sum is 1.')],
    [bi('Не горит, потому что правая кнопка отпущена', 'Dark, because the right button is released'), bi('Отпущенная кнопка обнуляет только произведение L·R·¬O. Ключ стоит в параллельной ветке и включает лампу в обход.', 'A released button zeroes only the product L·R·¬O. The key is in the parallel branch and lights the lamp around it.')],
    [bi('Не горит, потому что ключ и кнопки мешают друг другу', 'Dark, because the key and the buttons interfere'), bi('Ветки не мешают друг другу: ИЛИ выдаёт 1, если единица хотя бы на одном входе.', 'The branches do not interfere: OR outputs 1 if at least one input is 1.')],
  ),
  { concepts: ['arch.truth-table', 'arch.not-and-or'], slot: 2 },
);

export const F_MATCH: MatchItem = {
  id: 'arch.m06.q.final-match',
  kind: 'match',
  prompt: bi('Сопоставьте каждую формулу с релейной схемой, которая её реализует.', 'Match each formula with the relay circuit that implements it.'),
  pairs: [
    { id: 'and', left: 'A·B', right: bi('два замыкающих контакта один за другим', 'two make contacts one after the other') },
    { id: 'or', left: 'A + B', right: bi('два замыкающих контакта в параллельных ветках', 'two make contacts in parallel branches') },
    { id: 'not', left: '¬A', right: bi('один размыкающий контакт', 'one break contact') },
    { id: 'nand', left: '¬(A·B)', right: bi('два размыкающих контакта в параллельных ветках', 'two break contacts in parallel branches') },
  ],
  concepts: ['arch.not-and-or', 'arch.de-morgan', 'arch.shannon-thesis'],
  explain: bi('Последовательное соединение — произведение, параллельное — сумма, размыкающий контакт — отрицание. Последняя пара — закон де Моргана: ¬(A·B) = ¬A + ¬B.', 'A series connection is a product, a parallel one a sum, a break contact a negation. The last pair is De Morgan’s law: ¬(A·B) = ¬A + ¬B.'),
};

export const F_DEMORGAN = mcq(
  'arch.m06.q.final-demorgan',
  bi('Примените закон де Моргана к формуле ¬(¬A·B). Что получится?', 'Apply De Morgan’s law to the formula ¬(¬A·B). What do you get?'),
  options(
    [bi('A + ¬B', 'A + ¬B'), bi('Отрицание произведения — сумма отрицаний: ¬¬A + ¬B, а двойное отрицание снимается.', 'The negation of a product is the sum of the negations: ¬¬A + ¬B, and the double negation cancels.')],
    [bi('A·¬B', 'A·¬B'), bi('Буквы перевёрнуты, но знак · должен был стать +.', 'The letters are flipped, but the sign · had to become +.')],
    [bi('¬A + B', '¬A + B'), bi('Знак поменялся, но буквы не перевёрнуты.', 'The sign has changed, but the letters are not flipped.')],
    [bi('¬A·¬B', '¬A·¬B'), bi('Отрицание над A уже было: после закона получается ¬¬A, то есть A.', 'A already had a negation: after the law it becomes ¬¬A, that is, A.')],
  ),
  { concepts: ['arch.de-morgan'], slot: 3 },
);

export const F_GLITCH = mcq(
  'arch.m06.q.final-glitch',
  bi('Схема y = A·B + ¬A·C собрана в плате управления, и изредка светодиод на её выходе мигает, когда A переключается, хотя B = C = 1. Что исправит это, не меняя таблицу истинности?', 'The circuit y = A·B + ¬A·C is built on a control board, and now and then the LED at its output blinks when A switches, although B = C = 1. What fixes it without changing the truth table?'),
  options(
    [bi('Добавить третье слагаемое B·C', 'Add a third product B·C'), bi('B·C не меняет ни одной строки таблицы, но держит выход в единице, пока сигналы A·B и ¬A·C меняются местами.', 'B·C changes no row of the table, but it holds the output at 1 while the signals A·B and ¬A·C swap places.')],
    [bi('Заменить инвертор более медленным', 'Replace the inverter with a slower one'), bi('Медленный инвертор удлиняет ложный ноль: провал длится столько, сколько задержка инвертора.', 'A slower inverter lengthens the false 0: the gap lasts as long as the inverter’s delay.')],
    [bi('Убрать слагаемое ¬A·C', 'Remove the product ¬A·C'), bi('Без него при A = 0 выход станет нулём, а это уже другая таблица истинности.', 'Without it the output becomes 0 at A = 0, and that is a different truth table.')],
  ),
  { concepts: ['arch.glitch'], slot: 0 },
);

export const F_BUG: BugfindItem = {
  id: 'arch.m06.q.final-mux-bug',
  kind: 'bugfind',
  prompt: bi('Мультиплексор 2 → 1 должен выдавать d0 при s = 0 и d1 при s = 1, но при s = 0 всегда выдаёт 0. Нажмите на строку с ошибкой.', 'A 2 → 1 multiplexer should output d0 at s = 0 and d1 at s = 1, but at s = 0 it always outputs 0. Tap the line with the mistake.'),
  code: bi(
    'ns = НЕ(s)\nu  = И(d0, s)\nv  = И(d1, s)\ny  = ИЛИ(u, v)',
    'ns = NOT(s)\nu  = AND(d0, s)\nv  = AND(d1, s)\ny  = OR(u, v)',
  ),
  bug: [2],
  why: {
    1: bi('Инвертор нужен: ¬s открывает верхний вентиль, когда s = 0.', 'The inverter is needed: ¬s opens the upper gate when s = 0.'),
    2: bi('Здесь ошибка: d0 должен проходить при s = 0, значит, второй вход этого И — ns, а не s. Сейчас оба И открываются одним и тем же s, и при s = 0 оба закрыты.', 'This is the mistake: d0 must pass at s = 0, so the second input of this AND is ns, not s. Now both ANDs are opened by the same s, and at s = 0 both are closed.'),
    3: bi('Верно: d1 проходит, когда s = 1.', 'Correct: d1 passes when s = 1.'),
    4: bi('ИЛИ собирает обе половины и подключён верно.', 'OR joins both halves and is wired correctly.'),
  },
  concepts: ['arch.mux'],
};

export const FINAL_IDS = [F_LAMP.id, F_MATCH.id, F_DEMORGAN.id, F_GLITCH.id, F_BUG.id];

export const M06_QUIZ: QuizItem[] = [ROWS, SERIES, DEMORGAN, XOR_BUG, NOR_NOT, GROUP4, MUX8, BUS, CRIT, GLITCH, DIGIT7, F_LAMP, F_MATCH, F_DEMORGAN, F_GLITCH, F_BUG];
