// Carnival mask (carnival-mask), pass 2: a gold half-mask with black almond
// eyes. The eyes are the black back of the paper, shown by folding the corners
// of the two cupboard flaps open; the ends, the nose bridge and the swept-up
// lower corners shape the band into a mask held over the eyes.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

export const carnivalMask: ModelDef = {
  id: 'origami.model.carnival-mask',
  title: bi('Карнавальная маска', 'Carnival mask'),
  blurb: bi('Золотая полумаска с чёрными миндалевидными глазами и приподнятыми скулами.', 'A gold half-mask with black almond-shaped eyes and raised cheekbones.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'masks', tags: ['mask', 'party', 'eyes'], occasions: ['party', 'new-year'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.pleat'], featured: true,
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.gold', back: 'paper.black', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  designNote: bi(
    'Модель придумана для курса во втором проходе по маскам. Полоса складывается «шкафом», глаза получаются сменой цвета: уголки клапанов у центральной линии отгибаются наружу и открывают чёрную изнанку в форме миндаля. Складка-гармошка посередине делает переносицу, а горными складками маска получает верхний и нижний край и приподнятые скулы. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass over the masks. The band is a cupboard fold, and the eyes come from a colour change: the corners of the flaps at the centre line are folded outwards and show the black back in an almond shape. A pleat in the middle makes the nose bridge, and mountain folds give the mask its upper and lower edges and raised cheekbones. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    {
      do: [valley({ line: L.through(P.paper(0, 0.75), P.paper(1, 0.75)), moving: P.corner('tl') }), valley({ line: L.through(P.paper(0, 0.25), P.paper(1, 0.25)), moving: P.corner('bl') })],
      say: bi('Положите листок золотой стороной вниз и сложите верхний и нижний края к средней линии, как дверцы шкафа.', 'Lay the sheet gold side down and fold the top and bottom edges to the middle line, like the doors of a cupboard.'),
      check: bi('Получилась полоса вдвое ниже листа, края клапанов встречаются на средней линии.', 'You have a band half the height of the sheet, and the edges of the flaps meet on the middle line.'),
    },
    {
      do: [
        valley({ line: L.through(P.paper(0, 0.93), P.paper(0.26, 1)), moving: P.paper(0.02, 0.99), layers: { top: 1 } }),
        valley({ line: L.through(P.paper(1, 0.93), P.paper(0.74, 1)), moving: P.paper(0.98, 0.99), layers: { top: 1 } }),
      ],
      say: bi('Отогните наружу оба уголка верхнего клапана у средней линии по наклонным линиям, которые идут к боковым краям.', 'Fold both corners of the top flap at the middle line outwards along slanted lines that run to the side edges.'),
      check: bi('У боковых краёв над средней линией открылись два чёрных треугольника.', 'Two black triangles have opened above the middle line at the side edges.'),
    },
    {
      do: [
        valley({ line: L.through(P.paper(0, 0.07), P.paper(0.26, 0)), moving: P.paper(0.02, 0.01), layers: { top: 1 } }),
        valley({ line: L.through(P.paper(1, 0.07), P.paper(0.74, 0)), moving: P.paper(0.98, 0.01), layers: { top: 1 } }),
      ],
      say: bi('Так же отогните уголки нижнего клапана, чтобы каждая пара треугольников сложилась в миндалевидный глаз.', 'Fold the corners of the bottom flap the same way, so that each pair of triangles forms an almond-shaped eye.'),
      check: bi('У каждого края полосы чёрный глаз в форме миндаля, и оба глаза одинаковые.', 'Each end of the band has a black almond-shaped eye, and both eyes are the same.'),
    },
    {
      do: [
        valley({ line: L.through(P.paper(0.04, 0.3), P.paper(0.04, 0.7)), moving: P.paper(0.01, 0.5), layers: 'all' }),
        valley({ line: L.through(P.paper(0.96, 0.3), P.paper(0.96, 0.7)), moving: P.paper(0.99, 0.5), layers: 'all' }),
      ],
      say: bi('Подогните узкие полоски на концах маски, чтобы закрыть внешние уголки глаз.', 'Fold in the narrow strips at the ends of the mask to close the outer corners of the eyes.'),
      check: bi('Концы маски ровные, а внешние уголки глаз упираются в подогнутые полоски.', 'The ends of the mask are straight, and the outer corners of the eyes touch the folded strips.'),
    },
    {
      do: [pleat({ moving: P.paper(0.8, 0.5), lineA: L.through(P.paper(0.475, 0.3), P.paper(0.475, 0.7)), lineB: L.through(P.paper(0.525, 0.3), P.paper(0.525, 0.7)), layers: 'all' })],
      say: bi('Сложите посередине маски узкую складку-гармошку: она станет переносицей и сблизит глаза.', 'Fold a narrow pleat in the middle of the mask: it becomes the nose bridge and brings the eyes closer together.'),
      check: bi('Посередине маски видна вертикальная ступенька, и глаза стали ближе друг к другу.', 'A vertical step runs down the middle of the mask, and the eyes are closer together.'),
    },
    {
      do: [
        mountain({ line: L.through(P.paper(0.3, 0.36), P.paper(0.7, 0.36)), moving: P.paper(0.3, 0.27), layers: 'all' }),
        mountain({ line: L.through(P.paper(0.3, 0.64), P.paper(0.7, 0.64)), moving: P.paper(0.3, 0.73), layers: 'all' }),
      ],
      say: bi('Отогните назад верхний и нижний края маски, чтобы она стала уже и плотно облегала глаза.', 'Fold the top and bottom edges of the mask behind, so that it becomes narrower and fits closely round the eyes.'),
      check: bi('Над глазами и под ними осталась узкая золотая кайма.', 'A narrow gold border remains above and below the eyes.'),
    },
    {
      do: [
        mountain({ line: L.now([0.04, 0.53], [0.2, 0.36]), moving: P.now(0.045, 0.365), layers: 'all' }),
        mountain({ line: L.now([0.86, 0.53], [0.7, 0.36]), moving: P.now(0.855, 0.365), layers: 'all' }),
      ],
      say: bi('Отогните назад оба нижних внешних угла по наклонным линиям: нижний край маски поднимется к вискам, как скулы.', 'Fold both lower outer corners behind along slanted lines: the lower edge of the mask rises towards the temples, like cheekbones.'),
      check: bi('Маска сужается книзу, а её нижний край от переносицы уходит вверх к концам.', 'The mask narrows towards the bottom, and its lower edge rises from the nose bridge towards the ends.'),
    },
  ],
  expect: { flat: { silhouette: [[0.2, 0.36], [0.7, 0.36], [0.86, 0.53], [0.86, 0.64], [0.04, 0.64], [0.04, 0.53]] } },
};
