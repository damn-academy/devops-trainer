// Icicle, a course design on the kite base. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const icicle: ModelDef = {
  id: 'origami.model.icicle',
  title: bi('Сосулька', 'Icicle'),
  blurb: bi('Длинная узкая сосулька из одного квадрата: две пары складок к диагонали и одна складка, которая выравнивает верх.', 'A long narrow icicle from one square: two pairs of folds to the diagonal and one fold that squares off the top.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе формы «воздушный змей».', 'Designed for the course on the kite base.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['icicle', 'ornament', 'winter'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.kite'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.silver', back: 'paper.white', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi('Сосулька начинается с формы «воздушный змей»: края дважды складываются к диагонали, и угол становится вчетверо острее прямого, а широкий угол складывается вниз и закрывает белую часть. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): сосулек в ней не нашлось. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The icicle starts from the kite base: the edges are folded to the diagonal twice, so the point becomes four times sharper than a right angle, and the wide corner is folded down over the white part. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists no icicles. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [valley({ line: O3(L.through(P.corner('tl'), P.corner('bl')), L.through(P.corner('bl'), P.corner('tr')), 0), moving: P.corner('tl') }), valley({ line: O3(L.through(P.corner('bl'), P.corner('br')), L.through(P.corner('bl'), P.corner('tr')), 0), moving: P.corner('br') })],
      say: bi('Положите квадрат белой стороной вверх и поверните его углом к себе. Представьте диагональ от нижнего угла к верхнему: сложите левый нижний край так, чтобы он лёг вдоль этой линии и прошёл через верхний угол, а потом так же сложите правый нижний край. Края встречаются на диагонали, и квадрат превращается в «воздушного змея».', 'Lay the square white side up and turn it so that a corner points towards you. Picture the diagonal from the bottom corner to the top one: fold the lower left edge so that it lies along this line and passes through the top corner, then fold the lower right edge the same way. The edges meet on the diagonal, and the square turns into a kite.'),
      check: bi('Внизу получился острый угол, а оба цветных клапана сходятся встык на диагонали.', 'There is a sharp point at the bottom, and both coloured flaps meet edge to edge on the diagonal.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.corner('tl'), P.corner('bl')), L.through(P.corner('bl'), P.corner('tr')), 0), moving: P.corner('tl') }), valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br') })], why: bi('Правая половина сложена целиком по диагонали, а не краем к диагонали. Разверните её и сложите к диагонали только нижний правый край.', 'The right half was folded over along the diagonal instead of bringing its edge to the diagonal. Unfold it and fold only the lower right edge to the diagonal.') }],
    },
    {
      do: [valley({ line: O3(L.through(P.corner('bl'), P.paper(0.4142, 1)), L.through(P.corner('bl'), P.corner('tr')), 0), moving: P.now(0.2, 0.42) }), valley({ line: O3(L.through(P.corner('bl'), P.paper(1, 0.4142)), L.through(P.corner('bl'), P.corner('tr')), 0), moving: P.now(0.42, 0.2) })],
      say: bi('Сложите к диагонали ещё раз оба новых края «змея», левый и правый. Нижний угол становится совсем узким, как кончик сосульки.', 'Fold both new edges of the kite, the left one and the right one, to the diagonal once more. The bottom point becomes very narrow, like the tip of an icicle.'),
      check: bi('Края снова встречаются на диагонали, а нижний угол стал вдвое острее, чем был.', 'The edges meet on the diagonal again, and the bottom point is twice as sharp as it was.'),
    },
    {
      do: [valley({ line: O1(P.paper(0.6682, 1), P.paper(1, 0.6682)), moving: P.corner('tr'), layers: 'all' })],
      say: bi('Сложите верхний угол вниз, к себе, по линии, которая соединяет два боковых угла фигуры. Он закроет белый треугольник между клапанами, и верх сосульки станет ровным.', 'Fold the top corner down towards you along the line joining the two side corners of the shape. It covers the white triangle between the flaps, and the top of the icicle becomes straight.'),
      check: bi('Сосулька спереди целиком цветная, сверху ровная, а внизу заканчивается длинным острым кончиком.', 'The front of the icicle is coloured all over, straight at the top, and it ends in a long sharp tip at the bottom.'),
      mistakes: [{ do: [mountain({ line: O1(P.paper(0.6682, 1), P.paper(1, 0.6682)), moving: P.corner('tr') })], why: bi('Угол отогнут назад, и между клапанами спереди остался белый треугольник. Разверните угол и сложите его вперёд, чтобы он закрыл белую часть.', 'The corner was folded behind, so a white triangle is left between the flaps on the front. Unfold the corner and fold it to the front so that it covers the white part.') }],
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните сосульку так, чтобы острый конец смотрел вниз, а ровный верх был сверху: так она висит под крышей.', 'Turn the icicle so that the sharp end points down and the straight top is at the top: this is how it hangs under a roof.'),
      check: bi('Сосулька висит вертикально: широкий верх наверху, а длинный острый конец внизу.', 'The icicle hangs vertically: the wide top is at the top, and the long sharp end is at the bottom.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0], [0.6682, 1], [0.6682, 1], [1, 0.6682]], tol: 0.01 },
  },
};
