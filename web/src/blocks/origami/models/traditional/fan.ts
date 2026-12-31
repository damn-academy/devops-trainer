// The fan: the sheet is precreased into eighths, collapsed into an accordion
// strip, and the strip is folded in half; the folded end is pinched and the
// pleats are spread into a fan. Traditional (Gilad database, "Fan").
//
// The precreases lie at x = k/8. The accordion alternates valley and mountain
// (odd k valley, even k mountain from the white side), and the strip that
// stays in place is the last eighth, [0.875, 1] × [0, 1]. Folding its lower
// half up leaves the strip [0.875, 1] × [0.5, 1].

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const vline = (x: number) => L.through(P.paper(x, 0), P.paper(x, 1));
const pre = (x: number, moving: 'bl' | 'br') => foldUnfold({ line: vline(x), moving: P.corner(moving) });
const accordion = (assign: (k: number) => 'V' | 'M') =>
  collapse({
    cp: { creases: [1, 2, 3, 4, 5, 6, 7].map((k) => ({ a: [k / 8, 0] as [number, number], b: [k / 8, 1] as [number, number], assign: assign(k) })) },
    fixed: P.paper(0.95, 0.5),
  });
const halfUp = (y: number) => valley({ line: L.through(P.now(0, y), P.now(1, y)), moving: P.paper(0.95, 0.02), layers: 'all' });

export const fan: ModelDef = {
  id: 'origami.model.fan',
  title: bi('Веер', 'Fan'),
  blurb: bi('Гармошка из квадрата, которую складывают пополам и раскрывают веером.', 'An accordion folded from a square, bent in half and spread into a fan.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['fan', 'accordion', 'summer', 'useful'], occasions: ['children', 'party'], sheets: 1, techniques: ['origami.precrease', 'origami.pleat', 'origami.valley'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 10,
  steps: [
    st(
      pre(0.5, 'bl'),
      ['Сложите лист пополам слева направо и разверните его.', 'Fold the sheet in half from left to right and unfold it.'],
      ['Вертикальная складка делит лист на две равные половины.', 'A vertical crease divides the sheet into two equal halves.'],
    ),
    st(
      [pre(0.25, 'bl'), pre(0.75, 'br')],
      ['Сложите левый и правый края к средней складке и разверните оба.', 'Fold the left and right edges to the middle crease and unfold both.'],
      ['Три вертикальные складки делят лист на четыре полосы одинаковой ширины.', 'Three vertical creases divide the sheet into four strips of equal width.'],
    ),
    st(
      [pre(0.125, 'bl'), pre(0.375, 'bl'), pre(0.625, 'br'), pre(0.875, 'br')],
      ['Разделите каждую полосу пополам, складывая её край к соседней складке, и снова разверните лист.', 'Halve each strip by folding its edge to the next crease, then unfold the sheet again.'],
      ['Теперь семь складок делят лист на восемь узких полос одинаковой ширины.', 'Seven creases now divide the sheet into eight narrow strips of equal width.'],
    ),
    st(
      accordion((k) => (k % 2 ? 'V' : 'M')),
      ['Сложите лист гармошкой по намеченным складкам, чтобы долины и горы чередовались.', 'Fold the sheet into an accordion along the creases so that valleys and mountains alternate.'],
      ['Получилась узкая полоса шириной в одну восьмую листа, в которой все слои лежат ровной стопкой.', 'You have a narrow strip one eighth of the sheet wide, with all its layers in a neat stack.'],
    ),
    st(
      halfUp(0.5),
      ['Сложите полосу пополам снизу вверх и крепко сожмите сгиб пальцами.', 'Fold the strip in half from bottom to top and pinch the fold firmly.'],
      ['Нижние концы полосы легли точно на верхние, а сгиб оказался внизу.', 'The lower ends of the strip lie exactly on the upper ends, and the fold is at the bottom.'],
      [[halfUp(0.4), 'Полоса сложена не пополам, и концы торчат один над другим. Нижний край нужно положить точно на верхний.', 'The strip was not folded in half, and one end sticks out above the other. Lay the bottom edge exactly on the top edge.']],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.875, 0.5], [1, 0.5], [1, 1], [0.875, 1]], tol: 0.01 },
  },
};
