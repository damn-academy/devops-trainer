// Whale (whale): package P5, category animals. Geometry placed on the
// course simulator; P.paper points are where each fold line meets the paper.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, outsideReverse, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { KITE, KITE_HALF, square } from './_kit';

const BL = P.corner('bl'), TR = P.corner('tr');

export const whale: ModelDef = {
  id: 'origami.model.whale',
  title: bi('Кит', 'Whale'),
  blurb: bi('Кит с тяжёлой головой и поднятым хвостом, сложенный из воздушного змея.', 'A whale with a heavy head and a raised tail, folded from a kite base.'),
  origin: {
    kind: 'traditional',
    note: bi(
      'Простой кит из воздушного змея, сложенного пополам, с хвостом, поднятым обратной складкой, традиционный. Public Paperfolding History Project находит его в японских книгах с 1960 года, сначала под названием «летучий карп», а Роберт Харбин в 1964 году называет модель японской. В курсе к нему добавлен хвостовой плавник второй обратной складкой и тупая голова.',
      'The simple whale, a kite base folded in half with the tail raised by a reverse fold, is traditional. The Public Paperfolding History Project finds it in Japanese books from 1960, first as a “flying carp”, and Robert Harbin called it Japanese in 1964. The course adds a fluke with a second reverse fold and a blunt head.',
    ),
    sources: ['pphp-whale'],
  },
  catalog: { category: 'animals', tags: ['whale', 'sea'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.outside-reverse'] },
  paper: square('paper.blue'),
  difficulty: 2,
  minutes: 10,
  steps: [
    ...KITE,
    KITE_HALF,
    {
      do: [insideReverse({ line: O1(P.paper(0.4803, 0.1803), P.paper(0.3318, 0.0318)), moving: BL })],
      say: bi('Выверните острый конец вверх обратной складкой внутрь: раскройте половины, продавите угол между ними по линии и снова сложите. Конец станет хвостом.', 'Inside-reverse fold the sharp end upward: open the halves, push the point between them along the line and close them again. The end becomes the tail.'),
      check: bi('Хвост стоит вертикально, а половины корпуса снова лежат вместе.', 'The tail stands upright, and the halves of the body lie together again.'),
      mistakes: [{ do: [valley({ line: O1(P.paper(0.4803, 0.1803), P.paper(0.3318, 0.0318)), moving: BL })], why: bi('Конец согнут долиной только верхним слоем, а не вывернут между половинами: хвост раздвоился, и одна его половина лежит поверх корпуса.', 'The end is valley-folded through the top layer only instead of being reversed between the halves: the tail has split, and one half of it lies over the body.') }],
    },
    {
      do: [outsideReverse({ line: O1(P.paper(0.712, 0.2658), P.paper(0.5322, 0.0516)), moving: BL })],
      say: bi('Отогните кончик хвоста назад наружной обратной складкой: оберните его вокруг хвоста по линии. Получится хвостовой плавник.', 'Outside-reverse fold the tip of the tail backward, wrapping it around the tail along the line. This makes the fluke.'),
      check: bi('Кончик хвоста смотрит назад и чуть вниз.', 'The tip of the tail points back and slightly down.'),
    },
    {
      do: [insideReverse({ line: O1(P.paper(0.935, 0.9188), P.paper(0.9885, 0.897)), moving: TR })],
      say: bi('Утопите верхний передний угол внутрь обратной складкой: голова станет тупой и округлой.', 'Inside-reverse fold the upper front corner: the head becomes blunt and rounded.'),
      check: bi('Передний верхний угол спрятан между половинами, и с обеих сторон складка одинаковая.', 'The upper front corner is hidden between the halves, and the fold is the same on both sides.'),
    },
  ],
  expect: { flat: { silhouette: [[0.0929, 0.5000], [0.3050, 0.2879], [0.7929, 0.0858], [1.1310, 0.4239], [1.0989, 0.5000], [0.2172, 0.5000], [0.1542, 0.6520], [0.0929, 0.7250], [0.0191, 0.7380], [0.0929, 0.6910]] } },
};
