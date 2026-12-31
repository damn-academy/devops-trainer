// Five-point star from a pentagon, a course model of package P2 (module 4, lesson origami.stars).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const starFive: ModelDef = {
  id: 'origami.model.star-five',
  title: bi('Пятиконечная звезда из пятиугольника', 'Five-point star from a pentagon'),
  blurb: bi('Двухцветная звезда из пятиугольника: цветная пятиконечная звезда в белой рамке и пять цветных лучей по краям.', 'A two-colour star from a pentagon: a coloured five-pointed star in a white frame and five coloured points round the edge.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса и складывается из пятиугольника, который ученик получает из квадрата в первом уроке модуля.', 'Designed for the course; it is folded from the pentagon the learner makes from a square in the module’s first lesson.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['star', 'pentagon', 'decoration'],
    occasions: ['new-year'],
    sheets: 1,
    bases: [],
    techniques: ['origami.pentagon-from-square', 'origami.valley', 'origami.precrease', 'origami.landmark'],
  },
  paper: { shape: 'pentagon', sizeCm: [15, 25], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'foil'], start: 'colour-up' },
  difficulty: 2,
  minutes: 12,
  designNote: bi('Пятиугольник складывается по пяти осям, углы складываются по линиям через середины соседних сторон (операция O1) группами, в которых нет соседних углов, и между белыми клапанами остаётся цветная пятиконечная звезда (лист кладётся цветной стороной вверх). После каждой группы кончики отгибаются наружу по линии на трёх четвертях высоты клапана (операция O3) и дают пять внешних лучей. Ошибка угла пятиугольника на один градус заметна в этой модели сразу: лучи цветной звезды перестают попадать в углы. В базе Гилада Аарони (giladorigami.com) по запросу «star pentagon» нашлись 133 записи; база перечисляет публикации без самих схем, поэтому совпадение последовательности по ней исключить нельзя. Ход этот — общий приём, и модель подаётся как упражнение курса, а не как новое решение (проверка 31.12.2026).', 'The pentagon is creased along its five axes, the corners are folded along lines through the middles of neighbouring edges (an O1 fold) in groups with no neighbouring corners, and a coloured five-pointed star is left between the white flaps (the sheet starts coloured side up). After each group the tips are folded back out along a line at three quarters of the flap’s height (an O3 fold), giving five outer points. A one-degree error in the pentagon shows at once in this model: the points of the coloured star stop meeting the corners. Gilad Aharoni’s database (giladorigami.com) returns 133 entries for “star pentagon”; it lists publications without the diagrams, so a matching sequence cannot be ruled out. The move is a common one, and the model is presented as a course exercise rather than a new design (checked 31.12.2026).'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('v0'), P.corner('v1')), moving: P.corner('v0'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v1'), P.corner('v2')), moving: P.corner('v1'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v2'), P.corner('v3')), moving: P.corner('v2'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v3'), P.corner('v4')), moving: P.corner('v3'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v4'), P.corner('v0')), moving: P.corner('v4'), as: 'valley' })],
      say: bi('Положите пятиугольник цветной стороной вверх. Сложите его пополам, совместив два соседних угла, и разверните. Повторите это для каждой из пяти пар соседних углов: каждая линия идёт от угла к середине противоположной стороны.', 'Lay the pentagon coloured side up. Fold it in half, bringing two neighbouring corners together, and unfold it. Repeat this for each of the five pairs of neighbouring corners: every crease runs from a corner to the middle of the opposite edge.'),
      check: bi('Пять линий пересекаются в одной точке, центре пятиугольника, и отмечают середины всех сторон.', 'Five creases cross at one point, the centre of the pentagon, and mark the middles of all the edges.'),
    },
    {
      do: [valley({ line: O1(P.mid('e4'), P.mid('e0')), moving: P.corner('v0') }), valley({ line: O1(P.mid('e1'), P.mid('e2')), moving: P.corner('v2') })],
      say: bi('Сложите верхний угол внутрь по линии, которая соединяет середины двух соседних сторон, а затем так же сложите угол через один от него.', 'Fold the top corner in along the line joining the middles of the two neighbouring edges, then fold the corner one further along the same way.'),
      check: bi('Два сложенных угла не доходят до центра и не касаются друг друга.', 'The two folded corners stop short of the centre and do not touch each other.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('v0'), P.center()), moving: P.corner('v0') })], why: bi('Угол сложен точно к центру, и складка прошла мимо середин сторон. Угол нужно складывать по линии, которая соединяет середины двух соседних сторон: тогда вершина не дойдёт до центра.', 'The corner was folded exactly to the centre, so the crease misses the middles of the edges. Fold the corner along the line joining the middles of the two neighbouring edges: then the tip stops short of the centre.') }],
    },
    {
      do: [foldUnfold({ line: O2(P.corner('v0'), P.paper(0.5, 0.8273)), moving: P.now(0.49, 0.6804), as: 'valley' }), foldUnfold({ line: O2(P.corner('v2'), P.paper(0.3076, 0.2352)), moving: P.now(0.402, 0.3482), as: 'valley' }), valley({ line: L.through(P.paper(0.5, 0.8704), P.paper(0.607, 0.8704)), moving: P.now(0.49, 0.6804) }), valley({ line: L.through(P.paper(0.2823, 0.2003), P.paper(0.1957, 0.2632)), moving: P.now(0.402, 0.3482) })],
      say: bi('Сложите вершину верхнего белого треугольника к середине его наружной складки и разверните: поперёк треугольника останется линия. Затем отогните вершину наружу так, чтобы эта линия легла на наружную складку. Кончик выйдет за сторону пятиугольника и станет лучом. Повторите то же со вторым треугольником.', 'Fold the tip of the top white triangle to the middle of its outer crease and unfold it: a crease is left across the triangle. Then fold the tip outwards so that this crease lies on the outer crease. The tip goes past the side of the pentagon and becomes a point. Repeat this with the second triangle.'),
      check: bi('Из двух сторон выступают цветные лучи одинаковой величины.', 'Coloured points of the same size stick out of two sides.'),
      mistakes: [{ do: [valley({ line: L.through(P.paper(0.5, 0.8704), P.paper(0.607, 0.8704)), moving: P.now(0.49, 0.6804) })], why: bi('Отогнут только один кончик, и второй треугольник остался целым. Ту же складку нужно повторить и на нём, иначе звезда получится кривой.', 'Only one tip was folded out, and the second triangle is still whole. Repeat the same fold on it, or the star comes out lopsided.') }],
    },
    {
      do: [valley({ line: O1(P.mid('e0'), P.mid('e1')), moving: P.corner('v1') }), valley({ line: O1(P.mid('e2'), P.mid('e3')), moving: P.corner('v3') })],
      say: bi('Сложите так же внутрь два угла, которые лежат между лучами и не соседствуют друг с другом.', 'Fold in the same way the two corners that lie between the points and are not next to each other.'),
      check: bi('Сложено четыре угла из пяти, и новые треугольники не заходят на лучи.', 'Four corners out of five are folded, and the new triangles do not overlap the points.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('v1'), P.paper(0.1888, 0.6011)), moving: P.now(0.3253, 0.5462), as: 'valley' }), foldUnfold({ line: O2(P.corner('v3'), P.paper(0.6924, 0.2352)), moving: P.now(0.6141, 0.3599), as: 'valley' }), valley({ line: L.through(P.paper(0.1477, 0.6145), P.paper(0.1808, 0.7162)), moving: P.now(0.3253, 0.5462) }), valley({ line: L.through(P.paper(0.7177, 0.2003), P.paper(0.6312, 0.1374)), moving: P.now(0.6141, 0.3599) })],
      say: bi('Отогните вершины двух новых треугольников так же, как первые: наметьте поперечную линию, сложив вершину к середине наружной складки и развернув, и отогните вершину наружу по этой линии.', 'Fold the tips of the two new triangles out in the same way as the first ones: mark the cross crease by folding the tip to the middle of the outer crease and unfolding it, then fold the tip outwards along that crease.'),
      check: bi('Из четырёх сторон выступают одинаковые цветные лучи.', 'Equal coloured points stick out of four sides.'),
    },
    {
      do: [valley({ line: O1(P.mid('e3'), P.mid('e4')), moving: P.corner('v4') }), foldUnfold({ line: O2(P.corner('v4'), P.paper(0.8112, 0.6011)), moving: P.now(0.6685, 0.5653), as: 'valley' }), valley({ line: L.through(P.paper(0.8523, 0.6145), P.paper(0.8854, 0.5127)), moving: P.now(0.6685, 0.5653) })],
      say: bi('Сложите внутрь последний угол и отогните его вершину наружу точно так же. Получился пятиугольник поменьше, перевёрнутый относительно прежнего, а в середине между белыми треугольниками видна цветная пятиконечная звезда.', 'Fold in the last corner and fold its tip outwards in exactly the same way. The result is a smaller pentagon, upside down relative to the original one, and a coloured five-pointed star shows in the middle between the white triangles.'),
      check: bi('Из середины каждой стороны выступает цветной луч, а лучи цветной звезды в центре смотрят точно в углы пятиугольника.', 'A coloured point sticks out of the middle of every side, and the points of the coloured star in the centre reach exactly into the corners of the pentagon.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.1066, 0.6278], [0.2255, 0.7142], [0.2622, 0.8273], [0.3811, 0.8273], [0.5, 0.9136], [0.6189, 0.8273], [0.7378, 0.8273], [0.7745, 0.7142], [0.8934, 0.6278], [0.848, 0.4881], [0.8847, 0.375], [0.7885, 0.3051], [0.7431, 0.1654], [0.5962, 0.1654], [0.5, 0.0955], [0.4038, 0.1654], [0.2569, 0.1654], [0.2115, 0.3051], [0.1153, 0.375], [0.152, 0.4881]], tol: 0.01 },
    layersAt: [{ at: [0.513, 0.521], count: 1 }],
  },
};
