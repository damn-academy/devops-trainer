// Fly (fly): pass 3 of the insects category. A housefly seen from above. The
// square is folded in half along the body, both layers are cut and folded
// together (the near layer forward, the far layer back), and the sheet is
// opened again: the black body stays in the middle, and two wing strips turned
// over show the white side and point back in a V.
import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { cut, mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2 } from '../animals/_kit';

/** The wing strip runs from the outer edge to x = X between y = Y0 and y = Y1. */
const X = 0.45;
const Y1 = 0.78;
const Y0 = Y1 - X * Math.tan(Math.PI / 6);
const ln = (a: [number, number], deg: number) => L.now(a, [a[0] + Math.cos((deg * Math.PI) / 180), a[1] + Math.sin((deg * Math.PI) / 180)]);
/** The near layer folded forward and the far layer back along a vertical line: after the sheet is opened both end up behind. */
const hideNear = (x: number, m: [number, number]): Op => valley({ line: L.now([x, 0], [x, 1]), moving: P.now(m[0], m[1]), layers: { top: 1 } });
const hideFar = (x: number, m: [number, number]): Op => mountain({ line: L.now([x, 0], [x, 1]), moving: P.now(m[0], m[1]), layers: { bottom: 1 } });

export const fly: ModelDef = {
  id: 'origami.model.fly',
  title: bi('Муха', 'Fly'),
  blurb: bi('Чёрная муха сверху: широкая голова, брюшко и два белых крыла, разведённых назад буквой V.', 'A black fly seen from above: a wide head, an abdomen and two white wings spread back in a V.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'insects', tags: ['insect', 'summer'], occasions: [], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.kirigami'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.white', back: 'paper.black', kinds: ['kami'], cuts: true },
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Прежнюю муху из сложенного воздушного змея на слепой проверке принимали за пингвина или рубашку с галстуком, потому что белые крылья лежали вдоль чёрного тела и не расходились. Новая муха складывается из квадрата, сложенного пополам по линии тела. Разрезы от внешнего края отделяют полоску крыла, нижний и верхний куски подгибаются так, что после раскрытия листа они уходят назад, а полоска крыла поворачивается вниз и наружу и показывает белую изнанку. Когда лист раскрыт, остаётся чёрное тело с широкой головой и два белых крыла, разведённых назад буквой V.',
    'Designed for the course in the third pass over the category. In the blind check the earlier fly from a folded kite was taken for a penguin or a shirt with a tie, because its white wings lay along the black body and did not spread. The new fly is folded from a square doubled along the line of the body. Cuts from the outer edge free a wing strip, the lower and upper pieces are folded so that they go behind when the sheet is opened, and the wing strip is turned down and out to show its white back. When the sheet is open, a black body with a wide head remains, with two white wings spread back in a V.',
  ),
  steps: [
    { do: [valley({ line: O1(P.paper(0.5, 0), P.paper(0.5, 1)), moving: P.corner('br'), layers: 'all' })], say: bi('Положите квадрат чёрной стороной вверх и сложите его пополам справа налево. Сгиб справа станет средней линией тела мухи.', 'Lay the square black side up and fold it in half from right to left. The fold on the right becomes the middle line of the fly’s body.'), check: bi('Получился вертикальный прямоугольник со сгибом по правому краю.', 'The result is an upright rectangle with the fold along its right edge.') },
    { do: [cut({ from: P.now(-0.05, Y0), to: P.now(X, Y0) }), cut({ from: P.now(-0.05, Y1), to: P.now(X, Y1) })], say: bi('Сделайте через оба слоя два разреза от левого края почти до сгиба: один немного выше середины высоты, другой ближе к верхнему краю. Полоска между ними станет крылом.', 'Make two cuts through both layers from the left edge almost to the fold: one a little above half the height, the other closer to the top edge. The strip between them becomes the wing.'), check: bi('Слева отделились нижний кусок, полоска крыла и верхний кусок.', 'On the left a lower piece, the wing strip and an upper piece have come free.') },
    { do: [hideNear(0.25, [0.1, 0.2])], say: bi('Сложите вперёд передний слой нижнего куска по вертикальной линии на половине его ширины.', 'Fold the front layer of the lower piece forward along a vertical line at half its width.'), check: bi('Передний слой нижнего куска сложен вдвое.', 'The front layer of the lower piece is folded in half.') },
    { do: [hideFar(0.25, [0.1, 0.2])], say: bi('Отогните назад задний слой нижнего куска по той же линии.', 'Fold the back layer of the lower piece backwards along the same line.'), check: bi('Нижняя часть модели стала уже.', 'The lower part of the model is now narrower.') },
    { do: [mountain({ line: ln([X, Y1], 210), moving: P.now(0.05, Y1 - 0.02), layers: { top: 1 } })], say: bi('Сложите передний слой полоски крыла назад, между слоями, по наклонной линии от конца верхнего разреза к левому краю у нижнего разреза.', 'Fold the front layer of the wing strip back, between the layers, along a slanted line from the end of the upper cut to the left edge by the lower cut.'), check: bi('Передний слой крыла повернулся вниз и показал белую сторону.', 'The front layer of the wing has turned down and shows its white side.') },
    { do: [valley({ line: ln([X, Y1], 210), moving: P.now(0.05, Y1 - 0.02), layers: { bottom: 1 } })], say: bi('Отогните задний слой полоски крыла вперёд по той же линии, тоже между слоями.', 'Fold the back layer of the wing strip forward along the same line, also between the layers.'), check: bi('Обе половинки крыла лежат между слоями белой стороной наружу.', 'Both halves of the wing lie between the layers with the white side out.') },
    { do: [hideNear(0.25, [0.1, 0.9])], say: bi('Сложите вперёд передний слой верхнего куска по вертикальной линии на половине ширины.', 'Fold the front layer of the upper piece forward along a vertical line at half the width.'), check: bi('Передний слой верхнего куска сложен вдвое.', 'The front layer of the upper piece is folded in half.') },
    { do: [hideFar(0.25, [0.1, 0.9])], say: bi('Отогните назад задний слой верхнего куска по той же линии.', 'Fold the back layer of the upper piece backwards along the same line.'), check: bi('Верхняя часть модели стала уже: это голова.', 'The upper part of the model is now narrower: this is the head.') },
    { do: [valley({ line: L.now([0.5, 0], [0.5, 1]), moving: P.now(0.45, 0.3), layers: { top: 1 } })], say: bi('Раскройте модель: отведите передний слой вправо по средней линии.', 'Open the model: swing the front layer to the right along the middle line.'), check: bi('Лист раскрыт: чёрное тело с головой и брюшком, а по бокам два белых крыла.', 'The sheet is open: a black body with a head and an abdomen, and two white wings at the sides.') },
    { do: [
      mountain({ line: L.now([0.25, 0.15], [0.4, 0]), moving: P.now(0.26, 0.01), layers: 'all' }),
      mountain({ line: L.now([0.75, 0.15], [0.6, 0]), moving: P.now(0.74, 0.01), layers: 'all' }),
      mountain({ line: L.now([0.25, 0.92], [0.33, 1]), moving: P.now(0.26, 0.99), layers: 'all' }),
      mountain({ line: L.now([0.75, 0.92], [0.67, 1]), moving: P.now(0.74, 0.99), layers: 'all' }),
    ], say: bi('Отогните назад горой нижние углы брюшка и верхние углы головы.', 'Mountain-fold the lower corners of the abdomen and the upper corners of the head backwards.'), check: bi('Брюшко и голова скруглились. Муха готова.', 'The abdomen and the head are now rounded. The fly is finished.') },
  ],
  expect: { flat: { silhouette: [[0.6, 0], [0.75, 0.15], [0.75, 0.4346], [0.7754, 0.3905], [0.9996, 0.5199], [0.9991, 0.5207], [0.5509, 0.7795], [0.55, 0.7795], [0.55, 0.7805], [0.75, 0.7805], [0.75, 0.92], [0.67, 1], [0.33, 1], [0.25, 0.92], [0.25, 0.7805], [0.45, 0.7805], [0.45, 0.7795], [0.4491, 0.7795], [0.0009, 0.5207], [0.0004, 0.5199], [0.2246, 0.3905], [0.25, 0.4346], [0.25, 0.15], [0.4, 0]], holes: [[[0.7009, 0.5197], [0.55, 0.5197], [0.55, 0.5207], [0.7003, 0.5207]], [[0.45, 0.5197], [0.2991, 0.5197], [0.2997, 0.5207], [0.45, 0.5207]]] } },
};
