// Dolphin (dolphin): pass 2 of the animals category. A kite whose wide end is
// narrowed so that one corner crosses the axis and stands out as the dorsal
// fin; folded in half with the axis as the belly, it gets a fluke from an
// inside reverse fold, a beak from a crimp, and (pass 3) an arch from a wedge
// crimp in front of the fin. The L.now segments are in the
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
  blurb: bi('Дельфин в прыжке: тело выгнуто дугой, на её верху стоит спинной плавник, хвост поднят, а выпуклый лоб и клюв опущены вниз.', 'A dolphin in a leap: the body arches, the dorsal fin stands at the top of the arch, the tail is raised, and the rounded forehead and the beak point down.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['dolphin', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.crimp'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.grey'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе категории: первая версия читалась как лебедь, потому что хвост стоял вертикально, как шея. Теперь широкий конец воздушного змея сужают так, что угол одного клапана переходит через ось и выступает за край: после складывания пополам он становится спинным плавником. Самое широкое место змея становится лбом, острый конец становится клювом, а узкий конец с тупого угла становится хвостом. В третьем проходе прямое тело казалось зрителю самолётом или акулой, поэтому в конце его выгибают дугой клиновидной ступенькой за плавником, как у дельфина в прыжке. Положение каждой линии подобрано на движке курса, а все шаги прошли тест складываемости.',
    'Designed for the course in the second pass of the category: the first version read as a swan, because its tail stood upright like a neck. Now the wide end of the kite is narrowed so that the corner of one flap crosses the axis and sticks out past the edge: once the model is folded in half, that corner becomes the dorsal fin. The widest part of the kite becomes the forehead, the sharp end becomes the beak, and the narrowed blunt end becomes the tail. In the third pass the straight body made viewers think of a jet plane or a shark, so at the end it is arched with a wedge-shaped crimp in front of the fin, like a dolphin in a leap. The place of every line was tuned on the course engine, and every step passed the fold test.',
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
    {
      do: [crimp({ moving: BL, lineA: L.now([0.28, 0.7758], [0.3, 1.0]), lineB: L.now([0.32, 0.7758], [0.3, 1.0]) })],
      say: bi(
        'Сложите тело клиновидной ступенькой через все слои сразу за плавником: две обратные складки идут от брюха вверх и сходятся над спиной. Передняя половина тела наклонится вниз, и дельфин выгнется дугой, как в прыжке.',
        'Crimp the body through every layer just in front of the fin with a wedge-shaped step: two reverse folds run up from the belly and meet above the back. The front half of the body tilts down, and the dolphin arches as if in a leap.',
      ),
      check: bi('Хвост поднят, плавник стоит на верху дуги, а лоб и клюв опущены вперёд и вниз.', 'The tail is raised, the fin stands at the top of the arch, and the forehead and the beak point forwards and down.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2242, 0.9028], [0.127, 1], [-0.201, 0.8641], [-0.2821, 1.0046], [-0.2604, 0.8395], [-0.1501, 0.7758], [0.2597, 0.7758], [0.5962, 0.6508], [0.5918, 0.6361], [0.7556, 0.5497], [0.6581, 0.6672], [0.6737, 0.7358], [0.5142, 0.884], [0.2786, 0.9219], [0.2763, 0.9132]] } },
};
