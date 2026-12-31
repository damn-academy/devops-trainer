// The lizard of module 14. The lesson designs a lizard tree; the course model
// folds the same six parts (head, four legs, tail) from the classic frog base,
// whose eight free flaps can be narrowed and turned one at a time. The four
// flaps at the bottom point (the edge middles) are narrowed as in the
// traditional frog: two become the front legs, the other two stay together as
// the head. The upper part is narrowed through all layers into the tail, and two
// of its corner flaps swing out as the hind legs.
//
// Frame after the frog base: the spine is the vertical x = SP, the side corners
// lie at height 1/4, the bottom point at height B and the top point at TOP.

import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { insideReverse, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st } from '../traditional/_kit';

const SP = 0.25 + (1 - Math.SQRT1_2) / 2;
const B = (Math.SQRT2 - 1) / 4;
const TOP = B + 0.5;
// A lower edge meets the spine at 45° at the bottom point, an upper edge at 22.5° at the top point:
// the narrowing creases halve these angles.
const T8 = Math.tan(Math.PI / 8);
const T16 = Math.tan(Math.PI / 16);
const LEG = { b: P.paper(0, 0.5), d: P.paper(0.5, 1) };

/** Fold a lower edge of the top layer to the spine, the left one (sg = −1) or the right one (sg = 1). */
const narrow = (sg: -1 | 1): Op => valley({ line: L.now([SP, B], [SP + sg * T8 * 0.2, B + 0.2]), moving: P.now(SP + sg * 0.09, 0.23), layers: { top: 1 } });
/** Fold an upper edge of every layer to the spine. */
const narrowTop = (sg: -1 | 1): Op => valley({ line: L.now([SP, TOP], [SP + sg * T16 * 0.2, TOP - 0.2]), moving: P.now(SP + sg * 0.075, 0.4), layers: 'all' });
/** Turn one page about the spine, picked above the narrowed part. */
const page = (dx: number): Op => valley({ line: L.now([SP, -2], [SP, 2]), moving: P.now(SP + dx, 0.45), layers: 'page' });
/** A front leg: an inside reverse fold along the line through (SP, 0.25) rising at 50° to the right (sx = 1) or to the left. */
const frontLeg = (leg: keyof typeof LEG, sx: 1 | -1): Op => {
  const r = (50 * Math.PI) / 180;
  const d: [number, number] = [Math.cos(r) * sx, Math.sin(r)];
  return insideReverse({ line: L.now([SP - d[0], 0.25 - d[1]], [SP + d[0], 0.25 + d[1]]), moving: LEG[leg] });
};
/** A hind leg: the corner flap swung out along the line through (SP, 0.42) rising at 52° to the right (sx = 1) or to the left. */
const hindLeg = (corner: [number, number], sx: 1 | -1): Op => {
  const r = (52 * Math.PI) / 180;
  const d: [number, number] = [Math.cos(r) * sx, Math.sin(r)];
  return valley({ line: L.now([SP - d[0], 0.42 - d[1]], [SP + d[0], 0.42 + d[1]]), moving: P.paper(corner[0], corner[1]), layers: 'flap' });
};

const narrowBoth: [string, string] = ['Сложите нижние края верхнего слоя к средней линии, сначала левый, потом правый.', 'Fold the lower edges of the top layer to the middle line, first the left one, then the right one.'];

export const designLizard: ModelDef = {
  id: 'origami.model.design-lizard',
  title: bi('Ящерица курса', 'The course lizard'),
  blurb: bi(
    'Ящерица из базовой формы «лягушка»: голова, четыре расставленные лапы и длинный хвост из одного квадрата без разрезов.',
    'A lizard from the frog base: a head, four spread legs and a long tail from one uncut square.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Ящерицу спроектировали в курсе damn.academy, разложив шесть частей её дерева по клапанам базовой формы «лягушка».',
      'Designed in the damn.academy course by laying out the six parts of the lizard tree on the flaps of the frog base.',
    ),
    sources: ['lang-ods'],
  },
  designNote: bi(
    'Базовая форма «лягушка» представляет собой одноосевую базу звёздного дерева с восемью клапанами: четыре клапана растут из середин сторон листа и сходятся в нижней точке, а четыре растут из углов и сходятся в верхней точке. Ящерице нужны шесть частей, поэтому два клапана из середин сторон становятся передними лапами, два других остаются вместе и образуют голову, два угловых клапана становятся задними лапами, а два других вместе с серединой листа сужаются в хвост. Нижние клапаны сужаются так же, как у традиционной лягушки, а верх модели сужается сразу через все слои. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The frog base is a uniaxial base of a star tree with eight flaps: four grow from the middles of the sides and meet at the bottom point, four grow from the corners and meet at the top one. The lizard needs six parts, so two edge flaps become the front legs, the other two stay together as the head, two corner flaps become the hind legs, and the other two narrow into the tail together with the middle of the sheet. The lower flaps are narrowed as in the traditional frog, and the top is narrowed through all its layers at once. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'design',
    tags: ['lizard', 'reptile', 'frog-base'],
    occasions: ['children'],
    sheets: 1,
    bases: ['origami.base.frog'],
    techniques: ['origami.uniaxial-base', 'origami.valley', 'origami.turn-over', 'origami.inside-reverse'],
    hidden: true,
  },
  paper: { shape: 'square', sizeCm: [20, 30], front: 'paper.green', back: 'paper.white', kinds: ['kami'] },
  difficulty: 3,
  minutes: 35,
  steps: [
    use('origami.base.frog'),
    st([narrow(-1), narrow(1)], narrowBoth, ['Нижняя часть передней грани сузилась, и её края сошлись на средней линии.', 'The lower part of the front face is narrow, and its edges meet on the middle line.']),
    st(
      [page(-0.02), page(-0.02)],
      ['Переложите две страницы слева направо, и сверху окажется грань, нижняя часть которой ещё широкая.', 'Turn two pages from left to right, so that a face whose lower part is still wide comes to the top.'],
      ['Сверху лежит грань, нижняя часть которой ещё не сужена.', 'A face whose lower part is not yet narrowed lies on top.'],
    ),
    st([narrow(-1), narrow(1)], ['Сузьте и эту грань, сложив нижние края к средней линии.', 'Narrow this face too by folding its lower edges to the middle line.'], ['На этой стороне сужены уже две грани.', 'Two faces on this side are narrow now.']),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.'], ['Сверху лежит грань, нижняя часть которой ещё широкая.', 'A face whose lower part is still wide lies on top.']),
    st([narrow(-1), narrow(1)], narrowBoth, ['Нижняя часть этой грани тоже сузилась.', 'The lower part of this face is narrow too.']),
    st(
      [page(0.02), page(0.02)],
      ['Переложите две страницы справа налево, и сверху окажется последняя широкая грань.', 'Turn two pages from right to left, so that the last wide face comes to the top.'],
      ['Сверху лежит последняя грань с широкой нижней частью.', 'The last face with a wide lower part lies on top.'],
    ),
    st(
      [narrow(-1), narrow(1)],
      ['Сузьте последнюю грань так же: сложите её нижние края к средней линии.', 'Narrow the last face in the same way by folding its lower edges to the middle line.'],
      ['Внизу получились четыре тонких клапана, которые сходятся в нижней точке.', 'Four thin flaps meet at the bottom point.'],
    ),
    st(
      [frontLeg('b', 1), frontLeg('d', -1)],
      [
        'Вогните два тонких нижних клапана внутрь обратной складкой, один вправо, другой влево, и они станут передними лапами. Два оставшихся клапана не трогайте: вместе они станут головой.',
        'Inside-reverse fold two of the thin lower flaps, one to the right and the other to the left; they become the front legs. Leave the other two flaps together, and they become the head.',
      ],
      ['По бокам от нижней точки торчат две короткие лапы, а между ними вниз смотрит острая голова.', 'Two short legs stick out on both sides of the bottom point, and the pointed head looks down between them.'],
    ),
    st(
      [narrowTop(-1), narrowTop(1)],
      [
        'Сложите верхние края к средней линии сразу через все слои, сначала левый, потом правый. Верх модели станет длинным и узким, и из него получится хвост.',
        'Fold the upper edges to the middle line through all the layers at once, first the left one, then the right one. The top of the model becomes long and narrow, and it becomes the tail.',
      ],
      ['Верхняя часть сузилась в длинное острие.', 'The upper part has narrowed into a long point.'],
    ),
    st(
      [hindLeg([0.99, 0.99], 1), hindLeg([0.01, 0.01], -1)],
      [
        'Отогните в стороны два угловых клапана хвоста, один вправо, другой влево, по косым линиям, которые пересекают среднюю линию чуть выше боковых углов. Эти клапаны станут задними лапами.',
        'Swing two corner flaps of the tail out, one to the right and the other to the left, along slanting lines that cross the middle line a little above the side corners. These flaps become the hind legs.',
      ],
      ['Задние лапы расходятся в стороны симметрично, а между ними остался узкий хвост.', 'The hind legs spread symmetrically, with the narrow tail between them.'],
    ),
    st(
      rotate({ deg: 180 }),
      ['Поверните модель головой вверх.', 'Turn the model so that the head points up.'],
      ['Ящерица готова: острая голова, короткие передние лапы, широкое туловище, длинные задние лапы и хвост.', 'The lizard is finished: a pointed head, short front legs, a broad body, long hind legs and a tail.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 20 } },
  expect: { flat: { silhouette: [[0.4371,0.5055],[0.3964,0.6036],[0.3964,0.4571],[0.364,0.4957],[0.3847,0.5089],[0.3571,0.504],[0.3558,0.5055],[0.3182,0.4972],[0.3236,0.47],[0.3399,0.4671],[0.3293,0.4413],[0.3559,0.3076],[0.2183,0.2427],[0.3673,0.2499],[0.3964,0.1036],[0.4255,0.2499],[0.5746,0.2427],[0.4312,0.2784],[0.4636,0.4413],[0.453,0.4671],[0.4693,0.47],[0.4747,0.4972]], tol: 0.01 } },
};
