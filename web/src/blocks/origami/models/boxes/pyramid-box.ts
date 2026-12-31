import { bi } from '../../../../core/i18n';
import type { ModelDef, PointRef, Shaping } from '../../../../engine/fold/types';
import { foldUnfold, mountain } from '../../../../engine/fold/ops';
import { O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A square pyramid that covers a small gift, from one square, gold side out.
// The square is creased along both diagonals and both middle lines, and then
// along four lines through the centre that halve the angles between the
// diagonals and the middle lines (at 22.5°, 67.5°, 112.5° and 157.5°). Each
// corner folds behind along the line joining the points where its two
// neighbouring lines meet the edges, so the sheet becomes a regular octagon.
// Raised, the four triangles between those lines (centre and a side of the
// octagon on an edge of the square) are the faces of the pyramid, each with an
// apex angle of 45°, and the four triangles around the diagonals fold in half
// inside as gussets; each gusset lies flat against the inside of its
// clockwise neighbour, so the pyramid holds its shape without glue.

const T = Math.tan(Math.PI / 8) / 2; // 0.2071: where the 22.5° lines meet the edges, from the middle
const LO = 0.5 - T;
const HI = 0.5 + T;
const G1 = L.crease('g1'); // 22.5°: (0, LO) to (1, HI)
const G2 = L.crease('g2'); // 67.5°: (LO, 0) to (HI, 1)
const G3 = L.crease('g3'); // 112.5°: (HI, 0) to (LO, 1)
const G4 = L.crease('g4'); // 157.5°: (0, HI) to (1, LO)
const C = P.center();
/** The folding of one half of a gusset line, from the centre to the edge. */
const half = (x: number, y: number, angle: number): Shaping => ({ kind: 'fold', crease: { from: C, to: P.paper(x, y) }, angle, sense: 'viewer' });
// Each gusset (corner) lies flat against the face on its clockwise side: that line folds flat,
// and the other line of the gusset opens to the angle between two neighbouring faces (99.9°).
const FLAT = -176;
const DIHEDRAL = -80;
const base: [PointRef, PointRef, PointRef] = [P.paper(HI, 0), P.paper(LO, 0), P.paper(HI, 1)];

export const pyramidBox: ModelDef = {
  id: 'origami.model.pyramid-box',
  title: bi('Коробка-пирамида', 'Pyramid box'),
  blurb: bi(
    'Четырёхгранная пирамидка из одного квадрата, которой накрывают маленький подарок: лишняя бумага уходит внутрь клиньями, и пирамидка держится без клея.',
    'A four-sided pyramid from one square that covers a small gift: the spare paper goes inside as gussets, and the pyramid holds together without glue.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Пирамида собрана из восьми равных секторов квадрата по 45°, которые разделены линиями, делящими пополам углы между диагоналями и средними линиями. Четыре сектора вокруг средних линий становятся гранями, а четыре сектора вокруг диагоналей складываются пополам и уходят внутрь клиньями. Углы квадрата заранее загнуты назад, чтобы нижний край каждого клина был сгибом и не выходил ниже граней. Каждый клин прилегает изнутри к соседней грани, поэтому форма держится сама. Из квадрата 20\u00a0см получается пирамидка высотой около 9\u00a0см с основанием 8\u00a0см. Это обычная пирамида с клиньями, а не пирамида из базовой формы, которая была в курсе раньше и не узнавалась на картинке. Сверку с базой Гилада Аарони на совпадение с авторскими пирамидами, например Томо Огавы, проводит рецензент прав перед выпуском.',
    'The pyramid is made of eight equal 45° sectors of the square, divided by the lines that halve the angles between the diagonals and the middle lines. The four sectors around the middle lines become the faces, and the four sectors around the diagonals fold in half and go inside as gussets. The corners of the square are folded behind first, so that the bottom edge of each gusset is a fold and does not stick out below the faces. Each gusset lies against the inside of the neighbouring face, so the shape holds by itself. A 20\u00a0cm square gives a pyramid about 9\u00a0cm high on an 8\u00a0cm base. It is a plain gusseted pyramid, not the pyramid from a base that the course had before and that was not recognised in its picture. The rights reviewer compares it with Gilad Aharoni’s database for matches with authored pyramids, such as Tomo Ogawa’s, before release.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'gift', 'pyramid'], occasions: ['gift-wrap', 'new-year', 'birthday'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'foil'], start: 'colour-up' },
  difficulty: 3,
  minutes: 12,
  steps: [
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('br'), layers: 'all', name: 'diag-a' }),
        foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), layers: 'all', name: 'diag-b' }),
        foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all', name: 'mid-v' }),
        foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl'), layers: 'all', name: 'mid-h' }),
      ],
      say: bi(
        'Положите квадрат золотой стороной вверх. Сложите его пополам по обеим диагоналям и по обеим средним линиям, каждый раз хорошо прогладьте сгиб и разверните.',
        'Lay the square gold side up. Fold it in half along both diagonals and along both middle lines, creasing each fold well and unfolding it again.',
      ),
      check: bi('Восемь складок расходятся из центра квадрата, как спицы колеса.', 'Eight creases run out from the centre of the square like the spokes of a wheel.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.crease('diag-a'), L.crease('mid-h'), 0), moving: P.corner('br'), layers: 'all', as: 'mountain', name: 'g1' }),
        foldUnfold({ line: O3(L.crease('diag-a'), L.crease('mid-h'), 1), moving: P.corner('br'), layers: 'all', as: 'mountain', name: 'g3' }),
        foldUnfold({ line: O3(L.crease('diag-b'), L.crease('mid-h'), 0), moving: P.corner('bl'), layers: 'all', as: 'mountain', name: 'g2' }),
        foldUnfold({ line: O3(L.crease('diag-b'), L.crease('mid-h'), 1), moving: P.corner('bl'), layers: 'all', as: 'mountain', name: 'g4' }),
      ],
      say: bi(
        'Теперь разделите пополам каждый угол между диагональю и средней линией. Сложите лист так, чтобы диагональ легла точно на среднюю линию, прогладьте и разверните, и повторите это для всех четырёх таких пар. Эти складки сделайте горами: на золотой стороне они должны выступать гребнями.',
        'Now halve each angle between a diagonal and a middle line. Fold the sheet so that a diagonal lies exactly on a middle line, crease and unfold, and repeat this for all four such pairs. Make these creases mountains: on the gold side they should stand up as ridges.',
      ),
      check: bi('Из центра расходятся шестнадцать складок через равные углы, и новые складки выступают гребнями.', 'Sixteen creases run out from the centre at equal angles, and the new ones stand up as ridges.'),
    },
    {
      do: [
        mountain({ line: L.through(P.intersect(G3, L.edge('bottom')), P.intersect(G4, L.edge('right'))), moving: P.corner('br') }),
        mountain({ line: L.through(P.intersect(G1, L.edge('right')), P.intersect(G2, L.edge('top'))), moving: P.corner('tr') }),
        mountain({ line: L.through(P.intersect(G3, L.edge('top')), P.intersect(G4, L.edge('left'))), moving: P.corner('tl') }),
        mountain({ line: L.through(P.intersect(G1, L.edge('left')), P.intersect(G2, L.edge('bottom'))), moving: P.corner('bl') }),
      ],
      say: bi(
        'Загните каждый угол назад по линии, которая соединяет точки, где две новые складки рядом с этим углом выходят на края листа. Угол ложится на белую сторону, а лист становится правильным восьмиугольником.',
        'Fold each corner behind along the line that joins the points where the two new creases next to that corner reach the edges of the sheet. The corner lies on the white side, and the sheet becomes a regular octagon.',
      ),
      check: bi('Перед вами золотой восьмиугольник, все стороны которого равны.', 'You see a gold octagon with all its sides equal.'),
      mistakes: [
        {
          do: [mountain({ line: L.through(P.mid('bottom'), P.mid('right')), moving: P.corner('br') })],
          why: bi(
            'Угол загнут до середин сторон, и клин окажется короче граней: под пирамидкой останется щель. Загибайте угол только до точек, где выходят новые складки.',
            'The corner is folded to the middles of the sides, so the gusset will be shorter than the faces and leave a gap under the pyramid. Fold the corner only as far as the points where the new creases reach the edges.',
          ),
        },
      ],
    },
  ],
  final: {
    // The faces rise towards the viewer (gold out); the gussets fold in half along the
    // diagonals (valleys seen from the gold side) and lie against the clockwise face.
    shaping: [
      { kind: 'fold', crease: 'diag-a', angle: 176, sense: 'viewer' },
      { kind: 'fold', crease: 'diag-b', angle: 176, sense: 'viewer' },
      half(HI, 0, FLAT), half(1, LO, DIHEDRAL), // corner br onto the bottom face
      half(1, HI, FLAT), half(HI, 1, DIHEDRAL), // corner tr onto the right face
      half(LO, 1, FLAT), half(0, HI, DIHEDRAL), // corner tl onto the top face
      half(0, LO, FLAT), half(LO, 0, DIHEDRAL), // corner bl onto the left face
      { kind: 'stand', on: base },
    ],
    view: { yaw: 25, pitch: 62 },
  },
  expect: {
    // Hand check: the four corners fold behind along lines joining (0.5 ± 0.2071, 0)
    // and the like, so the outline is the regular octagon with those points.
    flat: { silhouette: [[LO, 0], [HI, 0], [1, LO], [1, HI], [HI, 1], [LO, 1], [0, HI], [0, LO]], tol: 0.01 },
  },
};
