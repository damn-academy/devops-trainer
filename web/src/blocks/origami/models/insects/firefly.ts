// The shield-bodied insect of the course: two wing flaps folded short of the centre line over the
// sheet's other colour, so the head, the seam and the rear show that colour.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const firefly: ModelDef = {
  id: 'origami.model.firefly',
  title: bi("Светлячок", "Firefly"),
  blurb: bi("Чёрный светлячок с жёлтой головой и широким светящимся жёлтым брюшком.", "A black firefly with a yellow head and a wide glowing yellow abdomen."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "night", "summer"], occasions: [],
    sheets: 1, bases: [], techniques: ["origami.valley", "origami.mountain", "origami.precrease"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.yellow', kinds: ["kami"] },
  difficulty: 1,
  minutes: 8,
  designNote: bi("Модель придумана для курса второго прохода. Тело складывается из двух клапанов-надкрылий, которые не доходят до средней линии: между ними и над ними остаётся другая сторона листа, поэтому голова, шов и брюшко получаются другого цвета без единого надреза, а горы по краям скругляют силуэт. Каждую складку проверили настоящим движком курса: модель складывается без разрывов, и её вид спереди и в объёме смотрели глазами человека, который не знает названия. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 18 моделей со словом «firefly» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course in its second pass. The body is two wing flaps folded short of the centre line: the other side of the sheet stays between and above them, so the head, the seam and the abdomen come out in the other colour without a single cut, and mountain folds round the outline. Every fold was checked with the course's real engine: the model folds without tearing, and its front and 3D views were looked at as by a person who does not know its name. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 18 models with \\"),
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), as: 'valley' }), rotate({ deg: 45 })],
      say: bi("Положите квадрат жёлтой стороной вверх и поверните его углом к себе. Сложите лист пополам по диагонали от нижнего угла к верхнему, разверните его и оставьте лежать углом к себе: эта складка станет средней линией тела.", "Lay the square yellow side up and turn it so that a corner points towards you. Fold it in half along the diagonal from the bottom corner to the top one, unfold it and leave it corner towards you: this crease becomes the centre line of the body."),
      check: bi("Лист стоит на углу, и через него снизу вверх проходит одна складка.", "The sheet stands on a corner, and one crease runs through it from bottom to top."),
    },
    {
      do: [valley({ line: L.through(P.paper(0, 0.3), P.paper(0.388, 1)), moving: P.corner('tl') })],
      say: bi("Сложите левый угол к средней линии, но не до конца. Сгиб начинается на нижней левой стороне, на 30 % её длины от нижнего угла, и идёт к верхней левой стороне, к точке на 39 % её длины от левого угла. Левый угол ложится у средней линии немного ниже верхнего угла, и открывается чёрное надкрылье.", "Fold the left corner towards the centre line, but not all the way. The crease starts on the lower left side, 30 % of its length from the bottom corner, and runs to the upper left side, to a point 39 % of its length from the left corner. The left corner lands near the centre line a little below the top corner, and the black wing case appears."),
      check: bi("Левый угол лежит у средней линии, а между краем клапана и линией внизу остаётся узкий клин жёлтого цвета.", "The left corner lies near the centre line, and a narrow wedge of yellow stays between the flap's edge and the line at the bottom."),
    },
    {
      do: [valley({ line: L.through(P.paper(0.3, 0), P.paper(1, 0.388)), moving: P.corner('br') })],
      say: bi("Так же сложите правый угол, симметрично левому. Края двух клапанов сходятся у верхнего угла и расходятся книзу, и между ними остаётся жёлтая полоса, которая книзу расширяется.", "Fold the right corner in the same way, symmetrically to the left one. The edges of the two flaps meet near the top corner and part towards the bottom, leaving a yellow stripe that widens towards the bottom between them."),
      check: bi("Оба клапана одинаковы, их края сходятся на средней линии у верхнего угла.", "Both flaps are the same, and their edges meet on the centre line near the top corner."),
    },
    {
      do: [mountain({ line: L.now([0, -0.15], [1, -0.15]), moving: P.corner('bl'), layers: 'all' })],
      say: bi("Отогните назад горой только самый кончик нижнего угла. Жёлтый клин между надкрыльями остаётся внизу: это светящийся фонарик на конце брюшка.", "Mountain-fold only the very tip of the bottom corner behind. The yellow wedge between the wing cases stays at the bottom: this is the glowing lantern at the end of the abdomen."),
      check: bi("Ниже чёрных надкрылий виден жёлтый кончик брюшка.", "The yellow tip of the abdomen shows below the black wing cases."),
    },
    {
      do: [mountain({ line: L.now([0.36, 1.0], [0.1, 0.62]), moving: P.now(0.09, 0.78), layers: 'all' }), mountain({ line: L.now([0.64, 1.0], [0.9, 0.62]), moving: P.now(0.91, 0.78), layers: 'all' })],
      say: bi("Отогните назад горой оба боковых угла, левый и правый, по косым линиям от верхних сторон к внешним краям клапанов. Плечи станут покатыми, а голова уже тела.", "Mountain-fold both side corners behind, left and right, along slanted lines from the upper sides to the outer edges of the flaps. The shoulders become sloping, and the head narrower than the body."),
      check: bi("Боковые углы ушли назад, и сверху фигура сужается к голове.", "The side corners have gone behind, and the shape narrows towards the head at the top."),
    },
    {
      do: [mountain({ line: L.now([0, 1.04], [1, 1.04]), moving: P.corner('tr'), layers: 'all' })],
      say: bi("Отогните назад горой верхний угол по горизонтальной линии. Над чёрными надкрыльями остаётся жёлтая голова.", "Mountain-fold the top corner behind along a horizontal line. A yellow head stays above the black wing cases."),
      check: bi("Тело чёрное, голова жёлтая, а книзу между надкрыльями светится жёлтый кончик брюшка. Светлячок готов.", "The body is black, the head is yellow, and the yellow tip of the abdomen glows between the wing cases at the bottom. The firefly is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.5571, -0.15], [0.7121, 0.005], [0.8919, 0.6319], [0.6126, 1.04], [0.3874, 1.04], [0.1081, 0.6319], [0.2879, 0.005], [0.4429, -0.15]], tol: 0.01 },
  },
};
