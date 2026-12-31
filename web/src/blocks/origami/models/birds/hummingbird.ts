// Hummingbird (hummingbird): pass 3 of the birds category. A hummingbird seen
// from the side, folded from a square doubled with the green outside (moves in
// ../animals/_profile.ts).
import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { H, allFold, halfFold, reverse, slit, swing } from '../animals/_profile';
import { courseOrigin, designNote2, square } from '../animals/_kit';

/** The beak strip along the back and the wing strip under it, both cut from the front edge to x = X0. */
const X0 = 0.42;
const BW = 0.03;
const WL = 0.24;
/** The rear of the body and the tail strips cut from the rear edge to x = X1. */
const X1 = 0.74;
const T1 = 0.32;
const T2 = 0.18;
const near = (x: number, m: [number, number]): Op => mountain({ line: L.now([x, 0], [x, 1]), moving: P.now(m[0], m[1]), layers: { top: 1 } });
const far = (x: number, m: [number, number]): Op => valley({ line: L.now([x, 0], [x, 1]), moving: P.now(m[0], m[1]), layers: { bottom: 1 } });

export const hummingbird: ModelDef = {
  id: 'origami.model.hummingbird',
  title: bi('Колибри', 'Hummingbird'),
  blurb: bi('Зелёная колибри в профиль: очень длинный тонкий клюв, крыло поднято над спиной, хвост раздвоен.', 'A green hummingbird in profile: a very long thin beak, a wing raised over its back and a forked tail.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'birds', tags: ['bird', 'flower', 'summer'], occasions: [], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.kirigami'] },
  paper: { ...square('paper.green', ['kami'], [15, 25], 'paper.white'), cuts: true },
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Прежнюю колибри из базовой формы «птица» на слепой проверке называли ящерицей, затем кузнечиком и журавлём, потому что у неё не было главного признака: короткого тела с очень длинным прямым клювом. Новая колибри складывается в профиль тем же приёмом, что и тигр курса: квадрат сложен пополам зелёной стороной наружу, и разрезы через оба слоя отделяют части, которые двигаются отдельно. Самая узкая полоска вдоль спины остаётся прямым клювом, полоска под ней поднимается крылом, а сзади разрезы отделяют хвост и надрезают его посередине, чтобы он стал раздвоенным.',
    'Designed for the course in the third pass over the category. The earlier hummingbird from the bird base was called a lizard in the blind check, and later a grasshopper and a crane, because it lacked the main feature: a short body with a very long straight beak. The new hummingbird is folded in profile with the same technique as the course’s tiger: the square is folded in half with the green outside, and slits through both layers free the parts that move on their own. The narrowest strip along the back stays as the straight beak, the strip below it is raised as the wing, and at the rear the slits free the tail and cut it in the middle so that it becomes forked.',
  ),
  steps: [
    { do: [halfFold()], say: bi('Положите квадрат белой стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной колибри, клюв будет смотреть влево.', 'Lay the square white side up and fold it in half from top to bottom. The fold at the top becomes the hummingbird’s back, and the beak will point left.'), check: bi('Получился прямоугольник, зелёный с обеих сторон, со сгибом по верхнему краю.', 'The result is a rectangle, green on both sides, with the fold along its top edge.') },
    { do: [slit([-0.05, H - BW], [X0, H - BW]), slit([-0.05, WL], [X0, WL])], say: bi('Сделайте два разреза через оба слоя от левого края почти до середины длины: первый совсем близко к сгибу, второй немного ниже середины высоты.', 'Make two cuts through both layers from the left edge almost to the middle of the length: the first very close to the fold, the second a little below half the height.'), check: bi('Слева отделились узкая полоска у сгиба, широкая полоска под ней и нижний прямоугольник.', 'On the left a narrow strip by the fold, a wide strip below it and a lower rectangle have come free.') },
    { do: [near(X0 / 2, [0.1, 0.15]), mountain({ line: L.now([X0, 0], [X0, 1]), moving: P.now(X0 - 0.05, 0.15), layers: { top: 2 } })], say: bi('Сложите передний слой нижнего прямоугольника вдвое внутрь горой, а затем загните его внутрь ещё раз по вертикальной линии через концы разрезов.', 'Fold the front layer of the lower rectangle in half inside with a mountain fold, then fold it inside once more along the vertical line through the ends of the cuts.'), check: bi('Передний слой нижнего прямоугольника спрятан между слоями тела.', 'The front layer of the lower rectangle is hidden between the layers of the body.') },
    { do: [far(X0 / 2, [0.1, 0.15]), valley({ line: L.now([X0, 0], [X0, 1]), moving: P.now(X0 - 0.05, 0.15), layers: { bottom: 2 } })], say: bi('Так же дважды загните внутрь задний слой нижнего прямоугольника.', 'In the same way, fold the back layer of the lower rectangle inside twice.'), check: bi('Слева от тела остались только две полоски.', 'Only the two strips remain to the left of the body.') },
    { do: [swing([X0, WL], [X0 - 0.574 * 0.2, WL + 0.819 * 0.2], [0.1, (WL + H - BW) / 2])], say: bi('Отогните широкую полоску вверх и чуть назад по наклонной линии от конца нижнего разреза: она встанет над спиной крылом.', 'Fold the wide strip up and slightly back along a slanted line from the end of the lower cut: it stands over the back as the wing.'), check: bi('Над спиной почти вертикально стоит крыло, а узкая полоска осталась прямым длинным клювом.', 'The wing stands almost upright over the back, and the narrow strip has stayed as a long straight beak.') },
    { do: [slit([1.05, T1], [X1, T1]), slit([1.05, T2], [X1, T2])], say: bi('Сделайте два разреза через оба слоя от правого края на четверть длины: один немного ниже середины высоты, другой ближе к нижнему краю.', 'Make two cuts through both layers from the right edge, one quarter of the length long: one a little below half the height, the other closer to the bottom edge.'), check: bi('Справа отделились верхний кусок, узкая средняя полоска и нижний кусок.', 'On the right an upper piece, a narrow middle strip and a lower piece have come free.') },
    { do: [reverse([X1, H], [X1, T1], [0.9, 0.45])], say: bi('Вогните верхний правый кусок внутрь внутренней обратной складкой по вертикальной линии через концы разрезов.', 'Push the upper right piece inside with an inside reverse fold along the vertical line through the ends of the cuts.'), check: bi('Верхний кусок спрятан внутри, спина над хвостом закончилась прямым краем.', 'The upper piece is hidden inside, and the back ends in a straight edge above the tail.') },
    { do: [near(X1, [0.9, 0.08])], say: bi('Загните передний слой нижнего правого куска внутрь горой по той же вертикальной линии.', 'Mountain-fold the front layer of the lower right piece inside along the same vertical line.'), check: bi('Передний слой нижнего куска спрятан.', 'The front layer of the lower piece is hidden.') },
    { do: [far(X1, [0.9, 0.08])], say: bi('Так же загните внутрь задний слой нижнего правого куска.', 'Fold the back layer of the lower right piece inside in the same way.'), check: bi('Сзади из тела торчит только узкая полоска хвоста.', 'Only the narrow tail strip sticks out of the body at the rear.') },
    { do: [allFold([X0, 0.2], [X0 + 0.333, 0], [X0 + 0.02, 0.02])], say: bi('Отогните назад горой нижнюю часть тела через все слои по наклонной линии от передней части живота к хвосту.', 'Mountain-fold the lower part of the body back through all the layers along a slanted line from the front of the belly to the tail.'), check: bi('Тело сужается от грудки к хвосту.', 'The body narrows from the breast to the tail.') },
    { do: [slit([1.05, (T1 + T2) / 2], [0.88, (T1 + T2) / 2])], say: bi('Надрежьте хвост посередине от конца почти до половины его длины.', 'Slit the tail in the middle from its end almost to half its length.'), check: bi('Хвост разделился на две узкие половинки.', 'The tail is split into two narrow halves.') },
    { do: [swing([0.88, (T1 + T2) / 2], [0.88 + Math.cos(Math.PI / 6), (T1 + T2) / 2 - Math.sin(Math.PI / 6)], [0.98, (T1 + T2) / 2 - 0.01]), swing([0.88, (T1 + T2) / 2], [0.88 + Math.cos(Math.PI / 6), (T1 + T2) / 2 + Math.sin(Math.PI / 6)], [0.98, (T1 + T2) / 2 + 0.01])], say: bi('Отогните нижнюю половинку хвоста вниз, а верхнюю вверх, каждую по наклонной линии от конца разреза.', 'Fold the lower half of the tail down and the upper half up, each along a slanted line from the end of the slit.'), check: bi('Хвост раздвоен вилкой. Колибри готова.', 'The tail is forked. The hummingbird is finished.') },
  ],
  expect: { flat: { silhouette: [[0.5138, 0.5], [0.5628, 0.635], [0.3476, 0.7131], [0.2702, 0.5], [0, 0.5], [0, 0.4705], [0.2595, 0.4705], [0.2592, 0.4695], [0.4196, 0.2405], [0.42, 0.2405], [0.42, 0.2], [0.74, 0.0078], [0.7469, 0.0115], [0.74, 0.0244], [0.74, 0.1805], [0.9207, 0.1805], [0.9404, 0.1463], [0.9996, 0.1805], [1, 0.1805], [1, 0.1807], [0.8809, 0.2495], [0.88, 0.2495], [0.88, 0.2505], [0.8809, 0.2505], [1, 0.3193], [1, 0.3195], [0.9996, 0.3195], [0.9404, 0.3537], [0.9207, 0.3195], [0.74, 0.3195], [0.74, 0.5]] } },
};
