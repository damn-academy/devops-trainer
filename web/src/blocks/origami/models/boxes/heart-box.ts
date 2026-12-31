import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// A heart with a pocket from one square. The top quarter folds down, the
// bottom edge folds up to the folded top edge and forms the pocket (the strip
// [0, 1] × [0.375, 0.75]); both ends of the strip fold up behind
// along lines from the bottom middle (0.5, 0.375) to the points (0.125, 0.75)
// and (0.875, 0.75) and make the point of the heart; four small folds
// towards the viewer round the two lobes, and the heart is shown from the
// coloured side. There is no turn-over, so P.now stays in the paper frame.
// The finished heart spans [0.125, 0.875] × [0.375, 0.875].

export const heartBox: ModelDef = {
  id: 'origami.model.heart-box',
  title: bi('Сердце с кармашком', 'Heart with a pocket'),
  blurb: bi(
    'Сердце из одного квадрата с кармашком на обороте, в который помещается записка, открытка или плоская шоколадка.',
    'A heart from one square with a pocket on the back that holds a note, a card or a flat bar of chocolate.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Сердце складывается из полосы, а не из базовой формы, поэтому в нём всего девять сгибов и каждая идёт к краю или к отмеченной точке. Полоса получается из квадрата так, что нижний край заходит под верхний подгиб, и между ними остаётся карман шириной во весь квадрат. Концы полосы поднимаются под углом 45° и дают острый низ сердца, а маленькие сгибы на углах округляют две верхние доли. Из квадрата 20\u00a0см выходит сердце шириной 15\u00a0см, и в его карман входит открытка 10 на 7\u00a0см. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): в ней есть два авторских сердца с карманом, Мишель Тейт и Фрэнсиса Оу.',
    'The heart is folded from a strip rather than from a base, so it has only nine folds, and each goes to an edge or to a marked point. The strip is made from the square so that the bottom edge goes under the top hem and leaves a pocket as wide as the square between them. The ends of the strip rise at 45° and make the pointed bottom of the heart, and small folds at the corners round the two upper lobes. A 20\u00a0cm square gives a heart 15\u00a0cm wide, and a 10 by 7\u00a0cm card fits its pocket. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it lists two authored hearts with a pocket, by Michelle Tait and by Francis Ow.',
  ),
  catalog: { category: 'boxes', tags: ['heart', 'gift', 'pocket'], occasions: ['gift-wrap', 'birthday', 'valentine'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'washi'], start: 'colour-up' },
  difficulty: 3,
  minutes: 12,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'v' })],
      say: bi(
        'Положите квадрат цветной стороной вверх. Сложите его пополам слева направо и разверните: вертикальная линия сгиба станет осью сердца.',
        'Lay the square coloured side up. Fold it in half from left to right and unfold: the vertical crease will be the axis of the heart.',
      ),
      check: bi('Вертикальная линия сгиба делит квадрат пополам.', 'The vertical crease divides the square in half.'),
    },
    {
      do: [valley({ line: O1(P.now(0, 0.75), P.now(1, 0.75)), moving: P.mid('top'), name: 'hem' })],
      say: bi(
        'Опустите верхний край вниз на четверть высоты листа: проще всего сначала наметить середину высоты лёгким сгибом и довести верхний край до этой отметки, а потом сгиб разгладить. Прогладьте сгиб.',
        'Fold the top edge down by a quarter of the sheet’s height: the easiest way is to mark half the height first with a light pinch, bring the top edge to that mark and then smooth the pinch out. Crease the fold.',
      ),
      check: bi('Сверху появилась белая полоса в четверть высоты листа.', 'A white strip a quarter of the sheet’s height has appeared at the top.'),
    },
    {
      do: [valley({ line: O2(P.mid('bottom'), P.now(0.5, 0.75)), moving: P.mid('bottom'), name: 'pocket' })],
      say: bi(
        'Поднимите нижний край к верхнему сгибу и прогладьте. Нижний слой ложится на белую полосу, и между ними образуется карман.',
        'Bring the bottom edge up to the top fold and crease. The bottom layer lies over the white strip, and a pocket forms between them.',
      ),
      check: bi('Получилась полоса во всю ширину квадрата, нижний край которой совпадает с верхним сгибом.', 'You have a strip as wide as the square, whose bottom edge matches the top fold.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.now(0, 0.45), P.now(1, 0.45)), moving: P.mid('bottom') })],
          why: bi(
            'Нижний край не дошёл до верхнего сгиба, и карман вышел мелким, а полоса — слишком широкой: концы не поднимутся под углом 45°. Разверните и доведите край до сгиба.',
            'The bottom edge stopped short of the top fold, so the pocket is shallow and the strip too wide: the ends will not rise at 45°. Unfold and bring the edge all the way to the fold.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: O1(P.now(0.5, 0.375), P.now(0.125, 0.75)), moving: P.now(0.02, 0.4), layers: 'all', name: 'side-l' }),
        mountain({ line: O1(P.now(0.5, 0.375), P.now(0.875, 0.75)), moving: P.now(0.98, 0.4), layers: 'all', name: 'side-r' }),
      ],
      say: bi(
        'Отогните левый конец полосы назад и вверх так, чтобы нижний край лёг сзади вдоль вертикальной линии сгиба: сгиб пройдёт от середины нижнего края под углом 45°. Так же отогните правый конец. Концы поднимутся над полосой и станут долями сердца.',
        'Fold the left end of the strip backwards and up so that its bottom edge lies behind along the vertical crease: the fold runs from the middle of the bottom edge at 45°. Fold the right end in the same way. The ends rise above the strip and become the lobes of the heart.',
      ),
      check: bi('Внизу появилась острая вершина, а обе поднятые половины одинаковы.', 'A sharp point has appeared at the bottom, and both raised halves are the same.'),
      mistakes: [
        {
          do: [mountain({ line: O1(P.now(0.4, 0.375), P.now(0.125, 0.75)), moving: P.now(0.02, 0.4), layers: 'all' })],
          why: bi(
            'Сгиб начали левее середины, и нижняя вершина сердца ушла в сторону. Разверните и начните сгиб точно на вертикальной линии сгиба.',
            'The fold was started left of the middle, and the bottom point of the heart has moved sideways. Unfold and start the fold exactly on the vertical crease.',
          ),
        },
      ],
    },
    {
      do: [
        valley({ line: O1(P.now(0.125, 0.8125), P.now(0.1875, 0.875)), moving: P.now(0.13, 0.87), layers: 'all' }),
        valley({ line: O1(P.now(0.875, 0.8125), P.now(0.8125, 0.875)), moving: P.now(0.87, 0.87), layers: 'all' }),
        valley({ line: O1(P.now(0.4375, 0.875), P.now(0.5, 0.8125)), moving: P.now(0.49, 0.87), layers: { top: 6 } }),
        valley({ line: O1(P.now(0.5625, 0.875), P.now(0.5, 0.8125)), moving: P.now(0.51, 0.87), layers: { top: 6 } }),
      ],
      say: bi(
        'Загните сверху, поверх модели, маленькие уголки на верхнем крае: два внешних верхних угла и два угла по сторонам от середины верхнего края. Каждый уголок загибайте на восьмую часть ширины сердца, чтобы доли вышли округлыми и одинаковыми.',
        'Fold small corners over the top along the top edge: the two outer top corners and the two corners on either side of the middle of the top edge. Fold each corner over by an eighth of the heart’s width, so that the lobes come out round and equal.',
      ),
      check: bi(
        'Переверните сердце: оно симметрично, у него две округлые доли сверху и острая вершина снизу, а на обороте открывается карман.',
        'Turn the heart over: it is symmetrical, with two rounded lobes at the top and a sharp point at the bottom, and a pocket opens on its back.',
      ),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 10 },
  },
  expect: {
    // Hand check: the strip [0, 1] × [0.375, 0.75]; the 45° folds from
    // (0.5, 0.375) leave a point and raise the ends to y = 0.875, between
    // x = 0.125 and 0.875; the corner folds cut 0.0625 off each lobe corner
    // and make the notch at (0.5, 0.8125).
    flat: {
      silhouette: [[0.1250, 0.7500], [0.1250, 0.8125], [0.1875, 0.8750], [0.4375, 0.8750], [0.5000, 0.8125], [0.5625, 0.8750], [0.8125, 0.8750], [0.8750, 0.8125], [0.8750, 0.7500], [0.5000, 0.3750]],
      tol: 0.01,
    },
  },
};
