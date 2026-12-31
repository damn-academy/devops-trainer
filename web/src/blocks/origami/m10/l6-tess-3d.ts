// Module 10, lesson 6 «Плоские и объёмные тесселяции» (plan §7, module 10,
// item 6): flat and locked against three-dimensional and opening; the works
// of Ron Resch, David Huffman and Chris Palmer described in words with links
// only (plan §11: no diagrams or crease patterns of modern authors).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, callout, match, mcq, options, quiz, text } from './kit';
import { M10S, src } from './sources';

export const TESS3D_QUIZ: QuizItem[] = [
  match(
    'origami.q.m10-3d-kinds',
    bi('Сопоставьте тесселяцию с тем, какой она получается после складывания', 'Match each tessellation with what it is like once folded'),
    [
      [bi('сетка из четырёх квадратных поворотов', 'a grid of four square twists'), bi('ложится плоско, слои сцеплены, и расправить лист можно только с трудом', 'lies flat, its layers interlock, and the sheet spreads out again only with effort')],
      [bi('складка Миуры', 'the Miura fold'), bi('остаётся рельефом и раскрывается в плоский лист одним движением', 'stays a relief and opens into a flat sheet in one motion')],
      [bi('бомбочковый цилиндр', 'the waterbomb tube'), bi('объёмная труба, которая сжимается и пружинит', 'a 3D tube that squashes and springs back')],
    ],
    ['origami.flat-vs-3d-tessellation'],
    bi(
      'Плоская тесселяция после складывания лежит в плоскости, и её ступеньки заперты друг другом, а объёмная остаётся рельефом, грани которого стоят под углом.',
      'A flat tessellation lies in a plane once folded, its pleats locking each other, while a 3D one stays a relief whose faces stand at angles.',
    ),
  ),
  mcq(
    'origami.q.m10-3d-locked',
    bi(
      'Сложенную сетку квадратных поворотов пытаются расправить обратно в ровный квадрат. Что мешает?',
      'Someone tries to spread a folded grid of square twists back into a flat square. What stands in the way?',
    ),
    options(
      [
        bi('Слои поворотов сцеплены: чтобы их разнять, бумагу приходится сгибать вне складок.', 'The layers of the twists interlock: to separate them, the paper has to be bent away from the creases.'),
        bi('Плоская тесселяция заперта: из сложенного вида её нельзя развернуть, не согнув бумагу там, где складок нет.', 'A flat tessellation is locked: from the folded form it cannot be opened without bending the paper where there are no creases.'),
      ],
      [
        bi('Ничего: тянуть за края, и лист раскроется, как складка Миуры.', 'Nothing: pull the edges, and the sheet opens like the Miura fold.'),
        bi('Так раскрываются объёмные узоры вроде Миуры, а у плоской сетки поворотов слои сцеплены друг с другом.', 'That is how 3D patterns like the Miura fold open, while the layers of a flat grid of twists interlock.'),
      ],
      [
        bi('Бумага слиплась от того, что складки сильно проглажены.', 'The paper has stuck together because the creases are pressed hard.'),
        bi('Проглаженная складка делает слои плотнее, но не склеивает их; мешает то, как слои лежат друг в друге.', 'A pressed crease makes the layers tighter but does not glue them; what stands in the way is how the layers lie inside each other.'),
      ],
    ),
    ['origami.flat-vs-3d-tessellation'],
    bi(
      'Тесселяции Фудзимото обычно складываются плоско и заперты, а большинство тесселяций Хаффмана объёмные и раскрываются по своим складкам, не сгибая бумагу между ними.',
      'Fujimoto’s tessellations usually fold flat and are locked, while most of Huffman’s are three-dimensional and open along their creases without bending the paper between them.',
    ),
  ),
  mcq(
    'origami.q.m10-3d-rights',
    bi(
      'Вам понравилась тесселяция современного автора, и вы хотите показать её в своей подборке. Как правильно поступить?',
      'You like a tessellation by a modern author and want to show it in your own collection. What is the right thing to do?',
    ),
    options(
      [
        bi('Описать работу словами и дать ссылку на книгу или сайт автора.', 'Describe the work in words and link to the author’s book or site.'),
        bi('Права на модель и на её чертёж принадлежат автору, поэтому чужие схемы и чертежи складок не перерисовывают, а отсылают к оригиналу.', 'The rights to a model and its drawing belong to its author, so other people’s diagrams and crease drawings are not redrawn but referred to in the original.'),
      ],
      [
        bi('Перерисовать чертёж складок своими линиями: тогда это ваша работа.', 'Redraw the crease drawing in your own lines: then it is your work.'),
        bi('Перерисованный чертёж — производная работа, и права на неё остаются у автора модели.', 'A redrawn drawing is a derivative work, and the rights to it stay with the author of the model.'),
      ],
      [
        bi('Сфотографировать страницу книги и выложить с подписью автора.', 'Photograph the page of the book and post it with the author’s name.'),
        bi('Подпись не даёт права публиковать чужую схему: на это нужно разрешение автора.', 'A credit line does not give the right to publish someone else’s diagram: that takes the author’s permission.'),
      ],
    ),
    ['origami.tessellation'],
    bi(
      'Геометрические узоры вроде поворота, складки Миуры и бомбочковой тесселяции принадлежат всем, а авторские модели и их схемы — их авторам.',
      'Geometric patterns such as the twist, the Miura fold and the waterbomb tessellation belong to everyone, while authored models and their diagrams belong to their authors.',
    ),
  ),
];

export const tess3dLesson: Lesson = {
  id: 'origami.tess-3d',
  block: BLOCK,
  title: bi('Плоские и объёмные тесселяции', 'Flat and 3D tessellations'),
  summary: bi(
    'Одни тесселяции после складывания ложатся плоско, как ткань, и их слои сцеплены друг с другом, другие остаются рельефом и раскрываются одним движением. Урок сравнивает два рода тесселяций и рассказывает о работах Рона Реша, Дэвида Хаффмана и Криса Палмера словами, со ссылками на их книги и сайты.',
    'Some tessellations lie flat like fabric once folded, their layers interlocking, while others stay a relief and open in one motion. The lesson compares the two kinds of tessellation and describes the works of Ron Resch, David Huffman and Chris Palmer in words, with links to their books and sites.',
  ),
  introduces: ['origami.flat-vs-3d-tessellation'],
  uses: ['origami.tessellation', 'origami.square-twist', 'origami.miura-ori', 'origami.waterbomb-tessellation', 'origami.layer'],
  tier: 'core',
  minutes: 25,
  sources: src([M10S.huffmanTess, M10S.origami, M10S.resch, M10S.reschPatent, M10S.palmer, M10S.langCopyright]),
  sections: [
    text(
      'hook',
      'hook',
      'Положите рядом две готовые тесселяции: сетку квадратных поворотов и складку Миуры. Сетку поворотов можно прогладить утюгом, положить под стекло или вклеить в открытку, и она останется плоской. Складка Миуры пружинит в руке, и если потянуть за края, лист раскроется целиком. Разница не в аккуратности, а в устройстве узора, и от неё зависит, что из тесселяции можно сделать: панно, абажур, упругую оболочку или раскрывающуюся конструкцию.\n\nВ этом уроке вы разберётесь, чем плоская тесселяция отличается от объёмной, и узнаете о трёх художниках и учёных, которые довели тесселяции до искусства. Их работы описаны словами со ссылками: схемы современных авторов принадлежат авторам, и курс их не перерисовывает.',
      'Put two finished tessellations side by side: a grid of square twists and a Miura fold. The grid of twists can be pressed with an iron, put under glass or glued into a card, and it stays flat. The Miura fold springs in your hand, and if you pull its edges, the whole sheet opens. The difference lies not in neatness but in how the pattern is built, and it decides what the tessellation can become: a wall panel, a lampshade, a springy shell or an opening structure.\n\nIn this lesson you will work out how a flat tessellation differs from a 3D one, and learn about three artists and scientists who brought tessellations to an art. Their works are described in words with links: the diagrams of modern authors belong to their authors, and the course does not redraw them.',
    ),
    text(
      'two-kinds',
      'explain',
      'Плоская тесселяция после складывания ложится в плоскость. Её ступеньки и повороты укладываются слоями друг на друга и друг в друга, и слои оказываются сцеплены: из сложенного вида такой лист не расправить обратно в квадрат, не согнув бумагу там, где складок нет. Так устроены сетки поворотов, которые вы складывали в этом модуле, и так обычно устроены тесселяции Сюдзо Фудзимото.\n\nОбъёмная тесселяция остаётся рельефом: её грани стоят под углом друг к другу, и сложенный лист занимает объём, а не лежит плоско. Многие такие узоры, как складка Миуры, раскрываются по своим складкам одним движением, и бумагу между складками при этом не приходится гнуть. Вместе это два рода узоров, [[origami.flat-vs-3d-tessellation|плоские и объёмные тесселяции]], и по одному чертежу обычно сразу видно, к какому роду относится узор: если в нём есть повороты со ступеньками, сложенными до конца, он ляжет плоско, а если складки повторяют одну вершину без поворотов и лист складывают не до конца, он останется рельефом.',
      'A flat tessellation lies in a plane once folded. Its pleats and twists settle in layers on and into each other, and the layers end up interlocked: from the folded form such a sheet cannot be spread back into a square without bending the paper where there are no creases. The grids of twists you folded in this module are built this way, and so, as a rule, are Shuzo Fujimoto’s tessellations.\n\nA 3D tessellation stays a relief: its faces stand at angles to each other, and the folded sheet takes up volume instead of lying flat. Many such patterns, like the Miura fold, open along their creases in one motion, without the paper between the creases having to bend. Together these are the two kinds of pattern, [[origami.flat-vs-3d-tessellation|flat and 3D tessellations]], and one drawing usually tells at once which kind a pattern is: if it has twists whose pleats are folded all the way, it will lie flat, and if its creases repeat one vertex without twists and the sheet is not folded all the way, it will stay a relief.',
    ),
    text(
      'resch',
      'explain',
      'Американский художник и специалист по информатике и прикладной геометрии Рон Реш (1939–2009) с 1960 по 1966 год исследовал, какие конструкции можно получить из сложенной бумаги, а в 1970 году выпустил об этих конструкциях фильм. В январе 1966 года он подал заявку на патент, который получил в 1968 году: в нём описана объёмная конструкция из одинаковых повторяющихся модулей, и среди этих узоров есть оригами-тесселяции. В 1975 году по его геометрии построили в канадском городе Вегревиль скульптуру писанки высотой больше 9\u00a0метров. Патент Реша открыт, ссылка на него — в источниках урока.',
      'The American artist, computer scientist and applied geometer Ron Resch (1939–2009) spent 1960 to 1966 investigating which structures can be made from folded paper, and in 1970 released a film about these structures. In January 1966 he filed a patent, granted in 1968, which describes a 3D structure of identical repeating modules, and its patterns include origami tessellations. In 1975 a pysanka sculpture more than 9\u00a0metres tall was built to his geometry in the Canadian town of Vegreville. Resch’s patent is open, and the links are in the lesson’s sources.',
    ),
    text(
      'huffman',
      'explain',
      'Дэвид Хаффман (1925–1999) известен прежде всего работами по теории информации, но он же придумал и сложил больше сотни тесселяций с прямыми складками. В отличие от плоских тесселяций Фудзимото, большинство тесселяций Хаффмана объёмные, ничем не заперты и складываются так, что бумага гнётся только по складкам. В 1968 году Хаффман познакомился с Решем, а в 1973 году они подробнее говорили в Университете Юты; документов о том, повлияли ли эти разговоры на обоих, нет. Работы Хаффмана восстановлены по его моделям и описаны в статье Эрика и Мартина Демейнов и Дукса Кошица, ссылка на неё — в источниках урока. А в следующем модуле вы увидите, что Хаффман складывал бумагу не только по прямым линиям.',
      'David Huffman (1925–1999) is best known for his work in information theory, but he also designed and folded over a hundred tessellations with straight creases. Unlike Fujimoto’s flat tessellations, most of Huffman’s are three-dimensional, not locked at all, and fold so that the paper bends only along the creases. Huffman met Resch in 1968, and they talked at more length at the University of Utah in 1973; there is no record of whether these talks influenced either of them. Huffman’s works have been reconstructed from his models and described in a paper by Erik and Martin Demaine and Duks Koschitz, linked in the lesson’s sources. In the next module you will see that Huffman folded paper along more than straight lines.',
    ),
    text(
      'palmer',
      'explain',
      'Художник Крис Палмер подробно исследует тесселяции и складывает их не только из бумаги, но и из шёлка. Его вдохновили узоры зелиджа, мозаики из глазурованной плитки в Альгамбре, и его мозаики из складок продолжают геометрию этих узоров. Палмер издал книгу Shadowfolds о геометрических узорах, сложенных из ткани, а его работы собраны на сайте shadowfolds.com.',
      'The artist Chris Palmer has explored tessellations in depth and folds them not only from paper but also from silk. He was inspired by the zellij of the Alhambra, its mosaics of glazed tiles, and his folded mosaics carry on the geometry of those patterns. Palmer published Shadowfolds, a book on geometric designs folded from fabric, and his works are gathered on the site shadowfolds.com.',
    ),
    callout(
      'rights',
      'note',
      bi('Чужие узоры', 'Other people’s patterns'),
      bi(
        'Поворот, складка Миуры и бомбочковая тесселяция — геометрические узоры, и их складывает и публикует любой. Модели современных авторов устроены иначе: права на модель принадлежат автору, а на схему — автору модели и автору схемы, и перерисованная схема считается производной работой. Поэтому курс описывает работы Реша, Хаффмана и Палмера словами и ведёт к их книгам и сайтам, а не показывает их чертежи.',
        'The twist, the Miura fold and the waterbomb tessellation are geometric patterns, and anyone folds and publishes them. The models of modern authors are another matter: the rights to a model belong to its author, the rights to a diagram to the authors of the model and of the diagram, and a redrawn diagram counts as a derivative work. That is why the course describes the works of Resch, Huffman and Palmer in words and points to their books and sites instead of showing their drawings.',
      ),
    ),
    quiz('quiz', TESS3D_QUIZ),
    text(
      'exit',
      'exit',
      'Теория модуля пройдена. В практическом уроке вы сложите на бумаге поворот, сетки из четырёх и девяти поворотов, шестиугольный поворот, карту Миуры, бомбочковую тесселяцию и ступеньки, а итоговый урок проверит, как вы связываете всё это вместе.',
      'The theory of the module is done. In the practice lesson you will fold a twist, grids of four and nine twists, a hexagon twist, a Miura map, a waterbomb tessellation and pleat steps on paper, and the closing lesson will check how you put it all together.',
    ),
  ],
};
