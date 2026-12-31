import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A six-sided masu. The regular hexagon has circumradius r = 1/2 and centre
// (1/2, 1/2); its corners V0…V5 lie at 0°, 60°, … 300°. All six corners go
// to the centre: the fold lines lie r/2 from the centre and make a smaller
// hexagon turned by 30° (inradius r/2, circumradius r/√3). Each side of the
// small hexagon is creased to the centre, so the walls are r/4 high and the
// bottom has inradius r/4; the corner flaps (r/2 long) reach over the wall
// and across the bottom to the centre, as in the square masu. Between two
// walls a 60° rhombus folds in half along the radial crease of step 2.

const R3 = Math.sqrt(3);
/** Corner k of the hexagon, in the paper frame (valid: the model never turns over). */
const V = (k: number) => { const i = ((k % 6) + 6) % 6; return P.now(0.5 + 0.5 * Math.cos((Math.PI / 3) * i), 0.5 + 0.5 * Math.sin((Math.PI / 3) * i)); };
/** The fold that takes corner k to the centre: it runs through the two neighbouring corners. */
const toCentre = (k: number) => L.through(V(k - 1), V(k + 1));
/** Midpoint of the side from corner k to corner k + 1. */
const M = (k: number) => P.now(0.5 + (R3 / 4) * Math.cos((Math.PI / 3) * k + Math.PI / 6), 0.5 + (R3 / 4) * Math.sin((Math.PI / 3) * k + Math.PI / 6));
/** Corner j of the small hexagon (at 30° + 60°j, r/√3 from the centre). */
const S = (j: number) => P.now(0.5 + (0.5 / R3) * Math.cos((Math.PI / 3) * j + Math.PI / 6), 0.5 + (0.5 / R3) * Math.sin((Math.PI / 3) * j + Math.PI / 6));
/** Point near corner k, inside the sheet (0.45 of the way from the centre). */
const N = (k: number) => P.now(0.5 + 0.45 * Math.cos((Math.PI / 3) * k), 0.5 + 0.45 * Math.sin((Math.PI / 3) * k));
/** Point halfway from the centre to corner k: on the side of the small hexagon. */
const H = (k: number) => P.now(0.5 + 0.25 * Math.cos((Math.PI / 3) * k), 0.5 + 0.25 * Math.sin((Math.PI / 3) * k));
/** Point between side k of the small hexagon and its wall crease (0.19 from the centre): inside the part that folds. */
const Q = (k: number) => P.now(0.5 + 0.19 * Math.cos((Math.PI / 3) * k), 0.5 + 0.19 * Math.sin((Math.PI / 3) * k));
/** Side k of the small hexagon folded onto the parallel crease through the centre. */
const side = (k: number) => L.through(S(k - 1), S(k));
/** The radial crease through the centre parallel to side k (the crease r((k + 1) mod 3) of step 2), drawn in the
 * view frame: after six folds the named crease has several images in the layers, and the bottom layer's one is meant. */
const radial = (k: number) => L.through(P.now(0.5, 0.5), P.now(0.5 + 0.2 * Math.cos((Math.PI / 3) * k + Math.PI / 2), 0.5 + 0.2 * Math.sin((Math.PI / 3) * k + Math.PI / 2)));
const wall = (k: number) => O3(side(k), radial(k));

export const hexagonalBox: ModelDef = {
  id: 'origami.model.hexagonal-box',
  title: bi('Шестиугольная коробка', 'Hexagonal box'),
  blurb: bi(
    'Масу с шестью стенками из шестиугольного листа: она складывается теми же приёмами, что и квадратная, а выглядит как сота.',
    'A masu with six walls from a hexagonal sheet: it is folded with the same moves as the square one and looks like a honeycomb cell.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Шестиугольную коробку придумали для этого курса: она переносит устройство традиционной масу с квадрата на шестиугольник.',
      'The hexagonal box was designed for this course: it carries the structure of the traditional masu over from the square to the hexagon.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Модель курса: мы перенесли устройство масу на шестиугольник. Шесть углов в центр дают шестиугольник поменьше, повёрнутый на 30°, а сгиб каждой его стороны к центру даёт стенку в четверть радиуса листа, как у квадратной масу. Новое по сравнению с квадратом только одно: между соседними стенками остаётся ромб с углом 60°, и он складывается пополам по радиальной складке, которую мы делаем на втором шаге. В базе Гилада Аарони есть шестиугольные масу разных авторов, построенные иначе, чаще из квадрата или из модулей; модели из шестиугольника с такой разметкой мы там не нашли.',
    'A course model: we carried the structure of the masu over to the hexagon. Six corners to the centre give a smaller hexagon turned by 30°, and folding each of its sides to the centre gives a wall a quarter of the sheet’s radius high, as in the square masu. Only one thing is new compared with the square: between neighbouring walls a 60° rhombus remains, and it folds in half along the radial crease made in step 2. Gilad Aharoni’s database lists hexagonal masu boxes by several authors built differently, usually from a square or from units; we found no model from a hexagon with this layout there.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'hexagon', 'honeycomb'], occasions: ['gift-wrap', 'table', 'new-year'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.hexagon-from-square', 'origami.masu'] },
  paper: { shape: 'hexagon', sizeCm: [16, 30], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'tant', 'washi'] },
  difficulty: 3,
  minutes: 20,
  steps: [
    {
      do: [0, 1, 2].map((k) => foldUnfold({ line: O1(V(k), V(k + 3)), moving: V(k + 1), layers: 'all', name: `d${k}` })),
      say: bi(
        'Положите шестиугольник белой стороной вверх. Сложите его пополам так, чтобы линия сгиба прошла через два противоположных угла, прогладьте и разверните. Повторите для двух других пар противоположных углов.',
        'Lay the hexagon white side up. Fold it in half so that the fold runs through two opposite corners, crease and unfold. Repeat for the two other pairs of opposite corners.',
      ),
      check: bi('Три складки от угла к углу пересекаются в одной точке, в центре листа.', 'Three corner-to-corner creases cross at one point, the centre of the sheet.'),
      mistakes: [
        {
          do: [valley({ line: O1(V(0), V(2)), moving: V(1), layers: 'all' })],
          why: bi(
            'Складка соединила углы через один, а не противоположные, и прошла мимо центра. Разверните и найдите угол, который лежит напротив.',
            'The crease joins corners one apart instead of opposite ones and misses the centre. Unfold and find the corner that lies opposite.',
          ),
        },
      ],
    },
    {
      do: [0, 1, 2].map((k) => foldUnfold({ line: O1(M(k), M(k + 3)), moving: V(k + 1), layers: 'all', name: `r${k}` })),
      say: bi(
        'Теперь сложите лист пополам так, чтобы одна сторона легла на противоположную, прогладьте и разверните. Повторите для двух других пар сторон. Эти складки пригодятся в углах коробки.',
        'Now fold the sheet in half so that one side lies on the opposite side, crease and unfold. Repeat for the two other pairs of sides. These creases will be needed in the corners of the box.',
      ),
      check: bi('Через центр проходят шесть складок, и соседние встречаются под углом 30°.', 'Six creases pass through the centre, and neighbouring ones meet at 30°.'),
    },
    {
      do: [0, 2, 4].map((k) => valley({ line: toCentre(k), moving: N(k), name: `e${k}` })),
      say: bi(
        'Загните в центр три угла через один и прогладьте. Линия каждого сгиба пройдёт точно через два соседних угла.',
        'Fold every other corner to the centre, three in all, and crease. Each fold line runs exactly through the two neighbouring corners.',
      ),
      check: bi('Острия трёх углов сошлись в центре, а лист стал правильным треугольником.', 'The tips of three corners meet at the centre, and the sheet has become an equilateral triangle.'),
    },
    {
      do: [1, 3, 5].map((k) => valley({ line: L.through(S(k - 1), S(k)), moving: N(k), layers: 'all', name: `e${k}` })),
      say: bi(
        'Загните в центр три угла треугольника вместе со всеми слоями, которые на них лежат. Получится шестиугольник поменьше, повёрнутый относительно листа.',
        'Fold the three corners of the triangle to the centre together with all the layers lying on them. You get a smaller hexagon turned relative to the sheet.',
      ),
      check: bi('Все шесть углов в центре, а стороны нового шестиугольника прямые и равные.', 'All six corners are at the centre, and the sides of the new hexagon are straight and equal.'),
    },
    {
      do: [0, 2, 4].map((k) => foldUnfold({ line: wall(k), moving: Q(k), layers: 'all', name: `w${k}` })),
      say: bi(
        'Сложите одну сторону маленького шестиугольника к центру, так чтобы она легла на линию, проходящую через центр параллельно ей, прогладьте и разверните. Сделайте то же со сторонами через одну.',
        'Fold one side of the small hexagon to the centre, so that it lies on the line through the centre parallel to it, crease and unfold. Do the same with every other side.',
      ),
      check: bi('Три новые складки образуют в середине треугольник.', 'The three new creases form a triangle in the middle.'),
    },
    {
      do: [1, 3, 5].map((k) => foldUnfold({ line: wall(k), moving: Q(k), layers: 'all', name: `w${k}` })),
      say: bi(
        'Сделайте такие же складки на трёх оставшихся сторонах. Дальше коробка собирается в объёме: отогните все клапаны, поднимите шесть стенок по последним складкам, сложите ромбы между стенками пополам внутрь и верните клапаны через край на дно, где их острия сойдутся в центре.',
        'Make the same creases on the three remaining sides. From here the box is assembled in 3D: open all the flaps, raise the six walls along the last creases, fold the rhombuses between the walls in half inwards, and bring the flaps back over the rim onto the bottom, where their tips meet at the centre.',
      ),
      check: bi('В середине складки очерчивают шестиугольное дно, вдвое меньшее по размеру, чем сложенный шестиугольник.', 'In the middle the creases outline a hexagonal bottom half the size of the folded hexagon.'),
      mistakes: [
        {
          do: [valley({ line: radial(1), moving: Q(1), layers: 'all' })],
          why: bi(
            'Сторону сложили по линии через центр, а не к ней. Стенки получатся вдвое выше, а дна не останется вовсе: разверните и сложите сторону до этой линии.',
            'The side was folded along the line through the centre instead of to it. The walls would be twice as high and there would be no bottom at all: unfold and fold the side to that line.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [
      { kind: 'open', region: 'flaps', angle: 180 },
      ...[0, 1, 2, 3, 4, 5].map((k) => ({ kind: 'bend', line: `w${k}`, angle: 90 })),
      { kind: 'open', region: 'walls', angle: 90 },
    ],
    view: { yaw: 30, pitch: 40 },
  },
  expect: {
    // Hand check: the six fold lines lie r/2 = 1/4 from the centre facing the
    // corners, so the small hexagon has its corners at r/√3 = 0.2887 from the
    // centre at 30° + 60°k: (0.75, 0.6443), (0.5, 0.7887), (0.25, 0.6443), …
    flat: { silhouette: [[0.75, 0.6443], [0.5, 0.7887], [0.25, 0.6443], [0.25, 0.3557], [0.5, 0.2113], [0.75, 0.3557]], tol: 0.01 },
  },
};
