import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping, Vec2 } from '../../../../engine/fold/types';
import { foldUnfold } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// An open square sweet dish with flared walls and pinched corners. The square
// is creased into quarters both ways and along both diagonals. The middle
// two-by-two block is the floor, the four middle strips along the edges are
// the walls, and each corner square is pinched along its diagonal into an ear
// that sticks out from the corner and holds the two walls beside it.
//
// The walls lean out by 15° (fold 75° from the floor). At a floor corner five
// creases meet: the two floor edges, the two sides of the corner square and
// its diagonal; with the floor and the walls rigid this is a degree-5 vertex
// with two degrees of freedom. Solving the closure of the rotations about the
// five creases (scratch solve, symmetric in the diagonal) with both walls at 75°
// gives the sides of the corner square at −35.26° and the diagonal at 150°: the
// diagonal always folds by twice the wall angle, so the ear is a V that opens
// by 30° and points out and down along the diagonal.

const WALL = 75;
const SIDE = -35.26;
const EAR = 150;
/** The eight symmetries of the square, as maps of paper points. */
const SYM: ((p: Vec2) => Vec2)[] = [0, 1, 2, 3].flatMap((k) => {
  const r = (p: Vec2): Vec2 => {
    let [x, y] = [p[0] - 0.5, p[1] - 0.5];
    for (let i = 0; i < k; i++) [x, y] = [-y, x];
    return [x + 0.5, y + 0.5];
  };
  return [r, (p: Vec2) => r([p[1], p[0]])];
});
/** A fold of every image of the paper segment a–b under the square's symmetry (each image once). */
function everywhere(a: Vec2, b: Vec2, angle: number): Shaping[] {
  const seen = new Set<string>();
  const out: Shaping[] = [];
  for (const g of SYM) {
    const [p, q] = [g(a), g(b)];
    const key = [p, q].map((v) => v.map((x) => x.toFixed(5)).join(',')).sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: 'fold', crease: { from: P.paper(...p), to: P.paper(...q) }, angle });
  }
  return out;
}

export const candyDish: ModelDef = {
  id: 'origami.model.candy-dish',
  title: bi('Конфетница', 'Sweet dish'),
  blurb: bi(
    'Открытая квадратная конфетница из одного листа: стенки расходятся наружу, а защипнутые уголки держат их без клея.',
    'An open square sweet dish from one sheet: the walls lean outwards, and the pinched corners hold them without glue.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  designNote: bi(
    'Раньше здесь была традиционная солонка на двойном «блинчике», но на картинке её карманы не раскрывались, и зритель видел плоский квадрат. Новая конфетница устроена как самый простой лоток: середина листа размером в половину стороны становится дном, полосы вдоль краёв становятся стенками, а угловые квадраты защипываются по диагонали в ушки. Стенки отклонены наружу на 15°, и расчёт вершины на углу дна показывает, что диагональ ушка тогда складывается ровно на удвоенный угол стенки, а бока углового квадрата на −35°. Разметка требует только сгибов пополам, поэтому линейка не нужна. Защипнутые углы известны у многих простых лотков; сверку с базой Гилада Аарони на совпадение с авторскими моделями проводит рецензент прав перед выпуском.',
    'This used to be the traditional salt cellar on a double blintz, but in the picture its pockets did not open, and the viewer saw a flat square. The new sweet dish is built as the simplest tray: the middle of the sheet, half its side across, becomes the floor, the strips along the edges become the walls, and the corner squares are pinched along their diagonals into ears. The walls lean out by 15°, and solving the vertex at a corner of the floor shows that the ear’s diagonal then folds by exactly twice the wall angle, and the sides of the corner square by −35°. The layout needs only folds in half, so no ruler is needed. Pinched corners are known from many simple trays; the rights reviewer compares the design with Gilad Aharoni’s database for matches with authored models before release.',
  ),
  catalog: { category: 'boxes', tags: ['dish', 'table', 'sweets'], occasions: ['party', 'new-year', 'table', 'birthday'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [20, 30], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'washi', 'printer'], start: 'colour-up' },
  difficulty: 1,
  minutes: 6,
  steps: [
    {
      do: [
        foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all', name: 'mid-v' }),
        foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl'), layers: 'all', name: 'mid-h' }),
      ],
      say: bi(
        'Положите квадрат красной стороной вверх. Сложите его пополам слева направо и разверните, затем пополам снизу вверх и снова разверните.',
        'Lay the square red side up. Fold it in half from left to right and unfold, then in half from bottom to top and unfold again.',
      ),
      check: bi('Две складки крестом делят квадрат на четыре равные части.', 'Two creases cross and divide the square into four equal parts.'),
    },
    {
      do: [
        foldUnfold({ line: L.through(P.frac('bottom', 1, 4), P.frac('top', 1, 4)), moving: P.corner('bl'), layers: 'all', name: 'q-l' }),
        foldUnfold({ line: L.through(P.frac('bottom', 3, 4), P.frac('top', 3, 4)), moving: P.corner('br'), layers: 'all', name: 'q-r' }),
        foldUnfold({ line: L.through(P.frac('left', 1, 4), P.frac('right', 1, 4)), moving: P.corner('bl'), layers: 'all', name: 'q-b' }),
        foldUnfold({ line: L.through(P.frac('left', 3, 4), P.frac('right', 3, 4)), moving: P.corner('tl'), layers: 'all', name: 'q-t' }),
      ],
      say: bi(
        'Подогните каждый край к средней складке, прогладьте и разверните. Четыре новые складки отделяют от каждого края полосу в четверть стороны: это будущие стенки, а квадрат посередине станет дном.',
        'Fold each edge to the middle crease, crease and unfold. The four new creases mark off a strip a quarter of the side wide along every edge: these are the future walls, and the square in the middle becomes the floor.',
      ),
      check: bi('Складки делят лист на шестнадцать равных квадратиков.', 'The creases divide the sheet into sixteen equal little squares.'),
    },
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('br'), layers: 'all', name: 'diag-a' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), layers: 'all', name: 'diag-b' }),
      ],
      say: bi(
        'Сложите лист по обеим диагоналям и каждый раз разверните. Затем поднимите стенки по складкам вокруг дна, слегка отклоняя их наружу, и защипните каждый угловой квадратик по его диагонали в ушко, которое смотрит наружу: ушко держит две соседние стенки.',
        'Fold the sheet along both diagonals, unfolding each time. Then raise the walls along the creases around the floor, leaning them slightly outwards, and pinch each corner square along its diagonal into an ear that points outwards: the ear holds the two walls beside it.',
      ),
      check: bi('Конфетница стоит на квадратном дне, четыре стенки расходятся наружу, а в каждом углу торчит защипнутое ушко.', 'The dish stands on its square floor, the four walls lean outwards, and a pinched ear sticks out at every corner.'),
    },
  ],
  final: {
    shaping: [
      // The walls rise towards the red side (the side up at step 0), so the dish is red inside.
      ...everywhere([0.25, 0.25], [0.25, 0.75], WALL),
      // The corner squares: their sides turn back and their diagonals pinch into ears.
      ...everywhere([0.25, 0], [0.25, 0.25], SIDE),
      ...everywhere([0, 0], [0.25, 0.25], EAR),
      { kind: 'stand', at: P.center() },
    ],
    view: { yaw: 20, pitch: 50 },
  },
  expect: {
    // Hand check: only precreases, so the flat outline is the whole square.
    flat: { silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]], tol: 0.01 },
  },
};
