// Quiz bank of module 2: calculations (a number with a tolerance, a comma or
// a point), predictions and the final quiz. Every calculation's reference is
// computed here from the same formula the lesson teaches, and the module
// test checks the ones that have a circuit against the semi solver.

import { bi } from '../../../core/i18n';
import type { MatchItem, QuizItem } from '../../../core/types';
import { calc, mcq, options } from './kit';

// ── Lesson 1: charge, voltage, current ──

export const Q_OHM = calc('arch.m02.q-ohm', bi(
  'К батарее на 9 В подключили резистор 3 кОм. Какой ток потечёт по цепи? Ответ дайте в миллиамперах.',
  'A 3 kΩ resistor is connected to a 9 V battery. What current flows in the circuit? Give the answer in milliamperes.',
), 9 / 3000 * 1000, {
  concepts: ['arch.current', 'arch.resistance'],
  hints: [bi('По закону Ома ток равен напряжению, делённому на сопротивление: I = U / R.', 'By Ohm’s law the current equals the voltage divided by the resistance: I = U / R.'), bi('3 кОм — это 3000 Ом. Ток в амперах умножьте на 1000, чтобы получить миллиамперы.', '3 kΩ is 3000 Ω. Multiply the current in amperes by 1000 to get milliamperes.')],
  mistakes: [
    { answer: 0.003, why: bi('Это ток в амперах, а ответ нужен в миллиамперах: 0,003 А — это 3 мА.', 'This is the current in amperes, and the answer is asked in milliamperes: 0.003 A is 3 mA.') },
    { answer: 27000, why: bi('Напряжение умножили на сопротивление, а по закону Ома его нужно разделить: I = U / R.', 'You multiplied the voltage by the resistance, while Ohm’s law divides: I = U / R.') },
  ],
  explain: bi('I = U / R = 9 В / 3000 Ом = 0,003 А, то есть 3 мА.', 'I = U / R = 9 V / 3000 Ω = 0.003 A, that is 3 mA.'),
});

export const Q_KCL = calc('arch.m02.q-kcl', bi(
  'К развилке по одному проводу приходит 7 мА. Из развилки выходят два провода, и по первому уходит 4,5 мА. Какой ток идёт по второму? Ответ дайте в миллиамперах.',
  'A current of 7 mA comes into a junction along one wire. Two wires leave the junction, and the first carries away 4.5 mA. What current flows in the second? Give the answer in milliamperes.',
), 2.5, {
  concepts: ['arch.kirchhoff'],
  hints: [bi('Заряд в развилке не копится и не исчезает: сколько пришло, столько и ушло.', 'Charge does not pile up or vanish at a junction: what comes in goes out.')],
  mistakes: [{ answer: 11.5, why: bi('Токи сложили, а второй провод уносит то, что осталось от входящего тока после первого: 7 − 4,5.', 'You added the currents, while the second wire carries what is left of the incoming current after the first: 7 − 4.5.') }],
  explain: bi('По первому закону Кирхгофа сумма входящих токов равна сумме выходящих: 7 = 4,5 + I, откуда I = 2,5 мА.', 'By Kirchhoff’s first law the sum of incoming currents equals the sum of outgoing ones: 7 = 4.5 + I, so I = 2.5 mA.'),
});

export const Q_DRIFT = mcq('arch.m02.q-drift', bi(
  'В комнате щёлкнули выключателем, и лампа под потолком в трёх метрах от него загорелась сразу. Электроны в медном проводе ползут со скоростью долей миллиметра в секунду. Почему лампа не ждёт несколько часов?',
  'Someone flips a switch, and the lamp on the ceiling three metres away lights up at once. The electrons in the copper wire creep along at a fraction of a millimetre per second. Why does the lamp not wait several hours?',
), options(
  [bi('Провод уже полон электронов, и изменение поля пробегает его за наносекунды, поэтому электроны во всём проводе, в том числе в лампе, начинают двигаться почти одновременно', 'The wire is already full of electrons, and the change of the field runs along it in nanoseconds, so the electrons in the whole wire, including those in the lamp, start moving almost at once'),
    bi('Свободные электроны есть во всём проводе, в том числе в нити лампы. Изменение поля пробегает три метра провода примерно за 15 нс, и все эти электроны начинают сноситься одновременно, поэтому лампе не нужно ждать электронов от выключателя.', 'There are free electrons in the whole wire, including the lamp’s filament. The change of the field runs along three metres of wire in about 15 ns, and all these electrons start drifting at once, so the lamp does not have to wait for electrons from the switch.')],
  [bi('При щелчке электроны разгоняются почти до скорости света и долетают до лампы за наносекунды', 'When the switch clicks, the electrons speed up almost to the speed of light and reach the lamp in nanoseconds'), bi('Электроны не разгоняются до скорости света: даже при токе в несколько ампер средняя скорость их сноса меньше миллиметра в секунду, это показывала модель.', 'Electrons do not speed up to the speed of light: even at a current of several amperes their average drift speed is below a millimetre per second, as the model showed.')],
  [bi('Лампа горит от напряжения, а ток для этого не нужен', 'The lamp runs on voltage, and no current is needed for that'), bi('Лампа светится, потому что через её нить идёт ток; без тока напряжение на ней не превращается ни в свет, ни в тепло.', 'The lamp glows because a current passes through its filament; without a current the voltage across it turns into neither light nor heat.')],
), { concepts: ['arch.drift-vs-signal'], key: true, slot: 0 });

// ── Lesson 2: the capacitor and time ──

export const Q_RC = calc('arch.m02.q-rc', bi(
  'Выход вентиля заряжает вход следующего через сопротивление 5 кОм, ёмкость входа 0,2 пФ. Через сколько наносекунд напряжение на входе дойдёт до половины питания?',
  'A gate output charges the next input through a resistance of 5 kΩ, and the input capacitance is 0.2 pF. After how many nanoseconds does the input voltage reach half the supply?',
), Math.LN2 * 5000 * 0.2e-12 * 1e9, {
  rel: 0.03,
  concepts: ['arch.rc-delay'],
  hints: [bi('Сначала найдите постоянную времени: RC = 5000 Ом · 0,2 · 10⁻¹² Ф.', 'First find the time constant: RC = 5000 Ω · 0.2 · 10⁻¹² F.'), bi('До половины питания кривая доходит за 0,69 · RC.', 'The curve reaches half the supply in 0.69 · RC.')],
  mistakes: [{ answer: 1, why: bi('Это постоянная времени RC, за неё кривая проходит 63 % пути. До половины питания она доходит раньше, за 0,69 · RC.', 'This is the time constant RC, in which the curve covers 63 % of the way. It reaches half the supply earlier, in 0.69 · RC.') }],
  explain: bi('RC = 5000 · 0,2 · 10⁻¹² = 10⁻⁹ с = 1 нс; до половины питания 0,69 · 1 нс ≈ 0,69 нс.', 'RC = 5000 · 0.2 · 10⁻¹² = 10⁻⁹ s = 1 ns; to half the supply 0.69 · 1 ns ≈ 0.69 ns.'),
});

export const Q_RC_SWAP = mcq('arch.m02.q-rc-swap', bi(
  'Ёмкость входа увеличили вдвое, а сопротивление пути уменьшили вдвое. Когда напряжение на входе дойдёт до порога по сравнению с прежней схемой?',
  'The input capacitance is doubled, and the resistance of the path is halved. Compared with the old circuit, when does the input voltage reach the threshold?',
), options(
  [bi('В то же время, что и раньше', 'At the same time as before'), bi('Время до порога пропорционально произведению RC, а произведение не изменилось: 2C · R/2 = RC.', 'The time to the threshold is proportional to the product RC, and the product has not changed: 2C · R/2 = RC.')],
  [bi('Вдвое позже', 'Twice as late'), bi('Так было бы, если бы изменилась только ёмкость. Меньшее сопротивление даёт вдвое больший ток зарядки, и это возмещает вдвое большую ёмкость.', 'That would be so if only the capacitance changed. The smaller resistance gives twice the charging current, which makes up for the doubled capacitance.')],
  [bi('Вчетверо позже', 'Four times as late'), bi('Вчетверо позже было бы, если бы вдвое выросли и R, и C. Здесь одно выросло, а другое уменьшилось.', 'Four times as late would be if both R and C doubled. Here one grew and the other shrank.')],
), { concepts: ['arch.rc-delay'], slot: 1 });

// ── Lesson 3: the cost of one switching ──

export const Q_ENERGY = calc('arch.m02.q-energy', bi(
  'Ёмкость узла вместе с проводами 2 фФ, питание 1 В. Сколько энергии питание отдаёт за один цикл, когда узел переключается на 1 и обратно? Ответ дайте в фемтоджоулях.',
  'The capacitance of a node with its wires is 2 fF, and the supply is 1 V. How much energy does the supply give per cycle, as the node switches to 1 and back? Give the answer in femtojoules.',
), 2, {
  concepts: ['arch.switching-energy'],
  hints: [bi('За цикл питание отдаёт CV². Фемтофарад на квадрат вольта — это фемтоджоуль.', 'Per cycle the supply gives CV². A femtofarad times a volt squared is a femtojoule.')],
  mistakes: [{ answer: 1, why: bi('Это энергия, которая остаётся в ёмкости, ½CV². Питание отдаёт вдвое больше: вторая половина сразу становится теплом в сопротивлении пути.', 'This is the energy that stays in the capacitance, ½CV². The supply gives twice as much: the other half turns into heat in the resistance of the path at once.') }],
  explain: bi('E = CV² = 2 фФ · (1 В)² = 2 фДж.', 'E = CV² = 2 fF · (1 V)² = 2 fJ.'),
});

/** The power of the chip in lesson 3, W. */
export const POWER_L3 = 2e9 * 0.05 * 0.5e-15 * 0.9 * 0.9 * 3e9;

export const Q_POWER = calc('arch.m02.q-power', bi(
  'В кристалле 2 миллиарда узлов, и в каждом цикле переключаются 5 % из них. Ёмкость узла 0,5 фФ, питание 0,9 В, частота 3 ГГц. Какую мощность потребляет кристалл на переключения? Ответ дайте в ваттах.',
  'A chip has 2 billion nodes, and 5 % of them switch in each cycle. The node capacitance is 0.5 fF, the supply 0.9 V and the frequency 3 GHz. What power does the chip draw for the switching? Give the answer in watts.',
), POWER_L3, {
  concepts: ['arch.power', 'arch.switching-energy'],
  hints: [bi('Мощность — энергия за секунду: P = N · α · C · V² · f.', 'Power is energy per second: P = N · α · C · V² · f.'), bi('Подставьте числа в единицах СИ: N = 2 · 10⁹, α = 0,05, C = 0,5 · 10⁻¹⁵ Ф, V = 0,9 В, f = 3 · 10⁹ Гц.', 'Put the numbers in SI units: N = 2 · 10⁹, α = 0.05, C = 0.5 · 10⁻¹⁵ F, V = 0.9 V, f = 3 · 10⁹ Hz.')],
  mistakes: [
    { answer: 2e9 * 0.5e-15 * 0.81 * 3e9, why: bi('Вы забыли долю узлов, которые переключаются: в каждом цикле переключаются только 5 % из них.', 'You left out the share of nodes that switch: only 5 % of them switch in each cycle.') },
    { answer: 2e9 * 0.05 * 0.5e-15 * 0.9 * 3e9, why: bi('Напряжение нужно возвести в квадрат: оно входит в энергию дважды, через заряд CV и через энергию каждого кулона.', 'The voltage has to be squared: it enters the energy twice, through the charge CV and through the energy of each coulomb.') },
  ],
  explain: bi('P = 2 · 10⁹ · 0,05 · 0,5 · 10⁻¹⁵ · 0,81 · 3 · 10⁹ ≈ 121,5 Вт.', 'P = 2 · 10⁹ · 0.05 · 0.5 · 10⁻¹⁵ · 0.81 · 3 · 10⁹ ≈ 121.5 W.'),
  key: true,
});

export const Q_FREQ = mcq('arch.m02.q-freq', bi(
  'Инженер завода поднял частоту процессора с 2 до 3 ГГц, программа и напряжение питания остались прежними. Во сколько раз выросла мощность, которую кристалл тратит на переключения?',
  'The plant engineer raised the processor frequency from 2 to 3 GHz, while the program and the supply voltage stayed the same. By what factor did the power the chip spends on switching grow?',
), options(
  [bi('В полтора раза', 'By a factor of 1.5'), bi('Каждый цикл стоит той же энергии, а циклов в секунду стало в полтора раза больше, поэтому и мощность выросла в полтора раза.', 'Each cycle costs the same energy, and there are one and a half times more cycles per second, so the power grew one and a half times too.')],
  [bi('Не выросла: программа та же', 'It did not grow: the program is the same'), bi('Программа та же, но она выполняется быстрее: те же переключения происходят чаще, и за секунду их больше.', 'The program is the same, but it runs faster: the same switchings happen more often, and there are more of them per second.')],
  [bi('В 2,25 раза, как квадрат отношения частот', 'By 2.25, the square of the frequency ratio'), bi('В квадрате в формулу входит напряжение, а частота входит в первой степени.', 'It is the voltage that enters the formula squared; the frequency enters to the first power.')],
), { concepts: ['arch.power'], slot: 2 });

// ── Lesson 4: wires ──

export const Q_WIRE_RC = calc('arch.m02.q-wire-rc', bi(
  'Провод в кристалле длиной 1 мм имеет сопротивление 800 Ом и ёмкость 200 фФ. Чему равно произведение RC этого провода? Ответ дайте в пикосекундах.',
  'A 1 mm wire in a chip has a resistance of 800 Ω and a capacitance of 200 fF. What is the RC product of this wire? Give the answer in picoseconds.',
), 800 * 200e-15 * 1e12, {
  concepts: ['arch.wire-delay'],
  hints: [bi('200 фФ — это 200 · 10⁻¹⁵ Ф. Ом на фарад дают секунды, а секунду умножьте на 10¹², чтобы получить пикосекунды.', '200 fF is 200 · 10⁻¹⁵ F. Ohms times farads give seconds; multiply by 10¹² to get picoseconds.')],
  explain: bi('RC = 800 · 200 · 10⁻¹⁵ = 1,6 · 10⁻¹⁰ с = 160 пс.', 'RC = 800 · 200 · 10⁻¹⁵ = 1.6 · 10⁻¹⁰ s = 160 ps.'),
});

export const Q_WIRE_SPLIT = mcq('arch.m02.q-wire-split', bi(
  'Провод длиной 2 мм разрезали пополам и поставили посередине усилитель, который заново заряжает вторую половину. Собственную задержку усилителя не учитывайте. Какой станет задержка провода?',
  'A 2 mm wire is cut in half, and an amplifier placed in the middle charges the second half anew. Ignore the amplifier’s own delay. What does the delay of the wire become?',
), options(
  [bi('Вдвое меньше прежней', 'Half of what it was'), bi('Каждая половина вдвое короче, поэтому её задержка вчетверо меньше. Половин две, и вместе они дают половину прежней задержки.', 'Each half is half as long, so its delay is four times smaller. There are two halves, and together they give half the old delay.')],
  [bi('Такой же, ведь длина не изменилась', 'The same, since the length has not changed'), bi('Длина та же, но задержка растёт как квадрат длины участка, а участки стали вдвое короче.', 'The length is the same, but the delay grows as the square of a section’s length, and the sections are now half as long.')],
  [bi('Вчетверо меньше', 'A quarter of what it was'), bi('Вчетверо меньше задержка одной половины, а сигналу нужно пройти обе.', 'A quarter is the delay of one half, and the signal has to pass both.')],
), { concepts: ['arch.wire-delay'], slot: 0 });

// ── The final quiz ──

export const F_SERIES = calc('arch.m02.f-series', bi(
  'К батарее на 10 В последовательно подключили резисторы 2 кОм и 3 кОм. Какой ток покажет амперметр в этой цепи? Ответ дайте в миллиамперах.',
  'Resistors of 2 kΩ and 3 kΩ are connected in series to a 10 V battery. What current does an ammeter in this circuit show? Give the answer in milliamperes.',
), 10 / 5000 * 1000, {
  concepts: ['arch.current', 'arch.resistance', 'arch.kirchhoff'],
  hints: [bi('Через последовательные резисторы идёт один и тот же ток, а их сопротивления складываются.', 'The same current flows through resistors in series, and their resistances add up.')],
  mistakes: [{ answer: 5, why: bi('Вы взяли только резистор 2 кОм. Ток проходит оба резистора, поэтому сопротивление цепи 5 кОм.', 'You took only the 2 kΩ resistor. The current passes both resistors, so the circuit’s resistance is 5 kΩ.') }],
  explain: bi('R = 2 + 3 = 5 кОм, I = 10 В / 5000 Ом = 2 мА.', 'R = 2 + 3 = 5 kΩ, I = 10 V / 5000 Ω = 2 mA.'),
  key: true,
});

export const F_DRIFT = mcq('arch.m02.f-drift', bi(
  'По медному проводу идёт ток 3 А. Какое утверждение о движении электронов в нём верно?',
  'A current of 3 A flows in a copper wire. Which statement about the motion of the electrons in it is true?',
), options(
  [bi('Каждый электрон сносится вдоль провода со скоростью долей миллиметра в секунду, а ток велик, потому что электронов огромное количество', 'Each electron drifts along the wire at a fraction of a millimetre per second, and the current is large because there are very many electrons'), bi('В проводе сечением около квадратного миллиметра при токе 3 А скорость дрейфа около 0,2 мм/с: в каждом кубическом метре меди около 8,5 · 10²⁸ свободных электронов.', 'In a wire of about a square millimetre at 3 A the drift speed is about 0.2 mm/s: every cubic metre of copper holds about 8.5 · 10²⁸ free electrons.')],
  [bi('Электроны несутся по проводу почти со скоростью света', 'The electrons rush along the wire at almost the speed of light'), bi('С долей скорости света бежит изменение поля, а сами электроны ползут.', 'It is the change of the field that runs at a fraction of the speed of light; the electrons themselves creep.')],
  [bi('Электроны стоят на месте, движутся только ионы металла', 'The electrons stand still, and only the ions of the metal move'), bi('Наоборот: ионы металла стоят на местах и только дрожат, а ток в металле создают свободные электроны.', 'The opposite: the ions of the metal stay in place and only tremble, and the current in a metal is made by free electrons.')],
), { concepts: ['arch.drift-vs-signal'], slot: 1 });

/** The power in the final quiz, W. */
export const POWER_FINAL = 1e9 * 0.1 * 0.4e-15 * 0.8 * 0.8 * 2e9;

export const F_POWER = calc('arch.m02.f-power', bi(
  'В кристалле миллиард узлов, и в каждом цикле переключается десятая часть из них. Ёмкость узла 0,4 фФ, питание 0,8 В, частота 2 ГГц. Какую мощность кристалл тратит на переключения? Ответ дайте в ваттах.',
  'A chip has a billion nodes, and a tenth of them switch in each cycle. The node capacitance is 0.4 fF, the supply 0.8 V and the frequency 2 GHz. What power does the chip spend on switching? Give the answer in watts.',
), POWER_FINAL, {
  concepts: ['arch.power', 'arch.switching-energy'],
  hints: [bi('P = N · α · C · V² · f.', 'P = N · α · C · V² · f.')],
  mistakes: [{ answer: 1e9 * 0.1 * 0.4e-15 * 0.8 * 2e9, why: bi('Напряжение нужно возвести в квадрат: 0,8² = 0,64.', 'The voltage has to be squared: 0.8² = 0.64.') }],
  explain: bi('P = 10⁹ · 0,1 · 0,4 · 10⁻¹⁵ · 0,64 · 2 · 10⁹ = 51,2 Вт.', 'P = 10⁹ · 0.1 · 0.4 · 10⁻¹⁵ · 0.64 · 2 · 10⁹ = 51.2 W.'),
  key: true,
});

export const F_MATCH: MatchItem = {
  id: 'arch.m02.f-match',
  kind: 'match',
  prompt: bi('Сопоставьте величину с её единицей и с тем, что она значит для кристалла.', 'Match each quantity with its unit and with what it means for a chip.'),
  concepts: ['arch.voltage', 'arch.capacitance', 'arch.switching-energy', 'arch.power', 'arch.rc-delay'],
  pairs: [
    { id: 'v', left: bi('Напряжение, вольт', 'Voltage, volt'), right: bi('Сколько энергии несёт каждый кулон заряда, который проходит от питания к земле', 'How much energy each coulomb of charge carries on its way from the supply to ground') },
    { id: 'c', left: bi('Ёмкость, фарад', 'Capacitance, farad'), right: bi('Сколько заряда нужно принести на узел, чтобы поднять его напряжение на один вольт', 'How much charge has to be brought to a node to raise its voltage by one volt') },
    { id: 'e', left: bi('Энергия переключения, джоуль', 'Switching energy, joule'), right: bi('Сколько стоит один цикл одного узла: CV²', 'What one cycle of one node costs: CV²') },
    { id: 'p', left: bi('Мощность, ватт', 'Power, watt'), right: bi('Сколько тепла кристалл отдаёт каждую секунду и должен отвести радиатор', 'How much heat the chip gives off every second, which the heat sink has to carry away') },
    { id: 't', left: bi('Постоянная времени RC, секунда', 'Time constant RC, second'), right: bi('Как долго вход следующего вентиля заряжается до порога', 'How long the next gate’s input takes to charge to the threshold') },
  ],
};

export const F_RC = mcq('arch.m02.f-rc', bi(
  'Вход вентиля доходит до порога за 0,4 нс. Разработчик подключил к тому же выходу ещё два таких же входа, и общая ёмкость выросла втрое. Сопротивление пути то же. Когда теперь входы дойдут до порога?',
  'A gate input reaches the threshold in 0.4 ns. The designer connects two more identical inputs to the same output, and the total capacitance triples. The resistance of the path is the same. When do the inputs reach the threshold now?',
), options(
  [bi('Через 1,2 нс', 'After 1.2 ns'), bi('Время до порога пропорционально RC; C выросла втрое, значит, и время выросло втрое: 0,4 · 3 = 1,2 нс.', 'The time to the threshold is proportional to RC; C tripled, so the time tripled too: 0.4 · 3 = 1.2 ns.')],
  [bi('Через 0,4 нс: каждый вход такой же, как раньше', 'After 0.4 ns: each input is the same as before'), bi('Каждый вход такой же, но их заряжает один выход через одно сопротивление, и ему нужно принести втрое больше заряда.', 'Each input is the same, but one output charges all of them through one resistance, and it has to bring three times as much charge.')],
  [bi('Через 3,6 нс', 'After 3.6 ns'), bi('Девятикратный рост был бы, если бы втрое выросли и R, и C. Здесь выросла только ёмкость.', 'A ninefold growth would happen if both R and C tripled. Here only the capacitance grew.')],
), { concepts: ['arch.rc-delay', 'arch.capacitance'], key: true, slot: 2 });

export const F_WIRE = mcq('arch.m02.f-wire', bi(
  'Провод в кристалле удлинили втрое, его ширина и толщина не изменились. Во сколько раз вырастет задержка сигнала в нём?',
  'A wire in a chip is made three times longer, with the same width and thickness. By what factor does the signal delay in it grow?',
), options(
  [bi('Примерно в девять раз', 'About nine times'), bi('Сопротивление и ёмкость провода растут втрое каждое, а задержка пропорциональна их произведению: 3 · 3 = 9.', 'The resistance and the capacitance of the wire each triple, and the delay is proportional to their product: 3 · 3 = 9.')],
  [bi('Втрое, как длина', 'Three times, like the length'), bi('Втрое выросло бы время пролёта, если бы сигнал бежал с постоянной скоростью. В проводе кристалла задержку задаёт зарядка его ёмкости через его же сопротивление.', 'The travel time would triple if the signal ran at a constant speed. In a chip wire the delay is set by charging its capacitance through its own resistance.')],
  [bi('Не вырастет: сигнал идёт почти со скоростью света', 'It does not grow: the signal travels at almost the speed of light'), bi('Почти со скоростью света сигнал идёт по толстому кабелю. Тонкий провод в кристалле сначала нужно зарядить, и это занимает гораздо больше времени.', 'A signal travels at almost the speed of light along a thick cable. A thin wire in a chip has to be charged first, and that takes much longer.')],
), { concepts: ['arch.wire-delay'], slot: 0 });

export const M02_LESSON_QUIZ: QuizItem[] = [Q_OHM, Q_KCL, Q_DRIFT, Q_RC, Q_RC_SWAP, Q_ENERGY, Q_POWER, Q_FREQ, Q_WIRE_RC, Q_WIRE_SPLIT];
export const M02_FINAL_QUIZ: QuizItem[] = [F_SERIES, F_DRIFT, F_POWER, F_MATCH, F_RC, F_WIRE];
