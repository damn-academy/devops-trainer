// Hedgehog (hedgehog): pass 3 of the animals category. A hedgehog seen from
// the side, folded from a triangle (the square folded along its diagonal with
// the brown outside) that stands on its long fold as the belly. Short slits
// across both sloping edges cut a row of strips, and each strip is folded down
// at its front corner, so the back bristles with spines. The left corner is
// split along the belly and both its layers are turned over: the cream inside
// of the paper shows as the pointed snout.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { farFold, nearFold, slit, swing } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

type V = [number, number];
/** After the first step the long fold lies along y = 0.5 from (-0.207, 0.5) to (1.207, 0.5), and the apex is at (0.5, 1.207). */
const LEFT_CORNER: V = [-0.2071, 0.5];
const APEX: V = [0.5, 1.2071];
const R2 = Math.SQRT1_2;
const UP_LEFT: V = [R2, R2];
const DOWN_RIGHT: V = [R2, -R2];
/** A point at distance u along an edge from its start o (direction n) and depth v inside the paper. */
const at = (o: V, n: V, u: number, v: number): V => [o[0] + n[0] * u + n[1] * v, o[1] + n[1] * u - n[0] * v];
/** Depth of the spine slits and where they start along the front slope (from the left corner) and the rear slope (from the apex). */
const D = 0.1;
const FRONT = [0.48, 0.58, 0.68, 0.78, 0.88];
const REAR = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
const SPINES: [V, V, number][] = [...FRONT.map((u) => [LEFT_CORNER, UP_LEFT, u] as [V, V, number]), ...REAR.map((u) => [APEX, DOWN_RIGHT, u] as [V, V, number])];
/** The snout: the left corner, split along the belly up to x = 0.12 and turned over along the line SNOUT[0]–SNOUT[1]. */
const SNOUT: [V, V, V] = [[0.12, 0.5], [-0.02, 0.73], [-0.18, 0.51]];

export const hedgehog: ModelDef = {
  id: 'origami.model.hedgehog',
  title: bi('Ёж', 'Hedgehog'),
  blurb: bi('Бурый ёж в профиль: колючая спина из ряда иголок и светлый острый нос.', 'A brown hedgehog in profile: a prickly back made of a row of spines and a pale pointed snout.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['hedgehog', 'forest', 'spines'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.kirigami'] },
  paper: { ...square('paper.brown', ['kami'], [15, 25], 'paper.cream'), cuts: true },
  difficulty: 2,
  minutes: 20,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории: прежний ёж был гладким треугольником без иголок и читался как мышь. Ежа узнают по иголкам, поэтому треугольник теперь стоит на длинном сгибе, а обе его наклонные стороны надрезаны рядом коротких полосок, и каждая полоска отогнута так, что её задний уголок торчит иголкой. Острый нос показывает светлую изнанку бумаги.',
    'Designed for the course in the third pass over the category: the old hedgehog was a smooth triangle with no spines and read as a mouse. A hedgehog is known by its spines, so the triangle now stands on its long fold, both of its sloping sides are cut into a row of short strips, and each strip is folded so that its rear corner sticks out as a spine. The pointed snout shows the pale back of the paper.',
  ),
  steps: [
    {
      do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('tl'), layers: 'all' }), rotate({ deg: 135 })],
      say: bi(
        'Положите квадрат светлой стороной вверх и сложите его пополам по диагонали. Поставьте треугольник на длинный сгиб, вершиной вверх: сгиб станет животом ежа, голова будет слева.',
        'Lay the square pale side up and fold it in half along the diagonal. Stand the triangle on its long fold with the apex up: the fold becomes the hedgehog’s belly, and the head will be on the left.',
      ),
      check: bi('Получился бурый треугольник, который стоит на длинном сгибе.', 'The result is a brown triangle standing on its long fold.'),
    },
    {
      do: [slit([-0.3, 0.5], [SNOUT[0][0], 0.5])],
      say: bi('Разрежьте сгиб от левого угла вправо примерно на четверть длины живота: два слоя носа станут свободными.', 'Cut along the fold from the left corner to the right for about a quarter of the length of the belly: the two layers of the snout come apart.'),
      check: bi('У левого угла два слоя больше не соединены сгибом.', 'At the left corner the two layers are no longer joined by the fold.'),
    },
    {
      do: [nearFold(SNOUT[0], SNOUT[1], SNOUT[2])],
      say: bi('Отогните на себя левый угол переднего слоя по наклонной линии от конца разреза вверх: он перевернётся светлой стороной наружу.', 'Fold the left corner of the front layer towards you along a slanted line up from the end of the cut: it turns over and shows its pale side.'),
      check: bi('Спереди у ежа светлый треугольный нос.', 'A pale triangular snout shows at the front of the hedgehog.'),
    },
    {
      do: [farFold(SNOUT[0], SNOUT[1], SNOUT[2])],
      say: bi('Так же отогните левый угол заднего слоя на другую сторону.', 'Fold the left corner of the back layer to the other side in the same way.'),
      check: bi('Нос светлый с обеих сторон.', 'The snout is pale on both sides.'),
    },
    {
      do: SPINES.map(([o, n, u]) => slit(at(o, n, u, -0.05), at(o, n, u, D))),
      say: bi(
        'Сделайте через оба слоя короткие надрезы под прямым углом к наклонным сторонам на равных расстояниях: пять на передней стороне, начиная за носом, и семь на задней, начиная от вершины.',
        'Make short slits through both layers at right angles to the sloping sides, evenly spaced: five on the front side, starting behind the snout, and seven on the rear side, starting at the apex.',
      ),
      check: bi('Обе наклонные стороны разрезаны на ряд коротких полосок.', 'Both sloping sides are cut into a row of short strips.'),
    },
    {
      do: SPINES.map(([o, n, u]) => swing(at(o, n, u, D), at(o, n, u + D, 0), at(o, n, u + 0.006, 0.004))),
      say: bi(
        'У каждой полоски отогните один уголок внутрь под углом сорок пять градусов от конца надреза, через оба слоя: второй уголок останется торчать иголкой.',
        'On each strip, fold one corner in at forty-five degrees from the end of the slit, through both layers: the other corner stays out as a spine.',
      ),
      check: bi('Вся спина ежа покрыта рядом острых иголок.', 'The whole back of the hedgehog is covered with a row of sharp spines.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2027, 0.7683], [0.132, 0.8391], [-0.0038, 0.7033], [0.1197, 0.5005], [0.12, 0.5005], [0.12, 0.5], [1.2071, 0.5], [1.0657, 0.6414], [0.925, 0.6414], [0.9246, 0.6411], [0.9239, 0.6418], [0.9243, 0.6421], [0.9246, 0.6418], [0.9946, 0.7118], [0.9943, 0.7121], [0.8543, 0.7121], [0.8539, 0.7118], [0.8532, 0.7125], [0.8536, 0.7128], [0.8539, 0.7125], [0.9239, 0.7825], [0.9236, 0.7828], [0.7835, 0.7828], [0.7832, 0.7825], [0.7825, 0.7832], [0.7828, 0.7835], [0.7832, 0.7832], [0.8532, 0.8532], [0.8528, 0.8535], [0.7128, 0.8535], [0.7125, 0.8532], [0.7118, 0.8539], [0.7121, 0.8543], [0.7125, 0.8539], [0.7825, 0.9239], [0.7821, 0.9243], [0.6421, 0.9243], [0.6418, 0.9239], [0.6411, 0.9246], [0.6414, 0.925], [0.6418, 0.9246], [0.7118, 0.9946], [0.7114, 0.995], [0.5714, 0.995], [0.5711, 0.9946], [0.5704, 0.9953], [0.5707, 0.9957], [0.5711, 0.9953], [0.6411, 1.0653], [0.6407, 1.0657], [0.5007, 1.0657], [0.5004, 1.0653], [0.4996, 1.066], [0.5704, 1.1367], [0.5, 1.2071], [0.4859, 1.193], [0.4859, 1.0523], [0.4862, 1.0519], [0.4855, 1.0512], [0.4852, 1.0515], [0.4855, 1.0519], [0.4155, 1.1219], [0.4152, 1.1215], [0.4152, 0.9815], [0.4155, 0.9812], [0.4148, 0.9805], [0.4144, 0.9808], [0.4148, 0.9812], [0.3448, 1.0512], [0.3444, 1.0508], [0.3444, 0.9108], [0.3448, 0.9105], [0.3441, 0.9098], [0.3437, 0.9101], [0.3441, 0.9105], [0.2741, 0.9805], [0.2737, 0.9801], [0.2737, 0.8401], [0.2741, 0.8398], [0.2734, 0.8391], [0.273, 0.8394], [0.2734, 0.8398], [0.2034, 0.9098], [0.203, 0.9094], [0.203, 0.7694], [0.2034, 0.7691]] } },
};
