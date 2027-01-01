// The double boat from a single-layer square (Public Paperfolding History
// Project: the single-layer version; the blintzed one looks the same and is
// called the double-hulled boat there). The windmill base [0, 1]² is folded in
// half behind along y = 0.5, so the middle square and its four flaps make one
// hull with a pointed end on each side; the diagram turns it hull-down.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { windmillPulledSteps } from '../bases/windmill';
import { st, traditional } from './_kit';

export const doubleBoat: ModelDef = {
  id: 'origami.model.double-boat',
  title: bi('Двойная лодка', 'Double boat'),
  blurb: bi(
    'Лодка из базовой формы «мельница», сложенной пополам: у неё два корпуса, по одному с каждой стороны, а если её раскрыть, получится коробочка.',
    'A boat from the windmill base folded in half: it has two hulls, one on each side, and opened out it becomes a little box.',
  ),
  origin: traditional(
    'Традиционная модель без известного автора. Её самое раннее изображение, которое знают историки, — карикатура Гранвиля в парижском журнале «La Caricature» от 13 декабря 1832 года; в Японию лодка пришла с детскими садами Фрёбеля и в 1878 году уже была нарисована в токийском пособии для детского сада.',
    'A traditional model with no known author. The earliest picture of it that historians know is a cartoon by Grandville in the Paris magazine “La Caricature” of 13 December 1832; the boat reached Japan with Fröbel’s kindergartens, and by 1878 it was drawn in a Tokyo kindergarten handbook.',
    ['pphp-double-boat'],
  ),
  catalog: { category: 'traditional', tags: ['boat', 'kindergarten', 'water'], occasions: ['children'], sheets: 1, bases: ['origami.base.windmill'], techniques: ['origami.precrease', 'origami.collapse', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    // The windmill base, without its closing step that only names the flaps; its
    // collapse is drawn as the hands pulling the four corners apart.
    ...windmillPulledSteps,
    st(
      [mountain({ line: L.now([0, 0.5], [1, 0.5]), moving: P.now(0.5, 0.4), layers: 'all' }), rotate({ deg: 180 })],
      [
        'Сложите мельницу пополам горой по горизонтальной середине, так чтобы два клапана слева и два клапана справа сложились попарно, и поверните модель длинной стороной вверх.',
        'Mountain fold the windmill in half along its horizontal middle, so that the two flaps on the left and the two on the right fold together in pairs, and turn the model long side up.',
      ],
      [
        'Получилась лодка с длинным верхним краем, коротким дном и острыми концами слева и справа.',
        'The result is a boat: a long top edge, a short bottom and pointed ends on the left and right.',
      ],
    ),
  ],
  final: { view: { yaw: 20, pitch: 15 } },
  expect: { flat: { silhouette: [[0, 0.75], [1, 0.75], [0.75, 0.5], [0.25, 0.5]], tol: 0.01 } },
};
