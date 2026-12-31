// Exam model: a house for a greeting card, four steps of valley and mountain folds.
// Hidden from the catalogue (R-P14-1); used by the part 1 exam and the level check
// (predict three steps; virtual folding, see roles.ts). Pass 3: the roof is folded first and
// the side strips go behind last, so the sharp ends of the roof go behind and the white walls do not read as a hat brim.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const examHouseCard: ModelDef = {
  id: 'origami.model.exam-house-card',
  title: bi('Домик для открытки', 'House for a card'),
  blurb: bi(
    'Плоский домик с цветной крышей и белыми стенами, который приклеивают на новогоднюю открытку.',
    'A flat house with a coloured roof and white walls to glue onto a New Year card.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена из квадрата четырьмя шагами: вертикальная средняя складка и две складки на четвертях ширины служат отметками, два верхних угла, сложенные вперёд под углом 45°, дают цветную крышу, а узкие боковые полосы уходят назад вместе с острыми концами крыши. Силуэт с белыми стенами под пятиугольной крышей читается как дом, а не как бумажная шляпа. Перед выпуском её сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'Built from a square in four steps: a vertical middle crease and two creases at the quarters of the width serve as marks, the two top corners, folded forward at 45°, make the coloured roof, and narrow side strips go behind together with the sharp ends of the roof. The outline of white walls under a roof reads as a house and not as a paper hat. Before release it is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year', hidden: true, tags: ['exam', 'house', 'card'], occasions: ['new-year', 'children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [
        foldUnfold({ line: O3(L.edge('left'), L.edge('right')), moving: P.corner('bl'), as: 'valley' }),
        foldUnfold({ line: O2(P.corner('bl'), P.mid('bottom')), moving: P.corner('bl'), as: 'valley' }),
        foldUnfold({ line: O2(P.corner('br'), P.mid('bottom')), moving: P.corner('br'), as: 'valley' }),
      ],
      say: bi(
        'Положите лист белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните. Потом сложите к средней складке левый край, разверните, и так же правый край. Три вертикальные складки делят лист на четыре равные полосы: средняя понадобится для крыши, а крайние для стен.',
        'Lay the sheet white side up. Fold it in half, bringing the left edge to the right one, and unfold. Then fold the left edge to the middle crease and unfold, and do the same with the right edge. Three vertical creases divide the sheet into four equal strips: the middle one is needed for the roof and the outer ones for the walls.',
      ),
      check: bi('На белом листе видны три вертикальные складки на равных расстояниях, а сам лист снова лежит квадратом.', 'Three evenly spaced vertical creases show on the white sheet, and the sheet lies flat as a square again.'),
    },
    {
      do: [valley({ line: L.through(P.mid('top'), P.paper(0, 0.5)), moving: P.corner('tl') })],
      say: bi(
        'Сложите левый верхний угол долиной вниз по линии от середины верхнего края под углом 45°: верхний край слева ляжет точно на среднюю складку. Цветная изнанка угла станет левым скатом крыши.',
        'Valley-fold the top left corner down along a line at 45° from the middle of the top edge: the top edge on the left lies exactly on the middle crease. The coloured back of the corner becomes the left slope of the roof.',
      ),
      check: bi('Слева наверху лежит цветной треугольник, его край идёт по средней складке, а внизу он кончается на левом краю посередине его высоты.', 'A coloured triangle lies at the top left, its edge runs along the middle crease, and at the bottom it ends on the left edge at half its height.'),
      mistakes: [
        {
          do: [mountain({ line: L.through(P.mid('top'), P.paper(0, 0.5)), moving: P.corner('tl') })],
          why: bi('Угол ушёл назад, и левый скат остался белым. Сложите угол к себе.', 'The corner went behind, and the left slope stayed white. Fold the corner towards you.'),
        },
        {
          do: [valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top') })],
          why: bi('Вниз сложен весь верхний край, а не угол, и крыша вышла плоской. Линия ската идёт наискось, от середины верхнего края к левому краю.', 'The whole top edge is folded down instead of the corner, and the roof came out flat. The slope line runs at a slant, from the middle of the top edge to the left edge.'),
        },
      ],
    },
    {
      do: [valley({ line: L.through(P.mid('top'), P.paper(1, 0.5)), moving: P.corner('tr') })],
      say: bi(
        'Сложите правый верхний угол так же, под углом 45° от середины верхнего края, чтобы верхний край справа лёг на среднюю складку. Оба угла сходятся на средней складке, и над белой нижней половиной листа стоит цветная крыша.',
        'Fold the top right corner the same way, at 45° from the middle of the top edge, so that the top edge on the right lies on the middle crease. Both corners meet on the middle crease, and a coloured roof stands over the white lower half of the sheet.',
      ),
      check: bi('Верхняя половина листа стала цветным треугольником крыши, а нижняя осталась белой: из неё выйдут стены.', 'The top half of the sheet is now the coloured triangle of the roof, and the bottom half is still white: the walls will come from it.'),
      mistakes: [
        {
          do: [mountain({ line: L.through(P.mid('top'), P.paper(1, 0.5)), moving: P.corner('tr') })],
          why: bi('Правый угол ушёл назад, и правый скат остался белым. Сложите его к себе, как левый.', 'The right corner went behind, and the right slope stayed white. Fold it towards you like the left one.'),
        },
        {
          do: [valley({ line: O2(P.corner('tr'), P.mid('top')), moving: P.corner('tr') })],
          why: bi('Сложена вертикальная полоса справа, а не угол, и дом стал уже. Линия ската идёт наискось, под углом 45°.', 'A vertical strip on the right is folded instead of the corner, and the house became narrower. The slope line runs at a slant, at 45°.'),
        },
      ],
    },
    {
      do: [
        mountain({ line: O2(P.corner('bl'), P.frac('bottom', 1, 4)), moving: P.corner('bl') }),
        mountain({ line: O2(P.corner('br'), P.frac('bottom', 3, 4)), moving: P.corner('br') }),
      ],
      say: bi(
        'Отогните левый край горой назад так, чтобы сгиб прошёл посередине между краем и ближней складкой, а потом так же правый край. Дом станет уже и выше на вид, а острые концы крыши уйдут назад вместе с полосами.',
        'Mountain-fold the left edge behind so that the fold runs halfway between the edge and the nearest crease, then do the same with the right edge. The house becomes narrower and looks taller, and the sharp ends of the roof go behind with the strips.',
      ),
      check: bi('Получился домик: белые стены, над ними цветная треугольная крыша, а по бокам за стены спрятаны две узкие полосы.', 'The result is a house: white walls with a coloured triangular roof over them, and two narrow strips hidden behind the walls at the sides.'),
      mistakes: [
        {
          do: [
            valley({ line: O2(P.corner('bl'), P.frac('bottom', 1, 4)), moving: P.corner('bl') }),
            valley({ line: O2(P.corner('br'), P.frac('bottom', 3, 4)), moving: P.corner('br') }),
          ],
          why: bi('Полосы сложены вперёд долиной и легли на стены цветными лентами. Разверните их и отогните назад.', 'The strips are folded forward as valleys and lie on the walls as coloured bands. Unfold them and fold them behind.'),
        },
        {
          do: [
            mountain({ line: O2(P.corner('bl'), P.mid('bottom')), moving: P.corner('bl') }),
            mountain({ line: O2(P.corner('br'), P.mid('bottom')), moving: P.corner('br') }),
          ],
          why: bi('Края отогнуты по складкам на четвертях, и дом вышел вдвое уже, похожим на башню. Сгиб должен пройти посередине между краем и складкой.', 'The edges are folded along the quarter creases, and the house came out half as wide, like a tower. The fold must run halfway between the edge and the crease.'),
        },
      ],
    },
  ],
  // Silhouette by hand: the roof lines y = x + 1/2 and y = −x + 3/2 send the top corners to
  // (1/2, 1/2); the side strips then go behind at x = 1/8 and x = 7/8 and cut the roof at y = 5/8.
  expect: { flat: { silhouette: [[0.125, 0], [0.875, 0], [0.875, 0.625], [0.5, 1], [0.125, 0.625]], tol: 0.01 } },
};
