import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, unfold, valley } from '../../../../engine/fold/ops';
import { O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { MASU_STEPS } from './masu';

// A deep masu: the same blintz, but each side is folded to the quarter crease
// on the far side of the middle line instead of to the middle line. With the
// blintz side s = 1/√2 the walls are 3s/8 high and the bottom is s/4 wide, so
// the box is one and a half times as high as it is wide. The blintz flaps
// still reach the centre of the bottom: s/2 = 3s/8 (the wall) + s/8 (half the
// bottom).

export const masuDeep: ModelDef = {
  id: 'origami.model.masu-deep',
  title: bi('Высокая масу', 'Deep masu box'),
  blurb: bi(
    'Масу, которая в полтора раза выше своей ширины: в неё удобно ставить карандаши, кисти или свёрнутые записки.',
    'A masu one and a half times as tall as it is wide: it holds pencils, brushes or rolled-up notes.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Высокую масу придумали для этого курса: она повторяет последовательность традиционной масу и меняет только положение складок, по которым поднимаются стенки.',
      'The deep masu was designed for this course: it follows the sequence of the traditional masu and changes only where the creases that raise the walls lie.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Модель курса, вариант традиционной масу. Последовательность масу не менялась до последних складок: стороны блинчика складываются не к средней линии, а к четвертной складке за ней, поэтому стенка растёт с четверти до трёх восьмых стороны блинчика, а дно сужается до четверти. Расчёт проверен тем, что клапаны блинчика по-прежнему доходят до центра дна. В базе Гилада Аарони есть десятки вариаций масу, и высокие среди них встречаются как общий приём; отдельной авторской модели с такой разметкой мы не нашли.',
    'A course model, a variation of the traditional masu. The masu sequence is unchanged until the last folds: the sides of the blintz are folded not to the middle line but to the quarter crease beyond it, so the wall grows from a quarter to three eighths of the blintz side and the bottom narrows to a quarter. The proportions check out because the blintz flaps still reach the centre of the bottom. Gilad Aharoni’s database lists dozens of masu variations, tall ones among them as a common technique; we found no authored model with this layout.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'tall', 'desk'], occasions: ['table', 'gift-wrap'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.precrease', 'origami.blintz-base', 'origami.masu', 'origami.box-size-formula'] },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.navy', back: 'paper.white', kinds: ['kami', 'tant', 'kraft'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    ...MASU_STEPS.slice(0, 3),
    {
      do: [
        foldUnfold({ line: O3(L.crease('e-tl'), O3(L.crease('e-tl'), L.crease('e-br'))), moving: P.mid('top'), layers: 'all', name: 'q-tl' }),
        foldUnfold({ line: O3(L.crease('e-br'), O3(L.crease('e-tl'), L.crease('e-br'))), moving: P.mid('bottom'), layers: 'all', name: 'q-br' }),
        foldUnfold({ line: O3(L.crease('e-bl'), O3(L.crease('e-bl'), L.crease('e-tr'))), moving: P.mid('left'), layers: 'all', name: 'q-bl' }),
        foldUnfold({ line: O3(L.crease('e-tr'), O3(L.crease('e-bl'), L.crease('e-tr'))), moving: P.mid('right'), layers: 'all', name: 'q-tr' }),
      ],
      say: bi(
        'Сложите каждую сторону блинчика к его средней линии, прогладьте и разверните. Это вспомогательные четвертные складки: по ним вы сейчас найдёте высоту стенок.',
        'Fold each side of the blintz to its middle line, crease and unfold. These are helper quarter creases: you will use them to find the height of the walls.',
      ),
      check: bi('Квадрат расчерчен складками на сетку четыре на четыре полосы.', 'Creases divide the square into four strips each way.'),
    },
    {
      do: [
        foldUnfold({ line: O3(L.crease('e-tl'), L.crease('q-br')), moving: P.mid('top'), layers: 'all', name: 'w-tl' }),
        foldUnfold({ line: O3(L.crease('e-br'), L.crease('q-tl')), moving: P.mid('bottom'), layers: 'all', name: 'w-br' }),
      ],
      say: bi(
        'Поверните квадрат так, чтобы одна из его сторон была вверху. Сложите верхнюю сторону не к средней линии, а дальше, к четвертной складке по ту сторону от неё, прогладьте и разверните. Повторите с нижней стороной.',
        'Turn the square so that one of its sides is at the top. Fold the top side not to the middle line but further, to the quarter crease beyond it, crease and unfold. Repeat with the bottom side.',
      ),
      check: bi('Две новые складки лежат на одной восьмой стороны квадрата по обе стороны от средней линии.', 'The two new creases lie one eighth of the square’s side on either side of the middle line.'),
      mistakes: [
        {
          do: [valley({ line: O3(L.crease('e-tl'), L.crease('q-tl')), moving: P.mid('top'), layers: 'all' })],
          why: bi(
            'Сторону сложили к ближней четвертной складке. Так получится низкая коробка с узкой стенкой: найдите складку по другую сторону средней линии.',
            'The side was folded to the nearer quarter crease. That gives a low box with a narrow wall: find the crease on the other side of the middle line.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O3(L.crease('e-bl'), L.crease('q-tr')), moving: P.mid('left'), layers: 'all', name: 'w-bl' }),
        foldUnfold({ line: O3(L.crease('e-tr'), L.crease('q-bl')), moving: P.mid('right'), layers: 'all', name: 'w-tr' }),
      ],
      say: bi(
        'Сделайте такие же складки на двух других сторонах: каждую сторону сложите к дальней четвертной складке, прогладьте и разверните.',
        'Make the same creases on the two other sides: fold each side to the far quarter crease, crease and unfold.',
      ),
      check: bi('В середине квадрата складки очерчивают маленький квадрат со стороной в четверть блинчика.', 'In the middle of the square the creases outline a small square a quarter of the blintz side.'),
    },
    {
      // Undo the corner folds of the third step (tl and br).
      do: [unfold({ step: 2 })],
      say: bi(
        'Отогните обратно два противоположных угла, загнутых последними, чтобы они снова торчали наружу. Дальше коробка собирается в объёме: поднимите две длинные стенки по складкам предыдущего шага, затем поднимите торцы и заведите острые концы через край внутрь, на дно.',
        'Unfold the two opposite corners you folded last, so that they stick out again. From here the box is assembled in 3D: raise the two long walls along the creases of the step before, then raise the ends and bring the pointed ends over the rim and down onto the bottom.',
      ),
      check: bi('Лист снова похож на квадрат с двумя острыми концами.', 'The sheet looks like a square with two pointed ends again.'),
    },
  ],
  final: {
    shaping: [
      // The walls overlap if they are folded flat, so they are raised in 3D:
      // the two long sides first, then the ends with the blintz flaps folded in.
      { kind: 'bend', line: 'w-bl', angle: 90 },
      { kind: 'bend', line: 'w-tr', angle: 90 },
      { kind: 'bend', line: 'w-tl', angle: 90 },
      { kind: 'bend', line: 'w-br', angle: 90 },
      { kind: 'open', region: 'walls', angle: 90 },
    ],
    view: { yaw: 35, pitch: 30 },
  },
  expect: {
    // Hand check: the last flat state is the sheet with two opposite corners
    // (bl, tr) at the centre: a hexagon cut by x + y = 1/2 and x + y = 3/2.
    // Folded flat, the two side strips (3s/8 each, wider than half the s/4
    // bottom) would have to pass through each other, so they rise in 3D only.
    flat: { silhouette: [[0, 0.5], [0, 1], [0.5, 1], [1, 0.5], [1, 0], [0.5, 0]], tol: 0.01 },
  },
};
