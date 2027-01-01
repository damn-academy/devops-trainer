// Module 17, lesson 8 «Метаматериалы и Креслинг». Mechanical metamaterials
// whose properties come from the geometry of folded cells: the Miura sheet
// (Schenk and Guest, 2013), reprogrammable cells (Silverberg et al., 2014)
// and the bistable Kresling tower (Hunt and Ario, 2005; Cai et al., 2015;
// Kaufmann and Li, 2020). Living model: origami.x.eng-kresling; paper
// practice on the catalogue model origami.model.kresling (package P8).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, note, options, player, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const META_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-kresling-stack',
    bi(
      'Колонна собрана из четырёх ячеек Креслинга, каждая из которых защёлкивается отдельно. Сколько у колонны устойчивых высот, если все ячейки одинаковые?',
      'A column is made of four Kresling cells, each of which snaps on its own. How many stable heights does the column have if all cells are identical?',
    ),
    options(
      [bi('Пять высот, от всех раскрытых ячеек до всех сложенных.', 'Five heights, from all cells open to all folded.'), bi('Высота зависит только от того, сколько ячеек сложено: 0, 1, 2, 3 или 4. Это пять разных высот, и каждая держится без силы.', 'The height depends only on how many cells are folded: 0, 1, 2, 3 or 4. That is five different heights, and each holds with no force.')],
      [bi('Две высоты, когда башня раскрыта и когда она сложена целиком.', 'Two heights, with the tower fully open and fully folded.'), bi('Две устойчивых высоты у одной ячейки. В колонне ячейки переключаются независимо, поэтому промежуточные высоты тоже устойчивы.', 'One cell has two stable heights. In a column the cells switch independently, so the intermediate heights are stable too.')],
      [bi('Шестнадцать, по числу сочетаний.', 'Sixteen, by the number of combinations.'), bi('Сочетаний действительно 16, но одинаковые ячейки дают одну и ту же высоту, когда сложено одно и то же их число. Разных высот пять.', 'There are indeed 16 combinations, but identical cells give the same height when the same number of them is folded. There are five different heights.')],
    ),
    ['origami.kresling', 'origami.metamaterial'],
  ),
];

export const metamaterialsLesson: Lesson = {
  id: 'origami.metamaterials',
  block: 'origami',
  title: bi('Метаматериалы и Креслинг', 'Metamaterials and the Kresling pattern'),
  summary: bi(
    'Если свойства материала задаёт узор складок, а не вещество, такой материал называют механическим метаматериалом. Урок показывает лист Миуры, который при растяжении расширяется в обе стороны, и башенку Креслинга, у которой два устойчивых состояния, а в практике вы сложите такую башенку из бумаги.',
    'When a material’s properties are set by its crease pattern rather than its substance, it is called a mechanical metamaterial. The lesson shows a Miura sheet that expands both ways when pulled and a Kresling tower with two stable states, and in the practice you fold such a tower from paper.',
  ),
  introduces: ['origami.metamaterial', 'origami.kresling'],
  uses: ['origami.miura-ori', 'origami.rigid-origami', 'origami.yoshimura-pattern', 'origami.deployable-structure', 'origami.self-folding', 'origami.collapse'],
  tier: 'core',
  minutes: 25,
  sources: src([S.schenkGuest, S.silverberg, S.huntAri, S.cai, S.kaufmannLi, S.kresling2012]),
  sections: [
    text(
      'hook',
      'Обычно свойства материала задаёт то, из чего он сделан, поэтому сталь жёсткая, а резина мягкая. Но лист бумаги, сложенный по узору, ведёт себя совсем не так, как плоский: он пружинит, сжимается в неожиданную сторону, а иногда защёлкивается. В этом последнем уроке модуля вы увидите, как узоры складок превращаются в материалы с заданными свойствами.',
      'Usually a material’s properties are set by what it is made of: steel is stiff, rubber is soft. But a sheet of paper folded on a pattern behaves quite differently from a flat one: it springs, contracts in an unexpected direction and sometimes snaps. In this last lesson of the module you will see how crease patterns become materials with chosen properties.',
      'hook',
    ),
    text(
      'idea',
      'Материал, свойства которого задаёт геометрия его ячеек, а не вещество, называют [[origami.metamaterial|механическим метаматериалом]]. Первый пример вы уже видели в уроке о раскрываемых конструкциях. Обычный материал, если его растягивать в одну сторону, сужается в другую, а лист Миуры при растяжении расширяется в обе. Марк Шенк и Саймон Гест в 2013 году описали это как отрицательный коэффициент Пуассона в плоскости листа и показали, что при изгибе из плоскости тот же лист ведёт себя как обычный материал, с положительным коэффициентом. Джесси Сильверберг и соавторы в 2014 году построили из ячеек на основе Миуры материал, ячейки которого можно обратимо переключать между мягким и жёстким состоянием.',
      'A material whose properties are set by the geometry of its cells rather than its substance is called a [[origami.metamaterial|mechanical metamaterial]]. You already saw the first example in the lesson on deployable structures. An ordinary material pulled one way narrows the other way, while a Miura sheet pulled one way expands both ways. Mark Schenk and Simon Guest described this in 2013 as a negative Poisson’s ratio in the plane of the sheet and showed that in bending out of the plane the same sheet behaves like an ordinary material, with a positive ratio. Jesse Silverberg and colleagues in 2014 built a material from Miura-based cells that can be switched reversibly between a soft and a stiff state.',
    ),
    text(
      'kresling',
      'Второй пример связан с [[origami.kresling|узором Креслинга]], которому посвящена остальная часть урока. Если тонкий бумажный цилиндр закрутить вокруг оси, он сминается косыми треугольниками; Джайлс Хант и Итиро Арио разобрали это явление в 2005 году. Бирута Креслинг, исследовательница бионики, описала такие складчатые структуры, изучая их в природе, и узор назвали её именем. В уроке о жёстком оригами вы видели похожий узор Ёсимуры, который возникает при сжатии цилиндра вдоль оси. Башенка, сложенная по узору Креслинга, бистабильна, то есть устойчиво стоит и раскрытой, и сложенной, а между этими состояниями её нужно перевести через барьер; это поведение исследовали Цзяньго Цай и соавторы в 2015 году. Джошуа Кауфманн и Суи Ли объясняют бистабильность тем, что узор, как и узор Ёсимуры, жёстко не складывается: на полпути грани должны деформироваться.',
      'The second example is the [[origami.kresling|Kresling pattern]], the subject of the rest of the lesson. If a thin paper cylinder is twisted about its axis, it crumples into slanted triangles; Giles Hunt and Ichiro Ario analysed this in 2005. Biruta Kresling, a researcher in bionics, described such folded structures while studying them in nature, and the pattern bears her name. In the lesson on rigid origami you saw the similar Yoshimura pattern, which appears when a cylinder is compressed along its axis. A tower folded on the Kresling pattern is bistable, that is, it stands stably both open and folded and has to be pushed over a barrier between the two states; Jianguo Cai and colleagues studied this behaviour in 2015. Joshua Kaufmann and Suyi Li explain the bistability by the pattern not folding rigidly, like the Yoshimura pattern: halfway the facets have to deform.',
    ),
    ...look(
      'kresling-model',
      'origami.x.eng-kresling',
      bi(
        'На модели слева башенка Креслинга, справа кривая энергии деформации с шариком. Пройдите шаги: сначала башенку нажимают и отпускают, не дойдя до барьера, потом нажимают сильнее. Следите, куда скатывается шарик и что показывают счётчики высоты и деформации складки.',
        'The model shows a Kresling tower on the left and a strain-energy curve with a ball on the right. Step through: first the tower is pressed and released before the barrier, then pressed harder. Watch where the ball rolls and what the counters of height and crease strain show.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги. Ручка «Число сторон» меняет многоугольник башенки, ручка «Ячеек в колонне» ставит три ячейки одна на другую. В разделе «Сломать» грани можно сделать абсолютно жёсткими. Энергия на графике в относительных единицах.',
        'The buttons above the drawing switch steps. The «Number of sides» knob changes the tower’s polygon, and the «Cells in the column» knob stacks three cells. In the «Break» section the facets can be made perfectly rigid. The energy on the plot is in relative units.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает, откуда берутся два устойчивых состояния. Пока грани плоские, складкам не нужно менять длину, и энергия равна нулю; так бывает только раскрытой и сложенной башенке. Между ними грани деформируются, энергия растёт, и до вершины барьера башенка стремится вернуться назад, а после неё защёлкивается вперёд. Если бы грани были абсолютно жёсткими, башенка не сложилась бы вовсе. Кауфманн и Ли в 2020 году собрали из таких ячеек мягкую руку робота: ячейка в одном состоянии работает как гибкий сустав, в другом как жёсткое звено, и для этого не нужно постоянно подавать энергию.',
      'The model shows where the two stable states come from. While the facets are flat, the creases need not change length, and the energy is zero; this happens only for the open and the folded tower. Between them the facets deform, the energy grows, and before the top of the barrier the tower tends to go back, while past it the tower snaps forward. If the facets were perfectly rigid, the tower would not fold at all. Kaufmann and Li in 2020 built a soft robotic arm from such cells: in one state a cell works as a flexible joint, in the other as a stiff link, and this needs no continuous power supply.',
    ),
    quiz('quiz-1', 'origami.q.m17-kresling-stack'),
    text(
      'practice-intro',
      'Теперь сложите башенку Креслинга из бумаги. Возьмите прямоугольный лист и складывайте вместе с плеером: кнопка «Дальше ›» складывает модель на один шаг, а рядом с объёмной бумагой стоит схема этого шага. Готовую башенку нажмите сверху с поворотом и отпустите: если она защёлкнулась в сложенное состояние и стоит сама, вы получили бистабильную ячейку.',
      'Now fold a Kresling tower from paper. Take a rectangular sheet and fold along with the player: «Next ›» folds the model one step, and the diagram of that step stands beside the 3D paper. Press the finished tower from above with a twist and let go: if it snaps into the folded state and stands by itself, you have a bistable cell.',
      'practice',
    ),
    player('kresling-practice', 'origami.model.kresling'),
    note(
      'summary',
      'Механический метаматериал получает свойства от геометрии ячеек. Лист Миуры при растяжении расширяется в обе стороны, ячейки Сильверберга переключаются между мягким и жёстким состоянием, а башенка Креслинга бистабильна, потому что на полпути её грани деформируются. Колонна из таких ячеек имеет много устойчивых высот и служит звеньями мягких роботов.',
      'A mechanical metamaterial gets its properties from the geometry of its cells. A Miura sheet pulled one way expands both ways, Silverberg’s cells switch between soft and stiff states, and a Kresling tower is bistable because its facets deform halfway. A column of such cells has many stable heights and serves as links of soft robots.',
    ),
  ],
};
