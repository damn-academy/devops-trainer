// The boat with sail, or trick boat (Public Paperfolding History Project,
// "The Boat with Sail / Trick Boat"): the double boat with one flap turned up
// as the sail. The windmill base [0, 1]² is folded in half behind along
// y = 0.5; the front right flap, the triangle (0.75, 0.5), (1, 0.5),
// (0.75, 0.75), turns down about the line from (0.75, 0.5) at 45° and sticks
// out past the folded edge as a right-angled sail with its vertical side as
// the mast. The diagram turns the boat hull-down, so the sail stands on the
// left half of the hull.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { windmillPulledSteps } from '../bases/windmill';
import { st, traditional } from './_kit';

export const trickBoat: ModelDef = {
  id: 'origami.model.trick-boat',
  title: bi('Лодка с парусом', 'Boat with sail'),
  blurb: bi(
    'Двойная лодка, у которой один клапан поднят парусом. В Японии её называют лодкой-обманкой: попросите кого-нибудь закрыть глаза и держать парус, а потом опустите два уголка корпуса, и в руке у него окажется уже не парус, а нос лодки.',
    'The double boat with one flap raised as a sail. In Japan it is called the trick boat: ask someone to close their eyes and hold the sail, then fold down two corners of the hull, and what they hold is no longer the sail but the bow of the boat.',
  ),
  origin: traditional(
    'Традиционная модель без известного автора. Она есть на той же карикатуре Гранвиля 1832 года, что и двойная лодка, в 1859 году значится в списке моделей детского сада Фрёбеля как «парусный корабль», а Исао Хонда в 1960 году описал её как лодку-обманку.',
    'A traditional model with no known author. It appears in the same 1832 cartoon by Grandville as the double boat, in 1859 it is listed among the models of Fröbel’s kindergarten as the “sailing ship”, and in 1960 Isao Honda described it as the trick boat.',
    ['pphp-trick-boat'],
  ),
  catalog: { category: 'traditional', tags: ['boat', 'sail', 'kindergarten', 'trick'], occasions: ['children'], sheets: 1, bases: ['origami.base.windmill'], techniques: ['origami.precrease', 'origami.collapse', 'origami.mountain', 'origami.valley'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    // The windmill base, without its closing step that only names the flaps; its
    // collapse is drawn as the hands pulling the four corners apart.
    ...windmillPulledSteps,
    st(
      mountain({ line: L.now([0, 0.5], [1, 0.5]), moving: P.now(0.5, 0.4), layers: 'all' }),
      [
        'Сложите мельницу пополам горой по горизонтальной середине, так чтобы клапаны сложились попарно.',
        'Mountain fold the windmill in half along its horizontal middle, so that the flaps fold together in pairs.',
      ],
      [
        'Получилась двойная лодка вверх дном, у которой короткий край оказался сверху, а длинный сгиб снизу.',
        'The result is the double boat upside down: the short edge at the top and the long fold at the bottom.',
      ],
    ),
    st(
      [valley({ line: L.now([0.75, 0.5], [1, 0.25]), moving: P.now(0.95, 0.51), layers: { top: 1 } }), rotate({ deg: 180 })],
      [
        'Отогните передний правый клапан вниз так, чтобы его верхний край встал вертикально, а кончик вышел за нижний сгиб. Поверните модель длинной стороной вверх.',
        'Fold the front right flap down so that its top edge stands vertical and its point comes out past the bottom fold. Turn the model long side up.',
      ],
      [
        'Над корпусом стоит треугольный парус, прямая сторона которого служит мачтой.',
        'A triangular sail stands above the hull, and its straight side serves as the mast.',
      ],
      [[
        [valley({ line: L.now([0.75, 0.5], [1, 0.25]), moving: P.now(0.95, 0.51), layers: { top: 3 } }), rotate({ deg: 180 })],
        'Отогнуты сразу все слои конца лодки, и парус вышел толстым, а корма исчезла. Отгибают только передний клапан.',
        'All the layers at the end of the boat went down at once, so the sail is thick and the stern is gone. Only the front flap is folded down.',
      ]],
    ),
  ],
  final: { view: { yaw: 20, pitch: 15 } },
  expect: { flat: { silhouette: [[0, 0.5], [0.25, 0.5], [0.25, 0.75], [0.5, 0.5], [1, 0.5], [0.75, 0.25], [0.25, 0.25]], tol: 0.01 } },
};
