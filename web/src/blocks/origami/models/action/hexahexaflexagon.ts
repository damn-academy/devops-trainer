import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The hexahexaflexagon from a strip of height 1 and length 20/√3 ≈ 11.55:
// nineteen equilateral triangles of side s = 2/√3 plus a half triangle at each
// end. The grid g0…g19 is built exactly as in hexaflexagon.ts (each line by O5
// from the previous one). Triangle i (1…19) lies between g(i−1) and g(i).
// The half triangles at the ends are cut off along g0 and g19 (folded back,
// they made the rigid roll pass through them). The strip is then rolled by
// valley folds on every odd line g1…g17, which turns it into a doubled straight
// strip of ten triangles, and wound into a hexagon: a mountain fold on g6, a
// valley fold on g12 that lays the wound half over the tail, and a valley fold
// on g18. This order and these directions are the ones whose rigid motions do
// not pass through the folded layers.

// Grid line g(i) through its exact ends: bottom vertices sit at odd twentieths of
// the strip, top vertices at even ones (the O5 construction in the text gives the same lines).
const G = (i: number) => (i % 2 ? O1(P.frac('bottom', i, 20), P.frac('top', i + 1, 20)) : O1(P.frac('top', i, 20), P.frac('bottom', i + 1, 20)));
const grid: ReturnType<typeof foldUnfold>[] = [];
for (let k = 0; 2 * k + 1 <= 19; k++) {
  grid.push(foldUnfold({ line: O1(P.frac('bottom', 2 * k + 1, 20), P.frac('top', 2 * k + 2, 20)), moving: P.corner('tl'), name: `g${2 * k + 1}` }));
  if (2 * k + 2 <= 19) grid.push(foldUnfold({ line: O1(P.frac('top', 2 * k + 2, 20), P.frac('bottom', 2 * k + 3, 20)), moving: P.corner('tl'), name: `g${2 * k + 2}` }));
}
// A point in the middle of the next crease: it always lies on the part that moves.
const C = (i: number) => L.crease(`g${i}`);
const nextMid = (i: number) => P.on(C(i + 1), 0.5);
const roll = [1, 3, 5, 7, 9, 11, 13, 15, 17].map((i) => valley({ line: G(i), moving: nextMid(i) }));

export const hexahexaflexagon: ModelDef = {
  id: 'origami.model.hexahexaflexagon',
  title: bi('Гексагексафлексагон', 'Hexahexaflexagon'),
  blurb: bi(
    'Шестиугольник из длинной полоски, у которого шесть лиц: три выходят наружу легко, а три последних приходится поискать.',
    'A hexagon from a long strip that has six faces: three come out easily, and the last three take some searching.',
  ),
  origin: {
    kind: 'mathematical',
    note: bi(
      'Флексагоны начались в 1939 году с тригексафлексагона, который открыл Артур Стоун, аспирант Принстона. Его коллеги Брайант Таккерман, Ричард Фейнман и Джон Тьюки увлеклись идеей и собрали принстонский «флексагонный комитет», а шестиликий гексагексафлексагон стал самым известным из их флексагонов. Широкой публике флексагоны показал Мартин Гарднер в декабрьском номере Scientific American за 1956 год.',
      'Flexagons began in 1939 with the trihexaflexagon, discovered by Arthur H. Stone, a graduate student at Princeton. His colleagues Bryant Tuckerman, Richard Feynman and John Tukey took up the idea and formed the Princeton Flexagon Committee, and the six-faced hexahexaflexagon became the best known of their flexagons. Martin Gardner introduced flexagons to the general public in the December 1956 issue of Scientific American.',
    ),
    sources: ['flexagon-wiki', 'ru-flexagon-wiki', 'gardner-1956-flexagons'],
  },
  catalog: { category: 'action', tags: ['flexagon', 'strip', 'math', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.flexagon'] },
  paper: { shape: 'strip', ratio: 20 / Math.sqrt(3), sizeCm: [2.5, 28.9], front: 'paper.orange', back: 'paper.teal', kinds: ['printer'], cuts: true },
  difficulty: 3,
  minutes: 30,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'mid', from: P.mid('left'), to: P.on(L.through(P.mid('left'), P.mid('right')), 0.05) })],
      say: bi(
        'Возьмите полоску, длина которой примерно в 11,55 раза больше высоты: например, 2,5\u00a0см на 28,9\u00a0см, она помещается по длине листа A4. Сложите её пополам вдоль, прогладьте только у левого конца и разверните.',
        'Take a strip about 11.55 times as long as it is high: for example 2.5\u00a0cm by 28.9\u00a0cm, which fits along an A4 sheet. Fold it in half lengthwise, crease only near the left end and unfold.',
      ),
      check: bi('У левого конца полоски посередине высоты появилась короткая метка сгиба.', 'Near the left end of the strip there is a short pinch mark halfway up.'),
    },
    {
      do: [foldUnfold({ line: O5(P.corner('bl'), L.crease('mid'), P.corner('tl'), 1), moving: P.corner('bl'), name: 'g0' })],
      say: bi(
        'Загните левый нижний угол вверх так, чтобы он лёг на метку середины, а линия сгиба прошла через левый верхний угол. Прогладьте и разверните. Намеченный сгиб идёт под углом 60\u00a0градусов к нижнему краю.',
        'Fold the bottom left corner up so that it lands on the middle mark while the fold line passes through the top left corner. Crease and unfold. The crease makes a 60-degree angle with the bottom edge.',
      ),
      check: bi('От левого верхнего угла вниз и вправо идёт наклонный сгиб.', 'A slanted crease runs down and to the right from the top left corner.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('tl'), P.frac('bottom', 1, 16)), moving: P.corner('bl') })],
          why: bi(
            'Угол загнули на глаз, и сгиб ушёл слишком далеко вправо. Его угол меньше 60\u00a0градусов, и все следующие сгибы повторят ошибку: девятнадцать треугольников выйдут неравносторонними, и шестиугольник не сойдётся. Разгладьте сгиб и положите угол на саму метку.',
            'The corner was folded by eye and the crease went too far to the right. Its angle is less than 60 degrees, and every following crease repeats the error: the nineteen triangles come out non-equilateral and the hexagon will not close. Smooth the crease out and put the corner on the mark itself.',
          ),
        },
      ],
    },
    {
      do: grid,
      say: bi(
        'Разметьте всю полоску на треугольники, как для гексафлексагона. Загните полоску так, чтобы её верхний левый угол лёг на нижний край, а сгиб прошёл через нижний конец предыдущего сгиба, и разверните. Затем положите нижний конец нового сгиба на верхний край, сгибая через его верхний конец, и разверните. Чередуйте эти два движения до правого конца полоски. Наметив все сгибы, перегните полоску по каждому из них в обе стороны, чтобы потом сгибы легко складывались.',
        'Mark the whole strip into triangles, as for the hexaflexagon. Fold the strip so that its top left corner lands on the bottom edge while the fold passes through the lower end of the previous crease, and unfold. Then put the lower end of the new crease onto the top edge, folding through its upper end, and unfold. Alternate these two moves to the right end of the strip. Once all the creases are marked, fold each of them both ways so that they bend easily later.',
      ),
      check: bi(
        'Полоска разделена на девятнадцать одинаковых равносторонних треугольников, а на концах осталось по половинке треугольника.',
        'The strip is divided into nineteen equal equilateral triangles, with half a triangle left at each end.',
      ),
    },
    {
      do: [
        cut({ line: C(0), keep: P.center() }),
        cut({ line: C(19), keep: P.center() }),
      ],
      say: bi(
        'Отрежьте ножницами обе половинки треугольника на концах полоски точно по крайним сгибам. Пронумеруйте оставшиеся треугольники слева направо от 1 до 19.',
        'Cut off both half triangles at the ends of the strip with scissors, exactly along the outermost creases. Number the remaining triangles from left to right, 1 to 19.',
      ),
      check: bi('Оба конца полоски стали косыми, и на ней осталось девятнадцать треугольников.', 'Both ends of the strip are now slanted, and nineteen triangles are left on it.'),
    },
    {
      do: roll,
      say: bi(
        'Сложите полоску вдвое. Согните её долиной по сгибу между первым и вторым треугольниками, так чтобы второй треугольник лёг на первый, затем по сгибу между третьим и четвёртым, так чтобы четвёртый треугольник лёг на третий, и продолжайте так по каждому второму сгибу до сгиба между семнадцатым и восемнадцатым треугольниками. Полоска при этом закручивается, но остаётся прямой.',
        'Roll the strip into a double layer. Valley-fold it along the crease between triangles 1 and 2 so that triangle 2 lies on triangle 1, then along the crease between triangles 3 and 4 so that triangle 4 lies on triangle 3, and continue this way along every other crease up to the one between triangles 17 and 18. The strip twists as you go but stays straight.',
      ),
      check: bi(
        'Получилась прямая двойная полоска из десяти треугольников, которая идёт под углом 60\u00a0градусов.',
        'You have a straight double strip of ten triangles running at an angle of 60 degrees.',
      ),
    },
    {
      do: [mountain({ line: C(6), moving: nextMid(6) })],
      say: bi(
        'Теперь работайте со сдвоенной полоской так же, как с полоской гексафлексагона. Согните её горой по сгибу между третьим и четвёртым видимыми треугольниками, так чтобы четвёртый треугольник ушёл назад и лёг под третий.',
        'Now work with the doubled strip as you did with the hexaflexagon strip. Mountain-fold it along the crease between the third and the fourth visible triangle, so that the fourth triangle goes behind and lies under the third.',
      ),
      check: bi('Остаток полоски уходит вниз под углом, а третий и четвёртый треугольники совпали.', 'The rest of the strip runs downwards at an angle, and the third and fourth triangles coincide.'),
    },
    {
      do: [valley({ line: C(12), moving: P.on(C(11), 0.5) })],
      say: bi(
        'Согните полоску долиной по сгибу между шестым и седьмым видимыми треугольниками: держите хвост полоски на столе и переложите на него уже сложенную половину шестиугольника.',
        'Valley-fold the strip along the crease between the sixth and the seventh visible triangle: keep the tail of the strip on the table and lay the half hexagon you have already folded over onto it.',
      ),
      check: bi('Полоска сложилась в половину шестиугольника с хвостом.', 'The strip has folded into half a hexagon with a tail.'),
    },
    {
      do: [valley({ line: G(18), moving: nextMid(18) })],
      say: bi(
        'Согните полоску долиной по сгибу между девятым и десятым видимыми треугольниками. Последний треугольник ляжет на первый: приклейте его к первому клеем или двусторонним скотчем. Чтобы найти все шесть лиц, сжимайте три угла через один и раскрывайте середину, а если середина не раскрывается, переходите к соседнему углу.',
        'Valley-fold the strip along the crease between the ninth and the tenth visible triangle. The last triangle lands on the first: glue it to the first with glue or double-sided tape. To find all six faces, pinch every other corner and open the middle, and if the middle does not open, move on to the next corner.',
      ),
      check: bi(
        'Шестиугольник лежит плоско, все шесть секторов сходятся в центре, а последний треугольник приклеен к первому.',
        'The hexagon lies flat, all six sectors meet at the centre, and the last triangle is glued to the first.',
      ),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 60 },
    action: { kind: 'spin', frames: [] },
  },
  expect: {
    // Hand check: a regular hexagon of side s = 2/√3 (height 2, area 2√3 ≈
    // 3.464); its six sectors hold 5, 2, 4, 2, 4 and 2 triangles, 19 in all,
    // which is the classic layering of the hexahexaflexagon.
    flat: { silhouette: [[0, 0.0866], [0.0500, 0.1732], [0.1500, 0.1732], [0.2000, 0.0866], [0.1500, 0], [0.0500, 0]], tol: 0.02 },
  },
};
