import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A square sleeve for a disc from a 1 : 2 sheet ([0, 1/2] × [0, 1]). The long
// edges go to the centre line (body 1/4 wide), the bottom edge goes up to the
// middle (the pocket), the top half folds down, and the part of it that hangs
// below the pocket (exactly 1/4) wraps round the bottom edge to the back.
// The sleeve is a square of side 1/4 of the sheet's length: a 25 × 50 cm
// sheet gives a 12.5 cm sleeve, enough for a 12 cm disc.

const middle = () => O4(P.center(), L.crease('axis'));

export const envelopeCd: ModelDef = {
  id: 'origami.model.envelope-cd',
  title: bi('Конверт для диска', 'Disc sleeve'),
  blurb: bi(
    'Квадратный конверт для компакт-диска или открытки из длинного листа: держится закрытым без клея.',
    'A square sleeve for a compact disc or a card from a long sheet: it stays closed without glue.',
  ),
  origin: {
    kind: 'course',
    note: bi('Конверт для диска придуман для курса: лист 1 : 2 складывается в квадратный конверт, который держится без клея.', 'The disc sleeve was designed for the course: a 1 : 2 sheet folds into a square sleeve that holds without glue.'),
    sources: ['gilad-envelope'],
  },
  designNote: bi(
    'Пропорции листа 1 : 2 подобраны так, чтобы корпус после сгибов к средней линии и кармана получился квадратным, а свисающая часть верхней половины оказалась такой высоты, чтобы обхватить нижний край и лечь на обороте во всю высоту конверта. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): похожие конверты для дисков в ней складывают из квадрата или листа A4 и заправляют клапан, а модели с таким обхватом в ней не нашли.',
    'The 1 : 2 proportions are chosen so that the body, after the long edges are folded to the centre line and the pocket is made, comes out square, and the part of the top half that hangs down is high enough to wrap round the bottom edge and lie on the back over the whole height of the sleeve. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): similar disc sleeves there are folded from a square or an A4 sheet with a tucked flap, and no model with this wrap was found.',
  ),
  catalog: { category: 'boxes', tags: ['envelope', 'disc', 'sleeve', 'card'], occasions: ['gift-wrap', 'birthday'], sheets: 1, bases: ['origami.base.cupboard'], techniques: ['origami.precrease', 'origami.cupboard-base', 'origami.mountain', 'origami.lock'] },
  paper: { shape: 'custom', polygon: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]], sizeCm: [25, 30], front: 'paper.kraft', back: 'paper.white', kinds: ['kraft', 'printer'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all', name: 'axis' })],
      say: bi(
        'Возьмите лист, длина которого вдвое больше ширины, например 25 на 50\u00a0см. Положите его вертикально белой стороной вверх, сложите пополам вдоль, совместив длинные края, и разверните.',
        'Take a sheet twice as long as it is wide, for example 25 by 50\u00a0cm. Lay it upright white side up, fold it in half lengthwise, bringing the long edges together, and unfold.',
      ),
      check: bi('Посередине листа сверху вниз проходит линия сгиба.', 'A crease runs down the middle of the sheet from top to bottom.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), L.crease('axis')), moving: P.corner('bl') }),
        valley({ line: O3(L.edge('right'), L.crease('axis')), moving: P.corner('br') }),
      ],
      say: bi(
        'Сложите левый длинный край к средней линии сгиба, затем правый край. Края встретятся посередине, и получится базовая форма «шкаф».',
        'Fold the left long edge to the centre crease, then the right one. The edges meet in the middle: this is the cupboard base.',
      ),
      check: bi('Края сошлись на средней линии сгиба встык, без зазора и без нахлёста.', 'The edges meet on the centre crease edge to edge, with no gap and no overlap.'),
    },
    {
      do: [valley({ line: O3(L.through(P.frac('bottom', 1, 4), P.frac('bottom', 3, 4)), middle()), moving: P.mid('bottom'), layers: 'all', name: 'pocket' })],
      say: bi(
        'Поднимите нижний край вверх до середины полосы и прогладьте. Получился карман, в который ляжет диск.',
        'Bring the bottom edge up to the middle of the strip and crease. This makes the pocket the disc will go into.',
      ),
      check: bi('Нижний край лежит поперёк полосы точно на её середине.', 'The bottom edge lies across the strip at its middle.'),
      mistakes: [
        {
          do: [valley({ line: middle(), moving: P.mid('bottom'), layers: 'all' })],
          why: bi(
            'Полосу сложили пополам, и карман вышел вдвое глубже, а закрывать его нечем. Разверните и поднимите только нижний край до середины.',
            'The strip was folded in half, so the pocket is twice as deep and there is nothing left to close it. Unfold and bring only the bottom edge up to the middle.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: middle(), moving: P.mid('top'), layers: 'all' })],
      say: bi(
        'Вложите диск в карман. Сложите верхнюю половину вниз по середине полосы: она закроет карман, а её конец свесится ниже нижнего края.',
        'Put the disc into the pocket. Fold the top half down along the middle of the strip: it covers the pocket, and its end hangs below the bottom edge.',
      ),
      check: bi('Ниже кармана свисает полоса той же высоты, что и сам конверт.', 'Below the pocket hangs a strip as high as the sleeve itself.'),
    },
    {
      do: [mountain({ line: L.crease('pocket'), moving: P.mid('top'), layers: 'all' })],
      say: bi(
        'Загните свисающую полосу горой назад вокруг нижнего края и прогладьте: она ляжет на оборот и удержит конверт закрытым.',
        'Mountain-fold the hanging strip back round the bottom edge and crease: it lies on the back and keeps the sleeve closed.',
      ),
      check: bi('Получился квадратный конверт, а на обороте лежит полоса во всю его высоту.', 'You have a square sleeve, and a strip as high as the sleeve lies on its back.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 0 } },
  expect: {
    // Hand check: body x ∈ [1/8, 3/8] (edges to the centre x = 1/4); pocket
    // fold y = 1/4, top fold y = 1/2, wrap at y = 1/4: the square
    // [1/8, 3/8] × [1/4, 1/2].
    flat: { silhouette: [[0.125, 0.25], [0.375, 0.25], [0.375, 0.5], [0.125, 0.5]], tol: 0.01 },
  },
};
