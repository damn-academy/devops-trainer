// Five-point star from a pentagon, a course model of package P2 (module 4, lesson origami.stars).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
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
  designNote: bi('Пятиугольник складывается по пяти осям, пять углов складываются по линиям через середины соседних сторон (операция O1), и между белыми клапанами остаётся цветная пятиконечная звезда (лист кладётся цветной стороной вверх). Затем кончики отгибаются наружу по линии на трёх четвертях высоты клапана (операция O3) и дают пять внешних лучей. Ошибка угла пятиугольника на один градус заметна в этой модели сразу: лучи цветной звезды перестают попадать в углы. В базе Гилада Аарони (giladorigami.com) по запросам «pentagon star» и «5 point star» модели с такой последовательностью не найдено; поиск 31.12.2026.', 'The pentagon is creased along its five axes, the five corners are folded along lines through the middles of neighbouring edges (an O1 fold), and a coloured five-pointed star is left between the white flaps (the sheet starts coloured side up). The tips are then folded back out along a line at three quarters of the flap’s height (an O3 fold), giving five outer points. A one-degree error in the pentagon shows at once in this model: the points of the coloured star stop meeting the corners. A search of Gilad Aharoni’s database (giladorigami.com) for “pentagon star” and “5 point star” found no model with this sequence; searched 31.12.2026.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('v0'), P.corner('v1')), moving: P.corner('v0'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v1'), P.corner('v2')), moving: P.corner('v1'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v2'), P.corner('v3')), moving: P.corner('v2'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v3'), P.corner('v4')), moving: P.corner('v3'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v4'), P.corner('v0')), moving: P.corner('v4'), as: 'valley' })],
      say: bi('Положите пятиугольник цветной стороной вверх. Сложите его пополам, совместив два соседних угла, и разверните. Повторите это для каждой из пяти пар соседних углов: каждая линия идёт от угла к середине противоположной стороны.', 'Lay the pentagon coloured side up. Fold it in half, bringing two neighbouring corners together, and unfold it. Repeat this for each of the five pairs of neighbouring corners: every crease runs from a corner to the middle of the opposite edge.'),
      check: bi('Пять линий пересекаются в одной точке, центре пятиугольника, и отмечают середины всех сторон.', 'Five creases cross at one point, the centre of the pentagon, and mark the middles of all the edges.'),
      mistakes: [{ do: [foldUnfold({ line: O2(P.corner('v0'), P.corner('v2')), moving: P.corner('v0'), as: 'valley' })], why: bi('Совмещены не соседние углы, а углы через один. Такая линия не проходит через центр и не отмечает середину стороны, поэтому складывайте угол к его ближайшему соседу.', 'The corners brought together were not neighbours but one apart. Such a crease misses the centre and marks no edge middle, so fold each corner to its nearest neighbour.') }],
    },
    {
      do: [valley({ line: O1(P.mid('e4'), P.mid('e0')), moving: P.corner('v0') }), valley({ line: O1(P.mid('e1'), P.mid('e2')), moving: P.corner('v2') })],
      say: bi('Сложите верхний угол внутрь по линии, которая соединяет середины двух соседних сторон, а затем так же сложите угол через один от него.', 'Fold the top corner in along the line joining the middles of the two neighbouring edges, then fold the corner one further along the same way.'),
      check: bi('Два сложенных угла не доходят до центра и не касаются друг друга.', 'The two folded corners stop short of the centre and do not touch each other.'),
    },
    {
      do: [valley({ line: O1(P.mid('e0'), P.mid('e1')), moving: P.corner('v1') }), valley({ line: O1(P.mid('e2'), P.mid('e3')), moving: P.corner('v3') }), valley({ line: O1(P.mid('e3'), P.mid('e4')), moving: P.corner('v4') })],
      say: bi('Сложите так же три оставшихся угла. Получился пятиугольник поменьше, перевёрнутый относительно прежнего, а между белыми треугольниками в середине видна цветная пятиконечная звезда.', 'Fold the three remaining corners the same way. The result is a smaller pentagon, upside down relative to the original one, and a coloured five-pointed star shows in the middle between the white triangles.'),
      check: bi('Пять белых треугольников одинаковы, а лучи цветной звезды упираются точно в углы нового пятиугольника.', 'The five white triangles are equal, and the points of the coloured star reach exactly into the corners of the new pentagon.'),
    },
    {
      do: [foldUnfold({ line: O2(P.corner('v0'), P.on(L.through(P.mid('e4'), P.mid('e0')), 0.5)), moving: P.corner('v0'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v1'), P.on(L.through(P.mid('e0'), P.mid('e1')), 0.5)), moving: P.corner('v1'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v2'), P.on(L.through(P.mid('e1'), P.mid('e2')), 0.5)), moving: P.corner('v2'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v3'), P.on(L.through(P.mid('e2'), P.mid('e3')), 0.5)), moving: P.corner('v3'), as: 'valley' }), foldUnfold({ line: O2(P.corner('v4'), P.on(L.through(P.mid('e3'), P.mid('e4')), 0.5)), moving: P.corner('v4'), as: 'valley' })],
      say: bi('Сложите вершину каждого белого треугольника к середине его наружной складки и разверните, чтобы на треугольнике осталась поперечная линия.', 'Fold the tip of each white triangle to the middle of its outer crease and unfold it, so that a crease is left across the triangle.'),
      check: bi('На всех пяти треугольниках видна линия, параллельная наружному краю и делящая высоту треугольника пополам.', 'All five triangles show a crease parallel to the outer edge that divides the triangle’s height in half.'),
    },
    {
      do: [valley({ line: O3(L.through(P.on(L.edge('e4'), 0.75), P.on(L.edge('e0'), 0.25)), L.through(P.mid('e4'), P.mid('e0'))), moving: P.corner('v0') }), valley({ line: O3(L.through(P.on(L.edge('e0'), 0.75), P.on(L.edge('e1'), 0.25)), L.through(P.mid('e0'), P.mid('e1'))), moving: P.corner('v1') }), valley({ line: O3(L.through(P.on(L.edge('e1'), 0.75), P.on(L.edge('e2'), 0.25)), L.through(P.mid('e1'), P.mid('e2'))), moving: P.corner('v2') }), valley({ line: O3(L.through(P.on(L.edge('e2'), 0.75), P.on(L.edge('e3'), 0.25)), L.through(P.mid('e2'), P.mid('e3'))), moving: P.corner('v3') }), valley({ line: O3(L.through(P.on(L.edge('e3'), 0.75), P.on(L.edge('e4'), 0.25)), L.through(P.mid('e3'), P.mid('e4'))), moving: P.corner('v4') })],
      say: bi('Отогните вершину каждого треугольника наружу так, чтобы его поперечная линия легла на наружную складку. Кончики выйдут за стороны пятиугольника и станут внешними лучами звезды.', 'Fold the tip of each triangle outwards so that its cross crease lies on the outer crease. The tips go past the sides of the pentagon and become the outer points of the star.'),
      check: bi('Из середины каждой стороны выступает цветной луч, а цветная звезда в центре осталась открытой и по-прежнему смотрит лучами в углы.', 'A coloured point sticks out of the middle of every side, and the coloured star in the centre is still uncovered and still points into the corners.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.on(L.edge('e4'), 0.75), P.on(L.edge('e0'), 0.25)), L.through(P.mid('e4'), P.mid('e0'))), moving: P.corner('v0') })], why: bi('Отогнут только один кончик. Звезда получится кривой, если не повторить ту же складку на всех пяти треугольниках.', 'Only one tip was folded out. The star comes out lopsided unless the same fold is repeated on all five triangles.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0.1066, 0.6278], [0.2255, 0.7142], [0.2622, 0.8273], [0.3811, 0.8273], [0.5, 0.9136], [0.6189, 0.8273], [0.7378, 0.8273], [0.7745, 0.7142], [0.8934, 0.6278], [0.848, 0.4881], [0.8847, 0.375], [0.7885, 0.3051], [0.7431, 0.1654], [0.5962, 0.1654], [0.5, 0.0955], [0.4038, 0.1654], [0.2569, 0.1654], [0.2115, 0.3051], [0.1153, 0.375], [0.152, 0.4881]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.5], count: 0 }],
  },
};
