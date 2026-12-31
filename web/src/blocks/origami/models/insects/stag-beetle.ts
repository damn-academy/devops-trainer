// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const stagBeetle: ModelDef = {
  id: 'origami.model.stag-beetle',
  title: bi("Жук-олень", "Stag beetle"),
  blurb: bi("Жук-олень с огромными рогами-челюстями, которые торчат вверх.", "A stag beetle with huge horn-like jaws sticking up."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "forest"], occasions: [],
    sheets: 1, bases: [], techniques: ["origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 9,
  designNote: bi("Модель придумана для курса и складывается из квадрата, сложенного треугольником и затем маленьким квадратом, как в традиционной цикаде: крылья, голова и тело получаются из тех же клапанов, что у цикады, но при других углах складок. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 72 модели со словом «stag beetle» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from a square folded into a triangle and then into a small square, as in the traditional cicada: the wings, the head and the body come from the same flaps as in the cicada, but at other fold angles. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 72 models with \"stag beetle\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        valley({ line: O1(P.on(L.through(P.mid('left'), P.corner('bl')), 0.1), P.on(L.through(P.center(), P.corner('tl')), 0.25)), moving: P.corner('tl') }),
      ],
      say: bi("Сложите левый клапан вверх так, чтобы его кончик поднялся выше верхнего угла: это рог-челюсть.", "Fold the left flap up so its tip rises above the top corner: this is a horn-like jaw."),
      check: bi("Кончик рога выше верхнего угла и чуть левее его.", "The tip of the horn is above the top corner and slightly to the left of it."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.mid('bottom'), P.corner('bl')), 0.1), P.on(L.through(P.center(), P.corner('br')), 0.25)), moving: P.corner('br') }),
      ],
      say: bi("Сложите так же правый клапан, симметрично левому.", "Fold the right flap in the same way, symmetrically to the left one."),
      check: bi("Оба крыла лежат симметрично относительно средней линии.", "Both wings lie symmetrically about the centre line."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.6), P.on(L.through(P.corner('br'), P.corner('tr')), 0.6)), moving: P.corner('tr') }),
      ],
      say: bi("Поднимите верхний слой нижнего угла вверх почти до верхнего угла.", "Fold the top layer of the bottom corner up almost to the top corner."),
      check: bi("Светлый треугольник накрыл основания рогов.", "A light triangle covers the bases of the horns."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tl')), 0.3), P.on(L.through(P.corner('bl'), P.corner('br')), 0.3)), moving: P.corner('bl') }),
      ],
      say: bi("Поднимите оставшийся слой нижнего угла вверх на треть.", "Fold the remaining layer of the bottom corner up by a third."),
      check: bi("Внизу лежит тёмный треугольник, а над ним светлая полоска.", "A dark triangle lies at the bottom with a light stripe above it."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tl')), 0.3), P.on(L.through(P.mid('left'), P.center()), 0.25)), moving: P.mid('left'), layers: 'all' }),
      ],
      say: bi("Отогните левую сторону назад горой, чтобы тело сузилось.", "Mountain-fold the left side behind so the body narrows."),
      check: bi("Тело слева стало уже, рог остался снаружи.", "The body is narrower on the left, and the horn stays outside."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('bl'), P.corner('br')), 0.3), P.on(L.through(P.mid('bottom'), P.center()), 0.25)), moving: P.mid('bottom'), layers: 'all' }),
      ],
      say: bi("Отогните так же назад правую сторону.", "Mountain-fold the right side behind in the same way."),
      check: bi("Модель симметрична, бока убраны назад одинаково.", "The model is symmetrical, and both sides are tucked behind equally."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[-0, 0.3], [0.24468, 0.69149], [0.43237, 0.70333], [0.30112, 0.55441], [0.32353, 0.5], [0.5, 0.5], [0.5, 0.32353], [0.55441, 0.30112], [0.70333, 0.43237], [0.69149, 0.24468], [0.3, -0]], tol: 0.01 },
  },
};
