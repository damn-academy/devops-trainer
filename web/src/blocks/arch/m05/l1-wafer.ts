// Lesson 5.1 «От песка до пластины» (arch.from-sand-to-wafer): the working
// case of the module (a startup asks why a die twice the area costs several
// times more), the machine of the module (ASML's EUV scanners and the High-NA
// EXE:5200B that Intel accepted for 14A), silica sand, the ingot and the
// wafer, the cleanroom, and the route of hundreds of steps and up to a
// hundred layers the rest of the module walks through.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { story } from '../shared';
import { mcq, options, quiz, text } from '../m02/kit';
import { R } from './refs';

export const L1_QUIZ: QuizItem[] = [
  mcq('arch.m05.q1-clean', bi('В чистой комнате класса ISO 1 на кубический метр воздуха приходится не больше десяти пылинок размером от 100 до 200 нм и ни одной крупнее. Зачем фабрике такая чистота?', 'An ISO class 1 cleanroom has no more than ten particles of 100 to 200 nm per cubic metre of air and none larger. Why does a fab need such cleanliness?'),
    options(
      [bi('Пылинка на пластине портит кристалл, на который упала', 'A speck on the wafer spoils the die it lands on'), bi('Да. Детали транзисторов мельче пылинки, и пылинка, упавшая на пластину, закрывает их от света или от травителя. Кристалл под ней выходит бракованным, поэтому каждая лишняя пылинка в воздухе стоит фабрике денег.', 'Yes. The parts of transistors are smaller than a speck, and a speck that lands on a wafer shields them from light or from the etchant. The die under it comes out faulty, so every extra speck in the air costs the fab money.')],
      [bi('Пыль вредна людям, которые весь день работают на фабрике', 'Dust harms the people who work in the fab all day'), bi('Людям хватило бы воздуха больничной палаты, где пылинок около десяти тысяч на кубический метр. Чистота в тысячу раз выше нужна не людям, а пластинам.', 'People would be fine with the air of a hospital ward, which has about ten thousand particles per cubic metre. A thousand times cleaner air is needed for the wafers, not for the people.')],
      [bi('Пыль царапает линзы литографа и сокращает срок их службы', 'Dust scratches the scanner lenses and shortens their life'), bi('Оптику литографа защищают отдельно. Главный вред пылинки в другом: она ложится на пластину и портит кристалл, на который упала.', 'The scanner optics are protected separately. The main harm of a speck is different: it lands on the wafer and spoils the die it fell on.')],
    ), { concepts: ['arch.cleanroom', 'arch.wafer'], slot: 1 }),
  mcq('arch.m05.q1-batch', bi('Почему кристаллы делают не по одному, а сразу сотнями на пластине диаметром 300 мм?', 'Why are dies made hundreds at a time on a wafer 300 mm across rather than one by one?'),
    options(
      [bi('Каждый шаг обрабатывает всю пластину за раз', 'Each step processes the whole wafer at once'), bi('Да. Печь, травитель и литограф работают с пластиной целиком, и шаг длится почти одинаково, сколько бы кристаллов на ней ни было. Чем больше кристаллов на одной пластине, тем дешевле обходится каждый.', 'Yes. The furnace, the etchant and the scanner work on the whole wafer, and a step takes about the same time however many dies it carries. The more dies one wafer holds, the cheaper each of them is.')],
      [bi('Кремний делится на кристаллы только в форме диска', 'Silicon splits into dies only in the shape of a disc'), bi('Круглой пластина выходит потому, что слиток — цилиндр. Разрезать её на кристаллы можно только после всех шагов, алмазной пилой.', 'The wafer is round because the ingot is a cylinder. It is cut into dies only after all the steps, with a diamond saw.')],
      [bi('Один кристалл слишком мал, и машины фабрики его не удержат', 'One die is too small for the fab’s machines to hold'), bi('Машины держат и совсем маленькие предметы. Причина в цене: шаг обрабатывает всю пластину за раз, и чем больше на ней кристаллов, тем дешевле каждый.', 'The machines can hold tiny objects. The reason is the cost: a step processes the whole wafer at once, and the more dies it carries, the cheaper each one is.')],
    ), { concepts: ['arch.wafer'], slot: 2 }),
];

export const L1: Lesson = {
  id: 'arch.from-sand-to-wafer',
  block: 'arch',
  title: bi('От песка до пластины', 'From sand to the wafer'),
  summary: bi(
    'Кристалл процессора начинается с кварцевого песка, а кончается через сотни шагов и несколько месяцев на фабрике, где воздух в тысячу раз чище больничного. Урок проводит вас от песка до слитка и пластины, объясняет, зачем фабрике чистая комната, и показывает дорогу, по которой пройдёт весь модуль.',
    'A processor die starts as quartz sand and ends, after hundreds of steps and several months, in a fab whose air is a thousand times cleaner than a hospital’s. The lesson takes you from sand to the ingot and the wafer, explains why a fab needs a cleanroom and shows the road the whole module will follow.'),
  introduces: ['arch.wafer', 'arch.cleanroom'],
  uses: [],
  tier: 'core',
  minutes: 20,
  sources: { ru: [R.asmlBasics, R.asmlHowMade, R.asmlSteps, R.asmlExe, R.intelHighNa], en: [R.asmlBasics, R.asmlHowMade, R.asmlSteps, R.asmlExe, R.intelHighNa] },
  sections: [
    text('hook',
      'Небольшая компания в вымышленной стране проектирует свой первый чип. Фабрика прислала ей цену обработки одной пластины, и продуктовая команда посчитала, сколько будет стоить один кристалл. Потом инженеры предложили вдвое увеличить площадь кристалла, чтобы уместить больше вычислительных блоков, и пересчёт показал цену не вдвое, а в два с половиной раза выше. Команда спрашивает, где ошибка. Ошибки нет, и чтобы понять, откуда берётся лишняя цена, нужно пройти весь путь кристалла от песка до готовой пластины. Этот путь и есть предмет модуля, а ответ команде мы дадим в пятом уроке.',
      'A small company in a fictional country is designing its first chip. The fab has sent it the price of processing one wafer, and the product team has worked out what one die will cost. Then the engineers proposed doubling the die area to fit more computing blocks, and the new estimate came out not twice but two and a half times higher. The team asks where the mistake is. There is no mistake, and to see where the extra cost comes from you need to follow the whole path of a die from sand to a finished wafer. That path is what this module is about, and the team gets its answer in the fifth lesson.',
      'hook'),
    story(bi(
      'Самая сложная машина этого модуля — литограф EUV нидерландской компании ASML. Он печатает рисунок будущего кристалла светом с длиной волны 13,5 нм, который получают, расстреливая лазером капли расплавленного олова пятьдесят тысяч раз в секунду. В декабре 2025 года Intel объявила, что установила и приняла первый серийный литограф нового поколения, TWINSCAN EXE:5200B с числовой апертурой 0,55, которое называют High-NA. Эта машина печатает детали размером 8 нм и обрабатывает не меньше 175 пластин в час, а Intel будет разрабатывать на ней свой техпроцесс 14A. В этом модуле вы поймёте, что означает каждое слово из этого абзаца.',
      'The most complex machine of this module is the EUV lithography scanner of the Dutch company ASML. It prints the pattern of a future die with light of 13.5 nm, made by shooting a laser at droplets of molten tin fifty thousand times a second. In December 2025 Intel announced that it had installed and accepted the first production scanner of the new generation, the TWINSCAN EXE:5200B with a numerical aperture of 0.55, called High-NA. The machine prints features of 8 nm and processes at least 175 wafers an hour, and Intel will develop its 14A process on it. In this module you will learn what every word of this paragraph means.')),
    text('sand',
      'Кремний — второй по распространённости элемент на Земле после кислорода, и добывать его не нужно из редкой руды. Пластины для чипов делают из кварцевого песка, то есть из диоксида кремния. Из песка получают кремний, расплавляют его и отливают большой цилиндр, который называют слитком. Слиток режут на тонкие диски и полируют их до зеркальной гладкости. Такой диск называется **пластиной**, и все шаги фабрики дальше выполняются над ним. Чаще всего в производстве используют пластины диаметром 300 мм.',
      'Silicon is the second most abundant element on Earth after oxygen, so it does not have to be mined from a rare ore. Wafers for chips are made from quartz sand, that is, silicon dioxide. Silicon is obtained from the sand, melted and cast into a large cylinder called an ingot. The ingot is sliced into thin discs, which are polished to a mirror finish. Such a disc is called a **wafer**, and every later step of the fab works on it. Wafers 300 mm across are the size most often used in production.',
      'explain'),
    text('batch',
      'На одной пластине делают сразу сотни одинаковых кристаллов, расставленных сеткой. Печь, травитель и литограф обрабатывают пластину целиком, поэтому каждый шаг стоит почти одинаково, сколько бы кристаллов на пластине ни помещалось. Только в самом конце, когда все шаги пройдены, пластину распиливают алмазной пилой на отдельные кристаллы. Из этого следует первая причина, по которой цена кристалла зависит от его площади: чем крупнее кристалл, тем меньше их помещается на пластине, а цена пластины остаётся прежней.',
      'One wafer carries hundreds of identical dies laid out in a grid. The furnace, the etchant and the scanner process the wafer as a whole, so each step costs about the same however many dies fit on the wafer. Only at the very end, when every step is done, is the wafer sawn into separate dies with a diamond saw. This gives the first reason why the cost of a die depends on its area: the larger the die, the fewer of them fit on a wafer, while the price of the wafer stays the same.',
      'explain'),
    text('cleanroom',
      'Детали транзисторов на современном кристалле во много раз мельче пылинки. Пылинка, упавшая на пластину, закрывает часть рисунка от света или от травителя, и кристалл под ней выходит бракованным. Поэтому пластины обрабатывают в **чистой комнате**, где воздух примерно в десять тысяч раз чище уличного. У большинства производителей чипов чистые комнаты класса ISO 1: в кубическом метре воздуха там не больше десяти пылинок размером от 100 до 200 нм и ни одной крупнее. Для сравнения, в палате современной больницы около десяти тысяч пылинок на кубический метр.',
      'The parts of transistors on a modern die are many times smaller than a speck of dust. A speck that lands on a wafer shields part of the pattern from light or from the etchant, and the die under it comes out faulty. That is why wafers are processed in a **cleanroom**, whose air is about ten thousand times cleaner than the air outside. Most chipmakers have ISO class 1 cleanrooms: a cubic metre of their air holds no more than ten particles of 100 to 200 nm and none larger. For comparison, a modern hospital ward has about ten thousand particles per cubic metre.',
      'explain'),
    text('route',
      'От проекта до серийного выпуска кристалл проходит сотни шагов, и путь занимает до четырёх месяцев. Кристалл строится снизу вверх, как дом: сначала в самом кремнии делают транзисторы, а над ними слой за слоем кладут провода, которые соединяют транзисторы в схему. У современных чипов бывает до ста слоёв, и каждый должен лечь точно на предыдущий с ошибкой в нанометры. Рисунок каждого слоя переносят на пластину светом, и самые мелкие слои печатают самые сложные машины. Следующий урок разбирает, как устроен этот перенос и какие шаги превращают рисунок в транзистор.',
      'From design to mass production a die goes through hundreds of steps, and the path takes up to four months. A die is built from the bottom up, like a house: first the transistors are made in the silicon itself, and above them, layer by layer, come the wires that connect the transistors into a circuit. Modern chips can have up to a hundred layers, and each must land on the previous one with an error of nanometres. The pattern of each layer is carried to the wafer by light, and the finest layers are printed by the most complex machines. The next lesson shows how that transfer works and which steps turn a pattern into a transistor.',
      'explain'),
    quiz('check', L1_QUIZ.map((q) => q.id)),
  ],
};
