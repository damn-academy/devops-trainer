// Bee (bee): pass 3 of the insects category. A bee seen from the side, folded
// from a square doubled with the yellow outside (moves in ../animals/_profile.ts).
import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { H, allFold, bellySlits, halfFold, reverse, slit, swing, tuckFar, tuckNear } from '../animals/_profile';
import { courseOrigin, designNote2, square } from '../animals/_kit';

const B = 0.25;
const STRIPES = [0.56, 0.66, 0.76];
const SW = 0.05;
const LEGS = [[0.26, 0.3], [0.38, 0.42]];
const SLITS = [...LEGS.flat(), ...STRIPES.flatMap((x) => [x - SW / 2, x + SW / 2])].sort((a, b) => a - b);
const TUCKED = [0.13, 0.34, 0.485, 0.61, 0.71, 0.9];
const WD = 0.09;
const WX = 0.47;
const up = (layer: 'near' | 'far') => (x: number): Op =>
  layer === 'near'
    ? valley({ line: L.now([0, B], [1, B]), moving: P.now(x, B / 4), layers: { top: 1 } })
    : mountain({ line: L.now([0, B], [1, B]), moving: P.now(x, B / 4), layers: { bottom: 1 } });

export const bee: ModelDef = {
  id: 'origami.model.bee',
  title: bi('Пчела', 'Bee'),
  blurb: bi('Жёлтая пчела в профиль: три чёрные полосы на брюшке, крыло поднято над спиной, сзади торчит жало.', 'A yellow bee in profile: three black stripes on its abdomen, a wing raised over its back and a sting at the rear.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'insects', tags: ['insect', 'summer', 'garden'], occasions: [], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.kirigami'] },
  paper: { ...square('paper.yellow', ['kami'], [15, 25], 'paper.black'), cuts: true },
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Прежняя пчела складывалась из треугольника, и на слепой проверке её приняли за абстрактный стул или утку, потому что полос не было видно. Новая пчела складывается в профиль тем же приёмом, что и тигр курса: квадрат сложен пополам жёлтой стороной наружу, нижняя половина надрезана на полоски, и каждая узкая полоска, отогнутая вверх, показывает чёрную изнанку как полосу на брюшке. Две тонкие полоски остаются ногами, и их концы отогнуты так, что ноги тоже стали чёрными. Крыло вырезано вдоль спины и отогнуто вверх и назад, а жало получается из двух внутренних обратных складок на конце брюшка.',
    'Designed for the course in the third pass over the category. The earlier bee was folded from a triangle, and in the blind check it was taken for an abstract chair or a duck, because its stripes could not be seen. The new bee is folded in profile with the same technique as the course’s tiger: the square is folded in half with the yellow outside, the lower half is cut into strips, and every narrow strip folded up shows its black back as a stripe on the abdomen. Two thin strips stay as the legs, and their ends are folded up so that the legs turn black as well. The wing is cut along the back and folded up and back, and the sting comes from two inside reverse folds at the end of the abdomen.',
  ),
  steps: [
    { do: [halfFold()], say: bi('Положите квадрат чёрной стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной пчелы, голова будет слева.', 'Lay the square black side up and fold it in half from top to bottom. The fold at the top becomes the bee’s back, and the head will be on the left.'), check: bi('Получился прямоугольник, жёлтый с обеих сторон, со сгибом по верхнему краю.', 'The result is a rectangle, yellow on both sides, with the fold along its top edge.') },
    { do: bellySlits(SLITS, B), say: bi('Надрежьте нижнюю половину через оба слоя снизу вверх до середины высоты: две пары близких разрезов в левой половине отделят тонкие ноги, а три пары разрезов в правой половине отделят узкие полоски для полос.', 'Slit the lower half through both layers from the bottom edge up to half the height: two pairs of close cuts in the left half free the thin legs, and three pairs of cuts in the right half free the narrow strips for the stripes.'), check: bi('Внизу висят полоски: две тонкие слева станут ногами, три узкие справа станут полосами.', 'Strips hang at the bottom: the two thin ones on the left become the legs, and the three narrow ones on the right become the stripes.') },
    { do: tuckNear(TUCKED, B), say: bi('Загните вверх внутрь передний слой каждой полоски, которая не станет ни ногой, ни полосой. Линия сгиба проходит по верхним концам разрезов.', 'Fold the front layer of every strip that becomes neither a leg nor a stripe up inside. The crease runs along the top ends of the slits.'), check: bi('Передние слои этих полосок спрятаны между слоями тела.', 'The front layers of these strips are hidden between the layers of the body.') },
    { do: tuckFar(TUCKED, B), say: bi('Так же загните внутрь задний слой тех же полосок.', 'Fold the back layer of the same strips inside in the same way.'), check: bi('Живот пчелы стал ровной линией, и под ним висят только две ноги и три узкие полоски.', 'The bee’s belly is now a straight line, with only two legs and three narrow strips hanging below it.') },
    { do: STRIPES.map(up('near')), say: bi('Отогните передний слой каждой узкой полоски вверх, на бок пчелы, по линии живота. Полоска перевернётся и покажет чёрную изнанку.', 'Fold the front layer of each narrow strip up onto the bee’s side along the belly line. The strip turns over and shows its black back.'), check: bi('На жёлтом брюшке три чёрные полосы от живота до спины.', 'Three black stripes run across the yellow abdomen from the belly to the back.') },
    { do: STRIPES.map(up('far')), say: bi('Так же отогните вверх задний слой узких полосок, на другой бок пчелы.', 'In the same way, fold the back layer of the narrow strips up onto the other side of the bee.'), check: bi('Полосы есть на обоих боках.', 'Both sides are striped.') },
    { do: [allFold([0.2, 0], [0.2, 1], [0.05, 0.33])], say: bi('Отогните нижнюю половину переднего слоя каждой ноги вверх, чтобы конец ноги перевернулся и стал чёрным.', 'Fold the lower half of the front layer of each leg up, so that the end of the leg turns over and becomes black.'), check: bi('Ноги стали вдвое короче и чёрными спереди.', 'The legs are now half as long and black at the front.') },
    { do: [slit([-0.05, H - WD], [WX, H - WD])], say: bi('Так же отогните назад нижнюю половину заднего слоя каждой ноги.', 'In the same way, fold the lower half of the back layer of each leg backwards.'), check: bi('Ноги чёрные с обеих сторон.', 'The legs are black on both sides.') },
    { do: [swing([WX, H - WD], [WX - 0.383 * WD / 0.924, H], [0.25, H - WD / 2])], say: bi('Отогните назад горой передний конец модели через все слои, на пятую часть длины: голова станет короче.', 'Mountain-fold the front end of the model back through all the layers, one fifth of the length: the head becomes shorter.'), check: bi('Голова стоит сразу перед ногами.', 'The head now sits just in front of the legs.') },
    { do: LEGS.map(([a, b]) => valley({ line: L.now([0, 0.12], [1, 0.12]), moving: P.now((a + b) / 2, 0.03), layers: { top: 1 } })), say: bi('Надрежьте все слои вдоль спины от переднего края почти до середины длины, отступив от сгиба на пятую часть высоты: эта полоска станет крылом.', 'Slit all the layers along the back from the front edge almost to the middle of the length, one fifth of the height below the fold: this strip becomes the wing.'), check: bi('Вдоль спины отделилась полоска, соединённая с телом только у середины.', 'A strip has come free along the back, joined to the body only near the middle.') },
    { do: LEGS.map(([a, b]) => mountain({ line: L.now([0, 0.12], [1, 0.12]), moving: P.now((a + b) / 2, 0.03), layers: { bottom: 1 } })), say: bi('Отогните полоску вверх и назад по наклонной линии от конца разреза: крыло поднимется над спиной.', 'Fold the strip up and back along a slanted line from the end of the slit: the wing rises over the back.'), check: bi('Над спиной стоит крыло, наклонённое назад.', 'A wing stands over the back, leaning backwards.') },
    { do: [reverse([0.86, B], [1, 0.36], [0.99, B + 0.01])], say: bi('Вогните нижний угол брюшка внутрь внутренней обратной складкой по наклонной линии.', 'Push the lower corner of the abdomen inside with an inside reverse fold along a slanted line.'), check: bi('Низ брюшка сужается к концу.', 'The underside of the abdomen narrows towards the end.') },
    { do: [reverse([0.86, H], [1, 0.36], [0.99, H - 0.01])], say: bi('Так же вогните внутрь верхний угол брюшка, чтобы обе складки сошлись в одной точке.', 'In the same way, push the upper corner of the abdomen inside, so that both folds meet at one point.'), check: bi('Брюшко заканчивается острым жалом. Пчела готова.', 'The abdomen ends in a sharp sting. The bee is finished.') },
  ],
  expect: { flat: { silhouette: [[0.86, 0.5], [0.5592, 0.5], [0.6605, 0.6014], [0.5972, 0.6646], [0.4327, 0.5], [0.4205, 0.5], [0.4205, 0.4105], [0.47, 0.4105], [0.47, 0.4095], [0.2, 0.4095], [0.2, 0.25], [0.2605, 0.25], [0.2605, 0.12], [0.2995, 0.12], [0.2995, 0.25], [0.3805, 0.25], [0.3805, 0.12], [0.4195, 0.12], [0.4195, 0.25], [0.86, 0.25], [1, 0.36]] } },
};
