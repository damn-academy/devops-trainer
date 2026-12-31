// Module 3, practice lesson origami.m03.lab-modular: real paper. The cube of
// six Sonobe units and the star of twelve are the main line; the ball of
// thirty and the flower kusudama are optional (under «Подробнее») because
// each takes a few hours. Real paper is not graded (contract §8.4): the
// lesson is done when the learner has gone through the steps with the
// self-checks and confirmed the final one; fold.photo helps compare.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { M, src } from './sources';
import { summary, text, widget } from './shared';

export const labModular: Lesson = {
  id: 'origami.m03.lab-modular',
  block: 'origami',
  title: bi('Практика: куб, звезда, шар и кусудама', 'Practice: a cube, a star, a ball and a kusudama'),
  summary: bi(
    'Практика модуля на настоящей бумаге. Сначала вы соберёте куб из шести модулей Сонобе, потом звезду из двенадцати модулей трёх цветов. Шар из тридцати модулей и цветочная кусудама из шестидесяти лепестков занимают по нескольку часов, и их можно сложить по желанию, когда найдётся время.',
    'The module’s practice on real paper. First you assemble a cube of six Sonobe units, then a star of twelve units in three colours. The ball of thirty units and the flower kusudama of sixty petals take a few hours each, and you can fold them whenever you have the time.',
  ),
  introduces: [],
  uses: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.assembly-map', 'origami.colouring-rule', 'origami.kusudama', 'origami.polyhedron-edge-vertex-face'],
  tier: 'core',
  minutes: 90,
  sources: src([M.sonobe, M.kusudama, M.triakisOcta, M.triakisIcosa], [M.sonobe, M.ruKusudama, M.triakisOcta, M.triakisIcosa]),
  sections: [
    text(
      'idea',
      'Теперь модули из прошлых уроков станут вещами, которые можно взять в руки. Приготовьте восемнадцать квадратов одного размера, от 7,5 до 15 см: шесть любого цвета для куба и по четыре трёх разных цветов для звезды. Чем меньше квадрат, тем аккуратнее нужно складывать, поэтому для первого куба удобнее взять листы побольше.',
      'Now the units of the earlier lessons become things you can hold. Get eighteen squares of one size, from 7.5 to 15 cm: six of any colour for the cube, and four each of three different colours for the star. The smaller the square, the more carefully you have to fold, so larger sheets are easier for your first cube.',
      'hook',
    ),
    ...widget(
      'cube',
      'fold.player',
      { model: 'origami.model.sonobe-cube-6', mode: 'learn' },
      bi('Куб собирают из шести модулей Сонобе. Если модули ещё не сложены, схема начинается с модуля; если они готовы, перейдите к шагам сборки. Сборка идёт так: два модуля образуют первую грань, третий замыкает угол, а последний модуль закрывает куб, и вставлять его труднее всего.', 'The cube is assembled from six Sonobe units. If the units are not folded yet, the diagram starts with the unit; if they are ready, go on to the assembly steps. The assembly runs like this: two units make the first face, a third closes a corner, and the last unit closes the cube and is the hardest to put in.'),
      bi('«Смотреть сборку» показывает в 3D, как каждый модуль занимает своё место и в чей карман входит его клапан. «Дальше» и «Назад» листают шаги, модель вращается перетаскиванием. После каждого шага ответьте, похожа ли ваша сборка на эталон; ответ «Нет, иначе» покажет частые ошибки.', '“Watch the fold” shows in 3D how each unit takes its place and whose pocket its tab goes into. “Next” and “Back” turn the steps, and dragging rotates the model. After each step say whether your assembly looks like the reference; the answer “No, it’s different” shows the common mistakes.'),
      bi('Если последний модуль не входит, ослабьте два соседних замка, вставьте его клапаны и снова задвиньте все клапаны до упора. Готовый куб должен выдерживать лёгкое подбрасывание.', 'If the last unit will not go in, loosen the two neighbouring locks, put in its tabs and push all the tabs fully home again. The finished cube should survive a gentle toss.'),
      { step: 'practice' },
    ),
    ...widget(
      'star',
      'fold.player',
      { model: 'origami.model.sonobe-octahedron-12', mode: 'learn' },
      bi('Звезду собирают из двенадцати модулей по четыре трёх цветов, расставленных поясами, как в уроке о раскраске. Каждая пирамида звезды складывается из трёх модулей, и пирамид получается восемь.', 'The star is assembled from twelve units, four in each of three colours, placed belt by belt as in the colouring lesson. Every pyramid of the star is made of three units, and there are eight pyramids.'),
      bi('Пройдите сборку в 3D шаг за шагом. Перед каждым шагом посмотрите, какого цвета модуль нужен: подпись под моделью называет цвет и место. Сверяйтесь с эталоном после каждой пирамиды.', 'Go through the assembly in 3D step by step. Before each step look at which colour of unit is needed: the caption under the model names the colour and the place. Check against the reference after every pyramid.'),
      bi('Когда звезда готова, проверьте раскраску: в каждой пирамиде должно быть три разных цвета. Если два одинаковых цвета встретились в одной пирамиде, поменяйте местами два модуля этого пояса.', 'When the star is done, check the colouring: every pyramid should show three different colours. If two of the same colour meet in one pyramid, swap two units of that belt.'),
      { step: 'practice' },
    ),
    ...widget(
      'photo',
      'fold.photo',
      { model: 'origami.model.sonobe-octahedron-12' },
      bi('Сравните свою звезду с эталоном камерой телефона. Снимок никуда не отправляется, а оценка не влияет на прогресс.', 'Compare your star with the reference using your phone camera. The picture goes nowhere, and no grade affects your progress.'),
      bi('Наведите камеру на звезду и совместите контур эталона ручками. Если подключена ваша нейросеть, кнопка «Попросить разбор у вашей нейросети» отправит ей снимок и эталон.', 'Point the camera at the star and line the reference outline up with its handles. If your own AI is connected, the button “Ask your AI for a review” sends it the photo and the reference.'),
      bi('Пирамиды звезды должны быть одинаковой высоты. Если одна пирамида ниже, клапан в ней вставлен не до конца.', 'The star’s pyramids should all be the same height. If one pyramid is lower, a tab in it is not pushed fully home.'),
    ),
    ...widget(
      'ball',
      'fold.player',
      { model: 'origami.model.sonobe-icosahedron-30', mode: 'learn' },
      bi('Шар из тридцати модулей стоит на икосаэдре: двадцать пирамид, по десять модулей трёх цветов. На складывание модулей уйдёт около двух часов, на сборку ещё около получаса. Цвета расставлены по готовой карте, и подпись под моделью на каждом шаге называет цвет модуля.', 'The ball of thirty units stands on an icosahedron: twenty pyramids, ten units in each of three colours. Folding the units takes about two hours, and the assembly about another half hour. The colours follow a ready map, and the caption under the model names the unit’s colour at every step.'),
      bi('Сборку удобно вести вокруг одной вершины икосаэдра: сначала пять пирамид вокруг неё, потом следующий ряд. «Смотреть сборку» показывает этот порядок.', 'The assembly is easiest round one vertex of the icosahedron: first the five pyramids round it, then the next row. “Watch the fold” shows that order.'),
      bi('Готовый шар держится крепче куба, потому что каждую пирамиду с трёх сторон держат соседние.', 'The finished ball holds more firmly than the cube, because each pyramid is held on three sides by its neighbours.'),
      { step: 'practice', detail: true },
    ),
    ...widget(
      'kusudama',
      'fold.player',
      { model: 'origami.model.kusudama-flower-12', mode: 'learn' },
      bi('Цветочная кусудама собирается из двенадцати цветков по пять лепестков, то есть из шестидесяти лепестков, склеенных клеем-карандашом, с ниткой и кистью. Если шестьдесят лепестков кажутся слишком долгим делом, начните с малой кусудамы из шести цветков.', 'The flower kusudama is assembled from twelve flowers of five petals, that is, sixty petals glued with a glue stick, with a thread and a tassel. If sixty petals seem too long a job, start with the small kusudama of six flowers.'),
      bi('Схема начинается с лепестка из прошлого урока, а сборка показывает, как цветки один за другим садятся на грани додекаэдра. Удобнее склеить сначала две половины по шесть цветков, а нитку с кистью продеть до того, как половины соединятся.', 'The diagram starts with the petal of the last lesson, and the assembly view shows the flowers taking their places on the faces of the dodecahedron one by one. It is easier to glue two halves of six flowers first, and to put the thread with the tassel through before the halves are joined.'),
      bi('Кусудама готова, когда половинки сошлись, а кисть висит снизу ровно под ниткой.', 'The kusudama is done when the halves have met and the tassel hangs straight below the thread.'),
      { step: 'practice', detail: true },
    ),
    summary(
      'Вы собрали куб из шести модулей и звезду из двенадцати, расставив цвета поясами, а при желании и шар из тридцати модулей и цветочную кусудаму. В итоговом уроке модуля короткая проверка, а за ней экзамен.',
      'You assembled a cube of six units and a star of twelve with the colours placed belt by belt, and, if you wished, a ball of thirty units and a flower kusudama. The module’s final lesson has a short quiz, followed by the exam.',
    ),
  ],
};
