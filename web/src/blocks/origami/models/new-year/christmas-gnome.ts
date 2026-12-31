// Christmas gnome, a course design of the new-year category. It replaced the course angel,
// whose head stayed a sharp point in every version and did not read as a head: the gnome
// needs no head at all, because its tall hat sits straight on a big beard.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The frame after the quarter turn: the square stands on a corner, top corner T, centre (0.5, 0.5).
const T: [number, number] = [0.5, 0.5 + Math.SQRT1_2];
// The hat folds bisect the angle between the hat's sides and the centre line; they cross
// the lower edges of the kite on the line through the centre.
const HAT = 1 - Math.SQRT1_2;
// The tip of each flap lies on the centre line at the base of the hat; the nose fold runs from
// the flap's top edge, NOSE away from the centre line, down to the centre line at NOSE_Y.
const HAT_BASE = 0.5 + Math.SQRT1_2 - (Math.SQRT2 - 1);
const NOSE = 0.06;
const NOSE_Y = 0.62;

export const christmasGnome: ModelDef = {
  id: 'origami.model.christmas-gnome',
  title: bi('Рождественский гном', 'Christmas gnome'),
  blurb: bi(
    'Гном в высоком красном колпаке, из-под которого видны только красный нос и большая белая борода. Борода и нос получаются из воздушного змея сменой цвета.',
    'A gnome in a tall red hat, with only a red nose and a big white beard showing beneath it. The beard and the nose come from a kite by colour change.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Модель придумана для курса на основе воздушного змея: колпак получается из красного треугольника над клапанами, борода из самих клапанов, а нос из их уголков.',
      'Designed for the course on the kite: the hat is the red triangle above the flaps, the beard is the flaps themselves, and the nose comes from their corners.',
    ),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['gnome', 'character', 'christmas', 'colour-change'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.kite'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.rotate'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  designNote: bi(
    'Воздушного змея складывают от нижнего угла, поэтому белые клапаны закрывают низ квадрата, а над ними остаётся красный треугольник. Его стороны отгибают назад к средней линии, и колпак становится высоким и узким; те же сгибы срезают широкие углы змея, так что борода получается самой широкой посередине. Нижний угол уходит назад до центра квадрата, а внутренние уголки клапанов отгибаются наружу и открывают красный нос под колпаком. Модель придумана для курса после того, как ангел из того же змея не читался: голова ангела оставалась острым углом. Все шаги проверены на движке складывания, а вид спереди сверен с контуром в ожидании модели.',
    'The kite is folded from the bottom corner, so the white flaps cover the lower part of the square and a red triangle is left above them. Its sides are folded behind to the centre line, and the hat becomes tall and narrow; the same folds cut off the wide corners of the kite, so the beard is widest in the middle. The bottom corner goes behind as far as the centre of the square, and the inner corners of the flaps are folded outward to show a red nose beneath the hat. The model was designed for the course after an angel from the same kite did not read as one, because the angel’s head stayed a sharp point. Every step was checked on the folding engine, and the front view was compared with the outline in the model’s expectation.',
  ),
  steps: [
    {
      do: [rotate({ deg: 45 }), foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi(
        'Положите квадрат красной стороной вверх и поверните его так, чтобы он стоял на углу. Сложите левый угол к правому и разверните: вертикальная диагональ станет средней линией гнома.',
        'Lay the square red side up and turn it to stand on a corner. Fold the left corner to the right corner and unfold: the vertical diagonal becomes the gnome’s centre line.',
      ),
      check: bi('Диагональ идёт от нижнего угла к верхнему.', 'The diagonal runs from the bottom corner to the top corner.'),
    },
    {
      do: [
        valley({ line: O1(P.corner('bl'), P.paper(1, Math.SQRT2 - 1)), moving: P.corner('br') }),
        valley({ line: O1(P.corner('bl'), P.paper(Math.SQRT2 - 1, 1)), moving: P.corner('tl') }),
      ],
      say: bi(
        'Сложите обе нижние стороны к средней линии, как для воздушного змея. Сгибы начинаются в нижнем углу, а белые клапаны ложатся рядом друг с другом и закрывают нижнюю часть квадрата.',
        'Fold both lower edges to the centre line, as for a kite. The folds start at the bottom corner, and the white flaps lie side by side and cover the lower part of the square.',
      ),
      check: bi(
        'Края клапанов сходятся на средней линии, а их верхние края лежат на одной горизонтальной линии. Над этой линией остался красный треугольник, из которого получится колпак.',
        'The edges of the flaps meet on the centre line, and their top edges lie on one horizontal line. Above this line a red triangle is left, and it will become the hat.',
      ),
      mistakes: [
        {
          do: [
            mountain({ line: O1(P.corner('bl'), P.paper(1, Math.SQRT2 - 1)), moving: P.corner('br') }),
            mountain({ line: O1(P.corner('bl'), P.paper(Math.SQRT2 - 1, 1)), moving: P.corner('tl') }),
          ],
          why: bi(
            'Стороны ушли назад, и спереди не видно белых клапанов, из которых получится борода. Разверните их и сложите вперёд долиной.',
            'The edges went behind, so the white flaps that will become the beard are not on the front. Unfold them and fold them forward as valleys.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: L.now(T, [0.5 - HAT, 0.5]), moving: P.now(0.15, 0.75), layers: 'all' }),
        mountain({ line: L.now(T, [0.5 + HAT, 0.5]), moving: P.now(0.85, 0.75), layers: 'all' }),
      ],
      say: bi(
        'Отогните обе стороны красного треугольника назад так, чтобы они легли на среднюю линию с обратной стороны. Сгибы идут от верхнего угла через всю фигуру и срезают её широкие боковые углы, поэтому колпак становится высоким и узким.',
        'Fold both sides of the red triangle behind so that they lie on the centre line at the back. The folds run from the top corner through the whole figure and cut off its wide side corners, so the hat becomes tall and narrow.',
      ),
      check: bi(
        'Колпак стал узким и высоким, а белая борода под ним шире всего посередине фигуры.',
        'The hat has become tall and narrow, and the white beard beneath it is widest in the middle of the figure.',
      ),
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), layers: 'all' })],
      say: bi(
        'Отогните нижний угол назад так, чтобы его кончик дошёл до центра квадрата, то есть до самой широкой части бороды. Снизу у бороды получится ровный край.',
        'Fold the bottom corner behind so that its tip reaches the centre of the square, which is the widest part of the beard. The beard now ends in a straight edge at the bottom.',
      ),
      check: bi('Борода внизу заканчивается прямым краем, а не острым углом.', 'The beard ends in a straight edge at the bottom, not in a sharp point.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), layers: 'all' })],
          why: bi(
            'Угол сложен вперёд, и на бороде появился красный треугольник. Разверните его и отогните назад, за фигуру.',
            'The corner was folded forward, so a red triangle appeared on the beard. Unfold it and fold it behind the figure.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: L.now([0.5, NOSE_Y], [0.5 + NOSE, HAT_BASE]), moving: P.corner('br'), layers: { top: 1 } }),
        valley({ line: L.now([0.5, NOSE_Y], [0.5 - NOSE, HAT_BASE]), moving: P.corner('tl'), layers: { top: 1 } }),
      ],
      say: bi(
        'Внутренние уголки обоих клапанов лежат на средней линии прямо под колпаком. Отогните каждый уголок наружу по короткой линии, которая идёт от верхнего края клапана рядом с серединой вниз к средней линии. Под уголками откроется красная сторона бумаги, и из-под колпака выглянет красный нос.',
        'The inner corners of both flaps lie on the centre line right under the hat. Fold each corner outward along a short line that runs from the flap’s top edge, close to the middle, down to the centre line. The red side of the paper shows under the corners, and a red nose peeks out from under the hat.',
      ),
      check: bi(
        'Под колпаком появился красный нос, который сужается книзу, а вокруг него осталась белая борода.',
        'A red nose that narrows downward has appeared under the hat, and the white beard is left around it.',
      ),
    },
  ],
  expect: {
    flat: { silhouette: [[0.5, 1.2071], [0.2071, 0.5], [0.3536, 0.1464], [0.6464, 0.1464], [0.7929, 0.5]], tol: 0.01 },
  },
};
