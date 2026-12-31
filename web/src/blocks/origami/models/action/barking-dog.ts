import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, tag, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A dog's head from a triangle. The square is folded in half along a diagonal
// with the fold at the top, so the head is one closed edge above and two open
// layers at the chin. The two ends of the top edge fold down through both
// layers as floppy ears, the front layer of the chin folds up as a white
// muzzle, and its tip folds down again as the nose. In the 3D pose the muzzle
// stands off the head: the dog has its mouth open and barks.

const BL = P.corner('bl');
const BR = P.corner('br');
const TR = P.corner('tr');
const TL = P.corner('tl');
/** The ear fold starts on the top edge 0.35 of its length from the corner and meets the side 0.28 of its length from the corner. */
const EAR_TOP = 0.35;
const EAR_SIDE = 0.28;
/** The muzzle fold crosses the sides 0.3 of their length above the chin. */
const MUZZLE = 0.3;

export const barkingDog: ModelDef = {
  id: 'origami.model.barking-dog',
  title: bi('Лающий пёс', 'Barking dog'),
  blurb: bi(
    'Голова пса с висячими ушами, белой мордой и носом: если отогнуть морду от головы, пёс раскрывает пасть и лает.',
    'A dog’s head with floppy ears, a white muzzle and a nose: lift the muzzle away from the head and the dog opens its mouth and barks.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе народной собачьей мордочки из треугольника.', 'Designed for the course on the basis of the folk dog face from a triangle.'), sources: ['gilad-db'] },
  designNote: bi(
    'Голова с ушами, загнутыми вниз от концов сложенного края, — народная детская модель, её складывают из треугольника по всему миру. Мы добавили к ней белую морду из переднего слоя подбородка и нос из её кончика, а ушные складки провели так, чтобы уши висели наружу от головы и не закрывали морду. Лает пёс в объёмной позе: морда отходит от головы, и между ней и задним слоем открывается пасть. Схем других авторов мы не использовали; базу Гилада Аарони в этом проходе мы не проверяли, и совпадение с чужой моделью из-за простоты последовательности исключить нельзя.',
    'A head with ears folded down from the ends of the folded edge is a folk children’s model, folded from a triangle all over the world. We added a white muzzle from the front layer of the chin and a nose from its tip, and placed the ear folds so that the ears hang outwards from the head and leave the muzzle clear. The dog barks in the 3D pose: the muzzle stands off the head, and the mouth opens between it and the back layer. We used no other author’s diagram; we did not check the Gilad Aharoni database in this pass, and because the sequence is so simple a match with another model cannot be ruled out.',
  ),
  catalog: { category: 'action', tags: ['dog', 'puppet', 'talking', 'animal', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.kraft', back: 'paper.white', kinds: ['kami', 'kraft'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: O2(TL, BR), moving: TL }), rotate({ deg: -45 })],
      say: bi(
        'Положите квадрат белой стороной вверх и сложите его пополам по диагонали, совместив левый верхний угол с правым нижним. Поверните треугольник сгибом вверх и острым углом вниз: сгиб станет макушкой пса, а острый угол — его подбородком.',
        'Lay the square white side up and fold it in half along a diagonal, bringing the top left corner onto the bottom right one. Turn the triangle so that the fold is at the top and the sharp corner points down: the fold becomes the top of the dog’s head and the sharp corner its chin.',
      ),
      check: bi('Сверху лежит цветной треугольник, его верхний край — сгиб, а внизу у подбородка два слоя лежат открыто.', 'A coloured triangle lies on top, its top edge is the fold, and at the chin the two layers lie open.'),
    },
    {
      do: [valley({ line: O1(P.on(L.through(BL, TR), EAR_TOP), P.on(L.through(BL, BR), EAR_SIDE)), moving: BL, layers: 'all' })],
      say: bi(
        'Загните левый конец верхнего края вниз через оба слоя, чтобы получилось висячее ухо. Складка начинается на верхнем крае, чуть дальше трети его длины от угла, и идёт к левой стороне треугольника, чуть ближе к углу, чем треть её длины. Кончик уха должен выйти за край головы и смотреть вниз и немного наружу.',
        'Fold the left end of the top edge down through both layers to make a floppy ear. The fold starts on the top edge a little more than a third of its length from the corner and runs to the left side of the triangle, a little nearer the corner than a third of its length. The tip of the ear should stick out past the edge of the head and point down and slightly outwards.',
      ),
      check: bi('Левое ухо висит сбоку от головы, и его кончик выходит за левый край треугольника.', 'The left ear hangs at the side of the head, and its tip sticks out past the left edge of the triangle.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.on(L.through(BL, TR), EAR_TOP), P.on(L.through(BL, BR), 0.42)), moving: BL, layers: 'all' })],
          why: bi(
            'Складку увели слишком далеко вдоль боковой стороны, и ухо легло на голову, а не повисло рядом с ней. Пёс становится похож на котёнка. Разверните ухо и проведите складку ближе к углу.',
            'The fold was taken too far along the side, so the ear lies on the head instead of hanging beside it. The dog starts to look like a kitten. Unfold the ear and take the fold nearer the corner.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O1(P.on(L.through(TR, BL), EAR_TOP), P.on(L.through(TR, BR), EAR_SIDE)), moving: TR, layers: 'all' })],
      say: bi(
        'Так же загните правый конец верхнего края: второе ухо должно повторять первое, как в зеркале.',
        'Fold the right end of the top edge down in the same way: the second ear should mirror the first.',
      ),
      check: bi('Оба уха висят по бокам одинаково, а между ними остаётся ровная макушка.', 'Both ears hang evenly at the sides, with a straight top of the head between them.'),
    },
    {
      do: [valley({ line: O1(P.on(L.through(BR, BL), MUZZLE), P.on(L.through(BR, TR), MUZZLE)), moving: P.now(0.5, -0.19), layers: { top: 1 } })],
      say: bi(
        'Загните вверх только передний слой подбородка по горизонтальной линии, которая пересекает боковые стороны на трети их длины от нижнего угла. Белая изнанка этого слоя станет мордой, а задний слой ниже останется нижней челюстью.',
        'Fold up only the front layer of the chin along a horizontal line that crosses the sides a third of their length above the bottom corner. The white back of this layer becomes the muzzle, and the back layer below it stays as the lower jaw.',
      ),
      check: bi('На лице появился белый треугольник морды, а под ним виден белый кончик заднего слоя.', 'A white triangle of muzzle has appeared on the face, and the white tip of the back layer shows below it.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.on(L.through(BR, BL), MUZZLE), P.on(L.through(BR, TR), MUZZLE)), moving: P.now(0.5, -0.19), layers: 'all' })],
          why: bi(
            'Подбородок загнули через оба слоя, поэтому нижней челюсти не осталось и пасть не откроется. Разверните и загните вверх только передний слой.',
            'The chin was folded through both layers, so no lower jaw is left and the mouth cannot open. Unfold it and fold up only the front layer.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.now([0, 0.14], [1, 0.14]), moving: P.now(0.5, 0.2), layers: { top: 1 } }), tag('muzzle', { flapAt: P.now(0.5, 0.05) })],
      say: bi(
        'Загните кончик морды обратно вниз, совсем немного, чтобы цветная изнанка показалась маленьким треугольником носа. Чтобы пёс залаял, отогните морду от головы: между мордой и нижней челюстью откроется пасть.',
        'Fold the tip of the muzzle back down, just a little, so that the coloured side shows as a small triangle of nose. To make the dog bark, lift the muzzle away from the head: the mouth opens between the muzzle and the lower jaw.',
      ),
      check: bi('На белой морде сидит цветной нос, по бокам висят уши, и морда отходит от головы, открывая пасть.', 'A coloured nose sits on the white muzzle, the ears hang at the sides, and the muzzle lifts away from the head, opening the mouth.'),
    },
  ],
  final: {
    shaping: [{ kind: 'spread', flap: 'muzzle', angle: 50 }],
    view: { yaw: 0, pitch: 25 },
    action: { kind: 'talk', frames: [[{ kind: 'spread', flap: 'muzzle', angle: 10 }], [{ kind: 'spread', flap: 'muzzle', angle: 50 }]] },
  },
  expect: {
    // Hand check (engine frame after the turn: the top edge on y = 0.5 from x = −0.2071
    // to 1.2071, the chin at (0.5, −0.2071)). The ear folds start on the top edge
    // 0.35 · √2 = 0.495 from each end, at x = 0.2879 and 0.7121; the ear tips land
    // outside the sides at (0.0975, 0.0431) and (0.9025, 0.0431). The muzzle and the
    // nose stay inside the head; the back layer keeps the chin.
    flat: { silhouette: [[0.1423, 0.1506], [0.5, -0.2071], [0.8577, 0.1506], [0.9025, 0.0431], [1.0091, 0.302], [0.7121, 0.5], [0.2879, 0.5], [-0.0091, 0.302], [0.0975, 0.0431]], tol: 0.01 },
  },
};
