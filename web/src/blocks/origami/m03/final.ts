// The final lesson of module 3, origami.m03.final: the module quiz (4–6
// items of at least two kinds, one of them an application) and the link to
// the module exam (exam.ts).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options, text } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m03-sonobe-order',
    kind: 'order',
    prompt: bi('Расставьте шаги модуля Сонобе по порядку.', 'Put the steps of the Sonobe unit in order.'),
    steps: [
      { id: 'half', text: bi('сложить квадрат пополам и развернуть', 'fold the square in half and unfold it') },
      { id: 'edges', text: bi('сложить края к средней линии', 'fold the edges to the centre crease') },
      { id: 'corners', text: bi('вогнуть два угла полосы обратной складкой', 'push two corners of the strip in with an inside reverse fold') },
      { id: 'tuck', text: bi('поднять концы по диагонали и заправить под клапаны', 'lift the ends along a diagonal and tuck them under the flaps') },
      { id: 'over', text: bi('перевернуть модуль', 'turn the unit over') },
      { id: 'tabs', text: bi('согнуть и разогнуть острые углы к тупым', 'fold and unfold the sharp corners to the blunt ones') },
    ],
    concepts: ['origami.sonobe-unit'],
  },
  {
    id: 'origami.q.m03-what-counts',
    kind: 'match',
    prompt: bi('Что нужно сосчитать у многогранника, чтобы узнать число деталей сборки?', 'What must be counted on the polyhedron to know the number of pieces of the assembly?'),
    pairs: [
      { id: 'cube', left: bi('куб из модулей Сонобе', 'a cube of Sonobe units'), right: bi('грани куба', 'the cube’s faces') },
      { id: 'star', left: bi('звезда из модулей Сонобе', 'a star of Sonobe units'), right: bi('рёбра многогранника', 'the polyhedron’s edges') },
      { id: 'pyramids', left: bi('пирамиды шара из тридцати модулей', 'the pyramids of the ball of thirty units'), right: bi('грани икосаэдра', 'the icosahedron’s faces') },
    ],
    concepts: ['origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
  },
  mcq(
    'origami.q.m03-icosa-units',
    bi('Вы хотите собрать шар, поставив пирамиду из модулей Сонобе на каждую грань икосаэдра. У икосаэдра двенадцать вершин, тридцать рёбер и двадцать граней. Сколько модулей сложить?', 'You want to build a ball by putting a pyramid of Sonobe units on every face of an icosahedron. An icosahedron has twelve vertices, thirty edges and twenty faces. How many units should you fold?'),
    options(
      [bi('Тридцать.', 'Thirty.'), bi('В звёздах и шарах каждый модуль лежит на одном ребре, а рёбер у икосаэдра тридцать.', 'In stars and balls each unit lies on one edge, and an icosahedron has thirty edges.')],
      [bi('Двадцать.', 'Twenty.'), bi('Двадцать — число граней, то есть пирамид. Каждая пирамида состоит из трёх модулей, а каждый модуль служит двум пирамидам: 20 × 3 : 2 = 30.', 'Twenty is the number of faces, that is, of pyramids. Each pyramid is made of three units, and each unit serves two pyramids: 20 × 3 / 2 = 30.')],
      [bi('Шестьдесят.', 'Sixty.'), bi('Шестьдесят получится, если считать по три модуля на пирамиду и забыть, что каждый модуль входит в две соседние пирамиды.', 'Sixty comes out if you count three units per pyramid and forget that each unit belongs to two neighbouring pyramids.')],
    ),
    ['origami.polyhedron-edge-vertex-face'],
  ),
  mcq(
    'origami.q.m03-loose-unit',
    bi('Куб из модулей Сонобе собран, но одна грань всё время отходит, а её клапаны выскакивают из карманов. Остальные грани держатся. Что вероятнее всего не так с этим модулем?', 'A cube of Sonobe units is assembled, but one face keeps coming loose and its tabs pop out of the pockets. The other faces hold. What is most likely wrong with that unit?'),
    options(
      [bi('На четвёртом или пятом шаге угол лёг поверх клапана, а не под него, и модуль раскрывается.', 'At step 4 or 5 the point was laid on top of the flap instead of under it, and the unit opens.'), bi('Заправленные под клапаны углы держат модуль сложенным. Если угол лежит сверху, модуль раскрывается под нагрузкой и выпускает клапаны соседей.', 'The points tucked under the flaps keep the unit folded. If a point lies on top, the unit opens under load and lets its neighbours’ tabs go.')],
      [bi('Модуль сложен из бумаги другого цвета.', 'The unit is folded from paper of another colour.'), bi('Цвет бумаги не влияет на прочность замка, если плотность бумаги та же.', 'The colour of the paper does not affect the lock, as long as the paper weighs the same.')],
      [bi('Модуль сложен зеркально.', 'The unit is folded as a mirror image.'), bi('Зеркальный модуль не встал бы на место: его клапаны смотрят в другую сторону. Здесь модуль встал, но не держится.', 'A mirrored unit would not fit at all, because its tabs point the other way. Here the unit fitted but does not hold.')],
    ),
    ['origami.sonobe-unit', 'origami.tab-pocket'],
  ),
  {
    id: 'origami.q.m03-belts',
    kind: 'multi',
    prompt: bi('Звезду из двенадцати модулей красят тремя цветами, и в каждой пирамиде должно быть три разных цвета. Какие утверждения верны?', 'The star of twelve units is coloured with three colours, and every pyramid must show three different colours. Which statements are true?'),
    options: [
      { id: 'a', text: bi('Каждого цвета нужно по четыре модуля.', 'Four units of each colour are needed.'), correct: true, why: bi('Двенадцать модулей делятся на три пояса по четыре.', 'Twelve units split into three belts of four.') },
      { id: 'b', text: bi('Модули одного цвета образуют пояс вокруг октаэдра.', 'Units of one colour form a belt round the octahedron.'), correct: true, why: bi('Четыре ребра одного пояса обходят октаэдр по кругу, и каждая грань касается пояса одним ребром.', 'The four edges of one belt run round the octahedron, and every face touches the belt with one edge.') },
      { id: 'c', text: bi('Модули одного цвета должны стоять в одной пирамиде.', 'Units of one colour must stand in one pyramid.'), why: bi('Так правило нарушается сразу: в этой пирамиде цвет повторится трижды.', 'That breaks the rule at once: the colour would repeat three times in that pyramid.') },
      { id: 'd', text: bi('Раскраска не нужна для прочности: звезда держится и без неё.', 'The colouring is not needed for strength: the star holds without it.'), correct: true, why: bi('Звезду держат клапаны в карманах, а раскраска отвечает только за узор.', 'Tabs in pockets hold the star, and the colouring is only about the pattern.') },
    ],
    concepts: ['origami.colouring-rule'],
  },
];

export const final: Lesson = {
  id: 'origami.m03.final',
  block: 'origami',
  title: bi('Итоги модуля 3: проверка и экзамен', 'Module 3 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка из пяти вопросов занимает около десяти минут и повторяет главное в модуле: шаги модуля Сонобе, счёт модулей по граням и рёбрам многогранника, раскраску поясами и причину, по которой модуль может не держаться. После проверки урок ведёт к экзамену модуля.',
    'A five-question quiz of about ten minutes that goes over the main points of the module: the steps of the Sonobe unit, counting units by the polyhedron’s faces and edges, colouring by belts and the reason why a unit may fail to hold. After the quiz the lesson leads to the module exam.',
  ),
  introduces: [],
  uses: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.polyhedron-edge-vertex-face', 'origami.assembly-map', 'origami.colouring-rule', 'origami.kusudama'],
  tier: 'core',
  minutes: 15,
  sources: src([M.sonobe, M.euler, M.kusudama], [M.sonobe, M.euler, M.ruKusudama]),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', items: FINAL_QUIZ.map((q) => q.id) },
    text(
      'exam',
      'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/origami.exam.m03). Экзамен рассчитан на 30 минут и состоит из пяти заданий: сборочная карта, раскраска, чтение шага модуля и виртуальная сборка куба. Виртуальная сборка куба обязательна, а весь экзамен засчитан, если она выполнена и набрано не меньше 70 процентов. Пересдать экзамен можно через сутки, и вариант будет другим.',
      'Once the quiz is passed, go on to the [module exam](#/exam/origami.exam.m03). The exam takes 30 minutes and has five tasks: an assembly map, a colouring, reading a step of the unit and the virtual assembly of a cube. The virtual cube is mandatory, and the exam is passed when it is done and the total reaches 70 percent. The exam can be retaken after a day, with another variant.',
      'review',
    ),
  ],
};
