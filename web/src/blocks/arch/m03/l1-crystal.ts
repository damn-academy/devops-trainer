// Lesson 3.1 «Кристалл кремния» (arch.silicon-crystal): why silicon is
// neither a conductor nor an insulator, the machine of the module (the
// point-contact transistor of 1947), the lattice and its bonds, the model
// «Кристалл» with heating and a field, the hole as a missing electron,
// recombination and drift, and the same crystal drawn as energy bands.

import { bi } from '../../../core/i18n';
import type { LabelItem, Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../../csintro/shared';
import { story } from '../shared';
import { R } from './refs';

export const BANDS_LABEL: LabelItem = {
  id: 'arch.m03.q1-bands',
  kind: 'label',
  prompt: bi('Подпишите рисунок кристалла по энергии: перетащите подписи на пустые места.', 'Label the drawing of the crystal by energy: drag the labels onto the empty places.'),
  diagram: {
    width: 360,
    height: 240,
    slots: [
      { id: 'cb', x: 20, y: 16, w: 200, h: 40, answer: 'cb', family: 'node' },
      { id: 'gap', x: 20, y: 98, w: 200, h: 40, answer: 'gap', family: 'neutral' },
      { id: 'vb', x: 20, y: 180, w: 200, h: 40, answer: 'vb', family: 'obj' },
      { id: 'e', x: 250, y: 16, w: 96, h: 40, answer: 'e', family: 'node' },
      { id: 'h', x: 250, y: 180, w: 96, h: 40, answer: 'h', family: 'obj' },
    ],
    edges: [{ from: 'cb', to: 'e' }, { from: 'vb', to: 'h' }],
  },
  labels: [
    { id: 'cb', text: bi('зона проводимости', 'conduction band'), why: bi('Верхний этаж энергии: электрон на нём свободен и переносит ток.', 'The upper floor of energy: an electron on it is free and carries current.') },
    { id: 'gap', text: bi('запрещённая зона, 1,12 эВ', 'band gap, 1.12 eV'), why: bi('Между этажами у электрона в чистом кремнии нет разрешённых состояний.', 'Between the floors an electron in pure silicon has no allowed states.') },
    { id: 'vb', text: bi('валентная зона', 'valence band'), why: bi('Нижний этаж, на котором сидят электроны связей.', 'The lower floor, where the bond electrons sit.') },
    { id: 'e', text: bi('свободный электрон', 'free electron'), why: bi('Электрон, которого тепло подняло на верхний этаж.', 'An electron that heat has lifted to the upper floor.') },
    { id: 'h', text: bi('дырка', 'hole'), why: bi('Пустое место, оставшееся внизу после ухода электрона.', 'The empty place left below after the electron went up.') },
  ],
  concepts: ['arch.energy-band', 'arch.electron-hole'],
};

export const L1_QUIZ: QuizItem[] = [
  mcq('arch.m03.q1-hole', bi('Чем дырка в кремнии отличается от позитрона, положительной частицы из физики частиц?', 'How does a hole in silicon differ from a positron, the positive particle of particle physics?'),
    options(
      [bi('Дырка — пустое место в связи, а не частица', 'A hole is an empty place in a bond, not a particle'), bi('Да: движутся электроны соседних связей, а пустое место смещается им навстречу. Поэтому дырка существует только внутри кристалла с заполненными связями и исчезает, как только в неё перескакивает свободный электрон.', 'Yes: the electrons of neighbouring bonds move, and the empty place shifts the other way. That is why a hole exists only inside a crystal with filled bonds and disappears as soon as a free electron jumps into it.')],
      [bi('Ничем: дырка и есть позитрон, который кристалл удерживает у себя внутри', 'In nothing: a hole is a positron that the crystal holds somewhere inside itself'), bi('Позитрон — отдельная частица, которая может лететь и в пустоте. Дырка без кристалла не существует: это отсутствие электрона в связи.', 'A positron is a separate particle that can fly even in a vacuum. A hole does not exist without a crystal: it is the absence of an electron in a bond.')],
      [bi('Дырка — ион кремния, потерявший электрон, и поэтому она стоит на месте', 'A hole is a silicon ion that has lost an electron, so it always stays in place'), bi('Если бы дырка стояла на месте, она не проводила бы ток. В модели видно, что розовое кольцо движется: электрон соседней связи перескакивает в пустое место, и оно оказывается у соседа.', 'If a hole stayed in place, it would not carry current. The model shows the pink ring moving: an electron of a neighbouring bond jumps into the empty place, and the place moves to the neighbour.')],
    ), { concepts: ['arch.electron-hole'] }),
  mcq('arch.m03.q1-cold', bi('Вы охладили кристалл до 200 K, и на рисунке не осталось ни одного свободного носителя. Что покажет амперметр, если теперь включить поле?', 'You cooled the crystal to 200 K, and not a single free carrier is left on the drawing. What will the ammeter show if you now turn the field on?'),
    options(
      [bi('Почти ноль: свободных носителей почти не осталось', 'Almost zero: hardly any free carriers are left'), bi('Да. Ток могут нести только свободные электроны и дырки, а электроны связей держатся на месте, и поле их не сдвигает. Собственная концентрация при 200 K около 5·10⁴ см⁻³, почти в двести тысяч раз меньше, чем при комнатной температуре.', 'Yes. Only free electrons and holes can carry current, while the bond electrons are held in place and the field does not move them. The intrinsic concentration at 200 K is about 5 × 10⁴ cm⁻³, almost two hundred thousand times less than at room temperature.')],
      [bi('Такой же ток, как при 300 K: электронов в кристалле столько же', 'The same current as at 300 K: the crystal has as many electrons'), bi('Всех электронов в кристалле столько же, но почти все они заняты в связях. Ток несут только свободные электроны и дырки, а их число падает с температурой в тысячи раз.', 'The total number of electrons is indeed the same, but nearly all of them are busy in bonds. Current is carried only by free electrons and holes, and their number falls thousands of times with temperature.')],
      [bi('Больший ток: в холоде атомы не дрожат и не мешают электронам', 'A larger current: in the cold the atoms do not tremble and do not get in the electrons’ way'), bi('Подвижность в холоде и правда растёт, но двигаться почти некому: число свободных носителей падает гораздо быстрее, чем растёт подвижность.', 'Mobility does grow in the cold, but there is almost nobody to move: the number of free carriers falls much faster than mobility grows.')],
    ), { concepts: ['arch.electron-hole', 'arch.drift'] }),
  mcq('arch.m03.q1-drift', bi('В поле 1000 В/см электроны в кремнии дрейфуют со скоростью около 1,4·10⁶ см/с. С какой скоростью в том же поле дрейфуют дырки?', 'In a field of 1000 V/cm electrons in silicon drift at about 1.4 × 10⁶ cm/s. How fast do holes drift in the same field?'),
    options(
      [bi('Около 4,5·10⁵ см/с, примерно втрое медленнее и в другую сторону', 'About 4.5 × 10⁵ cm/s, about three times slower and the other way'), bi('Скорость дрейфа равна подвижности, умноженной на поле: 450 см²/(В·с) · 1000 В/см = 4,5·10⁵ см/с. Дырка движется, когда электрон соседней связи перескакивает в неё, а это медленнее, чем полёт свободного электрона.', 'The drift speed is the mobility times the field: 450 cm²/(V·s) · 1000 V/cm = 4.5 × 10⁵ cm/s. A hole moves when an electron of a neighbouring bond jumps into it, which is slower than the flight of a free electron.')],
      [bi('Так же, 1,4·10⁶ см/с, потому что заряд дырки по величине равен заряду электрона', 'The same, 1.4 × 10⁶ cm/s, because the charge of a hole equals that of an electron in size'), bi('Сила на заряд в поле одинакова, но скорость зависит ещё от подвижности, а у дырки она втрое меньше: 450 см²/(В·с) у дырки и 1400 у электрона.', 'The force on the charge is the same, but the speed also depends on the mobility, and a hole’s is three times lower: 450 cm²/(V·s) compared with 1400.')],
      [bi('Дырки не дрейфуют: поле действует только на электроны', 'Holes do not drift: the field acts only on electrons'), bi('В модели видно, что розовые кольца в поле уходят к минусу. Поле сдвигает электроны связей к плюсу, и пустое место смещается к минусу.', 'The model shows the pink rings moving towards the minus in the field. The field shifts the bond electrons towards the plus, and the empty place moves towards the minus.')],
    ), { concepts: ['arch.drift', 'arch.electron-hole'] }),
];

export const L1: Lesson = {
  id: 'arch.silicon-crystal',
  block: 'arch',
  title: bi('Кристалл кремния: связи, электроны и дырки', 'The silicon crystal: bonds, electrons and holes'),
  summary: bi(
    'Медь проводит ток всегда, стекло не проводит никогда, а кремний проводит то лучше, то хуже, и этим можно управлять. Урок показывает кристаллическую решётку кремния на живой модели: тепло рвёт ковалентные связи, рождает пары из свободного электрона и дырки, электроны и дырки встречаются и исчезают, а электрическое поле сносит их в разные стороны. В конце тот же кристалл нарисован по энергии, как этажи энергетических зон.',
    'Copper always conducts, glass never does, while silicon conducts sometimes better, sometimes worse, and this can be controlled. The lesson shows the crystal lattice of silicon on a living model: heat breaks covalent bonds and gives birth to pairs of a free electron and a hole, electrons and holes meet and vanish, and an electric field carries them in opposite directions. At the end the same crystal is drawn by energy, as the floors of energy bands.'),
  introduces: ['arch.crystal-lattice', 'arch.covalent-bond', 'arch.electron-hole', 'arch.recombination', 'arch.drift', 'arch.energy-band'],
  uses: ['arch.current', 'arch.voltage', 'arch.charge'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.ioffeBasic, R.ioffeBand, R.ioffeElectric, R.chmTransistor], en: [R.ioffeBasic, R.ioffeBand, R.ioffeElectric, R.chmTransistor] },
  sections: [
    text('hook',
      'В прошлом модуле ток шёл по проводу из меди, а изолятор его не пропускал. Медь проводит всегда, потому что в ней множество свободных электронов. В стекле свободных электронов почти нет, и оно не проводит никогда. Кремний стоит между ними: при комнатной температуре он проводит плохо, но стоит его нагреть или добавить в него немного другого вещества, и проводимость меняется в тысячи и миллионы раз. Такая управляемая проводимость и позволила сделать выключатель без движущихся частей, из которого потом построены все процессоры.',
      'In the previous module current flowed through a copper wire, and an insulator would not let it through. Copper always conducts, because it is full of free electrons. Glass has almost no free electrons and never conducts. Silicon stands between them: at room temperature it conducts poorly, but heat it or add a little of another substance, and its conductivity changes thousands and millions of times. This controllable conductivity is what made a switch without moving parts possible, and every processor has been built from such switches since.',
      'hook'),
    story(bi(
      '![Реплика первого точечного транзистора в стеклянном колпаке на подставке Lucent Technologies](media/arch/first-transistor-replica.jpg "Реплика первого точечного транзистора, изготовленная Lucent Technologies в 1997 году. Фото: Executive Office of the President of the United States, общественное достояние.")\n\nВ декабре 1947 года Джон Бардин и Уолтер Браттейн из Bell Labs прижали два близко поставленных золотых контакта к пластинке германия высокой чистоты. Напряжение на одном контакте управляло током через другой и усиливало входной сигнал до ста раз. Так появился первый транзистор, точечный. Германий, как и кремний, — полупроводник, и весь этот модуль о том, что происходит внутри такой пластинки: откуда в ней берутся носители тока и почему на границе двух её частей ток идёт только в одну сторону.',
      '![A replica of the first point-contact transistor under a glass dome on a Lucent Technologies stand](media/arch/first-transistor-replica.jpg "A replica of the first point-contact transistor made by Lucent Technologies in 1997. Photo: Executive Office of the President of the United States, public domain.")\n\nIn December 1947 John Bardeen and Walter Brattain of Bell Labs pressed two closely spaced gold contacts against a slab of high-purity germanium. The voltage on one contact controlled the current through the other and amplified the input signal up to a hundred times. This was the first transistor, a point-contact one. Germanium, like silicon, is a semiconductor, and this whole module is about what happens inside such a slab: where its current carriers come from and why at the border of its two parts current flows only one way.')),
    text('lattice',
      'Атомы кремния в кристалле стоят не как попало, а в строгом повторяющемся порядке, который называют **кристаллической решёткой**. У атома кремния четыре внешних электрона, и каждый атом держится за четырёх соседей. Каждую такую связь образует пара общих электронов, по одному от каждого из двух атомов; это **ковалентная связь**. Пока все связи целы, все внешние электроны заняты в них, и свободных носителей тока нет. В кубическом сантиметре кремния 5·10²² атомов.',
      'The atoms of silicon in a crystal are not placed at random: they stand in a strict repeating order called the **crystal lattice**. A silicon atom has four outer electrons, and each atom holds on to four neighbours. Each such bond is made of a shared pair of electrons, one from each of the two atoms; this is a **covalent bond**. While all the bonds are whole, all the outer electrons are busy in them, and there are no free current carriers. A cubic centimetre of silicon holds 5 × 10²² atoms.',
      'explain'),
    text('crystal-intro',
      'Модель ниже показывает кусочек такой решётки при комнатной температуре. Атомы дрожат от тепла, и иногда толчок оказывается таким сильным, что электрон вылетает из связи. Посмотрите, что остаётся на его месте, а затем нагрейте кристалл и включите поле между пластинами.',
      'The model below shows a piece of such a lattice at room temperature. The atoms tremble with heat, and now and then a kick is so strong that an electron flies out of its bond. See what is left in its place, then heat the crystal and turn on the field between the plates.',
      'look'),
    {
      id: 'crystal', kind: 'explainer', step: 'look', explainer: 'arch.m03.crystal',
      howto: bi('Модель уже идёт: подпись над решёткой говорит, что случилось за последний шаг. Передвиньте ручку «Температура кристалла» и сравните счётчик под решёткой и точку на графике справа. Затем передвиньте ручку «Поле между пластинами» и посмотрите, куда поплывут синие точки и розовые кольца. Щелчок по любому элементу открывает его карточку.', 'The model is already running: the caption above the lattice says what happened in the last step. Move the knob Temperature of the crystal and compare the counter under the lattice with the dot on the plot on the right. Then move the knob Field between the plates and see where the blue dots and pink rings go. A click on any element opens its card.'),
      caption: bi('При нагреве на треть свободных электронов становится в сотни раз больше, и кремний проводит ток в сотни раз лучше. Поэтому горячий кристалл процессора ведёт себя иначе, чем холодный: детали из кремния приходится рассчитывать на всю рабочую температуру, а не только на комнатную.', 'Heating by a third gives hundreds of times more free electrons, and silicon conducts hundreds of times better. That is why the hot crystal of a processor behaves differently from a cold one: parts made of silicon have to be designed for the whole working temperature range, not only for room temperature.'),
    },
    text('hole',
      'Когда электрон вылетает из связи, в ней остаётся пустое место. Электрон соседней связи может перескочить туда, и тогда пустое место оказывается уже у соседа. Так это место путешествует по кристаллу, словно положительный заряд, и его называют **дыркой**. Дырка — не частица, а отсутствие электрона в заполненной связи. Когда свободный электрон встречает дырку, он заполняет её, связь снова цела, и пара носителей исчезает. Эта встреча называется **рекомбинацией**.',
      'When an electron flies out of a bond, an empty place is left in it. An electron of a neighbouring bond can jump there, and then the empty place is at the neighbour. So the place travels through the crystal like a positive charge, and it is called a **hole**. A hole is not a particle but the absence of an electron in a filled bond. When a free electron meets a hole, it fills it, the bond is whole again, and the pair of carriers disappears. This meeting is called **recombination**.',
      'explain'),
    text('drift',
      'Рождение пар и рекомбинация всё время уравновешивают друг друга, поэтому при каждой температуре число носителей держится около своего значения: 1·10¹⁰ в кубическом сантиметре при 300 K, то есть один свободный электрон на пять триллионов атомов. Без поля носители блуждают беспорядочно. Поле сносит электроны к плюсу, а дырки к минусу, и это направленное движение называют **дрейфом**. Скорость дрейфа равна подвижности, умноженной на поле: у электрона в кремнии подвижность 1400 см²/(В·с), у дырки 450.\n\nВ модели решётка плоская и в ней сотня атомов, поэтому модель показывает не настоящее число носителей, а его логарифм: каждая новая пара на рисунке означает втрое больше носителей в настоящем кристалле. Счётчик же под решёткой показывает настоящую концентрацию.',
      'The birth of pairs and recombination balance each other all the time, so at each temperature the number of carriers stays near its own value: 1 × 10¹⁰ per cubic centimetre at 300 K, that is, one free electron for five trillion atoms. With no field the carriers wander at random. A field carries the electrons towards the plus and the holes towards the minus, and this directed motion is called **drift**. The drift speed is the mobility times the field: an electron in silicon has a mobility of 1400 cm²/(V·s), a hole 450.\n\nIn the model the lattice is flat and holds a hundred atoms, so the model shows not the real number of carriers but its logarithm: each extra pair on the drawing means three times more carriers in a real crystal. The counter under the lattice, though, shows the real concentration.',
      'explain'),
    quiz('check-crystal', L1_QUIZ.map((q) => q.id)),
    text('bands',
      'Физики рисуют тот же кристалл иначе: не по месту, а по энергии. Электроны связей занимают нижний этаж энергии, **валентную зону**. Свободный электрон находится на верхнем этаже, в **зоне проводимости**. Между этажами лежит **запрещённая зона**: в чистом кремнии электрону там стоять негде, и чтобы стать свободным, он должен получить от тепла не меньше 1,12 эВ. Такие полосы разрешённых энергий называют **энергетическими зонами**. Чем шире запрещённая зона, тем реже тепло перебрасывает электрон наверх.',
      'Physicists draw the same crystal another way: not by place but by energy. The bond electrons occupy the lower floor of energy, the **valence band**. A free electron is on the upper floor, in the **conduction band**. Between the floors lies the **band gap**: in pure silicon an electron has no place to stand there, and to become free it must get at least 1.12 eV from heat. Such bands of allowed energies are called **energy bands**. The wider the gap, the more rarely heat throws an electron up.',
      'explain'),
    {
      id: 'bands-model', kind: 'explainer', step: 'look', explainer: 'arch.m03.bands',
      howto: bi('Это та же модель, переключённая на этажи энергии. Нагрейте кристалл до 450 K и сосчитайте электроны наверху и дырки внизу. Ручка «Как показать» возвращает решётку, и вы увидите, что это те же носители.', 'This is the same model switched to the floors of energy. Heat the crystal to 450 K and count the electrons above and the holes below. The knob Show as brings the lattice back, and you will see they are the same carriers.'),
      caption: bi('Электронов на верхнем этаже всегда столько же, сколько дырок на нижнем: каждый разрыв связи даёт одну пару. В следующем уроке это равенство нарушится, когда в кристалл добавят атомы другого элемента.', 'There are always as many electrons on the upper floor as holes on the lower one: every broken bond gives one pair. In the next lesson this equality breaks, when atoms of another element are added to the crystal.'),
    },
    quiz('check-bands', [BANDS_LABEL.id]),
  ],
};
