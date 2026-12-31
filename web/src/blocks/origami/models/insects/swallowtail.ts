// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const swallowtail: ModelDef = {
  id: 'origami.model.swallowtail',
  title: bi("Махаон", "Swallowtail"),
  blurb: bi("Махаон с длинными крыльями и узким телом, сужающимся книзу.", "A swallowtail with long wings and a narrow body that tapers towards the bottom."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "spring"], occasions: [],
    sheets: 1, bases: [], techniques: ["origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.yellow', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из квадрата, сложенного треугольником и затем маленьким квадратом, как в традиционной цикаде: крылья, голова и тело получаются из тех же клапанов, что у цикады, но при других углах складок. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 45 моделей со словом «swallowtail» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from a square folded into a triangle and then into a small square, as in the traditional cicada: the wings, the head and the body come from the same flaps as in the cicada, but at other fold angles. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 45 models with \"swallowtail\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    {
      do: [
        valley({ line: O1(P.corner('tl'), P.corner('br')), moving: P.corner('tr'), layers: 'all' }),
      ],
      say: bi("Сложите лист пополам по диагонали, совместив правый верхний угол с левым нижним.", "Fold the sheet in half along the diagonal, bringing the top right corner onto the bottom left one."),
      check: bi("Получился треугольник из двух слоёв, длинная сторона его проходит по сгибу.", "You have a two-layer triangle whose long side is the fold."),
    },
    {
      do: [
        valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl'), layers: 'all' }),
      ],
      say: bi("Сложите левый угол треугольника вниз к прямому углу.", "Fold the left corner of the triangle down to the right angle."),
      check: bi("Угол лёг точно на прямой угол, а сгиб прошёл через середину длинной стороны.", "The corner lies exactly on the right angle, and the crease passes through the middle of the long side."),
    },
    {
      do: [
        valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br'), layers: 'all' }),
      ],
      say: bi("Сложите так же второй острый угол к прямому углу: получился квадрат, поставленный на угол.", "Fold the other sharp corner to the right angle in the same way: you have a square standing on a corner."),
      check: bi("Все четыре угла листа собрались внизу, а наверху остался закрытый угол.", "All four corners of the sheet are at the bottom, and a closed corner is at the top."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.mid('left'), P.corner('bl')), 0), P.on(L.through(P.center(), P.corner('tl')), 0.1)), moving: P.corner('tl') }),
      ],
      say: bi("Сложите левый клапан вверх так, чтобы его кончик вышел далеко влево и немного вверх: это длинное крыло.", "Fold the left flap up so its tip goes far to the left and slightly up: this is a long wing."),
      check: bi("Крыло торчит влево, его сгиб идёт от левого угла квадрата.", "The wing sticks out to the left, and its crease runs from the left corner of the square."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.mid('bottom'), P.corner('bl')), 0), P.on(L.through(P.center(), P.corner('br')), 0.1)), moving: P.corner('br') }),
      ],
      say: bi("Сложите так же правый клапан, симметрично левому.", "Fold the right flap in the same way, symmetrically to the left one."),
      check: bi("Оба крыла лежат симметрично относительно средней линии.", "Both wings lie symmetrically about the centre line."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.5), P.on(L.through(P.corner('br'), P.corner('tr')), 0.5)), moving: P.corner('tr') }),
      ],
      say: bi("Поднимите верхний слой нижнего угла вверх до верхнего угла.", "Fold the top layer of the bottom corner up to the top corner."),
      check: bi("Кончик верхнего слоя лёг на верхний угол.", "The tip of the top layer lies on the top corner."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.center(), P.mid('left')), 0.15), P.on(L.through(P.center(), P.mid('bottom')), 0.15)), moving: P.center(), layers: 'all' }),
      ],
      say: bi("Отогните верхний угол назад горой.", "Mountain-fold the top corner behind."),
      check: bi("Верх модели стал прямым, кончики крыльев торчат выше него.", "The top of the model is straight, and the wing tips stick out above it."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tl')), 0.15), P.on(L.through(P.mid('left'), P.center()), 0.1)), moving: P.mid('left'), layers: 'all' }),
      ],
      say: bi("Отогните левую сторону нижней части назад горой, чтобы тело сузилось книзу.", "Mountain-fold the left side of the lower part behind so the body tapers towards the bottom."),
      check: bi("Тело слева стало уже, крыло осталось на месте.", "The body is narrower on the left, and the wing stays in place."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('bl'), P.corner('br')), 0.15), P.on(L.through(P.mid('bottom'), P.center()), 0.1)), moving: P.mid('bottom'), layers: 'all' }),
      ],
      say: bi("Отогните так же назад правую сторону.", "Mountain-fold the right side behind in the same way."),
      check: bi("Модель симметрична, бока убраны назад одинаково.", "The model is symmetrical, and both sides are tucked behind equally."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[-0, 0.15], [0.09687, 0.82813], [0.1202, 0.84092], [0.24656, 0.77105], [0.17466, 0.75035], [0.38312, 0.5419], [0.40694, 0.51806], [0.41837, 0.5], [0.425, 0.5], [0.5, 0.425], [0.5, 0.41837], [0.51806, 0.40694], [0.75035, 0.17465], [0.77105, 0.24656], [0.84092, 0.1202], [0.82813, 0.09687], [0.15, -0], [-0, -0]], tol: 0.01 },
  },
};
