import { bi } from '../../../../core/i18n';
import type { CollapseStack, ModelDef, Shaping, Vec2 } from '../../../../engine/fold/types';
import { collapse, foldUnfold, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The sanbo, a small offering box with a raised base. A blintzed square is
// collapsed into a square base with its four corner flaps outside, the flaps
// of each face are opened as pockets so the face becomes a "house", a page is
// turned on each side, the sides and the roof of the house are folded in, and
// the box is opened. Coordinates in the comments are paper coordinates of the
// unit sheet; the blintzed square has its corners at the middles of the sheet's sides.

/** Paper regions: the left quarter face of the blintzed square and the flap halves hinged to it or next to it. */
const LEFT_FACE: Vec2[] = [[0.25, 0.25], [0.5, 0.5], [0.25, 0.75], [0, 0.5]];
const LOWER: Vec2[][] = [LEFT_FACE, [[0, 0], [0.5, 0], [0, 0.5]], [[0.5, 0], [0.5, 0.5], [0.25, 0.25]]];
const UPPER: Vec2[][] = [LEFT_FACE, [[0, 0.5], [0.5, 1], [0, 1]], [[0.5, 0.5], [0.5, 1], [0.25, 0.75]]];

// The crease pattern allows two corner flaps on the inner faces of the square base either
// against their own faces or wrapped round the outside; in the real model they lie against their faces.
const FLAPS_AGAINST_FACES: CollapseStack[] = [
  { above: LOWER, below: [[[0.5, 0], [1, 0], [0.75, 0.25]]] },
  { above: UPPER, below: [[[0.75, 0.75], [1, 1], [0.5, 1]]] },
];

type Cp = { a: Vec2; b: Vec2; assign: 'M' | 'V' | 'U' | 'F' }[];

/**
 * Paper creases of the pocket squash on one face of the square base (the left quarter face,
 * or the right one through the mirror m): the face folds across its middle, its two corner
 * flaps open out to the sides, and the remaining creases are flattened.
 */
function pockets(m: (x: number) => number): Cp {
  const p = (x: number, y: number): Vec2 => [m(x), y];
  return [
    { a: p(0.25, 0.25), b: p(0.25, 0.75), assign: 'U' },
    { a: p(0.25, 0.75), b: p(0, 0.75), assign: 'U' },
    { a: p(0.25, 0.25), b: p(0, 0.25), assign: 'U' },
    { a: p(0, 0.5), b: p(0.25, 0.75), assign: 'F' },
    { a: p(0, 0.5), b: p(0.25, 0.25), assign: 'F' },
    { a: p(0, 1), b: p(0.25, 0.75), assign: 'F' },
    { a: p(0, 0), b: p(0.25, 0.25), assign: 'F' },
  ];
}

export const sanbo: ModelDef = {
  id: 'origami.model.sanbo',
  title: bi('Санбо', 'Sanbo'),
  blurb: bi(
    'Маленькая японская коробочка на подставке, похожая на поднос для подношений: из одного квадрата получается открытая коробка с приподнятым дном и двумя широкими клапанами по бокам.',
    'A small Japanese box on a stand, shaped like an offering tray: one square becomes an open box with a raised bottom and two wide flaps on its sides.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Традиционная японская модель. Санбо называют деревянную подставку на ножке, на которой в храмах и на Новый год подносят рисовые лепёшки и другие дары; бумажная коробочка повторяет её форму.',
      'A traditional Japanese model. A sanbo is a wooden stand on a foot on which rice cakes and other offerings are presented in temples and at the New Year; the paper box repeats its shape.',
    ),
    sources: ['accessorigami-sanbo', 'origami-me-sanbou'],
  },
  catalog: {
    category: 'boxes',
    tags: ['box', 'sanbo', 'dish', 'stand'],
    occasions: ['new-year', 'table', 'gift-wrap'],
    sheets: 1,
    bases: ['origami.base.blintz', 'origami.base.preliminary'],
    techniques: ['origami.blintz-base', 'origami.preliminary-base', 'origami.squash'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.crimson', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    use('origami.base.blintz'),
    {
      do: [foldUnfold({ line: O1(P.now(0.5, 0), P.now(0.5, 1)), moving: P.now(0.8, 0.5), layers: 'all', name: 'sanbo-axis' })],
      say: bi(
        'Не переворачивайте квадрат: уголки по-прежнему лежат сверху. Сложите его пополам по диагонали, из угла в угол, хорошо прогладьте и разверните.',
        'Do not turn the square over: the corners still lie on top. Fold it in half along a diagonal, from corner to corner, crease well and unfold.',
      ),
      check: bi('Через квадрат из угла в угол проходит новая линия сгиба, и она пересекает две средние линии в центре.', 'A new crease runs across the square from corner to corner, and it crosses the two middle lines at the centre.'),
    },
    {
      do: [collapse({
        creases: [{ line: L.crease('diag-a'), assign: 'M' }, { line: L.crease('diag-b'), assign: 'M' }, { line: L.crease('sanbo-axis'), assign: 'V' }],
        stack: FLAPS_AGAINST_FACES,
      })],
      say: bi(
        'Сложите базовую форму «двойной квадрат». Обе средние линии квадрата, оставшиеся от «блинчика», продавите горой, а новую диагональ согните долиной. Сведите вместе две половины диагонали, и лист сам ляжет двойным квадратом. Уголки «блинчика» окажутся снаружи, по два на передней и на задней грани, и каждый уголок должен лежать на своей грани, а не обхватывать остальные слои.',
        'Fold a square base. Push both middle lines of the square, left from the blintz, into mountain folds and bend the new diagonal into a valley. Bring the two halves of the diagonal together, and the sheet lies down as a double square by itself. The corners of the blintz end up outside, two on the front face and two on the back, and every corner lies on its own face rather than wrapping round the other layers.',
      ),
      check: bi('Получился ромб вчетверо меньше листа с одним закрытым углом, где сходятся все линии сгиба, и открытым концом напротив. На передней грани края двух уголков сходятся на центральной линии сгиба.', 'You have a diamond a quarter the size of the sheet with one closed corner, where all the creases meet, and an open end opposite. On the front face the edges of two corners meet on the centre crease.'),
    },
    {
      do: [collapse({ cp: { creases: pockets((x) => x) }, fixed: P.now(0.4, 0.5) })],
      say: bi(
        'Подденьте пальцем края двух уголков на передней грани там, где они сходятся на центральной линии сгиба, и раскройте кармашки под ними. Опустите открытый конец передней грани к закрытому углу, а уголки при этом разведите в стороны и расплющьте.',
        'Lift the edges of the two corners on the front face where they meet on the centre crease and open the pockets under them. Bring the open end of the front face down to the closed corner, spreading the corners to the sides and flattening them.',
      ),
      check: bi('Передняя сторона стала «домиком»: у закрытого угла лежит прямоугольник, а к открытому концу смотрит треугольная крыша.', 'The front has become a house: a rectangle lies at the closed corner, and a triangular roof points to the open end.'),
    },
    { do: [turnOver()], say: bi('Переверните модель.', 'Turn the model over.') },
    {
      do: [collapse({ cp: { creases: pockets((x) => 1 - x) }, fixed: P.now(0.1, 0.5) })],
      say: bi(
        'Сделайте на этой стороне такой же «домик»: раскройте кармашки под двумя уголками, опустите открытый конец грани к закрытому углу и расплющьте уголки в стороны.',
        'Make the same house on this side: open the pockets under the two corners, bring the open end of the face down to the closed corner and flatten the corners to the sides.',
      ),
      check: bi('С обеих сторон модели одинаковые «домики», и их контуры совпадают.', 'Both sides of the model show the same house, and their outlines match.'),
    },
    {
      do: [valley({ line: O1(P.now(0, 0.5), P.now(1, 0.5)), moving: P.now(0.12, 0.4), layers: 'page' })],
      say: bi(
        'Переложите одну половину домика через центральную линию сгиба на другую сторону, как страницу книги.',
        'Turn one half of the house over the centre crease to the other side, like the page of a book.',
      ),
      check: bi('Сверху открылась гладкая грань с прорезью вдоль центральной линии сгиба, а контур модели не изменился.', 'A smooth face with a slit along the centre crease is now on top, and the outline of the model has not changed.'),
    },
    { do: [turnOver()], say: bi('Переверните модель.', 'Turn the model over.') },
    {
      do: [valley({ line: O1(P.now(0, 0.5), P.now(1, 0.5)), moving: P.now(0.38, 0.6), layers: 'page' })],
      say: bi(
        'На этой стороне тоже переложите страницу, но в обратную сторону, чтобы слоёв справа и слева от центральной линии сгиба стало поровну.',
        'Turn a page on this side too, but in the opposite direction, so that the layers on either side of the centre crease are equal.',
      ),
      check: bi('С обеих сторон сверху лежат гладкие грани с прорезью посередине.', 'Smooth faces with a slit down the middle lie on top on both sides.'),
    },
    {
      do: [
        valley({ line: O1(P.now(0, 0.375), P.now(1, 0.375)), moving: P.now(0.4, 0.3), layers: 'flap', name: 'side-1' }),
        valley({ line: O1(P.now(0, 0.625), P.now(1, 0.625)), moving: P.now(0.4, 0.7), layers: 'flap', name: 'side-2' }),
      ],
      say: bi(
        'Загните верхний слой каждой длинной стороны домика к центральной линии сгиба, так чтобы края встретились на ней. Крыша при этом тоже сужается.',
        'Fold the top layer of each long side of the house to the centre crease so that the edges meet on it. The roof narrows as well.',
      ),
      check: bi('Края сошлись встык на центральной линии сгиба, и модель стала похожа на стрелку.', 'The edges meet edge to edge on the centre crease, and the model looks like an arrow.'),
    },
    {
      do: [valley({ line: O1(P.now(0.25, 0), P.now(0.25, 1)), moving: P.now(0.1, 0.5), layers: 'flap', name: 'roof-1' })],
      say: bi(
        'Опустите треугольник крыши по его основанию, так чтобы острие дошло до нижнего края домика.',
        'Fold the roof triangle down along its base so that its point reaches the bottom edge of the house.',
      ),
      check: bi('Острие крыши лежит на нижнем крае, а сверху остался ровный квадрат.', 'The point of the roof lies on the bottom edge, and a neat square remains on top.'),
    },
    { do: [turnOver()], say: bi('Переверните модель.', 'Turn the model over.') },
    {
      do: [
        valley({ line: O1(P.now(0, 0.375), P.now(1, 0.375)), moving: P.now(0.1, 0.3), layers: 'flap', name: 'side-3' }),
        valley({ line: O1(P.now(0, 0.625), P.now(1, 0.625)), moving: P.now(0.1, 0.7), layers: 'flap', name: 'side-4' }),
      ],
      say: bi(
        'На этой стороне тоже загните обе длинные стороны домика к центральной линии сгиба.',
        'On this side too, fold both long sides of the house to the centre crease.',
      ),
      check: bi('С обеих сторон модели одинаковая стрелка.', 'The model shows the same arrow on both sides.'),
    },
    {
      do: [valley({ line: O1(P.now(0.25, 0), P.now(0.25, 1)), moving: P.now(0.4, 0.5), layers: 'flap', name: 'roof-2' })],
      say: bi(
        'Опустите и эту крышу по её основанию до нижнего края.',
        'Fold this roof down along its base to the bottom edge as well.',
      ),
      check: bi('Модель сложилась в плотный квадрат, а острия обеих крыш смотрят к одному краю.', 'The model has become a compact square, and the points of both roofs face the same edge.'),
    },
    {
      do: [],
      say: bi(
        'Раскройте коробочку изнутри, вставив пальцы в прорезь, расправьте дно и продавите сгибы по углам, чтобы стенки стояли. По бокам коробочки окажутся два острых клапана: их можно оставить, подогнуть горой под дно или приклеить.',
        'Open the box from the inside by putting your fingers into the slit, flatten the bottom and press the creases at the corners so the walls stand. Two pointed flaps end up on the sides of the box: you can leave them, tuck them under the bottom with a mountain fold, or glue them down.',
      ),
      check: bi('Получилась открытая коробочка на приподнятом дне с двумя широкими клапанами по бокам.', 'You have an open box on a raised bottom with two wide flaps on its sides.'),
    },
  ],
  final: {
    // The opened sanbo as a rigid pose: the four side flaps turn square to the compact stack.
    // Those of the upper layers rise and make two walls of the tray, and those of the lower layers
    // turn down and make the legs of the raised stand under it, so the box reads as a tray on a
    // stand from the side. The roofs stay flat on the tray: turned upright they stand as tall
    // triangles over it. A solver opening of the stack (inflate) does not converge (angle error
    // 1.49), because the real opening also bends the layers of the slit; the rigid turn leaves
    // every layer as folded.
    shaping: [...['side-1', 'side-2', 'side-3', 'side-4'].map((c): Shaping => ({ kind: 'hinge', crease: c, angle: 90 }))],
    view: { yaw: 60, pitch: 55 },
  },
  expect: { flat: { silhouette: [[0, 0.375], [0.25, 0.375], [0.25, 0.625], [0, 0.625]], tol: 0.01 } },
};
