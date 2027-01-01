import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Ring glider. A4 landscape ([0, √2] × [0, 1]). The bottom edge is folded to
// the middle and the folded band is turned up once more: a heavy leading edge
// of four layers along the bottom, a single-layer trailing part above it. The
// strip is then curled into a ring and one end is tucked into the band of the other.

export const ringGlider: ModelDef = {
  id: 'origami.model.ring-glider',
  title: bi('Кольцевой планер', 'Ring glider'),
  blurb: bi(
    'Бумажное кольцо с тяжёлым передним краем, которое плавно летит через всю комнату, если толкнуть его вперёд.',
    'A paper ring with a heavy leading edge that glides smoothly across the room when you push it forwards.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Кольцевое крыло давно известно: тяжёлый передний край смещает центр тяжести вперёд, а лёгкий задний край работает как хвостовое оперение, поэтому кольцо летит устойчиво и не кувыркается. Такие планеры давно складывают в школах, в том числе по учебному занятию NASA JPL «The Ring Wing Glider». Наша последовательность рассчитана на лист A4 без клея: нижний край сгибают к средней линии сгиба, а получившуюся полосу ещё раз поднимают вверх, так что передний край набирает четыре слоя на восьмой части высоты, а один конец полосы вставляется в карман другого. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В ней есть кольцевые планеры с диагональным первым сгибом и с клеем, а последовательности, совпадающей с нашей, в базе нет.',
    'The ring wing is a well-known principle: the heavy leading edge moves the centre of gravity forwards, while the light trailing edge works like a tail, so the ring flies steadily without tumbling. Such gliders have long been folded at schools, including in the NASA JPL lesson “The Ring Wing Glider”. Our sequence is worked out for an A4 sheet without glue: the bottom edge is folded to the centre crease and the resulting band is turned up once more, so the leading edge gains four layers over an eighth of the height, and one end of the strip slides into the pocket of the other. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). It lists ring gliders that start with a diagonal fold or use glue, but no sequence that matches ours.',
  ),
  catalog: { category: 'action', tags: ['glider', 'ring', 'flying', 'physics'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.lock', 'origami.paper-airplane-cg'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.sky', back: 'paper.navy', kinds: ['printer'] },
  difficulty: 2,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'mid' })],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам вдоль, верхний край к нижнему, прогладьте и разверните.',
        'Lay the sheet landscape. Fold it in half lengthwise, top edge to bottom edge, crease and unfold.',
      ),
      check: bi('Посередине листа вдоль длинной стороны проходит намеченный сгиб.', 'A crease runs along the middle of the sheet, parallel to the long edges.'),
    },
    {
      do: [valley({ line: O3(L.edge('bottom'), L.crease('mid')), moving: P.corner('bl'), name: 'band' })],
      say: bi(
        'Загните нижний край вверх, к средней линии сгиба, и хорошо прогладьте сгиб.',
        'Fold the bottom edge up to the centre crease and crease well.',
      ),
      check: bi('Внизу лежит двойная полоса шириной в четверть листа, и её край касается средней линии сгиба.', 'A double band a quarter of the sheet wide lies along the bottom, its edge touching the centre crease.'),
    },
    {
      do: [valley({ line: O3(L.crease('band'), L.crease('mid')), moving: P.now(0.495, 0.2121), layers: 'all' })],
      say: bi(
        'Сложите полосу ещё раз пополам: поднимите её нижний сгиб вверх, к средней линии сгиба. Теперь передний край планера готов: в нём четыре слоя, и он вдвое уже прежней полосы. Сверните лист в кольцо полосой внутрь и вставьте один конец полосы в карман между слоями другого конца примерно на 2\u00a0см. Возьмите кольцо за задний край, полосой вперёд, и плавно толкните его вперёд от плеча.',
        'Lift the bottom fold of the band up to the centre crease, so that the band is folded in half once more. The leading edge of the glider is ready: it has four layers and is half as wide as the band was. Curl the sheet into a ring with the band inside, and slide one end of the band about 2\u00a0cm into the pocket between the layers of the other end. Hold the ring by its back edge, band forwards, and push it smoothly forwards from your shoulder.',
      ),
      check: bi(
        'Внизу идёт плотная полоса в восьмую часть высоты листа, а выше лежит одинарная бумага.',
        'A dense band an eighth of the sheet’s height runs along the bottom, with single paper above it.',
      ),
      mistakes: [
        {
          do: [valley({ line: L.crease('mid'), moving: P.now(0.495, 0.2121), layers: 'all' })],
          why: bi(
            'Полосу подняли по средней линии сгиба, и лист сложился пополам целиком. Передний край стал слишком широким и лёгким по сравнению с хвостом, и кольцо будет падать. Разверните лист и поднимите только полосу.',
            'The band was lifted along the centre crease, so the whole sheet folded in half. The leading edge is now too wide and too light compared with the tail, and the ring will drop. Unfold the sheet and lift only the band.',
          ),
        },
      ],
    },
  ],
  final: {
    // The strip bent into a closed ring: eleven bends across it make a twelve-sided hoop
    // whose two ends meet, as when one end is tucked into the band of the other.
    shaping: Array.from({ length: 11 }, (_, i) => ({ kind: 'bend' as const, line: L.now([((i + 1) * Math.SQRT2) / 12, 0], [((i + 1) * Math.SQRT2) / 12, 1]), angle: 75 })),
    view: { yaw: 0, pitch: 72 },
    action: { kind: 'fly', frames: [[{ kind: 'open', region: 'model', angle: 60 }], [{ kind: 'inflate' }]] },
  },
  expect: {
    // Hand check: the bottom edge to the middle puts the band fold at y = 0.25,
    // the band folded to the middle puts the fold at y = 0.375; the strip is
    // √2 long and 1 − 0.375 = 0.625 high.
    flat: { silhouette: [[1, 0.2652], [0, 0.2652], [0, 0.7071], [1, 0.7071]], tol: 0.01 },
  },
};
