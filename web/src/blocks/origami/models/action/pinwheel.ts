import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, squash, swivel, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The pinwheel: a windmill base made from cupboard folds in both directions,
// with two opposite vanes swung round so that all four point the same way
// around the centre. Square paper [0, 1]².

const midV = L.crease('mid-v');
const midH = L.crease('mid-h');

export const pinwheel: ModelDef = {
  id: 'origami.model.pinwheel',
  title: bi('Вертушка', 'Pinwheel'),
  blurb: bi(
    'Вертушка с четырьмя лопастями: приколите её булавкой к палочке через центр, и она закрутится от ветра или если на неё подуть.',
    'A pinwheel with four vanes: pin it to a stick through the centre, and it spins in the wind or when you blow on it.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Вертушка сложена на базовой форме «мельница», которая пришла из складывания в европейских детских садах; её описывали уже в 1848 году, и автора у неё нет.',
      'The pinwheel is folded on the windmill base, which comes from paperfolding in European kindergartens; it was described as early as 1848, and it has no author.',
    ),
    sources: ['pphp-windmill', 'action-origami-wiki'],
  },
  catalog: { category: 'action', tags: ['pinwheel', 'toy', 'spinning', 'classic'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.windmill', 'origami.base.cupboard'], techniques: ['origami.precrease', 'origami.valley', 'origami.squash', 'origami.swivel', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.orange', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), name: 'mid-v' }),
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('bl'), name: 'mid-h' }),
      ],
      say: bi(
        'Сложите квадрат пополам и разверните, затем сложите пополам в другую сторону и снова разверните.',
        'Fold the square in half and unfold it, then fold it in half the other way and unfold it again.',
      ),
      check: bi('На листе крест из двух складок, который делит его на четыре квадрата.', 'A cross of two creases divides the sheet into four squares.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.edge('left'), midV), moving: P.corner('bl'), name: 'c-left' }),
        foldUnfold({ line: O3(L.edge('right'), midV), moving: P.corner('br'), name: 'c-right' }),
      ],
      say: bi(
        'Сложите левый и правый края к вертикальной складке посередине, хорошо прогладьте и разверните оба. Это складки «шкафчика».',
        'Fold the left and right edges to the vertical crease in the middle, crease them well and unfold both. These are cupboard creases.',
      ),
      check: bi('Вертикальные складки делят лист на четыре равные полосы.', 'Vertical creases divide the sheet into four equal strips.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('bottom'), midH), moving: P.mid('bottom'), name: 'c-bottom' }),
        valley({ line: O3(L.edge('top'), midH), moving: P.mid('top'), name: 'c-top' }),
      ],
      say: bi(
        'Теперь сложите нижний и верхний края к горизонтальной складке и оставьте их сложенными.',
        'Now fold the bottom and top edges to the horizontal crease and leave them folded.',
      ),
      check: bi('Получился прямоугольник вдвое ниже листа, края встречаются посередине.', 'You have a rectangle half the height of the sheet, with the edges meeting in the middle.'),
    },
    {
      do: [
        tag('vane-tl', { flapAt: P.corner('tl') }),
        tag('vane-tr', { flapAt: P.corner('tr') }),
        tag('vane-bl', { flapAt: P.corner('bl') }),
        tag('vane-br', { flapAt: P.corner('br') }),
        squash({ flap: 'vane-tl', line: L.crease('c-left') }),
        squash({ flap: 'vane-tr', line: L.crease('c-right') }),
        squash({ flap: 'vane-bl', line: L.crease('c-left') }),
        squash({ flap: 'vane-br', line: L.crease('c-right') }),
      ],
      say: bi(
        'Возьмитесь за левый угол верхней полосы: он лежит на левом краю листа, на средней линии. Вытяните его наружу, влево и вверх, пока левая складка «шкафчика» не сложится сама и угол не ляжет плоско треугольником. Так же вытяните остальные три угла.',
        'Take the left corner of the top strip: it lies on the left edge of the sheet, on the middle line. Pull it outwards, to the left and up, until the left cupboard crease folds by itself and the corner lies flat as a triangle. Pull out the other three corners the same way.',
      ),
      check: bi('Получилась базовая форма «мельница»: квадрат в середине и четыре треугольных клапана, два слева и два справа.', 'You have a windmill base: a square in the middle and four triangular flaps, two on the left and two on the right.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') })],
          why: bi(
            'Угол загнули внутрь, к центру, а не вытянули наружу. Лопасти не будет: разверните этот угол и тяните его от центра.',
            'The corner was folded in towards the centre instead of being pulled out. There will be no vane: unfold this corner and pull it away from the centre.',
          ),
        },
      ],
    },
    {
      do: [
        swivel({ pivot: P.now(0.75, 0.75), lineFrom: L.through(P.now(0.75, 0.75), P.now(1, 0.75)), lineTo: L.through(P.now(0.75, 0.75), P.now(0.75, 1)) }),
        swivel({ pivot: P.now(0.25, 0.25), lineFrom: L.through(P.now(0.25, 0.25), P.now(0, 0.25)), lineTo: L.through(P.now(0.25, 0.25), P.now(0.25, 0)) }),
      ],
      say: bi(
        'Поверните правый верхний клапан вверх, так чтобы он смотрел вверх и лежал вдоль верхнего края квадрата. Левый нижний клапан так же поверните вниз. Теперь все четыре лопасти закручены в одну сторону.',
        'Swing the upper right flap up so that it points upwards and lies along the top edge of the square. Swing the lower left flap down in the same way. All four vanes now turn the same way around the centre.',
      ),
      check: bi('Если повернуть вертушку на четверть оборота, она выглядит так же, как раньше.', 'If you turn the pinwheel a quarter turn, it looks the same as before.'),
    },
  ],
  final: {
    shaping: [{ kind: 'open', region: 'vanes', angle: 45 }],
    view: { yaw: 0, pitch: 60 },
    action: { kind: 'spin', frames: 24 },
  },
  expect: {
    // Hand check (the P3 shim has no squash or swivel, so this silhouette is
    // computed by hand). The windmill base is the square [0.25, 0.75]² with
    // four flaps, right isosceles triangles with legs 0.25; after the two
    // swivels they turn round the centre: (0.25,0.75)-(0.25,0.5)-(0,0.75),
    // (0.75,0.75)-(0.5,0.75)-(0.75,1), (0.75,0.25)-(0.75,0.5)-(1,0.25) and
    // (0.25,0.25)-(0.5,0.25)-(0.25,0). Area 0.25 + 4 × 0.03125 = 0.375.
    flat: { silhouette: [[0.25, 0.25], [0.25, 0], [0.5, 0.25], [0.75, 0.25], [1, 0.25], [0.75, 0.5], [0.75, 0.75], [0.75, 1], [0.5, 0.75], [0.25, 0.75], [0, 0.75], [0.25, 0.5]], tol: 0.01 },
  },
};
