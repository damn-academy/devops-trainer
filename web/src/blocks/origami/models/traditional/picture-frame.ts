// The picture frame: four corners to the centre, turn over, the four new
// corners to the centre, and those four points folded back out to the middle
// of the edges, which opens a square window. Traditional (Gilad database,
// "Picture frame").
//
// After two blintz folds the model is the square [0.25, 0.75]². Each point at
// the centre folds back to the middle of its own edge, the paper point
// (0.5, 0.25) and its mirrors, along the lines y = 0.375 and so on, which
// leaves the window [0.375, 0.625]².

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const toCentre = (c: 'bl' | 'br' | 'tr' | 'tl') => valley({ line: O2(P.corner(c), P.center()), moving: P.corner(c) });
const midToCentre = (e: 'bottom' | 'right' | 'top' | 'left') => valley({ line: O2(P.mid(e), P.center()), moving: P.mid(e) });
// The four tips meet at the centre, so each flap is named by a point inside it
// (frame, mirrored by the turn-over: the paper's right edge lies on the left)
// and its two top layers rather than by its tip.
const back = (e: 'bottom' | 'right' | 'top' | 'left', x: number, y: number, at: [number, number]) =>
  valley({ line: O2(P.mid(e), P.paper(x, y)), moving: P.now(at[0], at[1]), layers: { top: 2 } });

export const pictureFrame: ModelDef = {
  id: 'origami.model.picture-frame',
  title: bi('Рамка для фотографии', 'Picture frame'),
  blurb: bi('Квадратная рамка с квадратным окошком, в которой снимок вставляется под четыре клапана.', 'A square frame with a square window: the photo slides under the four flaps.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['frame', 'photo', 'gift', 'useful'], occasions: ['birthday', 'gift-wrap', 'children'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.turn-over'] },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.navy', back: 'paper.white', kinds: ['kami', 'kraft'] },
  difficulty: 1,
  minutes: 10,
  steps: [
    st(
      [toCentre('bl'), toCentre('br'), toCentre('tr'), toCentre('tl')],
      ['Сложите все четыре угла в центр квадрата.', 'Fold all four corners to the centre of the square.'],
      ['Получился квадрат поменьше, поставленный на угол, и четыре угла сходятся в центре без зазоров.', 'You have a smaller square standing on a corner, and the four corners meet at the centre with no gaps.'],
      [[[toCentre('bl'), toCentre('br'), valley({ line: O2(P.corner('tr'), P.paper(0.6, 0.6)), moving: P.corner('tr') }), toCentre('tl')], 'Один угол не дошёл до центра, и рамка выйдет кривой. Все четыре угла должны встретиться в одной точке.', 'One corner stopped short of the centre, and the frame will come out crooked. All four corners must meet at one point.']],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      [midToCentre('bottom'), midToCentre('right'), midToCentre('top'), midToCentre('left')],
      ['Снова сложите все четыре угла в центр.', 'Fold all four corners to the centre again.'],
      ['Квадрат уменьшился ещё раз и стоит теперь стороной к вам.', 'The square has shrunk once more and now sits with a side towards you.'],
    ),
    st(
      [back('bottom', 0.5, 0.25, [0.48, 0.45]), back('right', 0.75, 0.5, [0.45, 0.52]), back('top', 0.5, 0.75, [0.52, 0.55]), back('left', 0.25, 0.5, [0.55, 0.48])],
      ['Отогните каждый кончик из центра обратно, к середине его края.', 'Fold each tip from the centre back out to the middle of its own edge.'],
      ['Кончики касаются краёв, а в середине открылось квадратное окошко.', 'The tips touch the edges, and a square window has opened in the middle.'],
      [[[back('bottom', 0.5, 0.25, [0.48, 0.45]), back('right', 0.75, 0.5, [0.45, 0.52]), back('top', 0.5, 0.75, [0.52, 0.55]), back('left', 0.3, 0.5, [0.55, 0.48])], 'Один кончик отогнут не до края, и окошко вышло неровным. Каждый кончик должен коснуться середины своего края.', 'One tip was not folded all the way to the edge, and the window came out uneven. Each tip must touch the middle of its own edge.']],
    ),
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]], tol: 0.01 },
  },
};
