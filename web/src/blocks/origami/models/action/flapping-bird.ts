import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, tag, use } from '../../../../engine/fold/ops';
import { O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The flapping bird on the bird base. In the engine's bird base (FOLD-ENGINE
// bases/bird.ts) the long diamond stands upright: the wings (corners br and tl)
// point up, the two narrow lower flaps (corners tr on the right, bl on the
// left) point down to (0.25, -0.104), and every edge midpoint lies at
// M = (0.25, 0.396) on the axis, where the lower flaps are hinged. The neck and
// the tail are reverse-folded from M so that they point out to the sides at 45°
// above the width line.

const axis = L.through(P.corner('bl'), P.corner('br'));
const M = P.mid('bottom');
const width = O4(M, axis); // horizontal through M
// A flap pointing down (270°) and reflected in a line at angle φ points to 2φ − 270°:
// the right flap goes to 45° with φ = 157.5°, the left flap to 135° with φ = 22.5°.
const neckLine = O3(O3(axis, width, 1), width, 1); // 157.5°
const tailLine = O3(O3(axis, width, 0), width, 0); // 22.5°
// The neck tip lands at (0.604, 0.750); the head line runs horizontally 0.0707 below it
// (given by position: after the tail fold the corner bl no longer lies on the axis).
const headLine = L.now([0.4, 0.6789], [0.7, 0.6789]);

export const flappingBird: ModelDef = {
  id: 'origami.model.flapping-bird',
  title: bi('Машущая птица', 'Flapping bird'),
  blurb: bi(
    'Птица из базовой формы «птица»: если держать её за низ шеи и потянуть за хвост, она машет крыльями.',
    'A bird from the bird base: hold it at the bottom of the neck and pull the tail, and it flaps its wings.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Машущую птицу считают первой традиционной «действующей» моделью. Её рисунок есть в испанском источнике 1883 года, а схему складывания с движением крыльев напечатал журнал La Nature в 1885 году со ссылкой на японских фокусников; автор неизвестен.',
      'The flapping bird is considered the first traditional action model. A drawing of it appears in a Spanish source of 1883, and La Nature printed folding diagrams with the flapping action in 1885, crediting Japanese conjurors; its author is unknown.',
    ),
    sources: ['action-origami-wiki', 'pphp-flapping-bird'],
  },
  catalog: { category: 'action', tags: ['bird', 'animal', 'flapping', 'classic'], occasions: ['children', 'party', 'new-year'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.inside-reverse', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    use('origami.base.bird'),
    {
      do: [
        tag('neck', { flapAt: P.corner('tr') }),
        insideReverse({ flap: 'neck', line: neckLine, moving: P.corner('tr') }),
      ],
      say: bi(
        'Сделайте шею: вогните одну узкую ножку внутренней обратной складкой между крыльями, так чтобы она вышла в сторону и поднялась под углом 45° к горизонтали. Линия сгиба начинается там, где ножка соединяется с крыльями.',
        'Make the neck: push one narrow leg inside with an inside reverse fold, between the wings, so that it comes out to the side and rises at 45° to the horizontal. The fold starts where the leg joins the wings.',
      ),
      check: bi('Одна ножка торчит вбок и вверх между крыльями, вторая пока смотрит вниз.', 'One leg sticks out sideways and upwards between the wings, and the other still points down.'),
      mistakes: [
        {
          do: [tag('neck', { flapAt: P.corner('tr') }), insideReverse({ flap: 'neck', line: O3(axis, width, 1), moving: P.corner('tr') })],
          why: bi(
            'Ножку отогнули горизонтально. У такой птицы шея и хвост не будут тянуть крылья, и крылья не будут махать. Разверните ножку и сделайте сгиб круче, чтобы она поднялась.',
            'The leg was folded out horizontally. On such a bird the neck and tail cannot pull the wings, so they will not flap. Unfold the leg and make the fold steeper so that the leg rises.',
          ),
        },
      ],
    },
    {
      do: [
        tag('tail', { flapAt: P.corner('bl') }),
        insideReverse({ flap: 'tail', line: tailLine, moving: P.corner('bl') }),
      ],
      say: bi('Так же вогните вторую ножку в другую сторону: она станет хвостом.', 'Push the second leg out to the other side in the same way: it becomes the tail.'),
      check: bi('Шея и хвост расходятся в стороны симметрично, как буква V.', 'The neck and the tail spread out to the sides symmetrically, like the letter V.'),
    },
    {
      do: [
        tag('head', { flapAt: P.corner('tr') }),
        insideReverse({ flap: 'head', line: headLine, moving: P.corner('tr') }),
      ],
      say: bi(
        'Сделайте голову: вогните кончик шеи внутренней обратной складкой, так чтобы он смотрел вниз. Отступите от кончика примерно на пятую часть длины шеи.',
        'Make the head: push the tip of the neck inside with an inside reverse fold so that it points down. Measure about a fifth of the neck’s length from the tip.',
      ),
      check: bi('На конце шеи появилась маленькая голова, повёрнутая клювом вниз.', 'A small head has appeared at the end of the neck, its beak pointing down.'),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 20 },
    action: { kind: 'flap', frames: [] },
  },
  expect: {
    // Hand check, in the engine's frame (the diamond upright, M = (0.25, 0.396),
    // the lower flaps' tip B = (0.25, -0.104)). The neck line (157.5° through M)
    // reflects B to M + (0.354, 0.354) = (0.604, 0.750); the tail line (22.5°)
    // reflects B to (-0.104, 0.750). The head line y = 0.679 reflects the neck
    // tip to (0.604, 0.608). The wings keep the upper half of the diamond, with
    // the top at (0.25, 0.896) and the side vertices at y = 0.396; the folded
    // legs cut it at (0.104, 0.543) and (0.396, 0.543).
    flat: { silhouette: [[-0.1036, 0.7500], [0.1036, 0.5429], [0.2500, 0.8964], [0.3964, 0.5429], [0.5325, 0.6789], [0.5741, 0.6789], [0.6036, 0.6078], [0.5619, 0.6494], [0.4268, 0.3232], [0.2500, 0.3964], [0.0732, 0.3232]], tol: 0.01 },
  },
};
