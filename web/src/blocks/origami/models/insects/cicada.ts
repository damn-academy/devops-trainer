// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const cicada: ModelDef = {
  id: 'origami.model.cicada',
  title: bi("Цикада", "Cicada"),
  blurb: bi("Одна из старейших записанных моделей-насекомых: крылья, полоски на голове и узкое тело из одного квадрата.", "One of the oldest recorded insect models: wings, stripes on the head and a narrow body from one square."),
  origin: { kind: 'traditional', note: bi("Традиционная японская модель; один из вариантов опубликован в книге «Кан-но мадо» (1845). Схема нарисована движком курса.", "A traditional Japanese model; one version appears in Kan no Mado (1845). The diagram is drawn by the course engine."), sources: ["gilad-db-traditional", "kan-no-mado-1845"] },
  catalog: {
    category: 'insects', tags: ["insect", "simple", "classic"], occasions: ["children"],
    sheets: 1, bases: [], techniques: ["origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.green', back: 'paper.white', kinds: ["kami"] },
  difficulty: 1,
  minutes: 6,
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
        valley({ line: O1(P.on(L.through(P.mid('left'), P.corner('bl')), 0), P.on(L.through(P.center(), P.corner('tl')), 0.4)), moving: P.corner('tl') }),
      ],
      say: bi("Сложите левый клапан вверх так, чтобы его кончик вышел за верхний угол и немного в сторону: это крыло.", "Fold the left flap up so its tip goes beyond the top corner and slightly outwards: this is a wing."),
      check: bi("Кончик крыла торчит над верхним углом слева, а сгиб начинается у левого угла квадрата.", "The tip of the wing sticks out above the top corner on the left, and the crease starts at the left corner of the square."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.mid('bottom'), P.corner('bl')), 0), P.on(L.through(P.center(), P.corner('br')), 0.4)), moving: P.corner('br') }),
      ],
      say: bi("Сложите так же правый клапан, симметрично левому.", "Fold the right flap in the same way, symmetrically to the left one."),
      check: bi("Оба крыла лежат симметрично относительно средней линии.", "Both wings lie symmetrically about the centre line."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.55), P.on(L.through(P.corner('br'), P.corner('tr')), 0.55)), moving: P.corner('tr') }),
      ],
      say: bi("Поднимите верхний слой нижнего угла вверх так, чтобы он не дошёл до верхнего угла совсем немного.", "Fold the top layer of the bottom corner up so it stops just short of the top corner."),
      check: bi("Верхний слой накрыл основания крыльев, а его кончик чуть ниже верхнего угла.", "The top layer covers the bases of the wings, and its tip is just below the top corner."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tl')), 0.35), P.on(L.through(P.corner('bl'), P.corner('br')), 0.35)), moving: P.corner('bl') }),
      ],
      say: bi("Поднимите оставшийся слой нижнего угла чуть ниже предыдущего, чтобы осталась полоска.", "Fold the remaining layer of the bottom corner up a little lower than the previous one, leaving a stripe."),
      check: bi("Между двумя слоями видна ровная полоска: это глаза цикады.", "An even stripe shows between the two layers: these are the cicada's eyes."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tl')), 0.2), P.on(L.through(P.mid('left'), P.center()), 0.3)), moving: P.mid('left'), layers: 'all' }),
      ],
      say: bi("Отогните левую сторону назад горой по линии от нижнего края к верхнему, чтобы тело сузилось.", "Mountain-fold the left side behind along a line from the lower edge to the upper edge, so the body narrows."),
      check: bi("Слева тело сузилось, а крыло осталось снаружи.", "The body is narrower on the left, and the wing stays outside."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.corner('bl'), P.corner('br')), 0.2), P.on(L.through(P.mid('bottom'), P.center()), 0.3)), moving: P.mid('bottom'), layers: 'all' }),
      ],
      say: bi("Отогните так же назад правую сторону.", "Mountain-fold the right side behind in the same way."),
      check: bi("Модель симметрична, бока убраны назад одинаково.", "The model is symmetrical, and both sides are tucked behind equally."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.15, 0.2], [0.15, 0.5625], [0.46154, 0.69231], [0.38235, 0.5], [0.5, 0.5], [0.5, 0.38235], [0.69231, 0.46154], [0.5625, 0.15], [0.2, 0.15]], tol: 0.01 },
  },
};
