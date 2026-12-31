// Lesson origami.flexagon «Гексафлексагон» (plan §7, М7 п. 5): the
// trihexaflexagon from a strip of triangles, three faces, the history (Arthur
// H. Stone at Princeton, 1939; the Princeton Flexagon Committee; Martin
// Gardner, Scientific American, December 1956), the virtual flexagon.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { callout, howto, live, mcq, options, player, quiz, text } from '../m05/shared';
import { src7 } from './shared-extra';

export const FLEXAGON_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m07-flex-faces',
    bi('Сколько лиц показывает тригексафлексагон, сложенный из полоски в девять треугольников и одного треугольника для склейки?', 'How many faces does a trihexaflexagon show when it is folded from a strip of nine triangles plus one triangle for gluing?'),
    options(
      [bi('Три.', 'Three.'), bi('Приставка «три» в названии и означает число лиц: два видны сверху и снизу, третье спрятано внутри и выходит наружу при перегибе.', 'The prefix “tri” in the name means the number of faces: two are seen on top and underneath, and the third is hidden inside and comes out when you flex.')],
      [bi('Два, как у любого листа бумаги.', 'Two, like any sheet of paper.'), bi('У полоски две стороны, но, сложенная в шестиугольник, она прячет часть треугольников внутри, и при перегибе они выходят наружу третьим лицом.', 'A strip has two sides, but folded into a hexagon it hides some triangles inside, and when you flex, they come out as a third face.')],
      [bi('Шесть, по числу треугольников в шестиугольнике.', 'Six, one per triangle of the hexagon.'), bi('Шесть лиц у гексагексафлексагона из девятнадцати треугольников. Каждое лицо тригексафлексагона состоит из шести треугольников.', 'Six faces belong to the hexahexaflexagon made of nineteen triangles. Each face of a trihexaflexagon consists of six triangles.')],
    ),
    ['origami.flexagon'],
  ),
  mcq(
    'origami.q.m07-flex-cycle',
    bi('Сверху у флексагона лицо 1, снизу лицо 2. Какое лицо окажется сверху после одного перегиба?', 'The flexagon shows face 1 on top and face 2 underneath. Which face will be on top after one flex?'),
    options(
      [bi('Лицо 3, которое было спрятано.', 'Face 3, which was hidden.'), bi('Перегиб прячет лицо, которое было снизу, выводит наверх спрятанное, а прежнее верхнее уходит вниз.', 'A flex hides the face that was underneath, brings the hidden one to the top, and the former top face goes underneath.')],
      [bi('Лицо 2.', 'Face 2.'), bi('Лицо 2 окажется сверху, если флексагон перевернуть, а перегиб показывает лицо, спрятанное внутри.', 'Face 2 comes on top if you turn the flexagon over, while a flex shows the face hidden inside.')],
      [bi('Снова лицо 1, с которого всё начиналось.', 'Face 1 again, the one it all started from.'), bi('Лицо 1 вернётся наверх только через три перегиба, когда флексагон пройдёт все три лица.', 'Face 1 returns to the top only after three flexes, when the flexagon has gone through all three faces.')],
    ),
    ['origami.flexagon'],
  ),
];

export const flexagon: Lesson = {
  id: 'origami.flexagon',
  block: 'origami',
  title: bi('Гексафлексагон: полоска, которая выворачивается наизнанку', 'The hexaflexagon: a strip that turns itself inside out'),
  summary: bi(
    'Флексагон складывают из полоски треугольников в плоский шестиугольник, который при перегибе выворачивается и показывает спрятанное лицо. Первый флексагон сложил студент Принстона Артур Стоун в 1939 году, а всему миру о них рассказал Мартин Гарднер в декабре 1956 года.',
    'A flexagon is folded from a strip of triangles into a flat hexagon that turns inside out when flexed and shows a hidden face. The first flexagon was folded by the Princeton student Arthur Stone in 1939, and Martin Gardner told the world about them in December 1956.',
  ),
  introduces: ['origami.flexagon'],
  uses: ['origami.action-model', 'origami.strip-folding', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 25,
  sources: src7(['flexagon-wiki', 'gardner-1956-flexagons'], ['ru-flexagon-wiki', 'flexagon-wiki', 'gardner-1956-flexagons']),
  sections: [
    text(
      'hook',
      'В 1939 году британский математик Артур Стоун учился в Принстоне, и американская бумага не помещалась в его английскую папку. Он обрезал листы, а из оставшихся полосок стал складывать фигуры. Одна из них, шестиугольник из полоски треугольников, повела себя странно: если сжать её края и раскрыть из середины, наверху оказывался рисунок, которого только что не было ни сверху, ни снизу. Так появился первый [[origami.flexagon|флексагон]]. В этом уроке вы сложите такой же и найдёте его спрятанное лицо.',
      'In 1939 the British mathematician Arthur Stone was a student at Princeton, and American paper did not fit his English binder. He trimmed the sheets and began folding shapes from the leftover strips. One of them, a hexagon made from a strip of triangles, behaved strangely: if you pinched its edges and opened it from the centre, a pattern appeared on top that had been neither on top nor underneath a moment before. This was the first [[origami.flexagon|flexagon]]. In this lesson you will fold one and find its hidden face.',
      'hook',
    ),
    text(
      'how',
      'Тригексафлексагон складывают из полоски, размеченной на равносторонние треугольники. Девять треугольников образуют сам флексагон, а десятый служит клапаном для склейки. Полоску складывают по линиям между треугольниками так, что она ложится плоским шестиугольником из шести треугольников, а последний треугольник приклеивают к первому. В отличие от остальных моделей курса, без капли клея здесь не обойтись: склейка замыкает полоску в кольцо, и только замкнутое кольцо может выворачиваться.\n\nСложенный шестиугольник показывает два лица, сверху и снизу, по шесть треугольников в каждом. Третье лицо спрятано внутри, между слоями. Когда вы сводите вместе пары соседних треугольников на трёх чередующихся рёбрах, шестиугольник складывается в трёхлучевую звезду, а потом раскрывается из середины. При этом лицо, которое было снизу, прячется внутрь, спрятанное выходит наверх, а прежнее верхнее уходит вниз. Поэтому три перегиба подряд показывают все три лица и возвращают первое.',
      'A trihexaflexagon is folded from a strip marked into equilateral triangles. Nine triangles make up the flexagon itself, and the tenth serves as a flap for gluing. The strip is folded along the lines between the triangles so that it lies as a flat hexagon of six triangles, and the last triangle is glued to the first. Unlike the other models of the course, this one cannot do without a drop of glue: gluing closes the strip into a loop, and only a closed loop can turn inside out.\n\nThe folded hexagon shows two faces, on top and underneath, with six triangles in each. The third face is hidden inside, between the layers. When you pinch together pairs of neighbouring triangles on three alternate edges, the hexagon folds into a three-pointed star and then opens from the centre. As it does, the face that was underneath goes inside, the hidden face comes to the top, and the former top face goes underneath. That is why three flexes in a row show all three faces and bring back the first one.',
    ),
    howto(
      'flex-howto',
      'В модели ниже флексагон раскрашен по лицам: лицо 1 красное, лицо 2 синее, лицо 3 жёлтое, и номер лица написан на каждом треугольнике. Пунктирными кружками отмечены три вершины, у которых сводят треугольники. Нажмите «Сжать и раскрыть», чтобы сделать перегиб, и прочитайте подпись: она говорит, какое лицо вышло наверх и какое ушло вниз. Кнопка «Перевернуть» показывает флексагон с другой стороны, а «Начать сначала» возвращает лицо 1 наверх. Сделайте три перегиба подряд и проверьте, что флексагон вернулся к первому лицу.',
      'In the model below the flexagon is coloured by faces: face 1 is red, face 2 blue and face 3 yellow, and the face number is written on every triangle. Dashed circles mark the three vertices where the triangles are pinched together. Press «Pinch and open» to flex, and read the caption: it says which face came to the top and which went underneath. The «Turn over» button shows the flexagon from the other side, and «Start again» brings face 1 back to the top. Make three flexes in a row and check that the flexagon has come back to the first face.',
    ),
    live('flexagon', 'origami.m07.flexagon', bi('Нажимайте «Сжать и раскрыть» и «Перевернуть».', 'Press «Pinch and open» and «Turn over».')),
    text(
      'fold-it',
      'Теперь сложите настоящий флексагон. Схема ниже начинается с чистой полоски и сначала размечает её складками на треугольники под углом 60 градусов, а потом складывает шестиугольник. Удобнее всего плотная бумага: каждая складка флексагона будет раскрываться много раз, поэтому сгибайте её чётко, но не проглаживайте ногтем до залома.',
      'Now fold a real flexagon. The diagram below starts from a plain strip, first marks it into triangles with creases at 60 degrees and then folds the hexagon. Stiff paper works best: every fold of a flexagon will open many times, so fold it cleanly but do not press it into a kink with your fingernail.',
      'practice',
    ),
    player('hexaflexagon', 'origami.model.hexaflexagon'),
    callout(
      'committee',
      'note',
      'Флексагон Стоуна заинтересовал его принстонских товарищей — Брайанта Такермана, Ричарда Фейнмана и Джона Тьюки, и вчетвером они устроили «флексагонный комитет». Такерман придумал способ обойти все лица любого флексагона, который теперь называют обходом Такермана. Широкая публика узнала о флексагонах из статьи Мартина Гарднера в журнале Scientific American в декабре 1956 года: этой статьёй открылась его рубрика «Математические игры», которая выходила следующие двадцать пять лет.',
      'Stone’s flexagon caught the interest of his Princeton friends Bryant Tuckerman, Richard Feynman and John Tukey, and the four of them formed the Princeton Flexagon Committee. Tuckerman found a way to go through all the faces of any flexagon, now called the Tuckerman traverse. The general public learned about flexagons from Martin Gardner’s article in Scientific American in December 1956: that article opened his “Mathematical Games” column, which ran for the next twenty-five years.',
      bi('Флексагонный комитет', 'The Flexagon Committee'),
    ),
    text(
      'more',
      'Тригексафлексагон — самый простой из шестиугольных флексагонов. Если взять полоску из девятнадцати треугольников, сначала скрутить её, а потом сложить так же, получится гексагексафлексагон с шестью лицами; его схема есть в каталоге. Бывают и флексагоны с квадратными гранями, тетрафлексагоны: простейший из них, тритетрафлексагон, тоже показывает три лица.',
      'The trihexaflexagon is the simplest of the hexagonal flexagons. If you take a strip of nineteen triangles, first roll it up and then fold it the same way, you get a hexahexaflexagon with six faces; its diagram is in the catalogue. There are also flexagons with square sides, the tetraflexagons: the simplest of them, the tritetraflexagon, also shows three faces.',
    ),
    quiz('quiz-flexagon', 'origami.q.m07-flex-faces', 'origami.q.m07-flex-cycle'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Тригексафлексагон складывают из полоски в девять треугольников с десятым для склейки. Он показывает три лица: перегиб прячет нижнее, выводит наверх спрятанное и отправляет вниз верхнее, так что три перегиба возвращают первое лицо. Первый флексагон сложил Артур Стоун в 1939 году, а прославил их Мартин Гарднер в 1956 году.',
        'A trihexaflexagon is folded from a strip of nine triangles with a tenth for gluing. It shows three faces: a flex hides the bottom one, brings the hidden one to the top and sends the top one underneath, so three flexes bring back the first face. Arthur Stone folded the first flexagon in 1939, and Martin Gardner made them famous in 1956.',
      ),
    },
  ],
};
