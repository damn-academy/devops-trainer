// Deer head, a course design of package P2 (new-year category; also version 1 of the gallery deer).
// Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const reindeer: ModelDef = {
  id: 'origami.model.reindeer',
  title: bi('Голова оленя', 'Deer head'),
  blurb: bi('Голова северного оленя с широкими рогами из одного квадрата.', 'A reindeer head with broad antlers from one square.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе формы «воздушный змей»: рога получаются из клапанов змея, а морда — из его длинного угла.', 'Designed for the course on the kite base: the antlers come from the kite flaps, and the face from its long corner.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['deer', 'reindeer', 'animal', 'character'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: ['origami.base.kite'],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.brown', back: 'paper.white', kinds: ['kami', 'kraft'], start: 'colour-up' },
  difficulty: 2,
  minutes: 6,
  designNote: bi('Основа — воздушный змей, сложенный от верхнего угла, как у ангела из этого же курса: две модели показывают, как из одной формы получаются разные фигуры. Нижние части клапанов отгибаются обратно наружу и показывают цветную сторону, поэтому рога цветные, а длинный нижний угол змея остаётся мордой. Верхний угол уходит назад и делает прямой лоб.', 'The base is a kite folded from the top corner, as for the angel in this course: the two models show how one base gives different figures. The lower parts of the flaps are folded back outward and show the coloured side, so the antlers are coloured, while the long lower corner of the kite stays as the face. The top corner goes behind to make a straight forehead.'),
  steps: [
    {
      do: [rotate({ deg: 45 }), foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi('Положите квадрат цветной стороной вверх и поверните его на угол. Сложите левый угол к правому и разверните: вертикальная диагональ станет средней линией головы.', 'Lay the square coloured side up and turn it to stand on a corner. Fold the left corner to the right corner and unfold: the vertical diagonal becomes the centre line of the head.'),
      check: bi('Диагональ идёт от нижнего угла к верхнему.', 'The diagonal runs from the bottom corner to the top corner.'),
    },
    {
      do: [valley({ line: O1(P.corner('tr'), P.paper(0, 0.5858)), moving: P.corner('tl') }), valley({ line: O1(P.corner('tr'), P.paper(0.5858, 0)), moving: P.corner('br') })],
      say: bi('Сложите оба верхних края к средней линии, как для воздушного змея. Сгибы начинаются в верхнем углу, а белые клапаны ложатся рядом друг с другом.', 'Fold both upper edges to the centre line, as for a kite. The folds start at the top corner, and the white flaps lie side by side.'),
      check: bi('Края клапанов сходятся на средней линии, а их нижние уголки встречаются в одной точке посередине фигуры.', 'The edges of the flaps meet on the centre line, and their lower tips meet at one point in the middle of the figure.'),
    },
    {
      do: [valley({ line: O1(P.mid('top'), P.paper(0, 0.5858)), moving: P.now(0.45, 0.25) }), valley({ line: O1(P.mid('right'), P.paper(0.5858, 0)), moving: P.now(0.55, 0.25) })],
      say: bi('Отогните нижнюю часть каждого клапана наружу и вверх по линии от середины его внутреннего края к внешнему углу. Клапаны раскинутся в стороны цветными рогами.', 'Fold the lower part of each flap outward and upward along a line from the middle of its inner edge to its outer corner. The flaps spread to the sides as coloured antlers.'),
      check: bi('Широкие цветные рога расходятся вверх и в стороны, а под ними снова видна цветная морда с острым концом внизу.', 'Broad coloured antlers spread upward and outward, and the coloured face with its pointed end at the bottom shows again below them.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0, 0.5858), P.paper(0.5858, 0)), moving: P.corner('bl') })], why: bi('Вверх сложен нижний угол, и морда легла на клапаны. Разверните его: отгибать нужно только нижние части белых клапанов, каждую по линии от середины внутреннего края к внешнему углу.', 'The whole figure was folded across, so the face landed on the antlers. Unfold it: only the lower parts of the white flaps fold, each along a line from the middle of the inner edge to the outer corner.') }],
    },
    {
      do: [mountain({ line: O2(P.corner('tr'), P.paper(0.5, 0.5)), moving: P.corner('tr') })],
      say: bi('Отогните верхний угол назад так, чтобы он коснулся центра квадрата. Между рогами появится ровный светлый лоб.', 'Fold the top corner back so that it touches the centre of the square. A straight, light forehead appears between the antlers.'),
      check: bi('Верх головы прямой, и рога начинаются по краям лба.', 'The top of the head is straight, and the antlers start at the edges of the forehead.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('tr'), P.paper(0.5, 0.5)), moving: P.corner('tr'), layers: 'all' })], why: bi('Угол сложен вперёд и закрыл рога сверху. Разверните его и отогните назад, за голову.', 'The corner was folded forward and covered the antlers from above. Unfold it and fold it back behind the head.') }],
    },
    {
      do: [mountain({ line: O2(P.corner('bl'), P.paper(0.125, 0.125)), moving: P.corner('bl') })],
      say: bi('Отогните самый кончик нижнего угла назад, чтобы морда стала тупой.', 'Fold the very tip of the bottom corner back to blunt the muzzle.'),
      check: bi('Голова оленя сужается книзу к тупой морде, над светлым лбом раскинулись рога.', 'The deer’s head narrows to a blunt muzzle at the bottom, with antlers spreading above the light forehead.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.0087, 0.6141], [0.2753, 0.6646], [0.3536, 0.8536], [0.6464, 0.8536], [0.7247, 0.6646], [0.9913, 0.6141], [0.9142, 0.2071], [0.5884, -0.1187], [0.4116, -0.1187], [0.0858, 0.2071]], tol: 0.01 },
  },
};
