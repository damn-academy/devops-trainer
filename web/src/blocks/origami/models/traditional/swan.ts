// The simple swan from the kite base: the kite narrowed once more, folded in
// half, the neck raised and the head lowered with inside reverse folds.
// Known from Isao Honda's book of 1944 (Public Paperfolding History Project);
// Gilad's database lists it as traditional.
//
// Frame after the 45° turn: the narrow end is the bottom corner (paper
// (0, 0)) at (0.5, −0.2071). The kite creases end at the paper points
// (0.4142, 1) and (1, 0.4142); the second pair, at 11.25° to the middle line,
// at (0.6682, 1) and (1, 0.6682). The left half goes behind along the middle
// line. The neck reverses along the line from (0.5, 0.35) on the spine at
// −45° to the edge at (0.5924, 0.2576), so it points out at a right angle;
// the head reverses along the line from (0.95, 0.35) at −35° to
// (0.9737, 0.3334) and points forward and down. Step 6 is the raised neck
// and step 7 the head: lesson origami.reverse-folds relies on both numbers.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, rotate, tag, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, T22, traditional } from './_kit';

const K = 1 / Math.tan((56.25 * Math.PI) / 180);
const NECK = L.now([0.5, 0.35], [0.59243, 0.25757]);
const HEAD = L.now([0.95, 0.35], [0.9737, 0.33341]);

export const swan: ModelDef = {
  id: 'origami.model.swan',
  title: bi('Лебедь', 'Swan'),
  blurb: bi('Лебедь из базы «воздушный змей»: длинная шея, опущенная голова и широкое тело, которое стоит на столе.', 'A swan from the kite base: a long neck, a lowered head and a broad body that stands on the table.'),
  origin: traditional(
    'Модель известна с 1944 года, когда её напечатал Исао Хонда. Приписывание её Флоренс Темко в 1968 году Дэвид Митчелл считает ошибкой. В базе Гилада Ахарони она отмечена как традиционная.',
    'The model is known from 1944, when Isao Honda printed it. David Mitchell considers its attribution to Florence Temko in 1968 a mistake. Gilad Aharoni’s database marks it as traditional.',
    ['pphp-swan'],
  ),
  catalog: { category: 'traditional', tags: ['swan', 'bird', 'animal'], occasions: ['children', 'wedding'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.white', back: 'paper.skyblue', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
      ['Сложите лист пополам от правого угла к левому и разверните.', 'Fold the sheet in half, right corner to left corner, and unfold.'],
      ['Посередине осталась вертикальная линия сгиба от нижнего угла к верхнему.', 'A vertical crease now runs down the middle from the bottom corner to the top.'],
    ),
    st(
      [valley({ line: L.through(P.corner('bl'), P.paper(T22, 1)), moving: P.corner('tl') }), valley({ line: L.through(P.corner('bl'), P.paper(1, T22)), moving: P.corner('br') })],
      ['Сложите оба нижних края к средней линии, и получится базовая форма «воздушный змей».', 'Fold both lower edges to the middle line: this is the kite base.'],
      ['Края встретились на средней линии, а внизу получился длинный острый угол.', 'The edges meet on the middle line, and there is a long sharp point at the bottom.'],
      [[[valley({ line: L.through(P.corner('bl'), P.paper(0.25, 1)), moving: P.corner('tl') }), valley({ line: L.through(P.corner('bl'), P.paper(1, T22)), moving: P.corner('br') })], 'Левый край перешёл за среднюю линию, и змей вышел кривым. Каждый край должен лечь точно на линию.', 'The left edge went past the middle line, and the kite came out lopsided. Each edge must lie exactly on the line.']],
    ),
    st(
      [valley({ line: L.through(P.corner('bl'), P.paper(K, 1)), moving: P.paper(0.25, 0.5) }), valley({ line: L.through(P.corner('bl'), P.paper(1, K)), moving: P.paper(0.5, 0.25) })],
      ['Ещё раз сложите оба длинных края к средней линии, чтобы острый угол стал совсем узким: из него получатся шея и голова.', 'Fold both long edges to the middle line once more so that the sharp point becomes very narrow: it will make the neck and the head.'],
      ['Нижняя часть стала узкой полосой, а широкий верх остался треугольником: это будущее тело и хвост.', 'The lower part is now a narrow strip, and the broad top remains a triangle: this is the future body and tail.'],
    ),
    st(
      mountain({ line: L.diag('a'), moving: P.paper(0.25, 0.5), layers: 'all' }),
      ['Сложите модель пополам вдоль горой, чтобы левая половина ушла назад.', 'Mountain fold the model in half lengthwise: the left half goes behind.'],
      ['Видна одна половина, а все складки спрятаны внутри.', 'One half shows, and all the folds are hidden inside.'],
    ),
    st(
      [tag('neck', { flapAt: P.now(0.55, 0.1) }), insideReverse({ flap: 'neck', line: NECK, moving: P.now(0.55, 0.1) })],
      ['Поднимите узкую часть внутренней обратной складкой, чтобы она встала под прямым углом к телу: это шея.', 'Raise the narrow part with an inside reverse fold so that it stands at a right angle to the body: this is the neck.'],
      ['Шея стоит между половинами тела и видна с обеих сторон.', 'The neck stands between the halves of the body and shows from both sides.'],
    ),
    st(
      [insideReverse({ line: HEAD, moving: P.corner('bl') })],
      ['Опустите кончик шеи внутренней обратной складкой, чтобы голова смотрела вперёд и вниз.', 'Bring the tip of the neck down with an inside reverse fold so that the head points forward and down.'],
      ['Голова опущена и тоже стоит между половинами шеи.', 'The head is lowered and also stands between the halves of the neck.'],
    ),
    st(rotate({ deg: 90 }), ['Поверните модель так, чтобы тело лебедя лежало на воде, а шея стояла вверх.', 'Turn the model round: the swan’s body lies on the water with the neck raised.']),
  ],
  final: { view: { yaw: 30, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.5924, 0.2576], [0.5, 0.35], [0.5, 1.2071], [0.7346, 0.9725], [0.6108, 0.35], [0.95, 0.35], [0.9737, 0.3334], [0.9866, 0.2494], [0.9572, 0.3301]], tol: 0.01 },
  },
};
