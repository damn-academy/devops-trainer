import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Jumping star. A blintz whose four flaps have their tips turned back out
// past the edges gives an eight-pointed star; folding the star in half and
// turning the folded half back up to the fold edge makes a Z spring inside.

const C = P.center();
const ax = (m: 'top' | 'bottom' | 'left' | 'right') => L.through(C, P.mid(m));
const tipOut = (a: 'top' | 'bottom', b: 'left' | 'right') => O1(P.on(ax(a), 0.75), P.on(ax(b), 0.75));

export const jumpingStar: ModelDef = {
  id: 'origami.model.jumping-star',
  title: bi('Прыгающая звезда', 'Jumping star'),
  blurb: bi(
    'Восьмиконечная звезда со спрятанной внутри пружиной: если нажать на её край и соскользнуть пальцем, она подпрыгивает и раскрывается.',
    'An eight-pointed star with a spring hidden inside: press its edge and slide your finger off, and it jumps up and opens.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Звезда получается из «блинчика»: кончик каждого клапана отгибается обратно наружу по линии, которая проходит через точки на трёх четвертях пути от центра к двум соседним углам квадрата. Кончик при этом выходит за край квадрата маленьким треугольником, и вместе с углами «блинчика» получается восемь лучей. Пружина устроена как у прыгающей лягушки: звезду складывают пополам, а сложенную половину отворачивают обратно к линии сгиба, и получается зигзаг из трёх слоёв, который распрямляется, когда палец соскальзывает с края. В базе Гилада Аарони (giladorigami.com) мы нашли прыгающих лягушек и звёзды-сюрикены, но не прыгающую звезду с такой пружиной.',
    'The star comes from a blintz: the tip of each flap is turned back out along a line through the points three quarters of the way from the centre to two neighbouring corners of the square. The tip then comes out past the edge of the square as a small triangle, and together with the corners of the blintz this gives eight points. The spring works like a jumping frog’s: the star is folded in half and the folded half is turned back to the fold line, which makes a three-layer zigzag that straightens when the finger slides off the edge. In the Gilad Aharoni database (giladorigami.com) we found jumping frogs and throwing stars, but no jumping star with such a spring.',
  ),
  catalog: { category: 'action', tags: ['star', 'jumping', 'toy'], occasions: ['children', 'party', 'new-year'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.gold', back: 'paper.navy', kinds: ['kami', 'foil'] },
  difficulty: 3,
  minutes: 8,
  steps: [
    use('origami.base.blintz'),
    {
      do: [valley({ line: tipOut('bottom', 'left'), moving: P.now(0.375, 0.375) })],
      say: bi(
        'Возьмите левый нижний клапан и отогните его кончик обратно наружу. Сгиб проходит поперёк клапана на четверти пути от края квадрата к центру, так что кончик выходит за край маленьким треугольником.',
        'Take the lower left flap and turn its tip back outwards. The fold runs across the flap a quarter of the way from the edge of the square to the centre, so the tip comes out past the edge as a small triangle.',
      ),
      check: bi('Над левой нижней стороной квадрата выступил маленький острый треугольник.', 'A small sharp triangle sticks out over the lower left side of the square.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.now(0.5, 0.5), P.now(0.25, 0.25)), moving: P.now(0.45, 0.45) })],
          why: bi(
            'Сгиб провели посередине клапана, и кончик лёг точно на край квадрата, не выйдя за него. Лучей не будет, звезда останется квадратом: разверните кончик и сделайте сгиб ближе к краю.',
            'The fold was made in the middle of the flap, so the tip lies exactly on the edge of the square without coming past it. There will be no points, and the star stays a square: unfold the tip and make the fold closer to the edge.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: tipOut('bottom', 'right'), moving: P.now(0.625, 0.375) }),
        valley({ line: tipOut('top', 'right'), moving: P.now(0.625, 0.625) }),
        valley({ line: tipOut('top', 'left'), moving: P.now(0.375, 0.625) }),
      ],
      say: bi('Так же отогните наружу кончики трёх остальных клапанов.', 'Turn out the tips of the other three flaps in the same way.'),
      check: bi(
        'Получилась восьмиконечная звезда: четыре длинных луча — это углы квадрата, а четыре коротких — отогнутые кончики.',
        'You have an eight-pointed star: the four long points are the corners of the square, and the four short ones are the turned-out tips.',
      ),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните звезду гладкой стороной вверх.', 'Turn the star over, smooth side up.'),
      check: bi('Сверху гладкий квадрат на углу, из-за сторон которого выглядывают короткие лучи.', 'A smooth square on its corner faces up, with the short points peeping out from behind its sides.'),
    },
    {
      do: [valley({ line: L.through(P.mid('left'), P.mid('right')), moving: P.mid('top'), layers: 'all', name: 'half' })],
      say: bi(
        'Сложите звезду пополам, опустив верхний угол на нижний через все слои, и хорошо прогладьте сгиб.',
        'Fold the star in half, bringing the top corner down onto the bottom corner through all layers, and crease well.',
      ),
      check: bi('Звезда сложилась в половинку с прямым верхним краем, и все лучи нижней половины видны.', 'The star has folded into a half with a straight top edge, and all the points of the lower half show.'),
    },
    {
      do: [valley({ line: O2(P.mid('top'), C), moving: P.mid('top'), layers: { top: 3 } })],
      say: bi(
        'Поднимите верхний угол сложенной половины обратно вверх, к линии сгиба, так чтобы сгиб прошёл посередине между ними. Получилась пружина-зигзаг. Положите звезду на стол, нажмите пальцем на край сгиба и резко соскользните с него назад: пружина распрямится, и звезда подпрыгнет.',
        'Lift the top corner of the folded half back up to the fold line, so that the new fold runs halfway between them. You have made a zigzag spring. Put the star on the table, press the fold edge with your finger and slide off it quickly backwards: the spring straightens and the star jumps.',
      ),
      check: bi(
        'Снаружи форма не изменилась, но сбоку видно, что верхние слои сложены зигзагом и пружинят под пальцем.',
        'The outline has not changed, but from the side you can see that the top layers are folded into a zigzag that springs under your finger.',
      ),
    },
  ],
  final: {
    shaping: [{ kind: 'inflate' }],
    view: { yaw: -25, pitch: 25 },
    action: { kind: 'jump', frames: [[{ kind: 'open', region: 'model', angle: 60 }], [{ kind: 'inflate' }]] },
  },
  expect: {
    // Hand check: the star is the blintz diamond (area 0.5) plus four tips of
    // area 0.25²/2 each beyond its sides (total 0.625); folding it in half
    // along the horizontal diagonal leaves the lower half, area 0.3125, whose
    // outline is the long side points (0, 0.5), (1, 0.5) and the bottom points.
    flat: { silhouette: [[0, 0.5], [1, 0.5], [0.875, 0.375], [0.875, 0.125], [0.625, 0.125], [0.5, 0], [0.375, 0.125], [0.125, 0.125], [0.125, 0.375]], tol: 0.01 },
  },
};
