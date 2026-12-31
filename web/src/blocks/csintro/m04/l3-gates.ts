// Lesson 4.3 «От реле к вентилям» (csintro.logic-gates): Shannon's thesis,
// the relay model, logic gates and the gate editor; the plus part builds
// NOT, AND and OR from NAND gates only.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { history, mcq, more, options, quiz, text } from '../shared';
import { gates } from './models/gates';
import { R } from './refs';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m04.q3-shannon', bi('Что показал Клод Шеннон в магистерской диссертации 1937 года?', 'What did Claude Shannon show in his master’s thesis of 1937?'),
    options(
      [bi('Что схемы из реле и выключателей подчиняются той же алгебре, что и логика Буля, и их можно рассчитывать и упрощать на бумаге', 'That circuits of relays and switches obey the same algebra as Boole’s logic and can be worked out and simplified on paper'), bi('Да: он построил исчисление для релейных схем и показал, что оно в точности совпадает с исчислением высказываний символической логики.', 'Yes: he built a calculus for relay circuits and showed that it matches exactly the calculus of propositions of symbolic logic.')],
      [bi('Что реле работают быстрее электронных ламп', 'That relays work faster than vacuum tubes'), bi('О скорости диссертация не говорит; она о том, как описать схему формулой.', 'The thesis says nothing about speed; it is about describing a circuit with a formula.')],
      [bi('Что Буль ошибся в законах мышления', 'That Boole was wrong about the laws of thought'), bi('Наоборот, Шеннон взял алгебру Буля как готовый инструмент.', 'On the contrary, Shannon took Boole’s algebra as a ready tool.')],
    ),
    { concepts: ['csintro.relay-switching'] }),
  mcq('csintro.m04.q3-gate', bi('На входы вентиля И-НЕ подали 1 и 1. Что будет на выходе?', 'The inputs of a NAND gate get 1 and 1. What is on the output?'),
    options(
      [bi('0', '0'), bi('И даёт 1, а НЕ переворачивает её в 0. Единицу И-НЕ не даёт только в этом случае.', 'AND gives 1, and NOT turns it into 0. This is the only case in which NAND does not give 1.')],
      [bi('1', '1'), bi('1 дал бы вентиль И. У И-НЕ после И стоит НЕ.', 'An AND gate would give 1. A NAND has a NOT after the AND.')],
      [bi('Зависит от того, какой вход первый', 'It depends on which input is first'), bi('Для И, а значит и для И-НЕ, порядок входов не важен: это переместительный закон.', 'For AND, and so for NAND, the order of the inputs does not matter: this is the commutative law.')],
    ),
    { concepts: ['csintro.logic-gate', 'csintro.universal-gate-nand'] }),
];

export const L3: Lesson = {
  id: 'csintro.logic-gates',
  block: 'csintro',
  title: bi('От реле к вентилям', 'From relays to gates'),
  summary: bi(
    'Клод Шеннон показал, что релейные схемы подчиняются алгебре Буля. Урок показывает реле в работе, вводит логические вентили и даёт редактор, в котором вы соединяете вентили проводами.',
    'Claude Shannon showed that relay circuits obey Boole’s algebra. The lesson shows a relay at work, introduces logic gates and gives an editor in which you join gates with wires.',
  ),
  introduces: ['csintro.relay-switching', 'csintro.logic-gate', 'csintro.universal-gate-nand'],
  uses: ['csintro.boolean-value', 'csintro.and-or-not', 'csintro.truth-table', 'csintro.boolean-algebra-laws', 'csintro.de-morgan', 'csintro.xor', 'csintro.bit'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.shannonThesis, R.shannon1938, R.shannon1941], en: [R.shannonThesis, R.shannon1938, R.shannon1941] },
  sections: [
    text('situation',
      'Схемы урока 4.1 управлялись рукой: человек щёлкал выключателем, и лампа загоралась или гасла. Чтобы схема считала сама, нужно, чтобы выход одной её части щёлкал выключателем другой. Для этого есть устройство, которым уже сто лет пользовались на телефонных станциях: реле, выключатель, которым щёлкает ток.',
      'The circuits of lesson 4.1 were worked by hand: a person flipped a switch, and the lamp went on or off. For a circuit to compute by itself, the output of one part has to flip a switch of another part. There is a device for this that telephone exchanges had already used for decades: the relay, a switch flipped by current.',
      'hook'),
    { id: 'relay', kind: 'explainer', step: 'look', explainer: 'csintro.relay',
      howto: bi('Кнопки над схемой подают и снимают ток в катушках A и B, а «Шаг вперёд» проводит сигнал по очереди через катушку, якорь и лампу. Переключатель «Сколько реле и как стоят их контакты» собирает одно реле, два реле один за другим или два на параллельных путях. Щелчок по катушке, якорю или лампе открывает карточку.', 'The buttons above the diagram send and stop current in coils A and B, and “Step forward” takes the signal in turn through the coil, the armature and the lamp. The control “How many relays and how their contacts stand” builds one relay, two relays one after the other, or two on parallel paths. A click on a coil, an armature or the lamp opens a card.') },
    text('relay-meaning',
      'Реле — это выключатель с катушкой: ток в катушке притягивает якорь, и якорь замыкает контакт в другой цепи. Две цепи в нём не соединены проводом, но управляющая цепь решает, будет ли ток в цепи лампы. Поэтому выход одного реле может стать входом другого, и из реле можно строить длинные цепочки, в которых сигнал бежит сам. Схема из реле, соединённых так, называется **релейной схемой**. Контакты двух реле, поставленные один за другим, дают И, а поставленные на параллельных путях дают ИЛИ, так же как выключатели в первом уроке.',
      'A relay is a switch with a coil: current in the coil pulls the armature, and the armature closes a contact in another circuit. The two circuits are not joined by a wire, but the control circuit decides whether current flows in the lamp circuit. So the output of one relay can become the input of another, and relays can be built into long chains in which the signal runs by itself. A circuit of relays joined in this way is called a **relay circuit**. The contacts of two relays placed one after the other give AND, and placed on parallel paths they give OR, just as the switches did in the first lesson.',
      'explain'),
    ...history('shannon',
      bi('Откуда это взялось: Шеннон, 1937', 'Where it came from: Shannon, 1937'),
      bi('Клод Шеннон в магистерской диссертации 1937 года показал, что релейные схемы описываются алгеброй Буля, и релейные схемы стало можно рассчитывать и упрощать на бумаге.', 'In his master’s thesis of 1937 Claude Shannon showed that relay circuits are described by Boole’s algebra, so relay circuits could be worked out and simplified on paper.'),
      bi(
        'В середине 1930-х годов Клод Шеннон, выпускник Мичиганского университета, учился в магистратуре Массачусетского технологического института (MIT) и работал с дифференциальным анализатором Ванневара Буша — механической вычислительной машиной для решения дифференциальных уравнений; позже Шеннон опубликовал и математическую теорию этой машины. Релейные схемы тогда стояли в автоматических телефонных станциях и в системах управления двигателями. Схему с нужными свойствами обычно подбирали методом проб: выполняли одно требование, затем добавляли детали, пока не выполнялись все, и такая схема, как замечает Шеннон, редко получалась простейшей.\n\nДиссертация Шеннона «Символический анализ релейных и переключательных схем» (A Symbolic Analysis of Relay and Switching Circuits) датирована 10 августа 1937 года, а её сокращённый вариант вышел статьёй в журнале Американского института инженеров-электриков в 1938 году. Метод Шеннона описывает любую схему набором формул, где каждой букве соответствует реле или выключатель. Правила работы с этими формулами, пишет Шеннон, «в точности аналогичны исчислению высказываний, которым пользуется символическая логика», то есть алгебре Буля. Чтобы спроектировать схему, нужное поведение записывают формулами, упрощают их и прямо по ним рисуют простейшую схему из последовательных и параллельных соединений.\n\nЛюбопытная подробность: Шеннон обозначал не проводимость, а «помеху» цепи. У него замкнутая цепь — это 0, разомкнутая — 1, последовательное соединение записывается сложением, а параллельное — умножением. Сегодня принято наоборот, как в этом курсе: замкнутый контакт — 1, а последовательное соединение — И. Законы от этого не меняются, меняется только запись. В той же диссертации Шеннон замечает, что сходство можно использовать и в обратную сторону: изображать логические рассуждения электрическими схемами. Это и делает каждый современный компьютер.',
        'In the mid-1930s Claude Shannon, a graduate of the University of Michigan, was a master’s student at the Massachusetts Institute of Technology (MIT) and worked with Vannevar Bush’s differential analyzer, a mechanical computing machine for solving differential equations; Shannon later also published a mathematical theory of that machine. Relay circuits were used at the time in automatic telephone exchanges and in motor-control systems. A circuit with the required properties was usually found by a cut-and-try method: one requirement was met first, then parts were added until all were met, and such a circuit, as Shannon remarks, was seldom the simplest.\n\nShannon’s thesis, A Symbolic Analysis of Relay and Switching Circuits, is dated 10 August 1937, and a shortened version appeared as a paper in the Transactions of the American Institute of Electrical Engineers in 1938. Shannon’s method describes any circuit by a set of formulas in which each letter stands for a relay or a switch. The rules for working with these formulas, Shannon writes, are “exactly analogous to the calculus of propositions used in the symbolic study of logic”, that is, to Boole’s algebra. To design a circuit, the required behaviour is written as formulas, the formulas are simplified, and the simplest circuit of series and parallel connections is drawn straight from them.\n\nA curious detail: Shannon wrote down not the conductance of a circuit but its “hindrance”. For him a closed circuit is 0 and an open one 1, a series connection is written as addition, and a parallel one as multiplication. Today the custom is the other way round, as in this course: a closed contact is 1 and a series connection is AND. The laws do not change, only the notation does. In the same thesis Shannon notes that the likeness can be used in the opposite direction as well: to represent logical reasoning by electric circuits. This is exactly what every modern computer does.',
      )),
    text('gates',
      'Реле щёлкают медленно и изнашиваются, поэтому их заменили сначала электронные лампы, а потом транзисторы. Но инженер, который проектирует схему, думает не о катушках и транзисторах, а о том, что делает каждая часть. Такую часть называют **логическим вентилем**: это схема, которая получает биты на входах и выдаёт бит на выходе по своей таблице истинности. Вентиль И выдаёт 1, когда на обоих входах 1; вентиль ИЛИ — когда хотя бы на одном; вентиль НЕ переворачивает свой единственный вход; вентиль исключающее ИЛИ выдаёт 1, когда входы различаются.\n\nЕсть ещё один вентиль, особенно любимый инженерами: **И-НЕ**, то есть И, за которым сразу стоит НЕ. Он выдаёт 0, только когда на обоих входах 1. Из одних вентилей И-НЕ можно собрать НЕ, И и ИЛИ, а значит, и любую другую схему, поэтому заводу достаточно уметь делать один вид вентилей. В редакторе ниже вы соберёте свою первую схему, а в части «Подробнее» — все три основных вентиля из одних И-НЕ.',
      'Relays click slowly and wear out, so they were replaced first by vacuum tubes and then by transistors. But an engineer who designs a circuit thinks not about coils and transistors but about what each part does. Such a part is called a **logic gate**: a circuit that takes bits on its inputs and gives a bit on its output by its truth table. An AND gate gives 1 when both inputs are 1; an OR gate when at least one is; a NOT gate turns its single input over; an exclusive OR gate (XOR) gives 1 when the inputs differ.\n\nThere is one more gate engineers are especially fond of: **NAND**, that is, AND followed at once by NOT. It gives 0 only when both inputs are 1. NOT, AND and OR can all be built from NAND gates alone, and so can any other circuit, so a factory only needs to make one kind of gate. In the editor below you build your first circuit, and under “More” you build all three basic gates out of NANDs alone.',
      'explain'),
    gates('sandbox', {
      id: 'csintro.m04.gates-sandbox',
      task: 'sandbox',
      title: bi('Ровно один из двух', 'Exactly one of two'),
      prompt: bi('Соберите схему, которая зажигает лампу Y, когда включён ровно один из переключателей A и B. Для этого хватит одного вентиля из урока 4.2, а когда схема заработает, попробуйте собрать то же из И, ИЛИ и НЕ: проверка засчитает и такой вариант. Щёлкайте переключателями и следите, как по проводам бежит единица и как заполняется таблица под схемой.', 'Build a circuit that lights lamp Y when exactly one of the switches A and B is on. One gate from lesson 4.2 is enough for this, and once the circuit works, try building the same from AND, OR and NOT: the check counts that version too. Flip the switches and watch a one run along the wires and the table under the circuit fill in.'),
    }, 'try'),
    { id: 'gates-howto', kind: 'text', role: 'howto', title: bi('Как пользоваться', 'How to use it'), body: bi('Кнопки «+ И», «+ ИЛИ» и другие добавляют вентиль. Чтобы протянуть провод, нажмите кружок выхода справа от переключателя или вентиля, а затем кружок входа вентиля или лампы; нажатие на занятый вход снимает провод. Вентиль, по которому щёлкнули, выделяется, и его можно удалить кнопкой или клавишей Delete. Всё это работает и с клавиатуры: Tab переходит между кружками, Enter нажимает. Провод с единицей зелёный и толстый, с нулём — тёмный, а пунктир значит, что сигнала нет, потому что что-то не подключено.', 'The buttons “+ AND”, “+ OR” and the others add a gate. To lay a wire, press the output circle to the right of a switch or a gate, then the input circle of a gate or a lamp; pressing an input that already has a wire takes the wire off. A gate you click is selected and can be deleted with the button or the Delete key. All of this works from the keyboard too: Tab moves between the circles, Enter presses. A wire carrying one is green and thick, one carrying zero is dark, and a dashed wire has no signal because something is not connected.') },
    ...more(
      text('nand-intro',
        'Три задачи ниже разрешают только вентиль И-НЕ. Начните с НЕ: подумайте, что выдаст И-НЕ, если на оба его входа подать один и тот же сигнал. Потом соберите И, перевернув выход И-НЕ ещё раз, а для ИЛИ вспомните закон де Моргана: `a or b` равносильно `not (not a and not b)`.',
        'The three tasks below allow only the NAND gate. Start with NOT: think what a NAND gives if the same signal goes to both its inputs. Then build AND by turning the output of a NAND over once more, and for OR remember De Morgan’s law: `a or b` is equivalent to `not (not a and not b)`.',
        'practice'),
      gates('nand-not', { id: 'csintro.m04.gates-nand-not', task: 'nand-not', title: bi('НЕ из И-НЕ', 'NOT from NAND'), prompt: bi('Соберите из вентилей И-НЕ схему, которая переворачивает вход: Y = НЕ A.', 'Build from NAND gates a circuit that turns its input over: Y = NOT A.') }),
      gates('nand-and', { id: 'csintro.m04.gates-nand-and', task: 'nand-and', title: bi('И из И-НЕ', 'AND from NAND'), prompt: bi('Соберите из вентилей И-НЕ схему Y = A И B.', 'Build from NAND gates the circuit Y = A AND B.') }),
      gates('nand-or', { id: 'csintro.m04.gates-nand-or', task: 'nand-or', title: bi('ИЛИ из И-НЕ', 'OR from NAND'), prompt: bi('Соберите из вентилей И-НЕ схему Y = A ИЛИ B.', 'Build from NAND gates the circuit Y = A OR B.') }),
    ),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
