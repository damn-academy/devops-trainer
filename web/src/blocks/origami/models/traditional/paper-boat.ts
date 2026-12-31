// The paper boat folded from the newspaper hat. Traditional; the hat and the
// boat appear in print from 1906, the words "paper boat" from 1605 (Public
// Paperfolding History Project).
//
// Same sheet and frame as paper-hat.ts (1 × 0.7071 along x). The hat opens
// into a square: its two bottom corners meet, the back corner lines stay
// flat, and the middle line y = W/2 folds as a valley between the brims and
// as a mountain across them. The front and back corners of the square go up
// to the top, which gives a triangle with the hat apex at its right angle
// A = (S, W/2) and the open edge opposite it. By hand the triangle is opened
// into a square once more and its two top points are pulled apart; the
// engine reaches the same flat boat by pushing corner A up between the layers
// with an inside reverse fold, parallel to the open edge at 2/3 of the
// altitude, so the apex comes out over the open edge as the sail. The
// diagram shows that end state, turned so that the hull lies along x.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, insideReverse, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const W = Math.SQRT1_2;
const S = 0.5 - W / 2;
// The reverse fold line: parallel to the open edge, 2/3 of the way from A to it.
const RX = S + (2 / 3) * (W / 4);
const RY = W / 2 - (2 / 3) * (W / 4);

export const paperBoat: ModelDef = {
  id: 'origami.model.paper-boat',
  title: bi('Кораблик из шапки', 'Paper boat'),
  blurb: bi(
    'Кораблик из газетной шапки: шапку дважды раскрывают в квадрат, а потом растягивают за уголки, и посередине корпуса встаёт парус.',
    'The paper boat from the newspaper hat: the hat is opened into a square twice, then pulled apart by its corners, and a sail rises in the middle of the hull.',
  ),
  origin: traditional(
    'Традиционная модель без известного автора. Слова «бумажный кораблик» встречаются в книге 1605 года, а сам кораблик, сложенный из шапки, известен в печати с 1906 года; бывает и наоборот, когда кораблик носят как шапку.',
    'A traditional model with no known author. The words “paper boat” appear in a book of 1605, and the boat folded from the hat is known in print from 1906; sometimes it goes the other way, and the boat is worn as a hat.',
    ['pphp-boat-hat', 'pphp-paper-boats'],
  ),
  catalog: { category: 'traditional', tags: ['boat', 'newspaper', 'water', 'first'], occasions: ['children', 'party'], sheets: 1, techniques: ['origami.valley', 'origami.turn-over', 'origami.collapse'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 60], front: 'paper.grey', back: 'paper.white', kinds: ['printer', 'kraft'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    use('origami.model.paper-hat'),
    st(
      collapse({
        cp: {
          creases: [
            { a: [S, W / 2], b: [1 - S, W / 2], assign: 'V' },
            { a: [0, W / 2], b: [S, W / 2], assign: 'M' },
            { a: [1 - S, W / 2], b: [1, W / 2], assign: 'M' },
            { a: [S, 0], b: [0.5, W / 2], assign: 'F' },
            { a: [0.5, W / 2], b: [S, W], assign: 'F' },
          ],
        },
        fixed: P.paper(0.3, W * 0.3),
      }),
      [
        'Возьмите шапку за поля снизу и раскройте её. Разведите середины полей в стороны, а углы шапки сведите вместе, один к другому, и прижмите: шапка сложится в квадрат.',
        'Hold the hat by its brims from below and open it. Pull the middles of the brims apart, bring the two corners of the hat together, one onto the other, and press flat: the hat folds into a square.',
      ],
      [
        'Получился квадрат, по двум сторонам которого лежат поля шапки, а по диагонали проходит открытый край.',
        'The result is a square with the brims of the hat along two of its sides and the open edge running along the diagonal.',
      ],
    ),
    st(
      valley({ line: L.now([S, W / 2], [0.5, 0]), moving: P.now(S + 0.03, 0.03), layers: { top: 3 } }),
      [
        'Поднимите нижний угол переднего слоя к верхнему углу квадрата.',
        'Fold the bottom corner of the front layer up to the top corner of the square.',
      ],
      [
        'Спереди получился треугольник, а задняя половина квадрата по-прежнему выступает из-под него.',
        'There is a triangle in front, and the back half of the square still sticks out below it.',
      ],
      [[
        valley({ line: L.now([S, W / 2], [0.5, 0]), moving: P.now(S + 0.03, 0.03), layers: 'all' }),
        'Подняты оба слоя сразу, и квадрат больше не раскроется. Задний угол поднимают отдельно, на другой стороне.',
        'Both layers went up at once, and the square will not open again. The back corner is folded up separately, on the other side.',
      ]],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      valley({ line: L.now([S, 0], [0.5, W / 2]), moving: P.now(0.47, 0.03), layers: { top: 2 } }),
      [
        'Так же поднимите второй угол к верхнему углу.',
        'Fold the second corner up to the top corner in the same way.',
      ],
      [
        'Модель снова стала треугольником, и у его длинной стороны открытые края.',
        'The model is a triangle again, and its long side has open edges.',
      ],
    ),
    st(
      [
        insideReverse({ line: L.now([RX, RY], [RX + 0.1, RY + 0.1]), moving: P.now(S + 0.015, W / 2 - 0.015) }),
        rotate({ deg: 135 }),
      ],
      [
        'Раскройте треугольник снизу и сведите его боковые углы, как в первом шаге, чтобы он снова сложился в квадрат. Теперь возьмитесь за два свободных уголка наверху и потяните их в разные стороны: кораблик раскроется, середина поднимется парусом, и тогда прижмите его.',
        'Open the triangle from below and bring its side corners together, as in the first step, so that it folds into a square again. Now take the two loose points at the top and pull them apart: the boat opens out, the middle rises as a sail, and then you press it flat.',
      ],
      [
        'У кораблика длинный корпус с острыми носом и кормой, а посередине над корпусом стоит треугольный парус.',
        'The boat has a long hull with a pointed bow and stern, and a triangular sail stands in the middle above the hull.',
      ],
    ),
  ],
  final: { view: { yaw: 20, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.0732, 0.1768], [0.2399, 0.1768], [0.3232, 0.2601], [0.4065, 0.1768], [0.5732, 0.1768], [0.4899, 0.0935], [0.1566, 0.0935]], tol: 0.01 },
  },
};
