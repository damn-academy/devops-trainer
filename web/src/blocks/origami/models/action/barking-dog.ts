import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, tag, use, valley } from '../../../../engine/fold/ops';
import { O1, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const C = P.center();
// After the waterbomb base (apex up) the front-left flap ends in the corner br
// and the front-right flap in the corner bl.
const LC = P.corner('br');
const RC = P.corner('bl');
const axis = L.through(C, P.mid('bottom'));

export const barkingDog: ModelDef = {
  id: 'origami.model.barking-dog',
  title: bi('Лающий пёс', 'Barking dog'),
  blurb: bi(
    'Голова пса с висячими ушами: когда вы сжимаете нижние уголки, пасть раскрывается, и пёс будто бы лает.',
    'A dog’s head with floppy ears: when you squeeze the lower corners together, the mouth opens and the dog seems to bark.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Пасть устроена так же, как рот говорящей рыбы: базовая форма «водяная бомбочка» раскрывается посередине основания, когда её нижние углы сводят друг к другу. Уши — это передние клапаны, отогнутые по линиям от вершины к точкам основания на восьмой части его длины от углов. При таком наклоне каждый уголок выходит за основание примерно на четверть высоты треугольника и висит сбоку от пасти, не закрывая её. Вершину мы убираем назад, чтобы лоб стал плоским. В базе Гилада Аарони (giladorigami.com) есть «лающая собака» Рананы Бенджамин и лающий пёс Пола Джексона; их схемы мы не видели и не использовали, а наша модель держится на механике «водяной бомбочки», и совпадающей последовательности поиск не нашёл.',
    'The mouth works like the talking fish’s: the waterbomb base opens at the middle of its base when its lower corners are pushed together. The ears are the front flaps, turned out along lines from the apex to points on the base an eighth of its length from the corners. At this slope each corner sticks out past the base by about a quarter of the triangle’s height and hangs beside the mouth without covering it. We tuck the apex behind to make the forehead flat. The Gilad Aharoni database (giladorigami.com) lists a barking dog by Ranana Benjamin and one by Paul Jackson; we have not seen or used their diagrams, our model relies on the waterbomb mechanism, and the search found no matching sequence.',
  ),
  catalog: { category: 'action', tags: ['dog', 'puppet', 'talking', 'animal', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.valley', 'origami.mountain', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.kraft', back: 'paper.white', kinds: ['kami', 'kraft'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [tag('mouth', { vertex: P.mid('bottom') })],
      say: bi(
        'Базовая форма «водяная бомбочка» лежит вершиной вверх. Её вершина станет лбом пса, а середина основания станет его пастью.',
        'The waterbomb base lies with its apex at the top. The apex will become the dog’s forehead, and the middle of the base will become its mouth.',
      ),
      check: bi('Перед вами треугольник с двумя клапанами спереди и двумя сзади.', 'You see a triangle with two flaps at the front and two at the back.'),
    },
    {
      do: [valley({ line: O1(C, P.on(L.through(LC, RC), 0.125)), moving: LC, layers: { top: 1 } })],
      say: bi(
        'Отметьте на основании точку, отстоящую от левого угла на восьмую часть длины основания: для этого сложите основание пополам три раза подряд, только прищипывая край. Загните левый передний клапан вниз и наружу по линии от вершины к этой точке.',
        'Mark a point on the base an eighth of the base’s length from the left corner: halve the base three times in a row, pinching only the edge. Fold the left front flap down and outwards along the line from the apex to this point.',
      ),
      check: bi(
        'Левый уголок вышел за основание и висит вниз острым ухом, а середина основания осталась открытой.',
        'The left corner has come out past the base and hangs down as a pointed ear, while the middle of the base stays clear.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(C, P.on(L.through(LC, RC), 0.375)), moving: LC, layers: { top: 1 } })],
          why: bi(
            'Сгиб провели слишком близко к середине основания, и клапан лёг поверх пасти: ухо свисает посередине морды, а не сбоку, и закрывает пасть. Разверните клапан и проведите сгиб к точке у самого угла.',
            'The fold was taken too close to the middle of the base, so the flap lies over the mouth: the ear hangs in the middle of the face instead of at the side and covers the mouth. Unfold the flap and take the fold to the point near the corner.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O1(C, P.on(L.through(RC, LC), 0.125)), moving: RC, layers: { top: 1 } })],
      say: bi(
        'Так же отогните правый передний клапан по линии от вершины к точке на восьмой части основания от правого угла.',
        'Fold the right front flap out in the same way, along the line from the apex to the point an eighth of the base from the right corner.',
      ),
      check: bi('Оба уха висят по бокам одинаково, а между ними видна середина основания.', 'Both ears hang evenly at the sides, and the middle of the base shows between them.'),
    },
    {
      do: [mountain({ line: O4(P.on(axis, 0.25), axis), moving: C, layers: 'all' })],
      say: bi(
        'Загните вершину назад через все слои по горизонтальной линии на четверти высоты треугольника от вершины. Чтобы пёс залаял, сожмите нижние уголки за ушами пальцами и сводите их друг к другу: пасть раскроется посередине основания.',
        'Fold the apex backwards through all layers along a horizontal line a quarter of the triangle’s height below the apex. To make the dog bark, hold the lower corners behind the ears and push them towards each other: the mouth opens at the middle of the base.',
      ),
      check: bi(
        'Сверху у головы плоский лоб, по бокам висят уши, а при сжатии уголков посередине основания открывается пасть.',
        'The head has a flat forehead on top and ears hanging at the sides, and when you squeeze the corners the mouth opens at the middle of the base.',
      ),
    },
  ],
  final: {
    shaping: [{ kind: 'open', region: 'mouth', angle: 35 }],
    view: { yaw: 0, pitch: 10 },
    action: { kind: 'talk', frames: 16 },
  },
  expect: {
    // Hand check, in the engine's frame (the waterbomb base apex up at (0.25, 0.75),
    // the base on y = 0.25 from x = -0.25 to 0.75). The left ear line runs from
    // the apex to (-0.125, 0.25), so the corner (-0.25, 0.25) reflects to
    // (-0.09, 0.13) and the ear hangs 0.12 below the base; the right ear is its
    // mirror image. The apex fold y = 0.625 (a quarter of the way down the axis)
    // takes the top off the triangle.
    flat: { silhouette: [[0.1250, 0.6250], [0.3750, 0.6250], [0.7500, 0.2500], [0.6250, 0.2500], [0.5900, 0.1300], [0.5242, 0.2500], [-0.0242, 0.2500], [-0.0900, 0.1300], [-0.1250, 0.2500], [-0.2500, 0.2500]], tol: 0.01 },
  },
};
