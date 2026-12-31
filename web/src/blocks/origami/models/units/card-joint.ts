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
    'Визитку складывают вдоль вчетверо и получают узкую жёсткую планку, которая соединяет два соседних куба из визиток.',
    'A business card folded lengthwise into quarters: a narrow stiff strip that ties two neighbouring business-card cubes together.',
  ),
  origin: { kind: 'course', note: bi('Такое соединение придумано для этого курса.', 'The joint was designed for the course.'), sources: ['wiki-jeannine-mosely'] },
  designNote: bi(
    'Планка придумана для курса как соединение кубов из визиток. Джинин Мозли соединяет кубы по-другому, заводя клапан одного куба под клапаны соседнего. Наша планка служит отдельной деталью, которая лежит под клапанами обоих кубов.',
    'The strip was designed for the course to join business-card cubes. Jeannine Mosely joins cubes differently, sliding a flap of one cube under the flaps of its neighbour. Our strip is a separate part that lies under the flaps of both cubes.',
  ),
  catalog: { category: 'modular', tags: ['unit', 'card'], occasions: [], sheets: 1, bases: [], techniques: ['origami.business-card-cube'] },
  paper: { shape: 'rect', ratio: 85 / 55, sizeCm: [8.5, 9], front: 'paper.white', back: 'paper.white', kinds: ['card'] },
  difficulty: 1,
  minutes: 1,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), name: 'mid' })],
      say: bi('Сложите визитку пополам вдоль, совместив нижний длинный край с верхним, и разверните.', 'Fold the card in half lengthwise, bottom long edge to top, and unfold.'),
      check: bi('Посередине визитки вдоль неё идёт одна линия сгиба.', 'One crease runs along the middle of the card.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('bottom'), L.crease('mid')), moving: P.corner('bl'), name: 'low' }),
        valley({ line: O3(L.edge('top'), L.crease('mid')), moving: P.corner('tl'), name: 'high' }),
      ],
      say: bi('Согните оба длинных края к средней линии сгиба.', 'Fold both long edges to the middle crease.'),
      check: bi('Края встретились на средней линии и не заходят друг на друга.', 'The edges meet on the middle crease without overlapping.'),
    },
    {
      do: [valley({ line: L.crease('mid'), moving: P.paper(0.5, 0.05), layers: 'all' })],
      say: bi('Сложите полосу пополам по средней линии сгиба и хорошо прогладьте сгиб.', 'Fold the strip in half along the middle crease and crease it firmly.'),
      check: bi('Получилась планка в четыре слоя шириной в четверть высоты визитки, и её края спрятаны внутри.', 'The strip has four layers and is a quarter of the card\'s height wide, with its edges hidden inside.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0], [1, 0], [1, 55 / 85 / 4], [0, 55 / 85 / 4]], tol: 0.01 },
  },
};
