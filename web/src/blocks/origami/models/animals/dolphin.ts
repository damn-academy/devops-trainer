// Dolphin (dolphin): pass 2 of the animals category. A kite whose wide end is
// narrowed so that one corner crosses the axis and stands out as the dorsal
// fin; folded in half with the axis as the belly, it gets a fluke from an
// inside reverse fold and a beak from a crimp. The L.now segments are in the
// frame of the step they belong to (after step 5 the belly runs along y = 0.7758,
// the tail end on the left, the snout on the right).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { crimp, insideReverse, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { KITE, courseOrigin, designNote2, square } from './_kit';

const TR = P.corner('tr'), BL = P.corner('bl');
// The narrowing creases of the wide end: from the blunt corner at 11.25° to the axis.
const C = Math.cos((33.75 * Math.PI) / 180), S = Math.sin((33.75 * Math.PI) / 180);

export const dolphin: ModelDef = {
  id: 'origami.model.dolphin',
  title: bi('Дельфин', 'Dolphin'),
  blurb: bi('Дельфин с длинным клювом, выпуклым лбом, спинным плавником и поднятым хвостом.', 'A dolphin with a long beak, a rounded forehead, a dorsal fin and a raised tail.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['dolphin', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.crimp'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.grey'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе категории: первая версия читалась как лебедь, потому что хвост стоял вертикально, как шея. Теперь широкий конец воздушного змея сужают так, что угол одного клапана переходит через ось и выступает за край: после складывания пополам он становится спинным плавником. Самое широкое место змея становится лбом, острый конец становится клювом, а узкий конец с тупого угла становится хвостом. Положение каждой линии подобрано на движке курса, пока силуэт не стал похож на дельфина, а все шаги не прошли тест складываемости.',
    'Designed for the course in the second pass of the category: the first version read as a swan, because its tail stood upright like a neck. Now the wide end of the kite is narrowed so that the corner of one flap crosses the axis and sticks out past the edge: once the model is folded in half, that corner becomes the dorsal fin. The widest part of the kite becomes the forehead, the sharp end becomes the beak, and the narrowed blunt end becomes the tail. The place of every line was tuned on the course engine until the silhouette looked like a dolphin and every step passed the fold test.',
  ),
  steps: [
    ...KITE,
    {
      do: [
        valley({ line: O1(TR, P.paper(1 - 0.5 * C, 1 - 0.5 * S)), moving: P.paper(0.97, 0.85), layers: 'all' }),
        valley({ line: O1(TR, P.paper(1 - 0.5 * S, 1 - 0.5 * C)), moving: P.paper(0.85, 0.97), layers: 'all' }),
      ],
      say: bi(
        'Сузьте тупой конец змея: сначала сложите правый край вместе со всеми слоями по линии, которая начинается в тупом углу и идёт чуть в стороне от оси. Край перейдёт через ось, и угол клапана выступит за противоположный край. Затем так же сложите левый край к оси.',
        'Narrow the blunt end of the kite: first fold the right edge with every layer along a line that starts at the blunt corner and runs just beside the axis. The edge crosses the axis, and the corner of the flap sticks out past the opposite edge. Then fold the left edge to the axis in the same way.',
      ),
      check: bi('Тупой конец стал острым, а с одной стороны за край выступает небольшой треугольник: это будущий плавник.', 'The blunt end has become sharp, and a small triangle sticks out past the edge on one side: this is the future fin.'),
    },
    {
      do: [mountain({ line: L.diag('a'), moving: P.paper(0.3, 0.6), layers: 'all' }), rotate({ deg: 180 })],
      say: bi(
        'Сложите модель пополам по оси горой и положите её сгибом вниз, суженным концом влево. Сгиб станет брюхом, выступающий треугольник встанет над спиной плавником, а самое широкое место справа станет лбом.',
        'Mountain-fold the model in half along the axis and lay it with the fold at the bottom and the narrowed end on the left. The fold becomes the belly, the triangle that sticks out stands above the back as the fin, and the widest part on the right becomes the forehead.',
      ),
      check: bi('Снизу проходит ровный сгиб, а над спиной ближе к левому концу торчит острый плавник.', 'A straight fold runs along the bottom, and a pointed fin stands above the back nearer the left end.'),
    },
    {
      do: [insideReverse({ line: L.now([-0.15, 0.7758], [-0.2366, 0.8258]), moving: TR })],
      say: bi('Выверните кончик левого конца вверх обратной складкой внутрь: чуть раскройте половины, продавите кончик между ними по наклонной линии и снова сложите. Получится хвост.', 'Inside-reverse fold the tip of the left end upward: open the halves a little, push the tip in between them along the slanted line and close them again. This makes the tail.'),
      check: bi('Кончик хвоста смотрит вверх и назад, а его слои спрятаны между половинами тела.', 'The tip of the tail points up and back, and its layers are hidden between the halves of the body.'),
    },
    {
      do: [crimp({ moving: BL, lineA: L.now([0.76, 0.75], [0.74, 0.9]), lineB: L.now([0.82, 0.75], [0.79, 0.9]) })],
      say: bi('Сложите острый правый конец ступенькой через все слои: две обратные складки рядом опускают его чуть ниже. Над ступенькой остаётся выпуклый лоб, а под ней получается клюв.', 'Crimp the sharp right end through every layer: two reverse folds side by side lower it a little. The rounded forehead stays above the step, and the beak forms below it.'),
      check: bi('Клюв отделён от лба ступенькой и смотрит вперёд, а обе половины сложены одинаково.', 'The beak is set off from the forehead by a step and points forward, and both halves are folded the same way.'),
    },
  ],
  expect: { flat: { silhouette: [[0.6993, 0.7758], [0.7003, 0.7606], [0.8839, 0.7366], [0.7516, 0.8128], [0.7423, 0.8826], [0.5412, 0.9659], [0.2242, 0.9028], [0.127, 1], [-0.2008, 0.8642], [-0.282, 1.0049], [-0.2602, 0.8396], [-0.1497, 0.7758]] } },
};
