// Lessons of module 2 «Электричество, из которого сделаны вычисления»
// (plan: foundations/arch/COURSE-PLAN.ru.md §6, module 2). The working case
// runs through the module: an engineer of the fictional plant «Северный
// приборный» asks why his laptop heats up more at a higher frequency «if the
// program is the same»; lesson 3 answers him. The machine of the module is
// the Cray-1, whose round shape was chosen to keep its wires short.
//
// Facts and their sources: foundations/arch/build/log-w1-m02.md.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { story } from '../shared';
import { DIVIDER_BOARD, KCL_BOARD, LAB_RC_BOARD, OHM_BOARD, RC_BOARD } from './boards';
import { board, ex, howto, quiz, text } from './kit';
import { F_DRIFT, F_MATCH, F_POWER, F_RC, F_SERIES, F_WIRE, Q_DRIFT, Q_ENERGY, Q_FREQ, Q_KCL, Q_OHM, Q_POWER, Q_RC, Q_RC_SWAP, Q_WIRE_RC, Q_WIRE_SPLIT } from './quiz';
import { both, S, SRC } from './sources';

const BOARD_HOWTO = howto('board-howto',
  'Нажмите на точку платы, чтобы увидеть напряжение в ней, а на деталь, чтобы увидеть ток через неё и открыть её карточку. В карточке резистора можно ввести новое сопротивление, например 2,2к или 2200. Кнопки «Добавить деталь» ставят новую деталь между двумя точками, которые вы выберете касанием; то же можно сделать из списков под платой, не касаясь её.',
  'Tap a point of the board to see its voltage, and tap a part to see the current through it and open its card. In a resistor’s card you can type a new resistance, such as 2.2k or 2200. The “Add a part” buttons place a new part between two points you pick by tapping; the same can be done from the lists under the board, without touching it.');

// ── 2.1 ──

const chargeVoltageCurrent: Lesson = {
  id: 'arch.charge-voltage-current',
  block: 'arch',
  title: bi('Заряд, напряжение и ток', 'Charge, voltage and current'),
  summary: bi(
    'Всё, что делает компьютер, в конце концов сводится к тому, что заряд перетекает по проводам. Урок показывает, что такое заряд, напряжение и ток, как их связывает закон Ома и почему лампа загорается сразу, хотя электроны в проводе ползут медленнее улитки.',
    'Everything a computer does comes down in the end to charge flowing along wires. The lesson shows what charge, voltage and current are, how Ohm’s law ties them together and why a lamp lights up at once even though the electrons in the wire creep slower than a snail.',
  ),
  introduces: ['arch.charge', 'arch.voltage', 'arch.current', 'arch.resistance', 'arch.kirchhoff', 'arch.drift-vs-signal'],
  uses: [],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.cray, SRC.crayChm, SRC.density, SRC.resistivity, SRC.ohmMicro, SRC.coax, S.harrisRiscv),
  sections: [
    story(bi(
      'В 1978 году Ричард Рассел из компании Cray Research подробно описал в журнале Communications of the ACM суперкомпьютер Cray-1. Такт Cray-1 длился 12,5 нс, то есть он делал 80 миллионов тактов в секунду, и для своего времени это была высокая скорость. Снаружи он был похож на круглый диван: шкафы с платами стояли дугой, а внутри этой дуги сходились провода. Создатели выбрали такую форму, чтобы провода между платами были как можно короче: по данным Музея компьютерной истории, ни один из них не был длиннее метра, хотя всего проводов внутри было почти сто километров. В своей статье Рассел пишет, что сигнал пересекает плату примерно за наносекунду. Инженеры Cray боролись за каждый сантиметр, потому что сигнал идёт по проводу не мгновенно. В этом модуле мы разберём, что такое этот сигнал, что и с какой скоростью движется в проводе и почему каждое переключение стоит времени и энергии.',
      'In 1978 Richard Russell of Cray Research described the Cray-1 supercomputer in detail in Communications of the ACM. The Cray-1’s clock cycle lasted 12.5 ns, that is, it made 80 million cycles per second, which was very fast for its time. From the outside it looked like a round sofa: the cabinets with the boards stood in an arc, and the wires met inside that arc. Its creators chose this shape to make the wires between the boards as short as possible: according to the Computer History Museum, none of them was longer than a metre, although the machine held nearly a hundred kilometres of wire in all. In his article Russell writes that a signal crosses a board in about a nanosecond. The Cray engineers fought for every centimetre, because a signal does not travel along a wire instantly. In this module we will work out what this signal is, what moves in a wire and how fast, and why every switching costs time and energy.',
    )),
    text('case',
      'Инженер завода «Северный приборный» задал вопрос, к которому мы будем возвращаться весь модуль. Его ноутбук греется сильнее, когда процессор работает на большей частоте, хотя программа та же. Чтобы ответить ему, нужно понять, что происходит в проводах и деталях кристалла, когда в нём что-то переключается. Начнём с того, что движется по проводу.\n\nВода в трубе — удобная отправная точка. Напор насоса гонит воду, и поток тем сильнее, чем больше напор и чем шире труба. В электрической цепи вместо воды движется **заряд**: в металле его несут свободные электроны, у каждого из которых маленький отрицательный заряд. Заряд измеряют в кулонах, и один кулон — это заряд примерно 6 · 10¹⁸ электронов. Роль напора играет **напряжение**: оно показывает, сколько энергии получает каждый кулон, когда проходит от одного конца цепи к другому, и измеряется в вольтах. Поток называют **током**: это заряд, который проходит через сечение провода за секунду, а измеряют его в амперах. Ток в 1 А означает, что каждую секунду через сечение проходит один кулон.\n\nНа этом сходство с водой заканчивается, и дальше смотрим уже на сами электроны.\n\nСледующая модель показывает участок медного провода под сильным увеличением. Сначала посмотрите, как электроны ведут себя без напряжения, а потом как меняется их движение, когда к проводу прикладывают напряжение. Следите за отмеченным электроном и за счётчиком скорости дрейфа: он покажет, насколько быстро на самом деле движется заряд.',
      'An engineer at the Northern Instruments plant asked a question we will come back to throughout the module. His laptop heats up more when the processor runs at a higher frequency, although the program is the same. To answer him, we need to understand what happens in the wires and parts of a chip when something in it switches. Let us start with what moves along a wire.\n\nWater in a pipe is a convenient starting point. The pump’s pressure drives the water, and the flow is stronger the higher the pressure and the wider the pipe. In an electric circuit it is **charge** that moves instead of water: in a metal it is carried by free electrons, each with a small negative charge. Charge is measured in coulombs, and one coulomb is the charge of about 6 · 10¹⁸ electrons. The role of pressure is played by **voltage**: it shows how much energy each coulomb gains on its way from one end of the circuit to the other, and it is measured in volts. The flow is called **current**: it is the charge that passes through the cross-section of a wire per second, and it is measured in amperes. A current of 1 A means that one coulomb passes through the cross-section every second.\n\nHere the likeness to water ends, and from now on we look at the electrons themselves.\n\nThe next model shows a piece of copper wire under a strong magnifier. First watch how the electrons behave without a voltage, and then how their motion changes when a voltage is put across the wire. Follow the marked electron and the drift speed counter: it will show how fast the charge really moves.',
      'hook'),
    ex('electrons', 'arch.m02.electrons', {
      howto: bi('Модель проигрывается сама. Ручка «Напряжение на метре провода» меняет напряжение, ручки «Сечение провода» и «Металл» меняют сам провод. Нажмите на любую часть картинки, чтобы прочитать её карточку.', 'The model plays by itself. The “Voltage across a metre of wire” knob changes the voltage, and the “Cross-section of the wire” and “Metal” knobs change the wire itself. Tap any part of the picture to read its card.'),
      caption: bi('Скорость дрейфа вы ещё сравните с задержкой сигнала в вопросе в конце урока, а закон Ома, который связывает ток с сопротивлением, сейчас проверите на плате.', 'You will compare the drift speed with the signal delay in the question at the end of the lesson, and you are about to check Ohm’s law, which ties the current to the resistance, on a board.'),
    }),
    text('ohm',
      'Модель показала две вещи. Первая: ток растёт вместе с напряжением и падает, когда провод тоньше или сделан из металла, который хуже проводит. Это свойство провода называют **сопротивлением**, его измеряют в омах, и связь трёх величин записывают законом Ома: I = U / R. Ток в амперах равен напряжению в вольтах, делённому на сопротивление в омах. У метра медного провода сечением 1 мм² сопротивление всего 0,0168 Ом, а в электронных схемах ставят резисторы — детали с сопротивлением в сотни и тысячи ом, которые задают нужный ток.\n\nВторая вещь менее очевидна: электроны сносит вдоль провода со скоростью долей миллиметра в секунду. Ток при этом бывает большим, потому что свободных электронов в меди огромное количество, около 8,5 · 10²⁸ в каждом кубическом метре.\n\nПроверим закон Ома на макетной плате. На ней собрана цепь из батареи на 5 В, амперметра и резистора, и амперметр показывает ток. Задача — подобрать резистор так, чтобы ток стал 2 мА. Сначала посчитайте нужное сопротивление по закону Ома, а потом введите его в карточке резистора и посмотрите, сошлось ли.',
      'The model showed two things. The first: the current grows with the voltage and falls when the wire is thinner or made of a metal that conducts worse. This property of the wire is called **resistance**; it is measured in ohms, and the link between the three quantities is written as Ohm’s law: I = U / R. The current in amperes equals the voltage in volts divided by the resistance in ohms. A metre of copper wire with a cross-section of 1 mm² has a resistance of only 0.0168 Ω, while electronic circuits use resistors, parts with resistances of hundreds and thousands of ohms that set the current they need.\n\nThe second thing is less obvious: the electrons are carried along the wire at a fraction of a millimetre per second. The current can still be large, because there is an enormous number of free electrons in copper, about 8.5 · 10²⁸ in every cubic metre.\n\nLet us check Ohm’s law on a breadboard. It holds a circuit of a 5 V battery, an ammeter and a resistor, and the ammeter shows the current. The task is to choose the resistor so that the current becomes 2 mA. First work out the resistance you need by Ohm’s law, then type it into the resistor’s card and see whether it matches.',
      'practice'),
    BOARD_HOWTO,
    board('ohm-board', OHM_BOARD),
    quiz('ohm-calc', [Q_OHM.id], 'practice'),
    text('kirchhoff',
      'В цепи на плате ток шёл по одному пути. В настоящих схемах провода ветвятся, и для развилок есть два правила, которые называют **законами Кирхгофа**. Первый закон: заряд в развилке не копится и не исчезает, поэтому сумма токов, которые входят в развилку, равна сумме токов, которые из неё выходят. Второй закон: если обойти любой замкнутый контур цепи, напряжения на его деталях в сумме дадут напряжение батареи. Следующая плата проверяет первый закон: нажмите на развилку A2, и панель под платой покажет, какие токи в неё входят и какие выходят.',
      'On the board the current followed one path. In real circuits wires branch, and there are two rules for junctions, called **Kirchhoff’s laws**. The first law: charge does not pile up or vanish at a junction, so the sum of the currents entering a junction equals the sum of the currents leaving it. The second law: if you go around any closed loop of the circuit, the voltages across its parts add up to the battery’s voltage. The next board checks the first law: tap the junction A2, and the panel under the board will show which currents enter it and which leave.',
      'practice'),
    board('kcl-board', KCL_BOARD),
    quiz('kcl-calc', [Q_KCL.id], 'practice'),
    text('signal',
      'Остался вопрос, с которого начиналась история Cray-1. Если электроны ползут со скоростью долей миллиметра в секунду, почему сигнал пересекает плату за наносекунду? Дело в том, что провод уже заполнен электронами от начала до конца. Когда на одном конце меняется напряжение, вдоль провода бежит изменение электрического поля, и оно почти сразу начинает сдвигать электроны по всей длине. В кабеле это изменение движется со скоростью около двух третей скорости света, то есть проходит метр примерно за 5 нс. Разница огромная: электроны в модели ползли меньше миллиметра в секунду, а изменение поля проходит двести тысяч километров в секунду. Скорость дрейфа и скорость сигнала — разные вещи, и их нельзя путать.',
      'One question remains, the one the story of the Cray-1 began with. If the electrons creep at a fraction of a millimetre per second, why does a signal cross a board in a nanosecond? The answer is that the wire is already filled with electrons from end to end. When the voltage changes at one end, a change of the electric field runs along the wire, and it almost at once starts shifting electrons along its whole length. In a cable this change travels at about two thirds of the speed of light, that is, it covers a metre in about 5 ns. The gap is enormous: the electrons in the model crept less than a millimetre per second, while the change of the field covers two hundred thousand kilometres per second. The drift speed and the signal speed are different things and must not be confused.'),
    quiz('drift-check', [Q_DRIFT.id], 'exit'),
    ...[text('simplify',
      'В модели электроны прыгают по случайным точкам, а ионы стоят ровными рядами. В настоящем металле электроны движутся со скоростями около тысячи километров в секунду и налетают на колеблющиеся ионы и примеси, а скорость дрейфа — это малая добавка к этому беспорядочному движению. Сигнал в модели «мгновенный»; в настоящей цепи его скорость зависит от изоляции и формы провода, и в кабеле она около 66 % скорости света.',
      'In the model the electrons jump between random points, and the ions stand in neat rows. In a real metal the electrons move at speeds of about a thousand kilometres per second and collide with vibrating ions and impurities, and the drift speed is a small addition to this random motion. In the model the signal is “instant”; in a real circuit its speed depends on the insulation and shape of the wire, and in a cable it is about 66 % of the speed of light.',
      'review', bi('Что упрощено в модели', 'What the model simplifies'))].map((s) => ({ ...s, detail: true })),
  ],
};

// ── 2.2 ──

const capacitorRc: Lesson = {
  id: 'arch.capacitor-rc',
  block: 'arch',
  title: bi('Конденсатор и время', 'The capacitor and time'),
  summary: bi(
    'Вход логического вентиля ведёт себя как конденсатор: прежде чем вентиль увидит единицу, на вход нужно принести заряд. Урок вводит ёмкость и постоянную времени RC и учит подбирать сопротивление так, чтобы вход дошёл до порога за нужное время.',
    'The input of a logic gate behaves like a capacitor: before the gate sees a one, charge has to be brought to its input. The lesson introduces capacitance and the RC time constant and teaches how to choose a resistance so that the input reaches its threshold in the time you need.',
  ),
  introduces: ['arch.capacitance', 'arch.rc-delay'],
  uses: ['arch.charge', 'arch.voltage', 'arch.current', 'arch.resistance'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.harrisDelay, SRC.harrisWires, SRC.am625, SRC.capEnergy, S.harrisRiscv),
  sections: [
    text('hook',
      'На плате из прошлого урока ток появлялся сразу, как только цепь замыкалась. В процессоре всё устроено иначе: выход одного логического элемента подключён к входам следующих, а вход — это две металлические обкладки, разделённые тонким слоем изолятора. Ток через изолятор не проходит, поэтому заряд копится на обкладках, и напряжение на входе растёт не мгновенно. Следующий элемент узнаёт, что ему пришла единица, только когда напряжение на входе перейдёт его порог.\n\nДеталь из двух обкладок с изолятором между ними называют конденсатором. Чем больше заряда нужно принести на конденсатор, чтобы поднять его напряжение на один вольт, тем больше его **ёмкость**: C = Q / U. Ёмкость измеряют в фарадах; вход одного логического элемента в кристалле имеет ёмкость порядка фемтофарада, то есть 10⁻¹⁵ Ф.',
      'On last lesson’s board the current appeared the moment the circuit closed. A processor works differently: the output of one logic element is connected to the inputs of the next ones, and an input is two metal plates separated by a thin layer of insulator. No current passes through the insulator, so charge piles up on the plates, and the voltage on the input does not rise instantly. The next element learns that a one has arrived only when the voltage on its input passes its threshold.\n\nA part made of two plates with an insulator between them is called a capacitor. The more charge has to be brought to a capacitor to raise its voltage by one volt, the larger its **capacitance**: C = Q / U. Capacitance is measured in farads; the input of one logic element in a chip has a capacitance of the order of a femtofarad, that is, 10⁻¹⁵ F.',
      'hook'),
    text('fill-lead',
      'Модель ниже показывает, как выход на 1 В заряжает такой вход через сопротивление пути. Смотрите на две вещи: как электроны набегают на обкладку и как на графике растёт напряжение, и в какой момент кривая пересекает красный пунктир порога.',
      'The model below shows how a 1 V output charges such an input through the resistance of the path. Watch two things: how electrons pile up on the plate while the voltage rises on the graph, and the moment the curve crosses the red dashed threshold line.'),
    ex('fill', 'arch.m02.fill', {
      howto: bi('Модель проигрывается сама. Ручки R и C меняют сопротивление пути и ёмкость входа, и кривая строится заново. Нажмите на любую часть картинки, чтобы прочитать её карточку.', 'The model plays by itself. The R and C knobs change the resistance of the path and the capacitance of the input, and the curve is drawn again. Tap any part of the picture to read its card.'),
      caption: bi('То же правило «время пропорционально RC» вы сейчас используете на плате, чтобы подобрать резистор под заданное время.', 'You are about to use the same rule, “the time is proportional to RC”, on a board to choose a resistor for a given time.'),
    }),
    text('rc',
      'Кривая зарядки всегда одной и той же формы, а её масштаб по времени задаёт произведение сопротивления на ёмкость. Это произведение называют **постоянной времени RC**: ом, умноженный на фарад, даёт секунду. За время RC напряжение проходит 63 % пути до питания, а до половины питания доходит за 0,69 · RC. Если сопротивление или ёмкость вырастет вдвое, то и время до порога вырастет вдвое.\n\nНапример, выход с сопротивлением 2 кОм, который заряжает вход ёмкостью 1 пФ, имеет RC = 2000 · 10⁻¹² = 2 нс, и вход доходит до половины питания примерно за 1,4 нс.',
      'The charging curve always has the same shape, and its scale in time is set by the product of the resistance and the capacitance. This product is called the **RC time constant**: an ohm times a farad gives a second. In the time RC the voltage covers 63 % of the way to the supply, and it reaches half the supply in 0.69 · RC. If the resistance or the capacitance doubles, the time to the threshold doubles too.\n\nFor example, an output with a resistance of 2 kΩ charging an input of 1 pF has RC = 2000 · 10⁻¹² = 2 ns, and the input reaches half the supply in about 1.4 ns.'),
    text('rc-lead',
      'На плате выход на 1 В заряжает вход ёмкостью 0,2 пФ через резистор 10 кОм, и график под платой показывает, что до порога вход доходит почти за 1,4 нс. Подберите резистор так, чтобы вход доходил до половины питания за 0,5 нс. Сначала посчитайте: 0,5 нс = 0,69 · R · 0,2 пФ.',
      'On the board a 1 V output charges a 0.2 pF input through a 10 kΩ resistor, and the graph under the board shows that the input takes almost 1.4 ns to reach the threshold. Choose the resistor so that the input reaches half the supply in 0.5 ns. Work it out first: 0.5 ns = 0.69 · R · 0.2 pF.',
      'practice'),
    board('rc-board', RC_BOARD),
    quiz('rc-calc', [Q_RC.id, Q_RC_SWAP.id], 'practice'),
    ...[text('simplify',
      'В модели выход вентиля — идеальная батарея с резистором, а порог равен половине питания. В настоящем кристалле выход — это ключи, сопротивление которых меняется во время переключения, порог зависит от устройства вентиля, а ёмкость складывается из входов всех подключённых элементов и из ёмкости самих проводов.',
      'In the model the gate’s output is an ideal battery with a resistor, and the threshold is exactly half the supply. In a real chip the output is made of switches whose resistance changes during switching, the threshold depends on the gate’s design, and the capacitance adds up from the inputs of all connected elements and from the wires themselves.',
      'review', bi('Что упрощено в модели', 'What the model simplifies'))].map((s) => ({ ...s, detail: true })),
  ],
};

// ── 2.3 ──

const switchingEnergy: Lesson = {
  id: 'arch.switching-energy',
  block: 'arch',
  title: bi('Сколько стоит одно переключение', 'What one switching costs'),
  summary: bi(
    'Каждый раз, когда узел схемы переключается на единицу, питание заряжает его ёмкость, а при переключении на ноль этот заряд уходит в землю. Урок показывает, сколько энергии стоит один цикл, как из этого складывается мощность кристалла и почему ноутбук греется сильнее на большей частоте.',
    'Each time a node of a circuit switches to one, the supply charges its capacitance, and when it switches to zero, that charge runs to ground. The lesson shows how much energy one cycle costs, how the chip’s power adds up from it and why a laptop heats up more at a higher frequency.',
  ),
  introduces: ['arch.switching-energy', 'arch.power'],
  uses: ['arch.capacitance', 'arch.voltage', 'arch.charge'],
  tier: 'core',
  minutes: 30,
  sources: both(SRC.harrisPower, SRC.capEnergy, SRC.harrisDelay, SRC.am625, S.harrisRiscv),
  sections: [
    text('hook',
      'Вернёмся к инженеру «Северного приборного». Мы уже знаем, что каждый узел схемы — выход вентиля вместе с проводами и входами, которые к нему подключены, — ведёт себя как конденсатор. Чтобы переключить узел на единицу, питание должно принести на него заряд Q = CV. Каждый кулон этого заряда получает от питания энергию V, поэтому питание отдаёт Q · V = CV² джоулей. Половина этой энергии сразу превращается в тепло в сопротивлении пути, а половина остаётся в ёмкости. Когда узел переключается обратно на ноль, заряд уходит в землю, и вторая половина тоже становится теплом. Итак, один цикл одного узла, подъём и спуск, стоит CV²; эту величину называют **энергией переключения**.',
      'Back to the engineer of Northern Instruments. We already know that every node of a circuit, a gate’s output together with the wires and inputs connected to it, behaves like a capacitor. To switch the node to one, the supply has to bring it a charge Q = CV. Each coulomb of this charge gains energy V from the supply, so the supply gives up Q · V = CV² joules. Half of this energy turns into heat in the resistance of the path at once, and half stays in the capacitance. When the node switches back to zero, the charge runs to ground, and the other half becomes heat too. So one cycle of one node, up and down, costs CV²; this quantity is called the **switching energy**.',
      'hook'),
    text('joules-lead',
      'Модель показывает это на одном узле. Следите, как при каждом фронте перетекает ведёрко заряда, куда уходит энергия и как растёт счётчик. На последнем шаге модель умножает один узел на весь кристалл и показывает его мощность на термометре.',
      'The model shows this on one node. Watch how a bucket of charge moves on each edge, where the energy goes and how the counter grows. At the last step the model multiplies one node by the whole chip and shows its power on the thermometer.'),
    ex('joules', 'arch.m02.joules', {
      howto: bi('Модель проигрывается сама. Ручки слева меняют напряжение питания и ёмкость узла, ручки «Частота переключений» и «Доля узлов» относятся ко всему кристаллу. Нажмите на любую часть картинки, чтобы прочитать её карточку.', 'The model plays by itself. The knobs on the left change the supply voltage and the node capacitance, and the “Switching frequency” and “Share of nodes” knobs apply to the whole chip. Tap any part of the picture to read its card.'),
      caption: bi('Формулу мощности, которую модель показала на последнем шаге, вы сейчас примените к кристаллу с другими числами.', 'You are about to apply the power formula the model showed at its last step to a chip with other numbers.'),
    }),
    text('caps-source',
      'Числа на ручках модели взяты не с потолка. В учебнике Дэвида Харриса разобран кристалл из миллиарда транзисторов на процессе 65 нм с питанием 1 В: каждый микрометр ширины транзистора даёт 1 фФ ёмкости затвора и ещё 0,8 фФ у стока и истока, средний логический транзистор там шириной 0,3 мкм, а транзистор ячейки памяти шириной 0,1 мкм. Узел между двумя инверторами соединяет стоки двух транзисторов со входами двух следующих, поэтому у логических транзисторов его ёмкость выходит 1,08 фФ, у транзисторов размера ячейки памяти 0,36 фФ, а 5 мкм провода добавляют к логическому узлу ещё 1 фФ. Миллиард узлов в модели — круглое число того же порядка, что и миллиард транзисторов в примере Харриса. Сам Харрис считает свой кристалл так же, как модель: при частоте 1 ГГц, когда в каждом цикле переключается десятая часть логических транзисторов и пятидесятая часть транзисторов памяти, он получает 6,1 Вт.',
      'The numbers on the model’s knobs are not made up. David Harris’s textbook works through a chip of a billion transistors in a 65 nm process with a 1 V supply: each micrometre of a transistor’s width gives 1 fF of gate capacitance and another 0.8 fF at its drain and source, the average logic transistor there is 0.3 µm wide, and a memory cell transistor is 0.1 µm wide. A node between two inverters joins the drains of two transistors to the inputs of the next two, so with logic transistors its capacitance comes to 1.08 fF, with memory-cell-sized transistors to 0.36 fF, and 5 µm of wire adds another 1 fF to the logic node. The billion nodes of the model is a round number of the same order as the billion transistors of Harris’s example. Harris works out his chip the same way the model does: at 1 GHz, with a tenth of the logic transistors and a fiftieth of the memory transistors switching in each cycle, he gets 6.1 W.'),
    quiz('energy-calc', [Q_ENERGY.id], 'try'),
    text('power',
      'Энергия, которую кристалл тратит за секунду, — это его **мощность**, и измеряют её в ваттах: ватт — это джоуль в секунду. Если в кристалле N узлов, в каждом цикле переключается их доля α, а циклов в секунду f, то мощность на переключения P = N · α · C · V² · f. Вся эта мощность превращается в тепло, и его нужно отводить радиатором и вентилятором.\n\nТеперь можно ответить инженеру. Программа та же, но на большей частоте те же переключения происходят чаще, и мощность растёт в том же отношении, что и частота. Кроме того, на большей частоте процессору обычно нужно большее напряжение питания, а напряжение входит в формулу в квадрате. Поэтому ноутбук, который ускорился в полтора раза, может потреблять вдвое больше.',
      'The energy the chip spends per second is its **power**, measured in watts: a watt is a joule per second. If a chip has N nodes, a share α of them switches in each cycle, and there are f cycles per second, the switching power is P = N · α · C · V² · f. All this power turns into heat, which a heat sink and a fan have to carry away.\n\nNow we can answer the engineer. The program is the same, but at a higher frequency the same switchings happen more often, and the power grows in the same proportion as the frequency. Besides, at a higher frequency a processor usually needs a higher supply voltage, and the voltage enters the formula squared. That is why a laptop that has become one and a half times faster can draw twice as much power.',
      'practice'),
    quiz('power-calc', [Q_POWER.id, Q_FREQ.id], 'practice'),
    ...[text('simplify',
      'В модели переключаются только ёмкости, а ток течёт лишь в моменты фронтов. В настоящем кристалле часть тока течёт и тогда, когда ничего не переключается, а во время фронта на мгновение открыты оба ключа выхода, и через них проходит сквозной ток. Эти добавки разбирает модуль 4; формула N · α · C · V² · f описывает главную часть расхода.',
      'In the model only capacitances switch, and current flows only at the edges. In a real chip some current flows even when nothing switches, and during an edge both switches of an output are briefly open, letting a through current pass. Module 4 covers these additions; the formula N · α · C · V² · f describes the main part of the consumption.',
      'review', bi('Что упрощено в модели', 'What the model simplifies'))].map((s) => ({ ...s, detail: true })),
  ],
};

// ── 2.4 ──

const wiresAreSlow: Lesson = {
  id: 'arch.wires-are-slow',
  block: 'arch',
  title: bi('Почему провода внутри кристалла медленные', 'Why the wires inside a chip are slow'),
  summary: bi(
    'По кабелю сигнал идёт почти со скоростью света, а по тонкому проводу внутри кристалла он ползёт гораздо медленнее. Урок показывает, что провод в кристалле — это цепочка из сопротивлений и ёмкостей, и почему его задержка растёт как квадрат длины.',
    'Along a cable a signal travels at almost the speed of light, while along a thin wire inside a chip it crawls much more slowly. The lesson shows that a wire in a chip is a chain of resistances and capacitances, and why its delay grows as the square of its length.',
  ),
  introduces: ['arch.wire-delay'],
  uses: ['arch.resistance', 'arch.capacitance', 'arch.rc-delay', 'arch.drift-vs-signal'],
  tier: 'core',
  minutes: 20,
  sources: both(SRC.harrisWires, SRC.futureWires, SRC.cray, S.harrisRiscv),
  sections: [
    story(bi(
      'Инженеры Cray-1 укорачивали провода между платами, потому что сигнал пересекал плату за наносекунду, а такт длился всего 12,5 нс. Внутри современного кристалла провода гораздо короче, миллиметры вместо метров, но проблема не исчезла, а стала даже острее. Разберём почему.',
      'The Cray-1 engineers shortened the wires between boards because a signal took a nanosecond to cross a board, while a cycle lasted only 12.5 ns. Inside a modern chip the wires are much shorter, millimetres instead of metres, but the problem has not gone away; it has become even sharper. Let us see why.',
    ), 'story-cray'),
    text('hook',
      'Провод внутри кристалла тонкий: его ширина около восьмой доли микрометра, а толщина около пятой. Такой медный провод длиной 1 мм имеет сопротивление около 800 Ом, а его ёмкость относительно соседних проводов около 0,2 фФ на каждый микрометр, то есть 200 фФ на миллиметр. Сопротивление и ёмкость распределены по всей длине: каждый кусочек провода заряжается через сопротивление всех кусочков перед ним.\n\nВажно, что сопротивление и ёмкость растут вместе с длиной. Если провод стал вдвое длиннее, то вдвое выросли и R, и C, а их произведение, которое задаёт время зарядки, выросло вчетверо. Такую задержку называют **задержкой в проводнике**.\n\nМодель режет провод на двадцать кусочков и показывает, как заряд растекается по ним. Посмотрите, как волна напряжения расплывается к дальнему концу, и сравните задержку для проводов разной длины.',
      'A wire inside a chip is very thin: about an eighth of a micrometre wide and about a fifth thick. Such a copper wire 1 mm long has a resistance of about 800 Ω, and its capacitance to the neighbouring wires is about 0.2 fF per micrometre, that is, 200 fF per millimetre. The resistance and the capacitance are spread along the whole length: each piece of the wire charges through the resistance of all the pieces before it.\n\nWhat matters is that the resistance and the capacitance both grow with the length. If the wire becomes twice as long, both R and C double, and their product, which sets the charging time, grows four times. This delay is called the **wire delay**.\n\nThe model cuts the wire into twenty pieces and shows how the charge spreads along them. Watch how the voltage front spreads out towards the far end, and compare the delay for wires of different lengths.',
      'hook'),
    ex('wire', 'arch.m02.wire', {
      howto: bi('Модель проигрывается сама. Ручка «Длина провода» меняет длину, и модель считает провод заново. Нажмите на источник, провод или приёмник, чтобы прочитать карточку.', 'The model plays by itself. The “Length of the wire” knob changes the length, and the model computes the wire again. Tap the driver, the wire or the receiver to read its card.'),
      caption: bi('Квадратичный рост задержки объясняет вопрос ниже: что будет, если длинный провод разрезать и поставить посередине усилитель.', 'The quadratic growth of the delay explains the question below: what happens if a long wire is cut and an amplifier is placed in the middle.'),
    }),
    quiz('wire-check', [Q_WIRE_RC.id, Q_WIRE_SPLIT.id], 'practice'),
    text('repeaters',
      'Поэтому разработчики кристаллов режут длинные провода на участки и ставят между ними усилители: каждый участок короткий, и его задержка растёт уже не как квадрат, а почти пропорционально длине. С усилителями через каждый небольшой отрезок сигнал проходит миллиметр провода примерно за 40 пс. За такт процессора на частоте 3 ГГц, около 330 пс, сигнал успевает пройти лишь несколько миллиметров, а кристалл бывает шириной в два-три сантиметра. Поэтому в современных процессорах сигналу нужно несколько тактов, чтобы пересечь кристалл, и архитектуру приходится строить с учётом этого.',
      'That is why chip designers cut long wires into sections and place amplifiers between them: each section is short, and its delay grows no longer as the square but almost in proportion to the length. With an amplifier every short stretch, a signal covers a millimetre of wire in about 40 ps. In one cycle of a 3 GHz processor, about 330 ps, the signal covers only a few millimetres, while a chip can be two or three centimetres across. So in modern processors a signal needs several cycles to cross the chip, and the architecture has to be built with this in mind.',
      'exit'),
    ...[text('simplify',
      'В модели провод разрезан на двадцать одинаковых кусочков, а источник не имеет собственного сопротивления. В настоящем кристалле провода лежат в нескольких слоях разной толщины, ёмкость каждого зависит от соседей, а выход, который его заряжает, тоже имеет сопротивление и добавляет к задержке своё RC.',
      'In the model the wire is cut into twenty equal pieces, and the driver has no resistance of its own. In a real chip the wires lie in several layers of different thickness, each wire’s capacitance depends on its neighbours, and the output that charges it has a resistance too, adding its own RC to the delay.',
      'review', bi('Что упрощено в модели', 'What the model simplifies'))].map((s) => ({ ...s, detail: true })),
  ],
};

// ── 2.5 the lab ──

const lab: Lesson = {
  id: 'arch.m02.lab-circuits',
  block: 'arch',
  title: bi('Лабораторная: цепь на столе', 'Lab: a circuit on the bench'),
  summary: bi(
    'Две задачи на макетной плате: получить из 3,3 В напряжение 1,2 В для питания ядра и зарядить вход вентиля до порога за 2 нс. Проверка читает напряжения и время, которые посчитал решатель цепи, поэтому подходит любая схема, которая даёт нужный результат.',
    'Two tasks on a breadboard: get 1.2 V for a core supply from 3.3 V, and charge a gate input to its threshold in 2 ns. The check reads the voltages and times the circuit solver computed, so any circuit that gives the required result will do.',
  ),
  introduces: [],
  uses: ['arch.voltage', 'arch.current', 'arch.resistance', 'arch.kirchhoff', 'arch.capacitance', 'arch.rc-delay'],
  tier: 'core',
  minutes: 25,
  sources: both(SRC.harrisDelay, SRC.am625, S.harrisRiscv),
  sections: [
    text('divider-lead',
      'Процессору на плате «Северного приборного» нужно опорное напряжение 1,2 В, а на плате есть только 3,3 В. Самый простой способ получить меньшее напряжение — делитель из двух резисторов, включённых последовательно. Через оба идёт один и тот же ток, поэтому по закону Ома напряжение на нижнем резисторе равно 3,3 В · R₂ / (R₁ + R₂). Подберите резисторы так, чтобы на выходе было 1,2 В с точностью 5 %.',
      'The processor on the Northern Instruments board needs a reference voltage of 1.2 V, while the board has only 3.3 V. The simplest way to get a lower voltage is a divider of two resistors in series. The same current flows through both, so by Ohm’s law the voltage across the lower resistor is 3.3 V · R₂ / (R₁ + R₂). Choose the resistors so that the output is 1.2 V within 5 %.',
      'practice'),
    BOARD_HOWTO,
    board('divider', DIVIDER_BOARD),
    text('rc-lab-lead',
      'Вторая задача. Выход на 3,3 В через переключатель и резистор заряжает вход ёмкостью 1 пФ. Подберите резистор так, чтобы вход доходил до половины питания за 2 нс с точностью 10 %. Напомним: до половины питания кривая доходит за 0,69 · RC.',
      'The second task. A 3.3 V output charges a 1 pF input through a switch and a resistor. Choose the resistor so that the input reaches half the supply in 2 ns within 10 %. Remember: the curve reaches half the supply in 0.69 · RC.',
      'practice'),
    board('rc', LAB_RC_BOARD),
    text('lab-exit',
      'В обеих задачах проверка смотрела на числа, а не на то, какие детали вы поставили: делитель мог быть из двух резисторов или из трёх, а нужное сопротивление для зарядки можно было набрать последовательно из нескольких. Так же работают проверки всего курса: схема считается верной, если она делает то, что от неё требуется.',
      'In both tasks the check looked at numbers, not at which parts you placed: the divider could be made of two resistors or three, and the resistance for charging could be built up from several in series. All checks of the course work the same way: a circuit counts as correct if it does what is required of it.',
      'exit'),
  ],
};

// ── 2.6 the final ──

const final: Lesson = {
  id: 'arch.m02.final',
  block: 'arch',
  title: bi('Итоги модуля 2', 'Module 2 summary'),
  summary: bi(
    'Итоговый квиз модуля: ток в цепи, дрейф и скорость сигнала, мощность кристалла, единицы величин, время зарядки и задержка в проводах.',
    'The module’s final quiz: current in a circuit, drift and signal speed, the chip’s power, units of quantities, charging time and wire delay.',
  ),
  introduces: [],
  uses: ['arch.charge', 'arch.voltage', 'arch.current', 'arch.resistance', 'arch.kirchhoff', 'arch.capacitance', 'arch.rc-delay', 'arch.switching-energy', 'arch.power', 'arch.drift-vs-signal', 'arch.wire-delay'],
  tier: 'core',
  minutes: 15,
  sources: both(SRC.ohmMicro, SRC.harrisPower, SRC.harrisWires, S.harrisRiscv),
  sections: [
    text('recap',
      'За модуль мы прошли путь от электрона в проводе до мощности целого кристалла. Напряжение гонит ток через сопротивление по закону Ома, а в развилках ток не теряется. Электроны ползут медленно, а сигнал бежит быстро. Вход вентиля — это ёмкость, которую нужно зарядить, и время зарядки задаёт произведение RC. Каждый цикл узла стоит CV², и мощность кристалла растёт с частотой и с квадратом напряжения. Провод в кристалле сам по себе цепочка RC, и его задержка растёт как квадрат длины. Квиз ниже проверяет все эти вещи, и в каждом расчёте можно писать десятичную запятую или точку.',
      'In this module we went from an electron in a wire to the power of a whole chip. Voltage drives current through resistance by Ohm’s law, and no current is lost at junctions. Electrons creep slowly, while the signal runs fast. A gate input is a capacitance that has to be charged, and the charging time is set by the product RC. Each cycle of a node costs CV², and the chip’s power grows with the frequency and with the square of the voltage. A wire in a chip is itself an RC chain, and its delay grows as the square of its length. The quiz below checks all of this, and in every calculation you may type a decimal comma or point.',
      'review'),
    quiz('final', [F_SERIES.id, F_DRIFT.id, F_POWER.id, F_MATCH.id, F_RC.id, F_WIRE.id], 'exit', bi('Итоговый квиз', 'Final quiz')),
  ],
};

export const M02_LESSON_LIST: Lesson[] = [chargeVoltageCurrent, capacitorRc, switchingEnergy, wiresAreSlow, lab, final];
