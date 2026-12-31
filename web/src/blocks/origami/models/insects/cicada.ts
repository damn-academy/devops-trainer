// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const cicada: ModelDef = {
  id: 'origami.model.cicada',
  title: bi("Цикада", "Cicada"),
  blurb: bi("Одна из старейших записанных моделей насекомых. Крылья, полоски на голове и узкое тело цикады складываются из одного квадрата.", "One of the oldest recorded insect models. The cicada's wings, the stripes on its head and its narrow body are folded from one square."),
  origin: { kind: 'traditional', note: bi("Традиционная японская модель. Самая ранняя известная схема цикады есть в рукописи Адати Кадзуюки «Каярагуса», которую называют «Кан-но мадо» и обычно датируют 1845 годом: цикада складывается там из целого квадрата без надрезов. В Китае эта модель впервые напечатана в 1914 году, в книге Гуй Шаоле «Чжэ чжи ту шо».", "A traditional Japanese model. The earliest known diagram of the cicada is in Adachi Kazuyuki's manuscript Kayaragusa, known as the Kan no mado and usually dated to 1845, where the cicada is folded from a whole square without cuts. In China the model was first printed in 1914, in Gui Shaolie's Zhe zhi tu shuo."), sources: ["gilad-traditional", "pphp-cicada", "pphp-kan-no-mado", "loc-kayaragusa-8", "loc-blog-cicada"] },
  designNote: bi("Библиотека Конгресса США хранит рукопись «Каярагуса, том 8» Адати Кадзуюки (около 1845 года, LCCN 2002536297), и в блоге библиотеки 2024 года опубликован снимок её страницы «蟬» (цикада): на ней квадрат складывают пополам по диагонали, углы опускают к прямому углу, а готовая цикада с крыльями нарисована внизу страницы. Проект истории складывания бумаги (Public Paperfolding History Project) называет эту схему, страницу 36 «Кан-но мадо», самой ранней известной схемой цикады, а книгу Гуй Шаоле 1914 года называет первой китайской публикацией, поэтому 1914 год не может быть датой появления модели. Шаги курса повторяют этот традиционный порядок складывания.", "The US Library of Congress holds Adachi Kazuyuki's manuscript Kayaragusa, maki no 8 (about 1845, LCCN 2002536297), and the library's blog published a photograph of its page 蟬 (cicada) in 2024: the square is folded in half along the diagonal, the corners are brought down to the right angle, and the finished cicada with its wings is drawn at the foot of the page. The Public Paperfolding History Project calls this diagram, page 36 of the Kan no mado, the earliest known cicada diagram and gives Gui Shaolie's 1914 book as the first Chinese publication, so 1914 cannot be the date of the model's appearance. The course's steps follow this traditional folding order."),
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
      check: bi("Получился треугольник из двух слоёв, и его длинная сторона проходит по сгибу.", "You have a two-layer triangle whose long side is the fold."),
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
      say: bi("Так же сложите второй острый угол к прямому углу, и получится квадрат, поставленный на угол.", "Fold the other sharp corner to the right angle in the same way, and you get a square standing on a corner."),
      check: bi("Все четыре угла листа собрались внизу, а наверху остался закрытый угол.", "All four corners of the sheet are at the bottom, and a closed corner is at the top."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.mid('left'), P.corner('bl')), 0), P.on(L.through(P.center(), P.corner('tl')), 0.4)), moving: P.corner('tl') }),
      ],
      say: bi("Сложите левый клапан вверх так, чтобы его кончик вышел за верхний угол и немного в сторону. Этот клапан станет крылом.", "Fold the left flap up so its tip goes beyond the top corner and slightly outwards. This flap becomes a wing."),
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
      say: bi("Согните верхний слой нижнего угла вверх так, чтобы его кончик немного не дошёл до верхнего угла.", "Fold the top layer of the bottom corner up so it stops just short of the top corner."),
      check: bi("Верхний слой накрыл основания крыльев, а его кончик чуть ниже верхнего угла.", "The top layer covers the bases of the wings, and its tip is just below the top corner."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tl')), 0.35), P.on(L.through(P.corner('bl'), P.corner('br')), 0.35)), moving: P.corner('bl') }),
      ],
      say: bi("Согните вверх оставшийся слой нижнего угла так, чтобы он лёг чуть ниже первого слоя и между ними осталась полоска.", "Fold the remaining layer of the bottom corner up so that it lies a little lower than the first one, leaving a stripe between them."),
      check: bi("Между двумя слоями видна ровная полоска, которая изображает глаза цикады.", "An even stripe shows between the two layers and stands for the cicada's eyes."),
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
      check: bi("Модель стала симметричной, потому что оба бока отогнуты назад одинаково.", "The model is symmetrical, because both sides are folded behind equally."),
    },
    {
      do: [rotate({ deg: -135 })],
      say: bi("Поверните цикаду так, чтобы полосы на голове оказались сверху, а крылья смотрели вниз и в стороны. Так цикада сидит на стволе дерева.", "Turn the cicada so that the bands on its head are at the top and the wings point down and outwards. This is how a cicada sits on a tree trunk."),
      check: bi("Голова с белыми полосами оказалась сверху, а два зелёных крыла расходятся вниз. Цикада готова.", "The head with its white bands is at the top, and two green wings spread downwards. The cicada is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.3858, 0.7693], [0.1295, 0.5129], [0.258, 0.2009], [0.338, 0.3928], [0.4212, 0.3096], [0.5043, 0.3928], [0.5843, 0.2009], [0.7128, 0.5129], [0.4565, 0.7693]], tol: 0.01 },
  },
};
