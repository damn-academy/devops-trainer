import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley, tag } from '../../../../engine/fold/ops';
import { O1, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The trihexaflexagon from a strip whose height is 1 and length 11/√3 ≈ 6.35
// (ten equilateral triangles of side s = 2/√3 plus a half triangle at each
// end). Grid lines g0…g10: g(2k) runs from the top vertex T_k = (k·s, 1) to
// the bottom vertex B_k = (s/2 + k·s, 0), g(2k+1) from B_k to T_(k+1).
// Every line is constructed from the previous one by O5: the line through
// B_k that puts T_k onto the bottom edge is the +60° line, the line through
// T_(k+1) that puts B_k onto the top edge is the −60° line. The first line
// g0 is the classic 60° construction: through the top left corner, putting
// the bottom left corner onto the middle crease.
// Triangle i (1…10) lies between g(i−1) and g(i).

// Grid line g(i) through its exact ends: bottom vertices sit at odd elevenths of
// the strip, top vertices at even ones (the O5 construction in the text gives the same lines).
const G = (i: number) => (i % 2 ? O1(P.frac('bottom', i, 11), P.frac('top', i + 1, 11)) : O1(P.frac('top', i, 11), P.frac('bottom', i + 1, 11)));
const triangleGrid = (n: number): ReturnType<typeof foldUnfold>[] => {
  const ops: ReturnType<typeof foldUnfold>[] = [];
  for (let k = 0; 2 * k + 1 <= n; k++) {
    ops.push(foldUnfold({ line: O1(P.frac('bottom', 2 * k + 1, 11), P.frac('top', 2 * k + 2, 11)), moving: P.corner('tl'), name: `g${2 * k + 1}` }));
    if (2 * k + 2 <= n) ops.push(foldUnfold({ line: O1(P.frac('top', 2 * k + 2, 11), P.frac('bottom', 2 * k + 3, 11)), moving: P.corner('tl'), name: `g${2 * k + 2}` }));
  }
  return ops;
};

export const hexaflexagon: ModelDef = {
  id: 'origami.model.hexaflexagon',
  title: bi('Гексафлексагон', 'Hexaflexagon'),
  blurb: bi(
    'Шестиугольник из полоски бумаги с тремя лицами: если сжать его углы и раскрыть середину, наружу выходит лицо, которого только что не было видно.',
    'A hexagon folded from a paper strip that has three faces: pinch its corners and open the middle, and a face that was hidden a moment ago turns outwards.',
  ),
  origin: {
    kind: 'mathematical',
    note: bi(
      'Первый флексагон, тригексафлексагон, открыл в 1939 году Артур Стоун, тогда аспирант Принстона, когда складывал полоски, обрезанные с листов американского формата. Широкой публике флексагоны показал Мартин Гарднер в декабрьском номере Scientific American за 1956 год.',
      'The first flexagon, the trihexaflexagon, was discovered in 1939 by Arthur H. Stone, then a graduate student at Princeton, while he was folding strips trimmed off American-size sheets. Martin Gardner introduced flexagons to the general public in the December 1956 issue of Scientific American.',
    ),
    sources: ['flexagon-wiki', 'ru-flexagon-wiki', 'gardner-1956-flexagons'],
  },
  catalog: { category: 'action', tags: ['flexagon', 'strip', 'math', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.flexagon'] },
  paper: { shape: 'strip', ratio: 11 / Math.sqrt(3), sizeCm: [4, 25.4], front: 'paper.yellow', back: 'paper.blue', kinds: ['printer', 'kami'] },
  difficulty: 2,
  minutes: 15,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'mid', from: P.mid('left'), to: P.on(L.through(P.mid('left'), P.mid('right')), 0.05) })],
      say: bi(
        'Возьмите полоску, длина которой примерно в 6,35 раза больше высоты, например 4\u00a0см на 25,4\u00a0см. Сложите её пополам вдоль, верхний край к нижнему, прогладьте только у левого конца и разверните.',
        'Take a strip about 6.35 times as long as it is high, for example 4\u00a0cm by 25.4\u00a0cm. Fold it in half lengthwise, top edge to bottom edge, crease only near the left end and unfold.',
      ),
      check: bi('У левого конца полоски посередине высоты есть короткая метка-складка.', 'Near the left end of the strip there is a short pinch mark halfway up.'),
    },
    {
      do: [foldUnfold({ line: O5(P.corner('bl'), L.crease('mid'), P.corner('tl'), 1), moving: P.corner('bl'), name: 'g0' })],
      say: bi(
        'Загните левый нижний угол вверх так, чтобы он лёг на метку середины, а линия сгиба прошла через левый верхний угол. Прогладьте и разверните: эта складка идёт под углом 60\u00a0градусов к нижнему краю.',
        'Fold the bottom left corner up so that it lands on the middle mark while the fold line passes through the top left corner. Crease and unfold: this crease makes a 60-degree angle with the bottom edge.',
      ),
      check: bi(
        'От левого верхнего угла вниз и вправо идёт наклонная складка, и она доходит до нижнего края на расстоянии от угла, чуть большем половины высоты полоски.',
        'A slanted crease runs down and to the right from the top left corner, and it reaches the bottom edge a little more than half the strip’s height from the corner.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('tl'), P.frac('bottom', 1, 8)), moving: P.corner('bl') })],
          why: bi(
            'Угол загнули на глаз, и складка ушла слишком далеко вправо. Угол у такой складки меньше 60\u00a0градусов, треугольники выйдут разными, и шестиугольник не сойдётся: разгладьте складку и положите угол на саму метку.',
            'The corner was folded by eye and the crease went too far to the right. Its angle is less than 60 degrees, the triangles come out unequal, and the hexagon will not close: smooth the crease out and put the corner on the mark itself.',
          ),
        },
      ],
    },
    {
      do: triangleGrid(10),
      say: bi(
        'Теперь разметьте всю полоску на треугольники. Загните левую часть полоски так, чтобы её верхний левый угол лёг на нижний край, а сгиб прошёл через нижний конец первой складки, и разверните. Новая складка поднимается вправо под 60\u00a0градусов. Затем так же положите нижний конец предыдущей складки на верхний край, сгибая через верхний конец новой, и разверните. Чередуйте эти два движения до правого конца полоски.',
        'Now mark the whole strip into triangles. Fold the left part of the strip so that its top left corner lands on the bottom edge while the fold passes through the lower end of the first crease, and unfold. The new crease rises to the right at 60 degrees. Then, in the same way, put the lower end of the previous crease onto the top edge, folding through the upper end of the new crease, and unfold. Alternate these two moves to the right end of the strip.',
      ),
      check: bi(
        'Полоска разделена складками на десять одинаковых равносторонних треугольников, а на концах осталось по половинке треугольника.',
        'Creases divide the strip into ten equal equilateral triangles, with half a triangle left at each end.',
      ),
    },
    {
      do: [
        mountain({ line: G(0), moving: P.corner('bl') }),
        mountain({ line: G(10), moving: P.corner('tr') }),
      ],
      say: bi(
        'Загните обе половинки треугольника на концах назад, горой, по крайним складкам. Если полоска длиннее, чем нужно, лишний хвост загнётся вместе с правой половинкой.',
        'Mountain-fold both half triangles at the ends backwards along the outermost creases. If the strip is longer than needed, the extra tail folds back together with the right half triangle.',
      ),
      check: bi('Концы полоски стали косыми и повторяют наклон складок.', 'The ends of the strip have become slanted and follow the slope of the creases.'),
    },
    {
      do: [valley({ line: G(3), moving: P.corner('br'), layers: 'all' })],
      say: bi(
        'Пронумеруйте треугольники слева направо от 1 до 10. Согните полоску долиной по складке между третьим и четвёртым треугольниками, так чтобы правая часть легла поверх и ушла вниз и влево.',
        'Number the triangles from left to right, 1 to 10. Valley-fold the strip along the crease between the third and the fourth triangle so that the right part lies on top and runs down and to the left.',
      ),
      check: bi('Четвёртый треугольник лёг точно на третий, а остаток полоски уходит вниз под углом.', 'Triangle 4 lies exactly on triangle 3, and the rest of the strip runs downwards at an angle.'),
    },
    {
      do: [valley({ line: G(6), moving: P.corner('br'), layers: 'all' })],
      say: bi(
        'Согните полоску долиной по складке между шестым и седьмым треугольниками, так чтобы седьмой треугольник лёг на шестой.',
        'Valley-fold the strip along the crease between the sixth and the seventh triangle so that triangle 7 lies on triangle 6.',
      ),
      check: bi('Полоска сложилась в форму, похожую на половину шестиугольника с хвостом.', 'The strip has folded into something like half a hexagon with a tail.'),
    },
    {
      do: [valley({ line: G(9), moving: P.corner('br'), layers: 'all' }), tag('model', { region: [[-0.01, -0.01], [0.3736, -0.01], [0.3736, 0.3249], [-0.01, 0.3249]] })],
      say: bi(
        'Согните полоску долиной по складке между девятым и десятым треугольниками. Десятый треугольник ляжет на первый: намажьте его клеем или проложите двусторонним скотчем и прижмите к первому. Получился шестиугольник. Чтобы перевернуть его на новое лицо, сожмите три угла через один, вершиной вниз, так чтобы середина раскрылась как цветок, и разверните её наружу.',
        'Valley-fold the strip along the crease between the ninth and the tenth triangle. Triangle 10 lands on triangle 1: put glue or double-sided tape on it and press it to triangle 1. You now have a hexagon. To flex it to a new face, pinch every other corner downwards so that the middle opens like a flower, and turn it outwards.',
      ),
      check: bi(
        'Шестиугольник лежит плоско, все шесть треугольников сходятся в центре, а десятый треугольник приклеен к первому.',
        'The hexagon lies flat, all six triangles meet at the centre, and triangle 10 is glued to triangle 1.',
      ),
      mistakes: [
        {
          do: [mountain({ line: G(9), moving: P.corner('br'), layers: 'all' })],
          why: bi(
            'Последнюю складку сделали горой, и десятый треугольник ушёл под низ, а не лёг на первый. Склеить его с первым так нельзя, и флексагон не замкнётся в кольцо: согните эту складку в другую сторону.',
            'The last crease was folded as a mountain, so triangle 10 went underneath instead of lying on triangle 1. It cannot be glued to triangle 1 that way, and the flexagon will not close into a loop: fold this crease the other way.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [{ kind: 'open', region: 'model', angle: 45 }],
    view: { yaw: 0, pitch: 60 },
    action: { kind: 'spin', frames: [[{ kind: 'open', region: 'model', angle: 10 }], [{ kind: 'open', region: 'model', angle: 45 }]] },
  },
  expect: {
    // Hand check: a regular hexagon of side s = 2/√3 ≈ 1.1547 (height 2, area
    // 3√3/2·s² = 2√3 ≈ 3.464); triangles 1, 9 and 10 share one sector, 3–4 and
    // 6–7 two more, 2, 5 and 8 lie alone, so the pats alternate two and one
    // leaves, as a trihexaflexagon must.
    flat: { silhouette: [[0, 0.1575], [0.0909, 0.3149], [0.2727, 0.3149], [0.3636, 0.1575], [0.2727, 0], [0.0909, 0]], tol: 0.01 },
  },
};
