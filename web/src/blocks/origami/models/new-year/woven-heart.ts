// Woven (pleated) Christmas heart, traditional Danish, from two sheets: each is folded in
// half and slit from the fold, and the strips of one are woven through the strips of the
// other. Package P0 (multi-sheet weaving); checked by the P0 kernel.

import { bi } from '../../../../core/i18n';
import type { ModelDef, PointRef, Vec2 } from '../../../../engine/fold/types';
import { cut, rotate, valley, weave } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// Each sheet is a strip with round ends: the straight part runs from x = 0.15 to 1.05 and is
// W = 0.3 wide, so the strip folded in half at x = 0.6 has a square W × W at its fold.
const W = 0.3;
const R = W / 2;
const arc = (cx: number, from: number, to: number, n = 8): Vec2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + R * Math.cos(a), R + R * Math.sin(a)] as Vec2;
  });
const PIECE: Vec2[] = [...arc(1.05, -90, 90), ...arc(0.15, 90, 270)];

// The woven square lies at x from 0.3 to 0.6 and y from 0 to 0.3; cell (c, r) is column c of
// the white strips and row r of the red ones. The layers of each crossing are named by
// paper points: the red sheet is folded to the left, the white one is folded and turned so
// that its fold lies along the bottom.
const xc = (c: number) => 0.35 + 0.1 * c;
const yc = (r: number) => 0.05 + 0.1 * r;
const redTop = (c: number, r: number) => P.sheet(0, 1.2 - xc(c), yc(r));
const redBottom = (c: number, r: number) => P.sheet(0, xc(c), yc(r));
const whiteTop = (c: number, r: number) => P.sheet(1, 0.6 + yc(r), xc(c) - 0.3);
const whiteBottom = (c: number, r: number) => P.sheet(1, 0.6 - yc(r), xc(c) - 0.3);
// Checkerboard: where c + r is even the red strip goes inside the white one, elsewhere the white inside the red.
const STACKS: PointRef[][] = [];
for (let c = 0; c < 3; c++)
  for (let r = 0; r < 3; r++)
    STACKS.push((c + r) % 2 === 0 ? [whiteTop(c, r), redTop(c, r), redBottom(c, r), whiteBottom(c, r)] : [redTop(c, r), whiteTop(c, r), whiteBottom(c, r), redBottom(c, r)]);

const half = (k: number) => valley({ line: L.through(P.sheet(k, 0.6, 0), P.sheet(k, 0.6, W)), moving: P.sheet(k, 0.9, R) });
const slits = (x0: number) => [cut({ from: P.now(x0 + 0.32, 0.1), to: P.now(x0, 0.1) }), cut({ from: P.now(x0 + 0.32, 0.2), to: P.now(x0, 0.2) })];

export const wovenHeart: ModelDef = {
  id: 'origami.model.woven-heart',
  title: bi('Плетёное сердечко', 'Woven heart'),
  blurb: bi('Две детали складывают пополам, надрезают от сгиба и сплетают полоски в шахматном порядке: получается сердечко-корзинка, в которое можно положить конфету.', 'Two pieces are folded in half, slit from the fold, and their strips are woven in a checkerboard: the result is a heart-shaped basket that can hold a sweet.'),
  origin: {
    kind: 'traditional',
    note: bi('Плетёные рождественские сердечки — датская, норвежская и северогерманская традиция. Самые старые известные сердечки сплёл Ганс Христиан Андерсен в 1860 году, а первая известная инструкция напечатана в датском журнале «Nordisk Husflidstidende» в 1871 году. Схема нарисована движком курса.', 'Woven Christmas hearts are a Danish, Norwegian and north German tradition. The oldest known hearts were woven by Hans Christian Andersen in 1860, and the first known instructions appeared in the Danish journal Nordisk Husflidstidende in 1871. The diagram is drawn by the course engine.'),
    sources: ['wiki-pleated-hearts'],
  },
  catalog: {
    category: 'new-year',
    tags: ['heart', 'weaving', 'basket', 'ornament', 'cut'],
    occasions: ['new-year', 'valentine', 'children'],
    sheets: 2,
    bases: [],
    techniques: ['origami.paper-weaving', 'origami.valley'],
  },
  paper: {
    shape: 'custom',
    polygon: PIECE,
    sizeCm: [20, 5],
    front: 'paper.red',
    back: 'paper.red',
    kinds: ['kami', 'printer'],
    cuts: true,
    sheets: [
      { shape: 'custom', polygon: PIECE, front: 'paper.red', back: 'paper.red' },
      { shape: 'custom', polygon: PIECE, front: 'paper.white', back: 'paper.white', at: [1.4, 0] },
    ],
  },
  difficulty: 2,
  minutes: 15,
  designNote: bi('Каждая деталь — полоска со скруглёнными концами, втрое длиннее своей ширины. Сложенная пополам, она даёт квадрат у сгиба и круглую лопасть. Два надреза от сгиба на длину квадрата делят его на три полоски, и полоски одной детали вплетаются в полоски другой: одна полоска проходит внутрь другой, следующая сама принимает соседнюю внутрь себя. Сплетённые детали держат друг друга без клея, а между слоями остаётся карман.', 'Each piece is a strip with rounded ends, three times as long as it is wide. Folded in half, it gives a square at the fold and a round lobe. Two slits from the fold, as long as the square, divide it into three strips, and the strips of one piece are woven through the strips of the other: one strip passes inside the other, and the next one takes its neighbour inside itself. The woven pieces hold each other without glue, and a pocket stays between the layers.'),
  steps: [
    {
      do: [half(0), half(1)],
      say: bi('Положите обе детали длинной стороной к себе и сложите каждую пополам, совместив скруглённые концы. Сгиб красной детали окажется справа, у белой тоже справа.', 'Lay both pieces with a long side towards you and fold each in half, bringing the rounded ends together. The fold of the red piece is on the right, and so is the fold of the white one.'),
      check: bi('Каждая деталь стала вдвое короче: с одной стороны у неё прямой сгиб, с другой — круглая лопасть.', 'Each piece is half as long: it has a straight fold at one end and a round lobe at the other.'),
    },
    {
      do: [...slits(0.3), ...slits(1.7)],
      say: bi('Сделайте в каждой детали два надреза от сгиба через оба слоя. Надрезы идут вдоль детали на расстоянии трети ширины друг от друга, а их длина равна ширине детали, так что у сгиба получаются три одинаковые полоски.', 'Make two slits in each piece from the fold through both layers. The slits run along the piece a third of its width apart, and they are as long as the piece is wide, so three equal strips form at the fold.'),
      check: bi('У сгиба каждой детали три полоски, а лопасть осталась целой.', 'Each piece has three strips at its fold, and the lobe is still whole.'),
    },
    {
      do: [weave({ piece: P.sheet(1, 0.6, 0), rotate: -90, to: P.now(0.3, 0), stacks: STACKS })],
      say: bi('Поставьте белую деталь сгибом вниз над красной, чтобы её полоски легли поперёк красных. Каждая полоска сложена вдвое, поэтому её можно раскрыть и пропустить в неё другую. Начните с белой полоски у красной лопасти: проденьте в неё первую красную полоску, затем саму белую проденьте во вторую красную и наконец снова проденьте в белую третью красную. Следующую белую полоску плетите наоборот, а последнюю — как первую.', 'Hold the white piece above the red one with its fold down, so that its strips lie across the red ones. Each strip is folded double, so it can be opened and another strip passed through it. Start with the white strip next to the red lobe: pass the first red strip through it, then pass the white strip itself through the second red one, and finally pass the third red strip through the white one again. Weave the next white strip the other way round, and the last one like the first.'),
      check: bi('Полоски чередуются в шахматном порядке, а сгибы обеих деталей сошлись в одном углу.', 'The strips alternate in a checkerboard, and the folds of both pieces meet at one corner.'),
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните сердечко углом, где встретились сгибы, вниз, а лопастями вверх.', 'Turn the heart so that the corner where the folds meet points down and the lobes point up.'),
      check: bi('Перед вами сердечко из двух лопастей и плетёной клетки. Его можно раскрыть, как корзинку.', 'You have a heart of two lobes and a woven checkerboard. It opens like a basket.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.6182,0.4061],[0.5695,0.4386],[0.5121,0.45],[0.4547,0.4386],[0.4061,0.4061],[0.3,0.3],[0.1939,0.4061],[0.1453,0.4386],[0.0879,0.45],[0.0305,0.4386],[-0.0182,0.4061],[-0.0507,0.3574],[-0.0621,0.3],[-0.0507,0.2426],[-0.0182,0.1939],[0.3,-0.1243],[0.6182,0.1939],[0.6507,0.2426],[0.6621,0.3],[0.6507,0.3574]], tol: 0.01 },
  },
};
