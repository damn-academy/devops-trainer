// Santa, a course design of package P2 (new-year category; also version 1 of the gallery Santa).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const santaClaus: ModelDef = {
  id: 'origami.model.santa-claus',
  title: bi('Санта', 'Santa'),
  blurb: bi('Коренастый Санта в остроконечном колпаке с белой опушкой: колпак и опушка получаются из одного угла квадрата.', 'A stocky Santa in a pointed cap with white trim: the cap and the trim both come from one corner of the square.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса: верхний угол дважды перегибается, и на цветной стороне появляется колпак с белой опушкой.', 'Designed for the course: the top corner is folded twice, and a cap with white trim appears on the coloured side.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['santa', 'character', 'christmas'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  designNote: bi('Без базовой формы. Колпак и опушка получаются сменой цвета: верхний угол складывается к центру белой стороной наружу, а его кончик выводится обратно над краем цветной стороной. Чтобы складка колпака легла по опорной линии, сначала намечается середина белого треугольника, а затем сгиб делается посередине между этой линией и краем. Фигура коренастая и квадратная, чтобы отличаться от высокого Деда Мороза.', 'No base. The cap and the trim come from a colour change: the top corner is folded to the centre white side out, and its tip is brought back above the edge coloured side out. So that the cap fold lands on a reference line, the middle of the white triangle is marked first and the fold is then made halfway between that crease and the edge. The figure is square and stocky to tell it apart from the tall Ded Moroz.'),
  steps: [
    {
      do: [rotate({ deg: 45 }), foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат цветной стороной вверх и поверните его на угол. Сложите нижний угол к верхнему и разверните: горизонтальная диагональ разделит лист на верхнюю и нижнюю половины.', 'Lay the square coloured side up and turn it to stand on a corner. Fold the bottom corner to the top corner and unfold: the horizontal diagonal divides the sheet into an upper and a lower half.'),
      check: bi('Диагональ идёт от левого угла к правому и проходит через центр квадрата.', 'The diagonal runs from the left corner to the right corner through the centre of the square.'),
    },
    {
      do: [valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      say: bi('Сложите верхний угол вниз, к середине диагонали, то есть к центру квадрата. Белый треугольник, который смотрит вершиной вниз, станет колпаком с белой опушкой.', 'Fold the top corner down to the middle of the diagonal, which is the centre of the square. The white triangle pointing down will become the cap with its white fur trim.'),
      check: bi('Вершина белого треугольника лежит в центре квадрата, а сверху лист стал плоским.', 'The tip of the white triangle lies on the centre of the square, and the top of the sheet has become flat.'),
      mistakes: [{ do: [mountain({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })], why: bi('Угол отогнут назад, и белого треугольника спереди нет. Разверните его и сложите вперёд долиной, чтобы на цветной стороне появилось лицо.', 'The corner was folded back, so there is no white triangle on the front. Unfold it and fold it forward as a valley so that the face appears on the coloured side.') }],
    },
    {
      do: [foldUnfold({ line: O2(P.corner('tr'), P.paper(0.75, 0.75)), moving: P.now(0.52, 0.6), as: 'valley' })],
      say: bi('Поднимите вершину белого треугольника к середине верхнего края и разверните. Эта линия поможет точно согнуть колпак.', 'Lift the tip of the white triangle to the middle of the top edge and unfold it. This crease helps you fold the cap accurately.'),
      check: bi('Поперёк белого треугольника, посередине его высоты, осталась линия сгиба.', 'A crease is left across the white triangle, halfway up its height.'),
    },
    {
      do: [valley({ line: O3(L.through(P.frac('top', 3, 4), P.frac('right', 3, 4)), L.through(P.mid('top'), P.mid('right'))), moving: P.now(0.52, 0.6) })],
      say: bi('Поднимите вершину ещё раз, но теперь так, чтобы линия с прошлого шага легла на верхний край. Кончик выйдет над краем цветным треугольником колпака, а по бокам от него останутся два белых треугольника опушки.', 'Lift the tip again, this time so that the crease from the last step lies on the top edge. The point comes out above the edge as the coloured triangle of the cap, with two white triangles of fur trim left on either side of it.'),
      check: bi('Над верхним краем торчит цветной треугольник колпака, а у его основания по бокам видны белые треугольники опушки.', 'The coloured triangle of the cap sticks out above the top edge, and white triangles of fur trim show on either side of its base.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.5, 1), P.paper(1, 0.5)), moving: P.now(0.52, 0.6) })], why: bi('Вершина развёрнута по самому верхнему краю, и белая опушка исчезла под колпаком. Колпак с опушкой получается, только когда сгиб проходит ниже края, посередине между линией и краем.', 'The tip was opened along the top edge itself, so the white trim disappeared under the cap. The trimmed cap works only when the fold lies below the edge, halfway between the crease and the edge.') }],
    },
    {
      do: [mountain({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }), mountain({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') })],
      say: bi('Отогните левый и правый углы назад, к центру квадрата. Фигура сузится и станет прямоугольной.', 'Fold the left and right corners back to the centre of the square. The figure becomes narrower and rectangular.'),
      check: bi('Боковые края фигуры идут вертикально и начинаются от концов верхнего края.', 'The sides of the figure run vertically from the ends of the top edge.'),
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') })],
      say: bi('Отогните нижний угол назад, к центру, чтобы Санта стоял на ровном основании.', 'Fold the bottom corner back to the centre so that Santa stands on a flat base.'),
      check: bi('Санта стоит коренастым цветным квадратом, а над ним торчит колпак с белой опушкой.', 'Santa stands as a stocky coloured square, with a cap and its white trim sticking up above it.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.1464, 0.1464], [0.1464, 0.8536], [0.3232, 0.8536], [0.5, 1.0303], [0.6768, 0.8536], [0.8536, 0.8536], [0.8536, 0.1464]], tol: 0.01 },
  },
};
