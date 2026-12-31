// Christmas wreath, a course design of pass 2. It replaces the flat Ded Moroz, which
// repeated the Ded Moroz of the character gallery and did not read without its caption.
// A square folded into a 22.5° wedge is cut three times: two cuts make sixteen needles
// round the outside, one cut opens the middle; a last fold shows the red reverse as a bow.
// The cut lines are given by P.now points of the folded wedge (no landmark exists for a free cut).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, mountain, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const wreath: ModelDef = {
  id: 'origami.model.wreath',
  title: bi('Рождественский венок', 'Christmas wreath'),
  blurb: bi(
    'Зелёный венок с шестнадцатью иголками по краю и красным бантом внизу. Квадрат складывают в узкий клин и делают три прямых реза, а бант получается из красной изнанки.',
    'A green wreath with sixteen needles round its edge and a red bow at the bottom. The square is folded into a narrow wedge and cut three times in straight lines, and the bow comes from the red back.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса: венок вырезают из сложенного листа так же, как снежинку, а бант получается сменой цвета.', 'Designed for the course: the wreath is cut from a folded sheet like a snowflake, and the bow comes from a colour change.'),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['wreath', 'cut', 'door', 'colour-change'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.fold-and-cut-practice', 'origami.valley', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.green', back: 'paper.red', kinds: ['kami', 'printer'], cuts: true, start: 'colour-up' },
  difficulty: 1,
  minutes: 10,
  designNote: bi(
    'Первый проход каталога давал на этом месте плоского Деда Мороза, который повторял персонажа галереи и без подписи читался как синяя рубашка с белым воротником. Венок взят вместо него, потому что его узнают по силуэту: кольцо с зубчатым краем. Квадрат складывается четыре раза пополам, и клин в 22,5° содержит шестнадцать слоёв. Два реза, сходящиеся в вершину посередине клина, дают после развёртки шестнадцать иголок, а третий рез поперёк узкого конца вырезает середину. Последняя складка поднимает нижние иголки красной изнанкой вверх, и они ложатся внутрь кольца, как бант. Приём реза по сложенному листу тот же, что у снежинок урока о снежинках. Венки из бумаги в базе моделей Гилада Аарони (giladorigami.com) нужно сверить вручную, потому что сайт закрыт для автоматических запросов; автоматически сверка не проводилась.',
    'In the first pass of the catalogue this slot held a flat Ded Moroz, which repeated the character of the gallery and read without its caption as a blue shirt with a white collar. The wreath replaces it because it is recognised by its outline: a ring with a jagged edge. The square is folded in half four times, and the 22.5° wedge holds sixteen layers. Two cuts that meet at a peak in the middle of the wedge give sixteen needles once the sheet is opened, and a third cut across the narrow end takes out the middle. The last fold lifts the lower needles red side up, and they lie inside the ring like a bow. Cutting through a folded sheet is the same technique as for the snowflakes of the snowflake lesson. Paper wreaths in the Gilad Aharoni database (giladorigami.com) need to be compared by hand, because the site refuses automated requests; no automated comparison was made.',
  ),
  steps: [
    {
      do: [valley({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl') })],
      say: bi('Положите квадрат зелёной стороной вверх. Сложите его пополам по диагонали, совместив левый верхний угол с правым нижним.', 'Lay the square green side up. Fold it in half along the diagonal, bringing the upper left corner onto the lower right corner.'),
      check: bi('Получился большой треугольник в два слоя, и его углы совпадают.', 'You have a large triangle in two layers, and its corners match.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Сложите треугольник пополам, совместив два его острых угла. Прямой угол нового треугольника приходится на центр квадрата, и от этого центра венок будет расходиться кольцом.', 'Fold the triangle in half, bringing its two sharp corners together. The right angle of the new triangle is the centre of the square, and the wreath will spread from this centre as a ring.'),
      check: bi('Треугольник в четыре слоя, его прямой угол — центр листа.', 'The triangle is four layers thick, and its right angle is the centre of the sheet.'),
    },
    {
      do: [valley({ line: O3(L.through(P.center(), P.corner('br')), L.through(P.center(), P.corner('tr')), 0), moving: P.corner('br'), layers: 'all' })],
      say: bi('Сложите прямой угол пополам через все слои: положите одну короткую сторону треугольника на другую. Получится клин с углом 45° у центра листа.', 'Fold the right angle in half through all the layers by laying one short side of the triangle on the other. The result is a wedge with a 45° angle at the centre of the sheet.'),
      check: bi('Клин в восемь слоёв, обе его стороны сходятся в центре листа.', 'The wedge is eight layers thick, and both of its sides meet at the centre of the sheet.'),
    },
    {
      do: [valley({ line: O3(L.now([0.5, 0.5], [1, 0.5]), L.now([0.5, 0.5], [1, 1]), 0), moving: P.now(0.95, 0.52), layers: 'all' })],
      say: bi('Сложите клин пополам ещё раз, так же положив одну его сторону на другую. Клин стал вдвое уже, его угол у центра — 22,5°, и в нём шестнадцать слоёв.', 'Fold the wedge in half once more, again laying one side on the other. The wedge is now half as wide, its angle at the centre is 22.5°, and it has sixteen layers.'),
      check: bi('Узкий клин, обе стороны которого совпадают по всей длине.', 'A narrow wedge whose two sides match along their whole length.'),
      mistakes: [
        {
          do: [cut({ line: O1(P.now(0.8326, 0.6378), P.now(0.8908, 0.7611)), keep: P.now(0.6, 0.55) })],
          why: bi('Клин не сложен в четвёртый раз, и резать начали раньше времени. Иголок выйдет восемь, а не шестнадцать, и они будут широкими, как лучи звезды. Сначала сложите клин пополам.', 'The wedge was not folded a fourth time, and cutting began too early. There will be eight needles instead of sixteen, and they will be wide like the points of a star. Fold the wedge in half first.'),
        },
      ],
    },
    {
      do: [cut({ line: O1(P.now(0.8326, 0.6378), P.now(0.8908, 0.7611)), keep: P.now(0.6, 0.55) })],
      say: bi('Срежьте ножницами один угол широкого конца клина: ведите рез от нижней стороны, чуть дальше середины её длины, к точке посередине широкого конца, немного не доходя до края.', 'With scissors cut off one corner of the wide end of the wedge: run the cut from the lower side, a little beyond the middle of its length, to a point in the middle of the wide end, stopping a little short of the edge.'),
      check: bi('Один угол широкого конца срезан наискосок через все слои.', 'One corner of the wide end is cut off at a slant through all the layers.'),
    },
    {
      do: [cut({ line: O1(P.now(0.8908, 0.7611), P.now(0.7546, 0.7546)), keep: P.now(0.6, 0.55) })],
      say: bi('Срежьте второй угол широкого конца так же, от той же точки посередине к верхней стороне клина, на таком же расстоянии от центра, как начало первого реза.', 'Cut off the second corner of the wide end in the same way, from the same middle point to the upper side of the wedge, at the same distance from the centre as the start of the first cut.'),
      check: bi('Широкий конец клина стал острым, как наконечник стрелы.', 'The wide end of the wedge has become pointed like an arrowhead.'),
    },
    {
      do: [cut({ line: O1(P.now(0.694, 0.5804), P.now(0.6485, 0.6485)), keep: P.now(0.8, 0.7) })],
      say: bi('Отрежьте узкий конец клина прямым резом поперёк, примерно на трети длины от центра листа. Этот рез вырезает середину венка.', 'Cut off the narrow end of the wedge with a straight cut across it, about a third of the length from the centre of the sheet. This cut takes out the middle of the wreath.'),
      check: bi('От клина осталась полоска с острым наружным концом и прямым внутренним.', 'What is left of the wedge is a strip with a pointed outer end and a straight inner end.'),
      mistakes: [
        {
          do: [cut({ line: O1(P.now(0.79, 0.62), P.now(0.71, 0.71)), keep: P.now(0.85, 0.72) })],
          why: bi('Рез сделан слишком далеко от центра, и от кольца осталась узкая полоска у самых иголок: венок порвётся при развёртке. Режьте ближе к узкому концу, на трети длины клина.', 'The cut was made too far from the centre, and only a narrow band next to the needles is left of the ring, so the wreath will tear when you open it. Cut nearer the narrow end, a third of the way along the wedge.'),
        },
      ],
    },
    {
      do: [unfold({ all: true })],
      say: bi('Осторожно разверните все слои.', 'Carefully unfold all the layers.'),
      check: bi('Получилось зелёное кольцо с шестнадцатью острыми иголками по наружному краю и круглым окном посередине.', 'You have a green ring with sixteen sharp needles round its outer edge and a round window in the middle.'),
    },
    {
      do: [valley({ line: L.now([0, 0.2], [1, 0.2]), moving: P.paper(0.5, 0.17) })],
      say: bi('Сложите вверх нижний край венка по горизонтальной линии, проходящей через основания двух нижних иголок. Иголки лягут внутрь кольца красной стороной вверх и станут бантом.', 'Fold the bottom edge of the wreath up along a horizontal line through the bases of the two lowest needles. The needles lie inside the ring red side up and become a bow.'),
      check: bi('Внизу венка видны красные кончики банта, которые заходят в окно кольца, а низ венка стал прямым.', 'At the bottom of the wreath the red ends of the bow show and reach into the window of the ring, and the bottom of the wreath is now straight.'),
      mistakes: [
        {
          do: [mountain({ line: L.now([0, 0.2], [1, 0.2]), moving: P.paper(0.5, 0.17) })],
          why: bi('Нижние иголки сложены назад, за венок, и красного банта спереди не видно: низ просто стал прямым. Разверните их и сложите вверх, к себе.', 'The lowest needles were folded behind the wreath, so no red bow shows on the front: the bottom has only become straight. Unfold them and fold them up towards you.'),
        },
      ],
    },
  ],
  expect: {
    flat: {
      silhouette: [[0.039, 0.5917], [0.1674, 0.6378], [0.1092, 0.7611], [0.2454, 0.7546], [0.2389, 0.8908], [0.3622, 0.8326], [0.4083, 0.961], [0.5, 0.8601], [0.5917, 0.961], [0.6378, 0.8326], [0.7611, 0.8908], [0.7546, 0.7546], [0.8908, 0.7611], [0.8326, 0.6378], [0.961, 0.5917], [0.8601, 0.5], [0.961, 0.4083], [0.8326, 0.3622], [0.8908, 0.2389], [0.7589, 0.2452], [0.7568, 0.2], [0.2432, 0.2], [0.2411, 0.2452], [0.1092, 0.2389], [0.1674, 0.3622], [0.039, 0.4083], [0.1399, 0.5]],
      holes: [[[0.4083, 0.361], [0.4668, 0.2966], [0.5, 0.29], [0.5332, 0.2966], [0.5917, 0.361], [0.6054, 0.3227], [0.6485, 0.3515], [0.694, 0.4196], [0.71, 0.5], [0.694, 0.5804], [0.6485, 0.6485], [0.5804, 0.694], [0.5, 0.71], [0.4196, 0.694], [0.3515, 0.6485], [0.306, 0.5804], [0.29, 0.5], [0.306, 0.4196], [0.3515, 0.3515], [0.3946, 0.3227]]],
      tol: 0.01,
    },
  },
};
