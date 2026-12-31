// Module 4, lesson 3 «Ёлочные игрушки, подарок и гирлянда». Core idea: the
// decorations and characters of the New Year catalogue are folded from one
// square with the moves of modules 1–2 and of the star lesson; two new ideas
// keep them in use: the lock, which closes the gift envelope without glue, and
// the garland, which holds a row of flags on a thread. Introduces the lock and
// the garland. Every model here is described from its own .ts file in
// models/new-year/; the lesson makes no historical claims, and its sources
// are the diagram notation and the design reference the course relies on.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, model, options, quiz, summary, text, widget } from './shared';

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
    bi('Вы повесили гирлянду из двадцати флажков через всю комнату, а через час все флажки съехали к середине нитки. Что поможет?', 'You hung a garland of twenty flags across the room, and an hour later all the flags had slid to the middle of the thread. What will help?'),
    options(
      [bi('Завязать между флажками узелки, чтобы каждый держался на своём месте.', 'Tie knots between the flags so that each stays in its place.'), bi('Провисающая нитка наклонна у краёв, и флажок, который держится на ней одним трением полоски о нитку, сползает к самой низкой точке. Узелки по обе стороны флажка останавливают его.', 'A sagging thread slopes near the ends, and a flag held on it only by the friction of its strip against the thread slides to the lowest point. Knots on both sides of a flag stop it.')],
      [bi('Склеить флажки друг с другом.', 'Glue the flags to each other.'), bi('Флажки висят на расстоянии друг от друга и не касаются, так что склеивать нечего. Держать их на месте должна сама нитка.', 'The flags hang apart and do not touch, so there is nothing to glue. The thread itself must keep them in place.')],
      [bi('Натянуть нитку как можно туже.', 'Pull the thread as tight as possible.'), bi('Совсем без провиса нитку через комнату не натянуть, а лёгкий наклон у краёв всё равно сдвинет флажки к середине.', 'A thread across a room cannot be pulled with no sag at all, and the slight slope near the ends still moves the flags to the middle.')],
    ),
    ['origami.garland'],
  ),
];

export const decorations: Lesson = {
  id: 'origami.decorations',
  block: 'origami',
  title: bi('Ёлочные игрушки, подарок и гирлянда', 'Tree decorations, a gift and a garland'),
  summary: bi(
    'Ёлочный шар, колокольчик, снеговик и Санта складываются из одного квадрата теми складками, которые вы уже знаете. Урок показывает, как в этих моделях повторяются приёмы первых модулей и урока о звёздах, а потом вводит два новых понятия: замок, который закрывает конверт для подарка без клея, и гирлянду, на которой флажки держатся на нитке.',
    'A tree bauble, a bell, a snowman and Santa are folded from one square with folds you already know. The lesson shows how these models repeat the moves of the first modules and of the star lesson, and then introduces two new ideas: the lock, which closes a gift envelope without glue, and the garland, on which flags stay on a thread.',
  ),
  introduces: ['origami.lock', 'origami.garland'],
  uses: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.landmark', 'origami.flap', 'origami.layer', 'origami.strip-folding'],
  tier: 'core',
  minutes: 25,
  sources: {
    en: [
      { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
      { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
    ],
    ru: [
      { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
      { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
    ],
  },
  sections: [
    text(
      'idea',
      'Звезда на макушке есть, а ветки ёлки пока пустые. Ёлочные игрушки каталога складываются из одного квадрата за пять–семь шагов, и в каждой из них вы узнаете знакомые складки: диагонали, которые находят центр, углы, сложенные к центру, и кончик, отогнутый по отмеченной линии, как луч звезды. В этом уроке вы сложите четыре игрушки, а потом две модели, которые держатся без клея: конверт для подарка и флажок для гирлянды.',
      'The star is on top, but the branches of the tree are still bare. The tree decorations of the catalogue are folded from one square in five to seven steps, and in each of them you will recognise familiar folds: diagonals that find the centre, corners folded to the centre, and a tip turned back along a marked line, like the point of a star. In this lesson you fold four decorations, and then two models that hold without glue: a gift envelope and a garland flag.',
      'hook',
    ),
    text(
      'bauble',
      'Ёлочный шар начинается так же, как звезда из квадрата: обе диагонали намечают, чтобы найти центр, и оба верхних угла складывают к центру, так что верх становится острым, как крыша домика. Нижние углы складывают не до центра, а на половину этой глубины: сначала их складывают к центру и разворачивают, чтобы отметить точки на диагоналях, а потом складывают до этих точек, и низ шара закругляется. После переворота верхний угол складывают вниз, и маленький треугольник наверху становится колпачком, за который шар вешают на ёлку.\n\nКолокольчик складывают иначе, от четвертей верхнего края. Боковые края заводят внутрь по наклонным линиям, и квадрат становится трапецией, широкой внизу; верхние углы отгибают назад, чтобы купол стал покатым, а нижний край поднимают вверх, и внизу появляется белый ободок, потому что у края видна белая сторона листа.',
      'The bauble starts like the star from a square: both diagonals are creased to find the centre, and both top corners are folded to the centre, so the top becomes pointed like the roof of a house. The bottom corners are folded not to the centre but half as deep: first they are folded to the centre and unfolded to mark points on the diagonals, then they are folded to those points, and the bottom of the bauble rounds off. After turning over, the top corner is folded down, and the small triangle at the top becomes the cap by which the bauble hangs on the tree.\n\nThe bell is folded differently, from the quarter marks of the top edge. The side edges are turned in along slanted lines, and the square becomes a trapezoid, wide at the bottom; the top corners are turned back so that the dome slopes, and the bottom edge is folded up, giving a white rim at the bottom, because the white side of the sheet shows at the edge.',
    ),
    ...widget(
      'play-bauble',
      'fold.player',
      model('bauble'),
      bi('Схема ёлочного шара показывает все семь шагов. Сравните её с четырёхлучевой звездой из прошлого урока: первые два шага у них почти одинаковые.', 'The diagram of the bauble shows all seven steps. Compare it with the four-point star of the last lesson: their first two steps are almost the same.'),
      bi('Прокрутите схему до шага, который непонятен, и нажмите «Смотреть сборку». В сборке «Дальше» и «Назад» переходят между шагами, а после каждого шага модель спрашивает «Ваша модель выглядит так?»; ответ «Нет, иначе» открывает типичные ошибки этого шага.', 'Scroll the diagram to the step that is unclear and press «Смотреть сборку». In the build «Next» and «Back» move between steps, and after each step the model asks «Does yours look like this?»; the answer «No, different» opens the typical mistakes of that step.'),
      bi('Следите за четвёртым шагом: нижние углы складывают только до отмеченных точек на диагоналях, а не до центра. Угол, сложенный до самого центра, — одна из типичных ошибок этого шага, и самопроверка покажет, что с ним не так.', 'Watch the fourth step: the bottom corners are folded only to the marked points on the diagonals, not to the centre. A corner folded all the way to the centre is one of the typical mistakes of this step, and the self-check shows what is wrong with it.'),
    ),
    ...widget(
      'play-bell',
      'fold.player',
      model('bell'),
      bi('Колокольчик складывается за пять шагов. Белый ободок внизу получается сам, когда нижний край поднимают вверх: на сгибе видна белая сторона листа.', 'The bell takes five steps. The white rim at the bottom appears by itself when the bottom edge is folded up: the white side of the sheet shows at the fold.'),
      bi('Схема открывается так же, как у шара. В сборке переключатель «Просвет» делает бумагу полупрозрачной, и видно, где боковые края ушли под купол.', 'The diagram opens the same way as the bauble’s. In the build the switch «Просвет» makes the paper translucent, so you can see where the side edges went under the dome.'),
      bi('Для колокольчика хорошо подходит золотая фольга: купол блестит, а белый ободок выделяется на нём ярче.', 'Gold foil suits the bell well: the dome shines, and the white rim stands out more brightly on it.'),
    ),
    text(
      'characters',
      'Персонажи каталога складываются такими же несложными складками. Снеговик белый, потому что его складывают белой стороной наружу; голова у него вырастает над туловищем благодаря ступеньке: верх листа складывают вниз на туловище и поднимают обратно не до конца, так что между головой и туловищем остаётся складка. Санта начинается с квадрата цветной стороной вверх, поставленного на угол: верхний угол складывают к центру, и белая изнанка образует колпак с опушкой, а потом его вершину поднимают по отмеченной линии, как кончик луча, и над белой опушкой выходит цветной колпак.',
      'The characters of the catalogue are folded with equally simple folds. The snowman is white because it is folded with the white side out; its head rises above the body thanks to a step: the top of the sheet is folded down onto the body and lifted back not all the way, so that a fold remains between the head and the body. Santa starts from a square colour side up, standing on a corner: the top corner is folded to the centre, and the white underside forms a cap with a trim, then its tip is lifted along a marked line, like the tip of a point, and a coloured cap comes out above the white trim.',
    ),
    ...widget(
      'play-snowman',
      'fold.player',
      model('snowman-flat', { mode: 'build' }),
      bi('Снеговик открывается в режиме сборки, потому что ступеньку между головой и туловищем лучше видно в трёхмерной модели.', 'The snowman opens in build mode, because the step between the head and the body shows better in the 3D model.'),
      bi('«Дальше» показывает следующий шаг. На шестом шаге поверните модель боком, и вы увидите ступеньку: два слоя бумаги, сложенные зигзагом. «Схема» возвращает к плоской схеме.', '«Next» shows the next step. At the sixth step turn the model sideways, and you will see the step: two layers of paper folded in a zigzag. «Схема» returns to the flat diagram.'),
      bi('Если вместе с крышей назад загнулся и низ туловища, на шестом шаге сложили все слои сразу, а отгибать нужно только крышу, которая лежит сзади. Эта ошибка тоже есть в самопроверке шага.', 'If the bottom of the body folded back together with the roof, all layers were folded at once at step 6, while only the roof lying behind should be folded. This mistake is in the step’s self-check too.'),
    ),
    ...widget(
      'play-santa',
      'fold.player',
      model('santa-claus'),
      bi('Санта складывается за шесть шагов, и колпак с опушкой получается из одного угла квадрата.', 'Santa takes six steps, and the cap with its trim comes from one corner of the square.'),
      bi('Прокрутите схему до третьего и четвёртого шагов: там вершину колпака сначала отмечают поперечной линией, а потом поднимают по ней. Нажмите «Смотреть сборку», чтобы увидеть это в трёхмерной модели.', 'Scroll the diagram to the third and fourth steps: there the tip of the cap is first marked with a cross line and then lifted along it. Press «Смотреть сборку» to see this in the 3D model.'),
      bi('Это тот же приём, что у лучей звезды: отметить линию на треугольнике и отогнуть вершину так, чтобы линия легла на край. Ангел и олень в практике модуля начинаются со складок воздушного змея из второго модуля.', 'This is the same technique as for the points of a star: mark a line on the triangle and turn the tip so that the line lies on the edge. The angel and the deer in the module practice start with the kite folds of module 2.'),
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
      '[[origami.garland|Гирлянда]] в оригами — цепочка одинаковых моделей на нитке, закреплённых без клея. Флажок гирлянды курса — квадрат, сложенный пополам по диагонали в треугольник, длинной стороной вверх. Нитку кладут вдоль длинной стороны, и полоску вдоль неё загибают вниз, так что нитка оказывается внутри сгиба. Опорной точкой для этой складки служит линия первого шага: середина верхнего края ложится на неё на четверти пути к нижнему углу.\n\nНа нитке флажок держится только трением полоски о нитку, и на провисающей гирлянде флажки сползают к середине. Поэтому между флажками завязывают узелки, а расстояние между ними отмеряют заранее.',
      'A [[origami.garland|garland]] in origami is a chain of identical models on a thread, fixed without glue. The course’s garland flag is a square folded in half along the diagonal into a triangle, long side up. The thread is laid along the long side, and the strip along it is folded down, so the thread ends up inside the fold. The landmark for this fold is the crease of the first step: the middle of the top edge is laid on it a quarter of the way to the bottom corner.\n\nOn the thread a flag holds only by the friction of its strip against the thread, and on a sagging garland the flags slide to the middle. So knots are tied between the flags, and the spacing is measured in advance.',
    ),
    ...widget(
      'play-flag',
      'fold.player',
      model('garland-flag'),
      bi('Флажок складывается за четыре шага и пару минут, поэтому гирлянда из десятка флажков складывается за один вечер.', 'The flag takes four steps and a couple of minutes, so a garland of a dozen flags is folded in one evening.'),
      bi('Найдите на схеме четвёртый шаг, где полоску загибают на нитку, и нажмите над ним «Смотреть сборку»: трёхмерная модель покажет, как нитка оказывается внутри сгиба.', 'Find the fourth step in the diagram, where the strip is folded over the thread, and press «Смотреть сборку» above it: the 3D model shows how the thread ends up inside the fold.'),
      bi('Чередуйте флажки двух цветов и завязывайте между ними узелки: тогда флажки не сползут, даже если гирлянда висит наклонно.', 'Alternate flags of two colours and tie knots between them: then the flags do not slide even if the garland hangs at a slant.'),
    ),
    quiz('check', 'origami.q.m04-lock', 'origami.q.m04-garland'),
    summary(
      'Ёлочные игрушки и персонажи каталога складываются из одного квадрата знакомыми складками: диагонали находят центр, углы ложатся к нему, а кончики отгибают по отмеченной линии. Замок — складка, которая держит модель без клея трением бумаги о бумагу, как угол конверта под нижним клапаном. Гирлянда — цепочка моделей на нитке, и узелки между ними держат расстояние. В следующем уроке бумагу будут не только складывать, но и резать: из одного разреза выйдет снежинка.',
      'The tree decorations and characters of the catalogue are folded from one square with familiar folds: diagonals find the centre, corners are laid on it, and tips are turned back along a marked line. A lock is a fold that holds a model without glue by the friction of paper on paper, like the envelope’s corner under the bottom flap. A garland is a chain of models on a thread, and knots between them keep the spacing. In the next lesson paper is not only folded but also cut: one cut will make a snowflake.',
    ),
  ],
};
