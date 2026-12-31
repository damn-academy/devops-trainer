import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The joint strip of the course's business-card compounds (towers, crosses,
// the level-1 Menger sponge): a card folded lengthwise into quarters. It is
// slid under the flaps of two neighbouring cubes on a common plane.

export const cardJoint: ModelDef = {
  id: 'origami.unit.card-joint',
  title: bi('Планка из визитки', 'Card joint strip'),
  blurb: bi(
    'Визитка, сложенная вдоль вчетверо: узкая жёсткая планка, которая стягивает два соседних куба из визиток.',
    'A business card folded lengthwise into quarters: a narrow stiff strip that ties two neighbouring business-card cubes together.',
  ),
  origin: { kind: 'course', note: bi('Соединение придумано для курса.', 'The joint was designed for the course.'), sources: ['wiki-jeannine-mosely'] },
  designNote: bi(
    'Планка придумана для курса как соединение кубов из визиток. Джинин Мозли соединяет кубы по-другому, заводя клапан одного куба под клапаны соседнего; наша планка — отдельная деталь, которая лежит под клапанами обоих кубов. Сайт базы Гилада Аарони отказал автоматическому доступу (HTTP 403), поиск по открытым источникам такой детали не нашёл.',
    'The strip was designed for the course to join business-card cubes. Jeannine Mosely joins cubes differently, sliding a flap of one cube under the flaps of its neighbour; our strip is a separate part that lies under the flaps of both cubes. Gilad Aharoni\'s database refused automated access (HTTP 403), and a search of open sources found no such part.',
  ),
  catalog: { category: 'modular', tags: ['unit', 'card'], occasions: [], sheets: 1, bases: [], techniques: ['origami.business-card-cube'] },
  paper: { shape: 'rect', ratio: 85 / 55, sizeCm: [8.5, 9], front: 'paper.white', back: 'paper.white', kinds: ['card'] },
  difficulty: 1,
  minutes: 1,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), name: 'mid' })],
      say: bi('Сложите визитку пополам вдоль, нижний длинный край к верхнему, и разверните.', 'Fold the card in half lengthwise, bottom long edge to top, and unfold.'),
      check: bi('Посередине визитки вдоль идёт одна складка.', 'One crease runs along the middle of the card.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('bottom'), L.crease('mid')), moving: P.corner('bl'), name: 'low' }),
        valley({ line: O3(L.edge('top'), L.crease('mid')), moving: P.corner('tl'), name: 'high' }),
      ],
      say: bi('Сложите оба длинных края к средней складке.', 'Fold both long edges to the middle crease.'),
      check: bi('Края встретились на средней складке, не заходя друг на друга.', 'The edges meet on the middle crease without overlapping.'),
    },
    {
      do: [valley({ line: L.crease('mid'), moving: P.paper(0.5, 0.05), layers: 'all' })],
      say: bi('Сложите полосу пополам по средней складке и хорошо прогладьте.', 'Fold the strip in half along the middle crease and crease it firmly.'),
      check: bi('Планка в четыре слоя, в четверть высоты визитки, а её края спрятаны внутри.', 'The strip has four layers, a quarter of the card\'s height, and its edges are hidden inside.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0], [1, 0], [1, 55 / 85 / 4], [0, 55 / 85 / 4]], tol: 0.01 },
  },
};
