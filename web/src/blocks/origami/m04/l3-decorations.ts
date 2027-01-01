// Module 4, lesson 3 «Ёлочные игрушки, подарок и гирлянда». Core idea: the
// decorations of the New Year catalogue are folded from one
// sheet with the moves of modules 1–2 and of the star lesson; two new ideas
// keep them in use: the lock, which closes the gift envelope without glue, and
// the garland, a strip of flags held on a thread by a hem; paper weaving holds
// the woven heart and the knot of the Fröbel star. Introduces the lock, the
// garland and paper weaving. Every model here is described from its own .ts
// file in models/new-year/; the history of the heart and the star comes from
// their Wikipedia articles (checked 31.12.2026).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, model, options, quiz, summary, text, widget } from './shared';
import { M } from './sources';

export const DECORATIONS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m04-lock',
    bi('Конверт для подарка закрыли, но он сам раскрывается, как только его кладут на стол. Конверт сложен по схеме, но верхний угол лежит поверх нижнего клапана. Что не так?', 'The gift envelope was closed, but it opens by itself as soon as it is put on the table. It is folded by the diagram, but the top corner lies on top of the bottom flap. What is wrong?'),
    options(
      [bi('Верхний угол не заправлен под нижний клапан, и замка нет: держать конверт закрытым нечему.', 'The top corner is not tucked under the bottom flap, so there is no lock: nothing keeps the envelope closed.'), bi('Замок держится трением бумаги о бумагу. Угол, заправленный под клапан, зажат им, а угол, который лежит сверху, бумага ничем не держит, и он распрямляется.', 'A lock holds by the friction of paper on paper. A corner tucked under the flap is gripped by it, while a corner lying on top is held by nothing and springs back.')],
      [bi('Конверт нужно заклеить: без клея он не закрывается.', 'The envelope must be glued: it does not close without glue.'), bi('Конверт курса закрывается без клея, замком. Если он раскрывается, дело в замке, а не в отсутствии клея.', 'The course’s envelope closes without glue, with a lock. If it opens, the fault is in the lock, not in the lack of glue.')],
      [bi('Квадрат был слишком большим.', 'The square was too big.'), bi('Размер листа меняет размер конверта, но не то, как он закрывается. Конверт из большого квадрата тоже держится замком.', 'The size of the sheet changes the size of the envelope, not how it closes. An envelope from a big square also holds by its lock.')],
    ),
    ['origami.lock'],
  ),
  mcq(
    'origami.q.m04-garland',
    bi('Вы срезали углы сложенной стопки и развернули полоску, но вместо гирлянды на столе лежат четыре отдельных флажка. Что пошло не так?', 'You cut the corners off the folded stack and opened the strip, but instead of a garland four separate flags lie on the table. What went wrong?'),
    options(
      [bi('Рез начали слишком высоко, у самого верха стопки, и он прошёл через верхнюю полосу, которая соединяет флажки.', 'The cut was started too high, at the very top of the stack, and it went through the top band that joins the flags.'), bi('Флажки гирлянды держатся вместе только сплошной полосой над выемками, и потом эта же полоса загибается на нитку. Рез, начатый на трети высоты от верха, оставляет её целой.', 'The flags of the garland stay together only by the unbroken band above the notches, and the same band is later folded over the thread. A cut started a third of the height from the top leaves it whole.')],
      [bi('Полоску сложили не два раза, а три.', 'The strip was folded three times instead of twice.'), bi('Лишний сгиб даёт восемь флажков поменьше, но не разделяет их: полоса над выемками остаётся целой, если рез начат на нужной высоте.', 'An extra fold gives eight smaller flags but does not separate them: the band above the notches stays whole if the cut starts at the right height.')],
      [bi('Бумага была слишком тонкой.', 'The paper was too thin.'), bi('Толщина бумаги меняет то, насколько легко резать стопку, но не то, где проходит рез. Флажки распадаются из-за места реза.', 'The thickness of the paper changes how easy the stack is to cut, not where the cut goes. The flags fall apart because of where the cut was made.')],
    ),
    ['origami.garland'],
  ),
  mcq(
    'origami.q.m04-weave',
    bi('Четыре полоски звезды Фрёбеля сплели в узел, но он рассыпается, как только его берут в руки. Каждая полоска сложена пополам, а последняя, зелёная, просто лежит поверх жёлтой. Что не так?', 'The four strips of the Fröbel star were woven into a knot, but it falls apart as soon as it is picked up. Each strip is folded in half, and the last one, the green strip, just lies on top of the yellow one. What is wrong?'),
    options(
      [bi('Зелёная полоска должна войти между слоями жёлтой, а её концы пройти в петлю красной: тогда кольцо замкнётся и каждая полоска будет обнимать соседнюю.', 'The green strip must go between the layers of the yellow one, and its ends must pass through the loop of the red one: then the ring closes, and every strip embraces its neighbour.'), bi('Узел держится потому, что полоски сцеплены по кругу: красная обнимает синюю, синяя жёлтую, жёлтая зелёную, а зелёная снова красную. Пока последнее звено не продето в петлю первой полоски, кольцо открыто, и полоски расходятся.', 'The knot holds because the strips are linked in a ring: red embraces blue, blue embraces yellow, yellow embraces green, and green embraces red again. Until the last link passes through the loop of the first strip, the ring is open and the strips slide apart.')],
      [bi('Полоски слишком узкие, нужны полоски пошире.', 'The strips are too narrow; wider strips are needed.'), bi('Ширина полосок меняет размер звезды, но не то, как держится узел. Традиционные полоски и так узкие: их ширина составляет от 1/25 до 1/30 длины.', 'The width of the strips changes the size of the star, not how the knot holds. Traditional strips are narrow anyway: their width is 1/25 to 1/30 of their length.')],
      [bi('Узел нужно склеить в середине.', 'The knot must be glued in the middle.'), bi('Звезду Фрёбеля складывают без клея. Узел держится трением и тем, что полоски сцеплены по кругу.', 'The Fröbel star is folded without glue. The knot holds by friction and because the strips are linked in a ring.')],
    ),
    ['origami.paper-weaving'],
  ),
];

export const decorations: Lesson = {
  id: 'origami.decorations',
  block: 'origami',
  title: bi('Ёлочные игрушки, подарок и гирлянда', 'Tree decorations, a gift and a garland'),
  summary: bi(
    'Ёлочный шар, колокольчик, колпак Санты и конфета в фантике складываются из одного листа теми складками, которые вы уже знаете. Урок показывает, как в этих моделях повторяются приёмы первых модулей и урока о звёздах, а потом вводит два новых понятия: замок, который закрывает конверт для подарка без клея, и гирлянду, на которой флажки держатся на нитке.',
    'A tree bauble, a bell, a Santa hat and a wrapped sweet are folded from one sheet with folds you already know. The lesson shows how these models repeat the moves of the first modules and of the star lesson, and then introduces two new ideas: the lock, which closes a gift envelope without glue, and the garland, on which flags stay on a thread.',
  ),
  introduces: ['origami.lock', 'origami.garland', 'origami.paper-weaving'],
  uses: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.landmark', 'origami.flap', 'origami.layer', 'origami.strip-folding'],
  tier: 'core',
  minutes: 40,
  sources: {
    en: [
      { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
      { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
      M.hearts,
      M.froebelStar,
    ],
    ru: [
      { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
      { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
      M.hearts,
      M.froebelStar,
      M.ruFroebel,
    ],
  },
  sections: [
    text(
      'idea',
      'Звезда на макушке есть, а ветки ёлки пока пустые. Ёлочные игрушки каталога складываются из одного листа за пять–девять шагов, и в каждой из них вы узнаете знакомые складки: диагонали и отметки, которые находят опорные точки, углы, сложенные к ним, и кончик, отогнутый по отмеченной линии, как луч звезды. В этом уроке вы сложите четыре игрушки, а потом две модели, которые держатся без клея: конверт для подарка и гирлянду из флажков.',
      'The star is on top, but the branches of the tree are still bare. The tree decorations of the catalogue are folded from one sheet in five to nine steps, and in each of them you will recognise familiar folds: diagonals and marks that find the reference points, corners folded to them, and a tip turned back along a marked line, like the point of a star. In this lesson you fold four decorations, and then two models that hold without glue: a gift envelope and a garland of flags.',
      'hook',
    ),
    text(
      'bauble',
      'Ёлочный шар складывают из квадрата красной стороной вверх, а колпачок у него золотой, потому что золото — изнанка листа. Сначала у краёв ставят короткие отметки половин и четвертей: полные складки здесь не нужны, потому что лишние линии были бы видны на шаре. Верхний край опускают до отметки на четверти, и вдоль верха ложится золотая полоса. Боковые края и верхние углы отгибают назад, и квадрат становится восьмиугольником. Потом верх отгибают назад и поднимают обратно не до конца: между шаром и колпачком остаётся спрятанная ступенька, а над шаром выходит только золотая полоса. Последними назад уходят нижние углы, и шар становится круглее.\n\nКолокольчик начинают с диагонали, которая станет его средней линией. Нижний угол поднимают к центру, а вершину получившегося треугольника отгибают обратно так, чтобы она вышла из-под сгиба: золотой кончик становится язычком, а по бокам от него остаётся белый ободок. Бока отгибают назад, верхний угол уходит назад и даёт прямой верх, маленькие уголки скругляют плечи купола, а кончик верхнего угла поднимают обратно, и над колокольчиком появляется петля, за которую его вешают на ёлку.',
      'The bauble is folded from a square red side up, and its cap is gold because gold is the back of the sheet. First short marks of the halves and quarters are pinched at the edges: full creases are not needed here, because extra lines would show on the ball. The top edge is folded down to the quarter mark, and a gold band lies along the top. The side edges and the top corners are folded behind, and the square becomes an octagon. Then the top is folded behind and lifted back not all the way: a hidden step stays between the ball and the cap, and only the gold band comes out above the ball. The bottom corners go behind last, and the ball becomes rounder.\n\nThe bell starts with a diagonal, which becomes its centre line. The bottom corner is folded up to the centre, and the tip of the resulting triangle is folded back so that it sticks out from under the fold: the gold tip becomes the clapper, and a white rim stays on either side of it. The sides are folded behind, the top corner goes behind and gives a straight top, small corners round off the shoulders of the dome, and the tip of the top corner is lifted back, so a loop for hanging the bell on the tree appears above it.',
    ),
    ...widget(
      'play-bauble',
      'fold.player',
      model('bauble'),
      bi('Схема ёлочного шара показывает все семь шагов. На первом шаге вместо полных складок у краёв стоят короткие отметки, и следующие сгибы находят по ним.', 'The diagram of the bauble shows all seven steps. In the first step short marks at the edges take the place of full creases, and the later folds are found by them.'),
      bi('Прокрутите схему до шага, который непонятен, и нажмите «Смотреть сборку». В сборке «Дальше» и «Назад» переходят между шагами, а после каждого шага модель спрашивает «Ваша модель выглядит так?»; ответ «Нет, иначе» открывает типичные ошибки этого шага.', 'Scroll the diagram to the step that is unclear and press «Смотреть сборку». In the build «Next» and «Back» move between steps, and after each step the model asks «Does yours look like this?»; the answer «No, different» opens the typical mistakes of that step.'),
      bi('Следите за шестым шагом: отогнутый верх поднимают обратно не до самого верха шара, а чуть ниже. Если сгиб сделать у самого верха, под колпачком покажется красная полоса, и колпачок будет висеть на шее; эта ошибка есть в самопроверке шага.', 'Watch the sixth step: the folded top is lifted back not to the very top of the ball but a little lower. If the fold is made at the very top, a red band shows under the cap and the cap hangs on a neck; this mistake is in the step’s self-check.'),
    ),
    ...widget(
      'play-bell',
      'fold.player',
      model('bell'),
      bi('Колокольчик складывается за девять шагов. Белый ободок появляется уже на втором шаге, когда нижний угол поднимают к центру белой стороной вверх, а золотой язычок выходит на третьем.', 'The bell takes nine steps. The white rim appears already at the second step, when the bottom corner is folded up to the centre white side up, and the gold clapper comes out at the third.'),
      bi('Схема открывается так же, как у шара. В сборке переключатель «Просвет» делает бумагу полупрозрачной, и видно, где бока ушли за купол. Если на третьем шаге язычок вышел длинным, как хвост, самопроверка покажет, как это исправить.', 'The diagram opens the same way as the bauble’s. In the build the switch «Просвет» makes the paper translucent, so you can see where the sides went behind the dome. If at the third step the clapper comes out long like a tail, the self-check shows how to fix it.'),
      bi('Для колокольчика хорошо подходит золотая фольга: купол блестит, а белый ободок выделяется на нём ярче.', 'Gold foil suits the bell well: the dome shines, and the white rim stands out more brightly on it.'),
    ),
    text(
      'characters',
      'Колпак Санты складывают из квадрата красной стороной вверх, и всё белое на нём — изнанка листа. Помпон появляется на втором шаге: угол складывают к центру только до короткой метки, и на красном листе остаётся маленький белый треугольник. Опушку размечают на третьем и четвёртом шагах, а на пятом поднимают нижний угол вместе с белым треугольником, и вдоль низа колпака ложится ровная белая полоса. Потом бока отгибают назад, и последним сгибом кончик колпака свешивается набок, показывая помпон.\n\nКонфета в фантике начинается с прямоугольника, у которого одна сторона вдвое длиннее другой. Его складывают в стопку из восьми слоёв, и один прямой рез через всю стопку даёт сразу и круглый бок конфеты, и перетяжки, и расходящиеся концы обёртки: после того как лист развернули, рез повторяется на каждом слое.',
      'The Santa hat is folded from a square red side up, and everything white on it is the back of the sheet. The pompom appears at the second step: a corner is folded towards the centre only as far as a short mark, and a small white triangle stays on the red sheet. The brim is marked at the third and fourth steps, and at the fifth the bottom corner is folded up together with the white triangle, so an even white band lies along the bottom of the hat. Then the sides are folded behind, and with the last fold the tip of the hat hangs to one side and shows the pompom.\n\nThe wrapped sweet starts from a rectangle with one side twice as long as the other. It is folded into a stack of eight layers, and one straight cut through the whole stack gives the rounded side of the sweet, the twists and the flaring ends of the wrapper at once: once the sheet is opened, the cut repeats on every layer.',
    ),
    ...widget(
      'play-snowman',
      'fold.player',
      model('wrapped-sweet', { mode: 'build' }),
      bi('Конфета открывается в режиме сборки: на третьем шаге видно, как левая половина стопки ложится на правую, и этот сгиб станет перетяжкой фантика.', 'The sweet opens in build mode: at the third step you can see the left half of the stack laid on the right, and this fold becomes the twist of the wrapper.'),
      bi('«Дальше» показывает следующий шаг. На четвёртом шаге один рез проходит через все восемь слоёв, а на пятом, когда лист развернули, видно, что он срезал углы и у конфеты, и у обоих концов обёртки. «Схема» возвращает к плоской схеме.', '«Next» shows the next step. At the fourth step one cut goes through all eight layers, and at the fifth, once the sheet is opened, you can see that it took corners off both the sweet and the two ends of the wrapper. «Схема» returns to the flat diagram.'),
      bi('Если концы обёртки едва держатся на конфете, рез начали слишком низко на левом сгибе, а начинать его нужно на четверти высоты сгиба. Эта ошибка есть в самопроверке четвёртого шага.', 'If the ends of the wrapper hardly hold on to the sweet, the cut was started too low on the left fold, while it should start a quarter of the way up the fold. This mistake is in the self-check of the fourth step.'),
    ),
    ...widget(
      'play-santa',
      'fold.player',
      model('santa-claus'),
      bi('Колпак Санты складывается за восемь шагов, и всё белое на нём получается из двух углов квадрата: помпон из одного, опушка из другого.', 'The Santa hat takes eight steps, and everything white on it comes from two corners of the square: the pompom from one and the brim from the other.'),
      bi('Прокрутите схему до шагов с третьего по пятый: на третьем отмечают поперечную линию, на четвёртом угол складывают до неё, а на пятом поднимают его по этой линии вместе с белым треугольником, и получается опушка. Нажмите «Смотреть сборку», чтобы увидеть это в трёхмерной модели.', 'Scroll the diagram to steps three to five: at the third a cross line is marked, at the fourth the corner is folded to it, and at the fifth it is lifted along that line together with the white triangle, which gives the brim. Press «Смотреть сборку» to see this in the 3D model.'),
      bi('Угол, сложенный не до центра, а до метки, встречался вам у лучей звезды: метка решает, насколько глубоко ляжет складка. Если на четвёртом шаге сложить угол до самого центра, опушка выйдет слишком широкой и закроет половину колпака; эта ошибка есть в самопроверке шага.', 'You met a corner folded not to the centre but to a mark in the points of the star: the mark decides how deep the fold goes. If at the fourth step the corner is folded all the way to the centre, the brim comes out too wide and covers half the hat; this mistake is in the step’s self-check.'),
    ),
    text(
      'lock',
      'Игрушки держат форму сами, потому что все их складки плоские и бумага не пружинит обратно. С конвертом для подарка так не выйдет: внутри лежит открытка, и клапаны конверта будут раскрываться. Их удерживает [[origami.lock|замок]] — складка, которая держит модель собранной без клея. В конверте курса боковые клапаны складывают к центру, поверх них ложится нижний клапан, а последний, верхний угол заправляют под нижний клапан. Замок держится трением бумаги о бумагу, поэтому угол нужно завести под клапан до конца и хорошо прогладить.',
      'The decorations keep their shape by themselves, because all their folds are flat and the paper does not spring back. This does not work for a gift envelope: there is a card inside, and the flaps of the envelope will open. They are held by a [[origami.lock|lock]], a fold that keeps a model together without glue. In the course’s envelope the side flaps are folded to the centre, the bottom flap lies over them, and the last, top corner is tucked under the bottom flap. A lock holds by the friction of paper on paper, so the corner must go all the way under the flap and be creased firmly.',
    ),
    ...widget(
      'play-envelope',
      'fold.player',
      model('gift-envelope', { mode: 'build' }),
      bi('Конверт открывается в режиме сборки: на последнем шаге видно, как верхний угол уходит под нижний клапан.', 'The envelope opens in build mode: at the last step you can see the top corner go under the bottom flap.'),
      bi('«Дальше» показывает следующий шаг. На последнем шаге включите «Просвет», и под нижним клапаном станет видна заправленная часть угла.', '«Next» shows the next step. At the last step turn on «Просвет», and the tucked part of the corner becomes visible under the bottom flap.'),
      bi('Квадрат со стороной 20 см даёт конверт, в который помещается открытка. Положите её внутрь до того, как заправлять верхний угол.', 'A 20 cm square gives an envelope that holds a card. Put the card inside before tucking in the top corner.'),
    ),
    text(
      'garland',
      '[[origami.garland|Гирлянда]] в оригами — цепочка одинаковых моделей на нитке, закреплённых без клея. Гирлянда курса складывается из одной полоски, поэтому флажки в ней не нужно надевать на нитку по одному. Полоску дважды складывают пополам, и получается стопка из четырёх слоёв, каждый из которых станет флажком. Двумя прямыми резами срезают нижние углы стопки, и после того как полоску развернули, на каждом сгибе остаётся выемка между флажками. Сверху флажки соединяет сплошная полоса: рез начинают на трети высоты от верха, чтобы её не задеть.\n\nПотом вдоль верхнего края кладут нитку и загибают на неё узкую полосу верха, так что нитка оказывается внутри сгиба, а белая изнанка ложится над флажками ровной кромкой. Флажки держатся на нитке без клея и не сползают, потому что все они части одной полоски. Длинную гирлянду собирают из нескольких полосок на одной нитке, и между полосками завязывают узелки.',
      'A [[origami.garland|garland]] in origami is a chain of identical models on a thread, fixed without glue. The course’s garland is folded from one strip, so its flags do not have to be threaded one by one. The strip is folded in half twice, giving a stack of four layers, each of which will become a flag. Two straight cuts take off the bottom corners of the stack, and once the strip is opened, every fold leaves a notch between flags. At the top the flags are joined by an unbroken band: the cut starts a third of the height from the top so as not to touch it.\n\nThen a thread is laid along the top edge and a narrow strip of the top is folded over it, so the thread ends up inside the fold and the white back lies above the flags as an even hem. The flags stay on the thread without glue and do not slide, because they are all parts of one strip. A long garland is made of several strips on one thread, with knots tied between the strips.',
    ),
    ...widget(
      'play-flag',
      'fold.player',
      model('garland-flag'),
      bi('Гирлянда складывается за шесть шагов и несколько минут, а каждая полоска даёт сразу четыре флажка, поэтому гирлянда через всю комнату складывается за один вечер.', 'The garland takes six steps and a few minutes, and every strip gives four flags at once, so a garland across a whole room is folded in one evening.'),
      bi('Найдите на схеме шестой шаг, где верхнюю полосу загибают на нитку, и нажмите над ним «Смотреть сборку»: трёхмерная модель покажет, как нитка оказывается внутри сгиба. На третьем шаге самопроверка показывает рез, начатый слишком высоко.', 'Find the sixth step in the diagram, where the top band is folded over the thread, and press «Смотреть сборку» above it: the 3D model shows how the thread ends up inside the fold. At the third step the self-check shows a cut started too high.'),
      bi('Чередуйте полоски двух цветов и завязывайте между полосками узелки: тогда полоски не сползут к середине, даже если гирлянда висит наклонно.', 'Alternate strips of two colours and tie knots between the strips: then the strips do not slide to the middle even if the garland hangs at a slant.'),
    ),
    text(
      'weave',
      'Гирлянде нужна нитка, а две модели ниже держатся друг за друга сами. Это [[origami.paper-weaving|плетение из бумаги]]: сложенные пополам полоски проходят одна сквозь другую, как нитки в ткани, и каждая полоска оказывается зажата слоями соседней. Клея здесь тоже нет, а держит модель то же трение бумаги о бумагу, что и замок конверта, только распределено оно по всему плетёному квадрату, а не собрано в одном углу.\n\nПлетёное сердечко делают из двух одинаковых деталей разного цвета со скруглёнными концами. Каждую деталь складывают пополам и надрезают от сгиба двумя надрезами, так что у сгиба получаются три полоски, сложенные вдвое. Потом детали ставят под прямым углом и плетут: первую полоску одной детали продевают в полоску другой, саму её продевают в следующую, и так попеременно, поэтому в готовом квадрате клетки двух цветов чередуются, как на шахматной доске. Такие сердечки — ремесло Дании, Норвегии и северной Германии, по-датски их называют julehjerte, «рождественское сердце». Самые старые из известных плетёных сердечек сделал Ганс Христиан Андерсен в 1860 году, а самое раннее известное изображение ёлки, украшенной ими, относится к 1901 году.',
      'A garland needs a thread, while the two models below hold on to each other by themselves. This is [[origami.paper-weaving|paper weaving]]: strips folded in half pass through each other like the threads of a cloth, and each strip is gripped by the layers of its neighbour. There is no glue here either, and the model is held by the same friction of paper on paper as the envelope’s lock, except that it is spread over the whole woven square instead of gathered in one corner.\n\nA woven heart is made of two identical pieces of different colours with rounded ends. Each piece is folded in half and slit twice from the fold, so that three strips folded double form at the fold. Then the pieces are placed at a right angle and woven: the first strip of one piece is passed into a strip of the other, then passed itself through the next one, and so on alternately, so the cells of the finished square alternate in colour like a chessboard. Such hearts are a craft of Denmark, Norway and northern Germany; in Danish they are called julehjerte, “Christmas heart”. The oldest known woven hearts were made by Hans Christian Andersen in 1860, and the earliest known picture of a Christmas tree decorated with them dates from 1901.',
    ),
    ...widget(
      'play-heart',
      'fold.player',
      model('woven-heart', { mode: 'build' }),
      bi('Сердечко открывается в режиме сборки: детали красная и белая, поэтому в каждой клетке видно, какая полоска лежит снаружи, а какая прошла внутрь.', 'The heart opens in build mode: the pieces are red and white, so in every cell you can see which strip lies outside and which went inside.'),
      bi('«Дальше» показывает следующий шаг: сложить детали, надрезать, сплести и повернуть сердечко лопастями вверх. Поверните модель на шаге плетения, чтобы увидеть, что полоска каждый раз проходит между двумя слоями соседней, а не просто ложится сверху.', '«Next» shows the next step: fold the pieces, slit them, weave and turn the heart lobes up. Rotate the model at the weaving step to see that each time a strip passes between the two layers of its neighbour instead of simply lying on top.'),
      bi('Для первого сердечка берите плотную бумагу: тонкая рвётся у концов надрезов, когда полоски раскрывают, чтобы продеть в них соседние.', 'For your first heart take fairly stiff paper: thin paper tears at the ends of the slits when the strips are opened to pass their neighbours through.'),
    ),
    text(
      'froebel',
      'Звезду Фрёбеля плетут из четырёх одинаковых полосок, ширина которых составляет от 1/25 до 1/30 длины. Каждую полоску складывают пополам, а потом вставляют полоски одну в другую по кругу: красная обнимает синюю, синяя жёлтую, жёлтая зелёную, а концы зелёной проходят в петлю красной. Когда концы затягивают, в середине получается плотный квадрат, с которого начинается звезда. Верхние слои концов перегибают поверх узла ещё раз по кругу, и над ним ложится второй такой же квадрат, который запирает первый. Затем из концов складывают восемь плоских зубцов, по четыре с каждой стороны звезды: каждый конец дважды перегибают под углом 45° и заправляют под квадрат. Оставшиеся восемь концов сворачивают кульками вокруг пальца или карандаша, и над каждой стороной звезды встают четыре объёмных луча. Если остановиться на плоских зубцах, получится плоская восьмиконечная звезда.\n\nЗвезда носит имя Фридриха Фрёбеля (1782–1852), основателя детского сада, который учил детей складывать бумагу. Саму звезду он, скорее всего, не придумывал: её описания известны по меньшей мере с XIX века, например в немецкой книге для детей 1891 года, а общим названием в Германии «звезда Фрёбеля» стала с 1960-х годов. По традиции готовые звёзды окунали в воск и посыпали блёстками.',
      'The Fröbel star is woven from four identical strips whose width is 1/25 to 1/30 of their length. Each strip is folded in half, and then the strips are slotted into each other in a ring: red embraces blue, blue embraces yellow, yellow embraces green, and the ends of green pass through the loop of red. When the ends are pulled tight, a firm square forms in the middle, and the star starts from it. The top layers of the ends are folded over the knot once more in a ring, and a second square just like it lies on top and locks the first. Then eight flat points are folded from the ends, four on each face of the star: each end is turned twice at 45° and tucked under the square. The remaining eight ends are rolled into cones round a finger or a pencil, and four three-dimensional points stand over each face of the star. If you stop after the flat points, you get a flat eight-pointed star.\n\nThe star is named after Friedrich Fröbel (1782–1852), the founder of the kindergarten, who taught children to fold paper. He most likely did not invent the star itself: instructions for it are known at least from the nineteenth century, for example in a German children’s book of 1891, and “Fröbel star” has been its common name in Germany since the 1960s. Traditionally the finished stars were dipped in wax and sprinkled with glitter.',
    ),
    ...widget(
      'play-froebel',
      'fold.player',
      model('froebel-star', { mode: 'build' }),
      bi('Звезда открывается в режиме сборки и проходит весь путь: узел, второй квадрат, восемь плоских зубцов и восемь кульков. Полоски окрашены в четыре цвета, хотя настоящую звезду обычно складывают из одноцветных: так видно, какая полоска где лежит.', 'The star opens in build mode and goes the whole way: the knot, the second square, eight flat points and eight cones. The strips are coloured in four colours, although a real star is usually folded from strips of one colour: this way you can see which strip lies where.'),
      bi('«Дальше» показывает следующий шаг. Когда узел готов, поверните его и посмотрите на четыре клетки в середине: в каждой сверху лежит своя полоска, потому что кольцо, в котором каждая полоска обнимает соседнюю, нельзя сложить стопкой. На шагах с зубцами следите, под какой слой уходит конец полоски, а после переворота те же зубцы складываются на обратной стороне.', '«Next» shows the next step. Once the knot is done, rotate it and look at the four cells in its middle: a different strip lies on top in each, because a ring in which every strip embraces its neighbour cannot be laid as a stack. In the steps with points, watch which layer the end of the strip goes under, and after the turn the same points are folded on the back.'),
      bi('Если узел вышел рыхлым, лучи потом не встанут ровно: затяните все восемь концов, прежде чем складывать первый зубец, и проверьте, что сгибы полосок лежат точно по сторонам квадрата. Звезда в схеме курса занимает около сорока минут, поэтому для первой попробуйте полоски шириной 1,5–2 см: с ними легче, чем с тонкими.', 'If the knot came out loose, the points will not stand evenly later: pull all eight ends tight before folding the first flat point, and check that the folds of the strips lie exactly along the sides of the square. The star of the course diagram takes about forty minutes, so for your first one try strips 1.5–2 cm wide: they are easier than thin ones.'),
    ),
    quiz('check', 'origami.q.m04-lock', 'origami.q.m04-garland', 'origami.q.m04-weave'),
    summary(
      'Ёлочные игрушки каталога складываются из одного листа знакомыми складками: диагонали и отметки находят опорные точки, углы ложатся к ним, а изнанка листа даёт второй цвет там, где нужны белая опушка или золотой колпачок. Замок — складка, которая держит модель без клея трением бумаги о бумагу, как угол конверта под нижним клапаном. Гирлянда — цепочка моделей на нитке; в гирлянде курса флажки вырезаны из одной полоски, и загнутая кромка держит их на нитке. Плетёное сердечко и звезда Фрёбеля держатся без нитки и без клея, потому что их сложенные пополам полоски проходят одна сквозь другую и каждая зажата слоями соседней. Гирлянда и конфета уже потребовали ножниц, а в следующем уроке резы по сложенной бумаге станут главным приёмом: из одного разреза выйдет снежинка.',
      'The tree decorations of the catalogue are folded from one sheet with familiar folds: diagonals and marks find the reference points, corners are laid on them, and the back of the sheet gives a second colour where a white brim or a gold cap is needed. A lock is a fold that holds a model without glue by the friction of paper on paper, like the envelope’s corner under the bottom flap. A garland is a chain of models on a thread; in the course’s garland the flags are cut from one strip, and the folded hem holds them on the thread. The woven heart and the Fröbel star hold without a thread and without glue, because their strips, folded in half, pass through each other and each is gripped by the layers of its neighbour. The garland and the sweet already needed scissors, and in the next lesson cuts through folded paper become the main technique: one cut will make a snowflake.',
    ),
  ],
};
