// Module 3, lesson 1 «Модуль: клапан и карман». Core idea: a modular model
// is assembled from identical units, each folded from its own sheet; a unit
// holds its neighbours with its tabs and is held by them through its pockets.
// Living model: two Sonobe units, the learner pushes a tab into a pocket and
// pulls (fold.assembly with units: 2).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options, quiz, summary, text, widget } from './shared';

export const UNIT_IDEA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m03-why-holds',
    bi('Шесть модулей сложили в куб без клея, и куб не разваливается, когда его берут в руки. Что удерживает модули вместе?', 'Six units have been put together into a cube without glue, and the cube does not fall apart when it is picked up. What holds the units together?'),
    options(
      [bi('Клапан каждого модуля сидит в кармане соседа, и трение бумаги о бумагу держит его там, а сам модуль держат клапаны соседей.', 'Each unit’s tab sits in a neighbour’s pocket, where paper rubbing on paper holds it, and the unit itself is held by its neighbours’ tabs.'), bi('Каждый модуль одновременно держит соседей своими клапанами и держится в их карманах, поэтому вся сборка замкнута сама на себя.', 'Each unit holds its neighbours with its tabs and is held in their pockets at the same time, so the whole assembly locks onto itself.')],
      [bi('Бумагу сжимают складки: согнутый лист пружинит и прижимается к соседнему листу, как прищепка.', 'The creases squeeze the paper: a folded sheet springs back and presses against the next sheet like a peg.'), bi('Упругость складок слабая и сама по себе модули не удержит. Держит то, что клапан вставлен между слоями соседнего модуля и трётся о них.', 'The springiness of creases is weak and would not hold the units on its own. What holds is that the tab sits between the layers of the neighbouring unit and rubs against them.')],
      [bi('Модули держатся, потому что сложены из одного большого листа и связаны общими краями.', 'The units hold because they are folded from one large sheet and joined along common edges.'), bi('Каждый модуль сложен из своего отдельного листа: в этом и состоит модульное складывание. Общих краёв между модулями нет.', 'Each unit is folded from a separate sheet of its own: that is what modular folding means. The units share no edges.')],
    ),
    ['origami.unit', 'origami.tab-pocket'],
  ),
  mcq(
    'origami.q.m03-depth',
    bi('В живой модели клапан вставили в карман на четверть его длины и потянули модули в разные стороны. Что произойдёт?', 'In the living model the tab was pushed a quarter of its length into the pocket, and the units were pulled apart. What happens?'),
    options(
      [bi('Клапан выскользнет: бумага соприкасается на маленьком участке, и трения не хватает.', 'The tab slips out: the paper touches over a small area, and there is not enough friction.'), bi('Чем глубже клапан сидит в кармане, тем больше площадь, на которой бумага трётся о бумагу. На четверти длины этой площади мало.', 'The deeper the tab sits in the pocket, the larger the area over which paper rubs on paper. At a quarter of its length that area is small.')],
      [bi('Клапан удержится, потому что для замка важна форма кармана, а не глубина, на которую входит клапан.', 'The tab holds, because the shape of the pocket matters for the lock, not how deep the tab goes in.'), bi('Форма кармана направляет клапан, но держит его трение, а оно растёт вместе с глубиной. Мелко вставленный клапан выходит при первом же рывке.', 'The shape of the pocket guides the tab, but friction holds it, and friction grows with depth. A shallow tab comes out at the first pull.')],
      [bi('Карман порвётся, потому что клапан упирается в его край.', 'The pocket tears, because the tab presses against its edge.'), bi('Карман рвётся, когда клапан силой загоняют глубже, чем позволяет складка. Неглубокий клапан ничему не мешает и выходит наружу.', 'A pocket tears when a tab is forced deeper than its crease allows. A shallow tab gets in nobody’s way and simply comes out.')],
    ),
    ['origami.tab-pocket'],
  ),
];

export const unitIdea: Lesson = {
  id: 'origami.unit-idea',
  block: 'origami',
  title: bi('Модуль: клапан и карман', 'The unit: tab and pocket'),
  summary: bi(
    'Модульная модель собирается из одинаковых деталей, каждая из которых сложена из своего листа. Деталь называют модулем: у неё есть клапаны, которые входят в карманы соседей, и карманы, в которые входят клапаны соседей, поэтому сборка держится без клея. В уроке вы вставите клапан в карман на живой модели и увидите, от чего зависит прочность замка.',
    'A modular model is assembled from identical pieces, each folded from its own sheet. Such a piece is called a unit: it has tabs that go into its neighbours’ pockets and pockets that take its neighbours’ tabs, so the assembly holds without glue. In this lesson you push a tab into a pocket on a living model and see what makes the lock strong.',
  ),
  introduces: ['origami.unit', 'origami.tab-pocket'],
  uses: ['origami.flap', 'origami.layer', 'origami.sheet'],
  tier: 'core',
  minutes: 20,
  sources: src([M.modular, M.sonobe], [M.ruModular, M.sonobe]),
  sections: [
    text(
      'idea',
      'Возьмите шесть одинаковых квадратиков бумаги. Через полчаса из них получится куб, который можно подбросить и поймать, и в нём не будет ни капли клея. Из двенадцати таких же квадратиков выходит звезда с восемью лучами, а из тридцати — колючий шар размером с апельсин. Секрет в том, что каждая деталь одновременно держит соседей и держится сама.\n\nДо сих пор каждая модель курса складывалась из одного листа. В этом модуле листов много, и каждый из них складывают одинаково. Такую деталь называют [[origami.unit|модулем]], а модель из модулей — модульной.',
      'Take six identical squares of paper. Half an hour later they will be a cube that you can toss and catch, with not a drop of glue in it. Twelve such squares make a star with eight points, and thirty make a spiky ball the size of an orange. The secret is that every piece holds its neighbours and is held by them at the same time.\n\nUntil now every model of the course was folded from one sheet. In this module there are many sheets, and each of them is folded in the same way. Such a piece is called a [[origami.unit|unit]], and a model made of units is called modular.',
      'hook',
    ),
    text(
      'tab-pocket',
      'Во втором модуле вы познакомились с клапаном: так называется часть бумаги, которую можно отогнуть отдельно от остальной модели. У модуля клапаны особого назначения: их вставляют в соседний модуль. Место, куда входит клапан, — щель между двумя слоями бумаги соседа, и её называют карманом. Пару «[[origami.tab-pocket|клапан и карман]]» стоит запомнить, потому что на ней держится каждая модульная модель курса.\n\nКлапан в кармане держит трение. Бумага шершавая, и когда два листа плотно прижаты друг к другу, сдвинуть один относительно другого трудно. Чем глубже клапан сидит в кармане, тем больше площадь, по которой бумага трётся о бумагу, и тем прочнее замок. Поэтому в схемах модулей карманы делают глубокими, а клапаны длинными.\n\nОдин замок сам по себе слабый, и два модуля легко разъединить. Прочность сборке даёт то, что замков много и они замыкаются в кольцо: модуль A держит модуль B, тот держит C, а C держит A. Чтобы вынуть один модуль, пришлось бы одновременно разжать все замки вокруг него.',
      'Module 2 introduced the flap: a part of the paper that can be swung away from the rest of the model on its own. A unit has flaps with a special job: they go into the neighbouring unit. The place a flap goes into is a slit between two layers of the neighbour’s paper, called a pocket. The pair “[[origami.tab-pocket|tab and pocket]]” is worth remembering, because every modular model of the course holds by it. A flap made to go into a pocket is called a tab.\n\nFriction holds a tab in its pocket. Paper is rough, and when two sheets are pressed together firmly, it is hard to slide one over the other. The deeper the tab sits in the pocket, the larger the area over which paper rubs on paper, and the stronger the lock. That is why unit diagrams make the pockets deep and the tabs long.\n\nOne lock on its own is weak, and two units come apart easily. An assembly gets its strength from having many locks that close into a ring: unit A holds unit B, B holds C, and C holds A. To take one unit out you would have to open all the locks around it at once.',
    ),
    ...widget(
      'lock',
      'fold.assembly',
      { model: 'origami.model.sonobe-cube-6', mode: 'watch', units: 2 },
      bi('Живая модель «Замок» показывает два модуля Сонобе, которые вы будете складывать в следующем уроке. Левый модуль неподвижен, у правого виден клапан. Его можно вставить в карман левого модуля на разную глубину и потом потянуть модули в разные стороны: модель покажет, удержится ли клапан. Карман подсвечен, а слои бумаги вокруг него разведены, чтобы было видно, куда входит клапан.', 'The living model “Lock” shows two Sonobe units, the kind you will fold in the next lesson. The left unit stays still, and the right one shows its tab. You can push the tab into the left unit’s pocket to different depths and then pull the units apart: the model shows whether the tab holds. The pocket is highlighted, and the layers of paper around it are drawn slightly apart so that you can see where the tab goes.'),
      bi('Перетащите правый модуль к левому, пока кончик клапана не войдёт в карман. Ползунок «Глубина» показывает, на какую долю длины клапан вошёл в карман. Нажмите «Потянуть», и модель потянет модули в разные стороны. Попробуйте глубину в четверть, в половину и на всю длину клапана. Модель можно вращать, перетаскивая её, и приближать колёсиком или жестом.', 'Drag the right unit towards the left one until the tip of the tab enters the pocket. The “Depth” slider shows how much of the tab’s length is in the pocket. Press “Pull”, and the model pulls the units apart. Try a quarter, a half and the full length of the tab. You can rotate the model by dragging it and zoom with the wheel or a pinch.'),
      bi('Вы видели, что клапан, вставленный до конца, держится, а вставленный на четверть выскальзывает. Помните об этом, когда будете собирать настоящие модули: клапан нужно задвигать в карман до упора, пока его кончик не упрётся в дно кармана.', 'You saw that a tab pushed all the way in holds, while one pushed in a quarter of the way slips out. Remember this when you assemble real units: push the tab into the pocket until its tip reaches the bottom of the pocket.'),
    ),
    quiz('check', 'origami.q.m03-why-holds', 'origami.q.m03-depth'),
    summary(
      'Модуль — одинаковая деталь из отдельного листа. Клапаны модуля входят в карманы соседей, то есть в щели между их слоями, и держатся трением, которое растёт с глубиной. Сборка прочна потому, что замки замыкаются в кольцо и каждый модуль держат несколько соседей. В следующем уроке вы сложите самый известный модуль — модуль Сонобе.',
      'A unit is an identical piece made from a separate sheet. A unit’s tabs go into its neighbours’ pockets, the slits between their layers, and are held there by friction that grows with depth. An assembly is strong because the locks close into a ring and several neighbours hold each unit. In the next lesson you fold the best-known unit of all, the Sonobe unit.',
    ),
  ],
};
