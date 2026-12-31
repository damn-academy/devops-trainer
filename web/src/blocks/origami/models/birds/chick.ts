// Chick (chick): pass 3 of the birds category. A chick seen from the front. The
// square is folded in half along the middle line, both layers are cut and
// folded together (the near layer forward, the far layer back, so both end up
// behind), and the sheet is opened again; the beak is a chevron cut in the head
// folded down, the feet are strips with their ends folded up.
import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { slit } from '../animals/_profile';
import { O1 } from '../../../../engine/fold/axioms';
import { courseOrigin, designNote2, square } from '../animals/_kit';

/** Each cut-off of the folded half, as a line a–b and a point m of the part that moves. */
type Cut3 = [[number, number], [number, number], [number, number]];
/** The near layer folded forward and the far layer back along the same line: after the sheet is opened both end up behind. */
const hide = ([a, b, m]: Cut3): Op[] => [
  valley({ line: L.now(a, b), moving: P.now(m[0], m[1]), layers: { top: 1 } }),
  mountain({ line: L.now(a, b), moving: P.now(m[0], m[1]), layers: { bottom: 1 } }),
];
/** The waist slit runs from the outer edge to x = WX at y = WY; the head is narrowed to x = HX. */
const WY = 0.58;
const WX = 0.14;
/** The bottom band below y = FB; the foot strip runs from x = 0.3 to 0.38. */
const FB = 0.1;

export const chick: ModelDef = {
  id: 'origami.model.chick',
  title: bi('Цыплёнок', 'Chick'),
  blurb: bi('Жёлтый цыплёнок анфас: круглая голова с оранжевым клювом над круглым тельцем и две оранжевые лапки.', 'A yellow chick seen from the front: a round head with an orange beak above a round body, and two orange feet.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'birds', tags: ['bird', 'spring', 'farm'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.kirigami'] },
  paper: { ...square('paper.orange', ['kami'], [15, 20], 'paper.yellow'), cuts: true },
  difficulty: 2,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Прежнего цыплёнка анфас на слепой проверке назвали жёлтым восьмиугольником или кошельком, варианты в профиль из сложенного пополам воздушного змея читались как утка, а вариант в профиль из сложенного пополам квадрата с клювом, торчащим вверх, читался как поросёнок с ухом. Новый цыплёнок снова смотрит на зрителя, но у него есть то, чего не хватало первому: голова отделена от тельца перехватом, клюв смотрит вниз, а снизу стоят две лапки. Квадрат складывается пополам по средней линии, оба слоя надрезаются и подгибаются вместе, ближний слой вперёд, а дальний назад, и лист раскрывается обратно, так что обе половины выходят одинаковыми. Клюв получается из треугольника, который вырезан галочкой посередине головы и отогнут вниз оранжевой изнанкой, а лапки из двух полосок, у которых отогнуты концы.',
    'Designed for the course in the third pass over the category. In the blind check the earlier front-view chick was called a yellow octagon or a wallet, the profile versions from a halved kite read as a duck, and the profile version from a square folded in half, with its beak pointing up, read as a piglet with an ear. The new chick faces the viewer again, but it has what the first one lacked: a waist separates the head from the body, the beak points down, and two feet stand below. The square is folded in half along the middle line, both layers are cut and folded together, the near layer forward and the far layer back, and the sheet is opened again, so both halves come out the same. The beak is a triangle cut as a chevron in the middle of the head and folded down to show its orange back, and the feet are two strips with their ends folded up.',
  ),
  steps: [
    { do: [valley({ line: O1(P.paper(0.5, 0), P.paper(0.5, 1)), moving: P.corner('br'), layers: 'all' })], say: bi('Положите квадрат жёлтой стороной вверх и сложите его пополам справа налево. Сгиб справа станет средней линией цыплёнка.', 'Lay the square yellow side up and fold it in half from right to left. The fold on the right becomes the chick’s middle line.'), check: bi('Получился вертикальный прямоугольник со сгибом по правому краю.', 'The result is an upright rectangle with the fold along its right edge.') },
    { do: [slit([-0.05, WY], [WX, WY]), slit([0.3, -0.05], [0.3, FB]), slit([0.38, -0.05], [0.38, FB]), slit([0.56, 0.84], [0.41, 0.74])], say: bi('Сделайте через оба слоя четыре разреза: от левого края до трети ширины немного выше середины высоты, два коротких разреза снизу вверх для лапки и наклонный разрез от сгиба вниз и влево в верхней части.', 'Make four cuts through both layers: one from the left edge to a third of the width a little above half the height, two short cuts up from the bottom edge for the foot, and a slanted cut from the fold down and to the left in the upper part.'), check: bi('Модель разрезана в четырёх местах, но держится одним куском.', 'The model is cut in four places but holds together in one piece.') },
    { do: hide([[WX, 0], [WX, 1], [0.05, 0.8]]), say: bi('Над перехватом подогните левую полосу: передний слой вперёд, задний слой назад. Голова станет уже тельца.', 'Above the waist, fold the left band over: the front layer forward and the back layer backwards. The head becomes narrower than the body.'), check: bi('Над разрезом слева модель стала уже, чем под ним.', 'Above the cut on the left the model is now narrower than below it.') },
    { do: [...hide([[0, FB], [1, FB], [0.1, 0.03]])], say: bi('Так же подогните нижнюю полосу слева от лапки: передний слой вперёд, задний назад.', 'In the same way, fold over the bottom band to the left of the foot: the front layer forward and the back layer backwards.'), check: bi('Внизу слева осталась только полоска лапки.', 'On the left at the bottom only the foot strip remains.') },
    { do: [...hide([[WX, 0.82], [0.32, 1], [WX + 0.01, 0.99]]), ...hide([[0, 0.34], [0.2, FB], [0.01, FB + 0.01]]), ...hide([[0, 0.48], [WX, WY], [0.01, WY - 0.01]])], say: bi('Подогните так же три угла: верхний угол головы, нижний угол тельца и угол тельца под перехватом.', 'Fold over three corners in the same way: the top corner of the head, the bottom corner of the body and the corner of the body under the waist.'), check: bi('Голова и тельце стали округлыми.', 'The head and the body are now rounded.') },
    { do: [mountain({ line: L.now([0, FB / 2], [1, FB / 2]), moving: P.now(0.34, 0.01), layers: { top: 1 } }), valley({ line: L.now([0, FB / 2], [1, FB / 2]), moving: P.now(0.34, 0.01), layers: { bottom: 1 } })], say: bi('Отогните нижнюю половину лапки вверх: передний слой назад, задний вперёд, чтобы конец лапки показал оранжевую изнанку.', 'Fold the lower half of the foot up: the front layer backwards and the back layer forward, so that the end of the foot shows its orange back.'), check: bi('Лапка стала короче и оранжевой.', 'The foot is now shorter and orange.') },
    { do: [valley({ line: L.now([0.5, 0], [0.5, 1]), moving: P.now(0.3, 0.4), layers: { top: 1 } })], say: bi('Раскройте модель: отведите передний слой вправо по средней линии.', 'Open the model: swing the front layer to the right along the middle line.'), check: bi('Лист раскрыт, и обе половины цыплёнка одинаковые.', 'The sheet is open, and both halves of the chick are the same.') },
    { do: [mountain({ line: L.now([0, FB], [1, FB]), moving: P.now(0.5, 0.03), layers: 'stack' })], say: bi('Отогните назад горой полоску между лапками.', 'Mountain-fold the strip between the feet backwards.'), check: bi('Под тельцем стоят две отдельные лапки.', 'Two separate feet stand under the body.') },
    { do: [valley({ line: L.now([0, 0.74], [1, 0.74]), moving: P.now(0.5, 0.77), layers: 'stack' })], say: bi('Отогните вниз треугольник, вырезанный галочкой посередине головы, по линии через концы разреза.', 'Fold down the triangle cut as a chevron in the middle of the head, along the line through the ends of the cut.'), check: bi('Посередине головы смотрит вниз оранжевый клюв. Цыплёнок готов.', 'An orange beak points down in the middle of the head. The chick is finished.') },
  ],
  expect: { flat: { silhouette: [[0.8, 0.1], [1, 0.34], [1, 0.48], [0.8607, 0.5795], [0.86, 0.5795], [0.86, 0.82], [0.68, 1], [0.32, 1], [0.14, 0.82], [0.14, 0.5795], [0.1393, 0.5795], [0, 0.48], [0, 0.34], [0.2, 0.1], [0.3005, 0.1], [0.3005, 0.05], [0.3795, 0.05], [0.3795, 0.1], [0.6205, 0.1], [0.6205, 0.05], [0.6995, 0.05], [0.6995, 0.1]], holes: [[[0.4097, 0.7404], [0.5, 0.8006], [0.5903, 0.7404], [0.5897, 0.7396], [0.5891, 0.74], [0.4109, 0.74], [0.4103, 0.7396]]] } },
};
