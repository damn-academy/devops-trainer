// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const penguin: ModelDef = {
  id: 'origami.model.penguin',
  title: bi("Пингвин", "Penguin"),
  blurb: bi("Пингвин в чёрном фраке и с белой грудкой: пять простых складок, и он стоит на столе.", "A penguin in a black tailcoat with a white chest: five simple folds and it stands on the table."),
  origin: { kind: 'traditional', note: bi("Простой пингвин из квадрата, сложенного по диагонали, относится к традиционным моделям: в базе оригами Гилада Ахарони 17 традиционных пингвинов, в том числе в книге Флоренс Сакаде «Origami. Book Three». Схема нарисована движком курса.", "A simple penguin from a square folded on the diagonal is a traditional model: Gilad Aharoni's origami database lists 17 traditional penguins, including one in Florence Sakade's Origami: Book Three. The diagram is drawn by the course engine."), sources: ["gilad-db-traditional"] },
  catalog: {
    category: 'birds', tags: ["bird", "simple", "winter"], occasions: ["children", "new-year"],
    sheets: 1, bases: [], techniques: ["origami.precrease", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [10, 15], front: 'paper.black', back: 'paper.white', kinds: ["kami"], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('tl'), layers: 'all', as: 'valley' }),
      ],
      say: bi("Положите лист чёрной стороной вверх углом к себе. Сложите его пополам по диагонали от нижнего угла к верхнему и разверните.", "Lay the sheet black side up with a corner towards you. Fold it in half along the diagonal from the bottom corner to the top one, and unfold."),
      check: bi("Посередине листа от нижнего угла к верхнему проходит прямая линия сгиба.", "A straight crease runs down the middle of the sheet from the bottom corner to the top one."),
    },
    {
      do: [
        valley({ line: O2(P.corner('bl'), P.on(L.through(P.corner('bl'), P.corner('tr')), 0.62)), moving: P.corner('bl'), layers: 'all' }),
      ],
      say: bi("Поднимите нижний угол вверх по линии сгиба так, чтобы он немного не дошёл до середины листа: показалась белая грудка.", "Fold the bottom corner up along the crease so it stops a little short of the middle of the sheet: the white chest appears."),
      check: bi("Внизу лежит белый треугольник, его вершина на линии сгиба чуть выше центра листа.", "A white triangle lies at the bottom, and its tip is on the crease slightly above the centre of the sheet."),
      mistakes: [
        {
          do: [mountain({ line: O2(P.corner('bl'), P.on(L.through(P.corner('bl'), P.corner('tr')), 0.62)), moving: P.corner('bl'), layers: 'all' })],
          why: bi("Угол ушёл назад, и белой грудки не видно. Отогните его вперёд долиной.", "The corner went behind, so the white chest is hidden. Fold it forwards as a valley."),
        },
      ],
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('br'), P.corner('tr')), 0.55), P.on(L.through(P.mid('bottom'), P.mid('left')), 0.15)), moving: P.corner('br'), layers: 'all' }),
      ],
      say: bi("Отогните правую сторону назад горой по линии, параллельной средней линии: это крыло.", "Mountain-fold the right side behind along a line parallel to the centre line: this is a wing."),
      check: bi("Справа остался чёрный край крыла, а белая грудка не закрыта.", "The black edge of a wing remains on the right, and the white chest is still uncovered."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.55), P.on(L.through(P.mid('left'), P.mid('bottom')), 0.15)), moving: P.corner('tl'), layers: 'all' }),
      ],
      say: bi("Отогните так же назад левую сторону.", "Mountain-fold the left side behind in the same way."),
      check: bi("Фигура стала узкой и симметричной: чёрные бока и белая грудка посередине.", "The figure is narrow and symmetrical: black sides with the white chest in the middle."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tr'), P.corner('br')), 0.2), P.on(L.through(P.corner('tr'), P.corner('tl')), 0.2)), moving: P.corner('tr'), layers: 'all' }),
      ],
      say: bi("Сложите верхний кончик вниз долиной, чтобы получился клюв.", "Valley-fold the top tip down to make the beak."),
      check: bi("На макушке чёрной головы лежит маленький белый треугольник клюва. Пингвин готов.", "A small white triangle of beak lies on top of the black head. The penguin is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[1, 0.55], [0.47759, 0.14241], [0.14241, 0.47759], [0.55, 1], [0.8, 1], [1, 0.8]], tol: 0.01 },
  },
};
