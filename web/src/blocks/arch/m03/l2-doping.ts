// Lesson 3.2 «Легирование» (arch.doping): pure silicon has too few carriers,
// phosphorus gives a fifth electron (donor, n-type), boron takes one (acceptor,
// p-type), majority carriers, the model «Кисть легирования» with the task of
// an n-type strip of a given conductivity (checked by the concentration and
// conductivity of the marked columns), and diffusion compared with drift.

import { bi } from '../../../core/i18n';
import type { Lesson, MatchItem, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../../csintro/shared';
import { R } from './refs';

export const DOPING_MATCH: MatchItem = {
  id: 'arch.m03.q2-match',
  kind: 'match',
  prompt: bi('Сопоставьте примесь в кремнии с тем, что она даёт кристаллу.', 'Match each impurity in silicon with what it gives the crystal.'),
  pairs: [
    { id: 'p', left: bi('Фосфор, пять внешних электронов', 'Phosphorus, five outer electrons'), right: bi('Лишний электрон уходит в кристалл, остаётся ион «+»: n-тип', 'The extra electron goes into the crystal, a «+» ion is left: n-type'), why: bi('Четыре электрона фосфора заняты в связях с соседями, а пятый держится на 0,045 эВ и отрывается при комнатной температуре.', 'Four of phosphorus’s electrons are busy in bonds with neighbours, and the fifth is held by 0.045 eV and breaks away at room temperature.') },
    { id: 'b', left: bi('Бор, три внешних электрона', 'Boron, three outer electrons'), right: bi('В одной связи не хватает электрона, появляется дырка, остаётся ион «−»: p-тип', 'One bond lacks an electron, a hole appears, a «−» ion is left: p-type'), why: bi('Бор берёт электрон у соседней связи, и дырка уходит бродить по кристаллу.', 'Boron takes an electron from a neighbouring bond, and the hole goes wandering through the crystal.') },
    { id: 'si', left: bi('Без примеси, чистый кремний', 'No impurity, pure silicon'), right: bi('Электронов и дырок поровну, и их мало: 1·10¹⁰ см⁻³', 'Electrons and holes in equal numbers, and few of them: 1 × 10¹⁰ cm⁻³'), why: bi('Носители в чистом кремнии рождаются только парами от тепла.', 'Carriers in pure silicon are born only in pairs, by heat.') },
  ],
  concepts: ['arch.doping', 'arch.n-type', 'arch.p-type'],
};

export const L2_QUIZ: QuizItem[] = [
  mcq('arch.m03.q2-majority', bi('В кремний добавили бор, 10¹⁶ атомов на кубический сантиметр. Какие носители в нём основные и сколько примерно носителей другого знака?', 'Boron was added to silicon, 10¹⁶ atoms per cubic centimetre. Which carriers are the majority, and about how many carriers of the other sign are there?'),
    options(
      [bi('Основные — дырки, около 10¹⁶ см⁻³, а свободных электронов около 10⁴ см⁻³', 'Holes are the majority, about 10¹⁶ cm⁻³, and free electrons about 10⁴ cm⁻³'), bi('Каждый атом бора даёт дырку. Произведение концентраций электронов и дырок при 300 K остаётся равным nᵢ² = 10²⁰, поэтому электронов 10²⁰ / 10¹⁶ = 10⁴: дырки легко встречают электроны и рекомбинируют с ними.', 'Each boron atom gives a hole. The product of the electron and hole concentrations at 300 K stays equal to nᵢ² = 10²⁰, so there are 10²⁰ / 10¹⁶ = 10⁴ electrons: the holes easily meet the electrons and recombine with them.')],
      [bi('Основные — электроны, потому что бор отдаёт электроны', 'Electrons are the majority, because boron gives away electrons'), bi('У бора три внешних электрона, на один меньше, чем нужно для четырёх связей. Он не отдаёт, а забирает электрон у соседней связи, и появляется дырка.', 'Boron has three outer electrons, one fewer than four bonds need. It does not give away but takes an electron from a neighbouring bond, and a hole appears.')],
      [bi('Дырок 10¹⁶ см⁻³, и электронов по-прежнему 10¹⁰ см⁻³, как в чистом кремнии', 'There are 10¹⁶ cm⁻³ holes, and still 10¹⁰ cm⁻³ electrons, as in pure silicon'), bi('Множество дырок рекомбинирует с редкими свободными электронами, и электронов становится намного меньше, чем в чистом кремнии: их произведение с дырками остаётся 10²⁰.', 'The many holes recombine with the rare free electrons, and there become far fewer electrons than in pure silicon: their product with the holes stays 10²⁰.')],
    ), { concepts: ['arch.majority-carrier', 'arch.p-type'] }),
  mcq('arch.m03.q2-diffusion', bi('Вы закрасили фосфором левый край полосы и выбрали «диффузию без поля». Почему электроны расползаются вправо, хотя поля нет?', 'You painted the left edge of the strip with phosphorus and chose “diffusion, no field”. Why do the electrons spread to the right although there is no field?'),
    options(
      [bi('Каждый электрон блуждает случайно, а слева электронов больше, поэтому из густой области наружу уходит больше электронов, чем возвращается', 'Each electron wanders at random, and there are more electrons on the left, so more electrons leave the dense region than come back'), bi('Да, это и есть диффузия: никакой силы вправо нет, но беспорядочное движение многих частиц выравнивает концентрацию.', 'Yes, that is diffusion: there is no force to the right, but the random motion of many particles evens out the concentration.')],
      [bi('Электроны отталкиваются друг от друга и разлетаются', 'The electrons repel each other and fly apart'), bi('Отталкивание электронов уравновешено ионами фосфора «+», которые стоят рядом. Расползание идёт от случайного теплового движения.', 'The repulsion between the electrons is balanced by the phosphorus «+» ions standing next to them. The spreading comes from random thermal motion.')],
      [bi('Их тянут к себе дырки справа', 'The holes on the right pull them'), bi('В полосе, закрашенной только фосфором, дырок почти нет. Электроны расползаются и туда, где нет вообще ничего.', 'In a strip painted only with phosphorus there are almost no holes. The electrons spread even where there is nothing at all.')],
    ), { concepts: ['arch.diffusion'] }),
  mcq('arch.m03.q2-sigma', bi('Вы подняли концентрацию фосфора в полосе в десять раз, с 10¹⁶ до 10¹⁷ см⁻³. Что стало с проводимостью?', 'You raised the phosphorus concentration in the strip ten times, from 10¹⁶ to 10¹⁷ cm⁻³. What happened to the conductivity?'),
    options(
      [bi('Выросла, но меньше чем в десять раз, примерно в шесть', 'It grew, but by less than ten times, about six'), bi('Свободных электронов стало в десять раз больше, но ионы фосфора мешают им двигаться, и подвижность упала с 1160 до 690 см²/(В·с). Проводимость выросла с 1,9 до 11 См/см.', 'There are ten times more free electrons, but the phosphorus ions get in their way, and the mobility fell from 1160 to 690 cm²/(V·s). The conductivity grew from 1.9 to 11 S/cm.')],
      [bi('Выросла в десять раз, как и число электронов', 'It grew ten times, like the number of electrons'), bi('Так было бы, если бы подвижность не зависела от примеси. Индикатор показывает меньше: чем гуще ионы, тем чаще электроны на них натыкаются.', 'That would be so if mobility did not depend on the impurity. The indicator shows less: the denser the ions, the more often the electrons bump into them.')],
      [bi('Упала: лишние атомы ломают решётку', 'It fell: the extra atoms break the lattice'), bi('Атомы фосфора встают на места атомов кремния и решётку не ломают. Подвижность падает, но число носителей растёт быстрее.', 'Phosphorus atoms take the places of silicon atoms and do not break the lattice. The mobility falls, but the number of carriers grows faster.')],
    ), { concepts: ['arch.doping', 'arch.n-type'] }),
];

export const L2: Lesson = {
  id: 'arch.doping',
  block: 'arch',
  title: bi('Легирование: кремний n-типа и p-типа', 'Doping: n-type and p-type silicon'),
  summary: bi(
    'В чистом кремнии при комнатной температуре один свободный электрон приходится на пять триллионов атомов, и для электроники этого мало. Урок показывает легирование: атом фосфора отдаёт кристаллу лишний электрон, атом бора создаёт дырку, и проводимость кремния вырастает в сотни тысяч раз. На модели вы сами закрасите полосу кремния примесью и получите проводник n-типа с заданной проводимостью, а заодно увидите, чем диффузия отличается от дрейфа.',
    'In pure silicon at room temperature there is one free electron for five trillion atoms, and that is too few for electronics. The lesson shows doping: a phosphorus atom gives the crystal an extra electron, a boron atom creates a hole, and the conductivity of silicon grows hundreds of thousands of times. On the model you paint a strip of silicon with impurity yourself and get an n-type conductor with a given conductivity, and along the way see how diffusion differs from drift.'),
  introduces: ['arch.doping', 'arch.n-type', 'arch.p-type', 'arch.majority-carrier', 'arch.diffusion'],
  uses: ['arch.crystal-lattice', 'arch.covalent-bond', 'arch.electron-hole', 'arch.recombination', 'arch.drift', 'arch.energy-band'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.ioffeBand, R.ioffeElectric], en: [R.ioffeBand, R.ioffeElectric] },
  sections: [
    text('hook',
      'В прошлом уроке проводимость кремния менялась только с температурой, а деталь, которая проводит по-разному летом и зимой, в схему не поставишь. Нужно, чтобы число свободных носителей задавал конструктор, а не погода. Для этого в кристалл добавляют немного атомов другого элемента, и такое добавление называют **легированием**. Одного атома примеси на миллион атомов кремния хватает, чтобы свободных носителей стало в миллионы раз больше.',
      'In the previous lesson the conductivity of silicon changed only with temperature, and a part that conducts differently in summer and in winter cannot go into a circuit. The number of free carriers must be set by the designer, not by the weather. For this a few atoms of another element are added to the crystal, which is called **doping**. One impurity atom per million silicon atoms is enough to give millions of times more free carriers.',
      'hook'),
    text('donor',
      'У атома фосфора пять внешних электронов. Встав на место атома кремния, он тратит четыре из них на связи с соседями, а пятый оказывается лишним и держится всего на 0,045 эВ, в двадцать пять раз слабее, чем электрон связи. При комнатной температуре он отрывается почти сразу и становится свободным, а атом фосфора остаётся в решётке неподвижным ионом «+». Кремний с такой примесью называют **полупроводником n-типа**, от слова negative: ток в нём несут отрицательные электроны.\n\nУ атома бора внешних электронов три, и одной связи не хватает электрона. Бор забирает его у соседней связи, становится ионом «−», а в соседней связи появляется дырка. Кремний с бором называют **полупроводником p-типа**, от слова positive. Носителей, которых в таком кремнии большинство, называют **основными носителями**: электроны в n-типе и дырки в p-типе.',
      'A phosphorus atom has five outer electrons. Taking the place of a silicon atom, it spends four of them on bonds with its neighbours, and the fifth turns out to be extra and is held by only 0.045 eV, twenty-five times more weakly than a bond electron. At room temperature it breaks away almost at once and becomes free, and the phosphorus atom stays in the lattice as a fixed «+» ion. Silicon with such an impurity is called an **n-type semiconductor**, from the word negative: the current in it is carried by negative electrons.\n\nA boron atom has three outer electrons, and one bond lacks an electron. Boron takes it from a neighbouring bond, becomes a «−» ion, and a hole appears in the neighbouring bond. Silicon with boron is called a **p-type semiconductor**, from the word positive. The carriers that make up the majority in such silicon are called **majority carriers**: electrons in n-type and holes in p-type.',
      'explain'),
    {
      id: 'brush', kind: 'explainer', step: 'try', explainer: 'arch.m03.brush',
      howto: bi('Полоса уже закрашена фосфором слева, и электроны расползаются из неё. Чтобы закрасить другие столбцы, перетащите ручки «от» и «до» на графике справа: по горизонтали они задают столбцы, по высоте концентрацию примеси. Затем выберите фосфор или бор и нажмите «Закрасить выделенные столбцы». Индикатор под полосой показывает проводимость выделенного. Задания модели перечислены под ней.', 'The strip is already painted with phosphorus on the left, and electrons spread out of it. To paint other columns, drag the handles “from” and “to” on the plot on the right: horizontally they set the columns, vertically the impurity concentration. Then choose phosphorus or boron and press Paint the marked columns. The indicator under the strip shows the conductivity of the marked part. The tasks of the model are listed under it.'),
      caption: bi('Проводимость полосы вы задали концентрацией примеси, и она не зависит от того, в каком порядке вы закрашивали столбцы. Так задают сопротивление резисторов внутри микросхем: чем гуще легирование, тем меньше сопротивление.', 'You set the conductivity of the strip by the impurity concentration, and it does not depend on the order in which you painted the columns. This is how the resistance of resistors inside chips is set: the denser the doping, the lower the resistance.'),
    },
    text('diffusion',
      'В режиме «диффузия без поля» электроны расползались из закрашенных столбцов в чистые, хотя их никто не тянул. Каждый электрон блуждает случайно, но слева электронов больше, поэтому наружу уходит больше, чем возвращается. Такое выравнивание концентрации без всякого поля называют **диффузией**, и она отличается от дрейфа тем, что её движет разница концентраций, а не сила.\n\nВ модели электроны уходят от своих ионов сколько угодно далеко. В настоящем кристалле ушедшие электроны оставляют за собой неподвижные ионы «+», и заряд этих ионов тянет электроны назад. В следующем уроке это притяжение остановит диффузию на границе n-области и p-области.',
      'In the mode “diffusion, no field” the electrons spread from the painted columns into the clean ones, although nobody pulled them. Each electron wanders at random, but there are more electrons on the left, so more leave than come back. This evening out of the concentration with no field at all is called **diffusion**, and it differs from drift in being driven by a difference of concentrations, not by a force.\n\nIn the model the electrons move away from their ions as far as they like. In a real crystal the departed electrons leave fixed «+» ions behind, and the charge of these ions pulls the electrons back. In the next lesson this very pull stops diffusion at the border of an n region and a p region.',
      'explain'),
    quiz('check', [DOPING_MATCH.id, ...L2_QUIZ.map((q) => q.id)]),
  ],
};
