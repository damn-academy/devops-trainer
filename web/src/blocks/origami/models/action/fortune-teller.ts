import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, turnOver, use, valley, tag } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The fortune teller (salt cellar): a blintz base, turned over and blintzed
// again, then creased in half both ways so that the four pockets open.

export const fortuneTeller: ModelDef = {
  id: 'origami.model.fortune-teller',
  title: bi('Гадалка', 'Fortune teller'),
  blurb: bi(
    'Четыре кармашка на пальцах открываются то в одну, то в другую сторону, а под клапанами прячутся загаданные ответы.',
    'Four pockets on your fingers open one way, then the other, and the answers you have written hide under the flaps.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Ту же форму в XIX веке складывали как бумажную солонку в детских садах по системе Фрёбеля; игрой-гадалкой она стала позже, и автора у неё нет.',
      'In the nineteenth century the same shape was folded as a paper salt cellar in Froebel kindergartens; it became a fortune-telling game later, and it has no author.',
    ),
    sources: ['paper-fortune-teller-wiki', 'pphp-salt-cellar'],
  },
  catalog: { category: 'action', tags: ['game', 'classic', 'pockets'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.turn-over', 'origami.precrease', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 21], front: 'paper.yellow', back: 'paper.white', kinds: ['printer', 'kami'] },
  difficulty: 1,
  minutes: 7,
  steps: [
    use('origami.base.blintz'),
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните квадрат так, чтобы загнутые уголки оказались снизу.', 'Turn the square over so that the folded corners are underneath.'),
      check: bi('Сверху лежит гладкая сторона, на которой нет клапанов.', 'The smooth side, without flaps, faces up.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('bottom'), P.center()), moving: P.mid('bottom'), name: 'q-b' }),
        valley({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), name: 'q-t' }),
        valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), name: 'q-l' }),
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), name: 'q-r' }),
      ],
      say: bi(
        'Снова загните все четыре угла квадрата к центру. Получится тот же «блинчик», только на квадрате поменьше, и слоёв в каждом углу теперь три.',
        'Fold all four corners of the square to the centre again. This is the same blintz on a smaller square, and each corner now has three layers.',
      ),
      check: bi('Квадрат снова уменьшился вдвое, а сверху видны четыре треугольных клапана, сходящихся в центре.', 'The square has halved again, and four triangular flaps meeting at the centre face up.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('bottom'), P.mid('top')), moving: P.mid('bottom'), layers: 'all' })],
          why: bi(
            'Квадрат сложили пополам вместо того, чтобы загнуть углы к центру, поэтому кармашков не получится. Разверните лист и загибайте каждый угол отдельно до центральной точки.',
            'The square was folded in half instead of folding its corners to the centre, so no pockets will form. Unfold it and fold each corner on its own to the centre point.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O3(L.crease('q-b'), L.crease('q-t')), moving: P.intersect(L.crease('q-b'), L.crease('q-l')), layers: 'all', name: 'half-h' }),
        foldUnfold({ line: O3(L.crease('q-l'), L.crease('q-r')), moving: P.intersect(L.crease('q-b'), L.crease('q-l')), layers: 'all', name: 'half-v' }),
      ],
      say: bi(
        'Сложите квадрат пополам по горизонтали, хорошо прогладьте и разверните. Затем так же сложите и разверните его по вертикали. Эти два намеченных сгиба помогут кармашкам раскрываться.',
        'Fold the square in half horizontally, crease firmly and unfold. Then fold and unfold it vertically in the same way. These two creases let the pockets open.',
      ),
      check: bi('На квадрате намечены два сгиба крестом, и он лежит ровно, без перекоса.', 'The square shows a cross of two creases and lies flat, without skewing.'),
    },
    {
      do: [tag('model', { region: [[0.24, 0.24], [0.76, 0.24], [0.76, 0.76], [0.24, 0.76]] })],
      say: bi(
        'Не переворачивайте квадрат: четыре квадратных кармашка лежат снизу. Подведите под них большие и указательные пальцы обеих рук, вставьте пальцы в кармашки и сведите их вместе. Квадрат прогнётся по средним линиям, а по диагоналям выгнется в другую сторону, и четыре уголка поднимутся вверх, как четыре клюва, а кармашки с пальцами останутся под ними.',
        'Do not turn the square over: the four square pockets are underneath. Slide the thumbs and forefingers of both hands into them from below and bring your fingers together. The square bends along the middle lines and the other way along the diagonals, and the four corners rise like four beaks, with the pockets and your fingers under them.',
      ),
      check: bi(
        'Четыре уголка стоят вверх клювами, а между ними видны щели, которые раскрываются, когда пальцы расходятся.',
        'The four corners point up like beaks, with slits between them that open when your fingers move apart.',
      ),
    },
  ],
  final: {
    shaping: [
      // The fingers in the pockets: the middle lines fold in and the diagonals fold out, so
      // the four corners rise on the far side of the pockets, towards the viewer of the flat
      // model, and stand as four beaks round the low centre.
      { kind: 'fold', crease: 'half-h', angle: 160, sense: 'viewer' },
      { kind: 'fold', crease: 'half-v', angle: 160, sense: 'viewer' },
      { kind: 'fold', crease: 'diag-a', angle: -80, sense: 'viewer' },
      { kind: 'fold', crease: 'diag-b', angle: -80, sense: 'viewer' },
    ],
    view: { yaw: 45, pitch: 50 },
    action: {
      kind: 'talk',
      frames: [160, 80].map((mid) => [
        // The same rigid family as the ending: the diagonals fold by about half the middle lines.
        { kind: 'fold' as const, crease: 'half-h', angle: mid, sense: 'viewer' as const },
        { kind: 'fold' as const, crease: 'half-v', angle: mid, sense: 'viewer' as const },
        { kind: 'fold' as const, crease: 'diag-a', angle: mid === 160 ? -80 : -34, sense: 'viewer' as const },
        { kind: 'fold' as const, crease: 'diag-b', angle: mid === 160 ? -80 : -34, sense: 'viewer' as const },
      ]),
    },
  },
  expect: {
    // Hand check: the blintz square (vertices at the edge midpoints) has side
    // √2/2; blintzing it again gives the square [0.25, 0.75]², side 0.5.
    flat: { silhouette: [[0.2500, 0.2500], [0.2500, 0.7500], [0.7500, 0.7500], [0.7500, 0.2500]], tol: 0.01 },
  },
};
