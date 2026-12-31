import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, tag, use } from '../../../../engine/fold/ops';
import { O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The flapping bird on the bird base. In the base the two narrow lower flaps
// (corners br and tl) point to (0, 1), the wings (corners bl and tr) point to
// (0.707, 0.293), and every edge midpoint lies at M = (0.354, 0.646), where
// the lower flaps are hinged. The neck and the tail are reverse-folded from
// M so that they point out to the sides at 45° above the width line.

const axis = L.through(P.corner('br'), P.corner('bl'));
const width = O4(P.mid('bottom'), axis);
// Each lower flap swings out over its own side vertex: the flap on the
// (0.5, 0.793) side turns from 135° to 0°, the flap on the (0.207, 0.5) side
// turns from 135° to 270°.
const neckLine = O3(O3(axis, width, 1), width, 0); // 67.5°
const tailLine = O3(O3(axis, width, 0), width, 0); // 22.5°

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
        tag('neck', { flapAt: P.corner('br') }),
        insideReverse({ flap: 'neck', line: neckLine }),
      ],
      say: bi(
        'Сделайте шею: вогните одну узкую ножку обратным сгибом внутрь, между крыльями, так чтобы она вышла в сторону и поднялась под углом 45° к горизонтали. Сгиб начинается там, где ножка соединяется с крыльями.',
        'Make the neck: push one narrow leg inside with an inside reverse fold, between the wings, so that it comes out to the side and rises at 45° to the horizontal. The fold starts where the leg joins the wings.',
      ),
      check: bi('Одна ножка торчит вбок и вверх между крыльями, вторая пока смотрит вниз.', 'One leg sticks out sideways and upwards between the wings, and the other still points down.'),
      mistakes: [
        {
          do: [insideReverse({ flap: 'neck', line: O3(axis, width, 0) })],
          why: bi(
            'Ножку отогнули горизонтально. У такой птицы шея и хвост не будут тянуть крылья, и они перестанут махать: сделайте сгиб круче, чтобы ножка поднялась.',
            'The leg was folded out horizontally. On such a bird the neck and tail cannot pull the wings, so they will not flap: make the fold steeper so that the leg rises.',
          ),
        },
      ],
    },
    {
      do: [
        tag('tail', { flapAt: P.corner('tl') }),
        insideReverse({ flap: 'tail', line: tailLine }),
      ],
      say: bi('Так же вогните вторую ножку в другую сторону: это хвост.', 'Push the second leg out to the other side in the same way: this is the tail.'),
      check: bi('Шея и хвост расходятся в стороны симметрично, как буква V.', 'The neck and the tail spread out to the sides symmetrically, like the letter V.'),
    },
    {
      do: [
        tag('head', { flapAt: P.corner('br') }),
        insideReverse({ flap: 'head', line: O4(P.now(0.7536, 0.6464), axis) }),
      ],
      say: bi(
        'Сделайте голову: вогните кончик шеи обратным сгибом внутрь, так чтобы он смотрел вниз. Отступите от кончика примерно на пятую часть длины шеи.',
        'Make the head: push the tip of the neck inside with an inside reverse fold so that it points down. Measure about a fifth of the neck’s length from the tip.',
      ),
      check: bi('На конце шеи появилась маленькая голова, повёрнутая клювом вниз.', 'A small head has appeared at the end of the neck, its beak pointing down.'),
    },
  ],
  final: {
    shaping: [{ kind: 'curl', region: 'wings', angle: 40 }],
    view: { yaw: 0, pitch: 20 },
    action: { kind: 'flap', frames: 16 },
  },
  expect: {
    // Hand check (the P3 shim does not model the layers of the bird base’s
    // lower flaps, so this silhouette is computed by hand). Each lower flap is
    // the narrow triangle between the tip A = (0,1), M and a side vertex; its
    // spine is the outer edge. The neck line (67.5° through M) meets the edge
    // A–(0.5,0.793) at X = (0.427,0.823) and sends A to (0.854,0.646); the tail
    // line (22.5°) meets A–(0.207,0.5) at (0.177,0.573) and sends A to
    // (0.354,0.146). The head line, perpendicular to the axis through
    // (0.754,0.646), sends the neck tip to (0.754,0.746). The wings keep the
    // upper triangle (0.207,0.5)-(0.5,0.793)-(0.707,0.293).
    flat: { silhouette: [[0.1768, 0.5732], [0.3536, 0.6464], [0.4268, 0.8232], [0.7536, 0.6879], [0.7536, 0.7464], [0.7828, 0.6757], [0.7536, 0.6464], [0.5607, 0.6464], [0.7071, 0.2929], [0.3536, 0.4393], [0.3536, 0.1464]], tol: 0.01 },
  },
};
