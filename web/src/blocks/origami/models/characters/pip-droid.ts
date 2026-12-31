import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate, turnOver } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Pip the Droid: a little barrel-shaped helper robot of our own.
// Recognisable by the squat orange barrel, the grey visor, short arms and one foot;
// no white-and-blue dome, no panel pattern of any film droid.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const X = P.center();
/** A point of a corner flap right next to its corner: selects that flap alone. */
const tip = (k: 'bl' | 'br' | 'tl' | 'tr') => on(c(k), X, 0.02);
/** The fold line across the half-diagonal from the centre towards `q`, at fraction `s` of it. */
const across = (q: Pt, s: number) => O4(on(X, q, s), L.through(X, on(X, q, 0.3)));
const diagonal = L.through(c('bl'), c('tr'));
const topEdge = L.through(P.mid('top'), P.mid('right'));

/** The blintz with which both versions start, turned to stand on a side and turned over. */
const blintzBody = [
  {
    do: [foldUnfold({ line: diagonal, moving: c('br'), layers: 'all', as: 'valley' })],
    say: bi(
      'Положите квадрат серой стороной вверх и сложите его пополам по диагонали, а затем разверните. Намеченный сгиб пройдёт через центр листа.',
      'Lay the square grey side up, fold it in half along a diagonal and unfold. The crease marks the centre of the sheet.',
    ),
    check: bi('Через лист от угла до угла идёт одна диагональная линия сгиба.', 'One diagonal crease runs across the sheet from corner to corner.'),
  },
  {
    do: [valley({ line: O2(c('tl'), X), moving: c('tl') })],
    say: bi('Сложите левый верхний угол точно в центр листа.', 'Fold the top left corner exactly to the centre of the sheet.'),
    check: bi('Кончик угла лежит на диагональном сгибе посередине листа.', 'The tip of the corner lies on the diagonal crease in the middle of the sheet.'),
  },
  {
    do: [valley({ line: O2(c('tr'), X), moving: c('tr') })],
    say: bi('Так же сложите в центр правый верхний угол.', 'Fold the top right corner to the centre in the same way.'),
    check: bi('Два оранжевых треугольника встречаются в центре вершинами.', 'Two orange triangles meet with their tips at the centre.'),
  },
  {
    do: [valley({ line: O2(c('br'), X), moving: c('br') })],
    say: bi('Сложите в центр правый нижний угол.', 'Fold the bottom right corner to the centre.'),
    check: bi('Три угла сошлись в центре, а края треугольников лежат вплотную друг к другу.', 'Three corners meet at the centre, and the edges of the triangles lie against each other.'),
  },
  {
    do: [valley({ line: O2(c('bl'), X), moving: c('bl') })],
    say: bi(
      'Сложите в центр последний угол. Получился «блинчик», то есть квадрат вдвое меньше исходного, у которого четыре уголка сходятся в центре.',
      'Fold the last corner to the centre. You now have a square half the size, with four flaps meeting at the centre.',
    ),
    check: bi('Лист снова квадратный, спереди он целиком оранжевый, а все четыре угла сошлись в центре.', 'The sheet is square again, all orange at the front, and all four corners meet at the centre.'),
  },
  {
    do: [rotate({ deg: 45 })],
    say: bi('Поверните квадрат так, чтобы он стоял на стороне, а не на углу.', 'Turn the square so that it stands on a side rather than on a corner.'),
  },
  {
    do: [turnOver({ axis: 'vertical' })],
    say: bi(
      'Переверните модель. Гладкая оранжевая сторона станет корпусом дроида, а клапаны оказались сзади, и из них выйдут руки, нога и забрало.',
      'Turn the model over. The smooth orange side becomes the body of the droid, and the flaps are now behind it: they will give the arms, the foot and the visor.',
    ),
  },
];

export const pipDroid: ModelDef = {
  id: 'origami.model.pip-droid',
  title: bi('Дроид Пип', 'Pip the Droid'),
  blurb: bi(
    'Маленький оранжевый дроид-бочонок с серым забралом, короткими руками и одной ногой, сложенный из квадрата за четырнадцать шагов.',
    'A little orange barrel droid with a grey visor, short arms and a single foot, folded from a square in fourteen steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Дроид начинается с «блинчика»: четыре угла сложены в центр, модель перевёрнута, а кончики клапанов, спрятанных сзади, вытянуты наружу и стали руками и ногой. Верхний клапан выведен над корпусом и опущен на лицевую сторону, поэтому забрало получается серым, цвета изнанки. Дроида узнают по приземистому корпусу-бочонку, широкому забралу и одной ноге. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The droid starts from a blintz: the four corners go to the centre, the model is turned over, and the tips of the flaps hidden behind are pulled out as the arms and the foot. The top flap is brought out above the body and laid down over the front, so the visor shows the grey reverse side. The character is recognised by the squat barrel body, the wide visor and the single foot. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['droid', 'robot', 'space', 'colour-change', 'gallery:pip-droid'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.orange', back: 'paper.grey', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    ...blintzBody,
    {
      do: [mountain({ line: across(c('tl'), 0.35), moving: tip('tl') })],
      say: bi(
        'Найдите сзади левый клапан и отогните его кончик назад и наружу так, чтобы он выступил за левый край корпуса. Этот кончик станет левой рукой.',
        'Find the left flap behind and fold its tip back and outwards so that it sticks out past the left side of the body. This is the left arm.',
      ),
      check: bi('Слева из-за корпуса выглядывает оранжевый треугольник.', 'An orange triangle sticks out from behind the left side of the body.'),
      mistakes: [
        {
          do: [mountain({ line: across(c('tl'), 0.35), moving: tip('tl'), layers: 'all' })],
          why: bi(
            'Сложены все слои, поэтому вместе с клапаном ушёл назад край корпуса. Разверните сгиб и отогните только кончик заднего клапана.',
            'All the layers were folded, so the side of the body went back together with the flap. Undo the fold and fold only the tip of the back flap.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: across(c('br'), 0.35), moving: tip('br') })],
      say: bi('Так же выведите наружу правый клапан, и получится правая рука.', 'Bring out the right flap in the same way to make the right arm.'),
      check: bi('Обе руки выступают по бокам одинаково.', 'Both arms stick out at the sides by the same amount.'),
    },
    {
      do: [mountain({ line: across(c('bl'), 0.3), moving: tip('bl') })],
      say: bi(
        'Выведите нижний клапан вниз, но чуть меньше, чем руки. Этот клапан станет ногой, на которой дроид катится.',
        'Bring the bottom flap down a little less than the arms: this is the foot the droid rolls on.',
      ),
      check: bi('Под корпусом посередине выступает небольшой треугольник.', 'A small triangle sticks out in the middle below the body.'),
    },
    {
      do: [mountain({ line: across(c('tr'), 0.47), moving: tip('tr') })],
      say: bi(
        'Верхний клапан выведите вверх почти целиком, так чтобы над корпусом поднялся большой треугольник.',
        'Bring the top flap up almost completely, so that a large triangle rises above the body.',
      ),
      check: bi('Над корпусом стоит оранжевый треугольник почти во всю ширину верхнего края.', 'An orange triangle almost as wide as the top edge stands above the body.'),
    },
    {
      do: [valley({ line: topEdge, moving: tip('tr') })],
      say: bi(
        'Опустите этот треугольник вниз по верхнему краю корпуса. Треугольник ляжет на лицевую сторону серой изнанкой и станет забралом дроида.',
        'Fold this triangle down along the top edge of the body. It lands on the front with its grey side showing: this is the droid’s visor.',
      ),
      check: bi('Сверху на корпусе лежит серый треугольник вершиной вниз.', 'A grey triangle lies on top of the body, pointing down.'),
    },
    {
      do: [mountain({ line: across(P.mid('top'), 0.78), moving: P.mid('top'), layers: 'all' })],
      say: bi('Отогните назад левый верхний угол корпуса, чтобы купол дроида стал покатым.', 'Fold the top left corner of the body behind so that the droid’s dome is rounded.'),
      check: bi('Левый верхний угол срезан наискосок, а забрало осталось на месте.', 'The top left corner is cut off at an angle, and the visor stays in place.'),
    },
    {
      do: [mountain({ line: across(P.mid('right'), 0.78), moving: P.mid('right'), layers: 'all' })],
      say: bi('Так же отогните назад правый верхний угол. Дроид готов.', 'Fold the top right corner behind in the same way. The droid is finished.'),
      check: bi('Купол срезан с обеих сторон одинаково, по бокам торчат руки, а внизу видна нога.', 'The dome is cut off evenly on both sides, the arms stick out at the sides and the foot below.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.pip-droid */ [[0.005, 0.5], [0.1464, 0.6414], [0.1464, 0.698], [0.302, 0.8536], [0.698, 0.8536], [0.8536, 0.698], [0.8536, 0.6414], [0.995, 0.5], [0.8536, 0.3586], [0.8536, 0.1464], [0.5707, 0.1464], [0.5, 0.0757], [0.4293, 0.1464], [0.1464, 0.1464], [0.1464, 0.3586]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.pip-droid.v2',
      title: bi('Дроид Пип с клешнями', 'Pip the Droid with grippers'),
      difficulty: 3,
      minutes: 20,
      note: bi(
        'Дроид складывается так же, но получает серые клешни, глаза-линзы, носок на ноге и скруглённый корпус. В этом варианте двадцать шагов, и отмерять сгибы нужно точно.',
        'The droid starts the same way but gains grey grippers, two lens eyes, a toe on the foot and a rounded body. This version has twenty steps and needs precise measuring.',
      ),
      steps: [
        ...blintzBody,
        {
          do: [mountain({ line: across(c('tl'), 0.37), moving: tip('tl') })],
          say: bi('Выведите кончик левого заднего клапана наружу, и он станет левой рукой.', 'Bring the tip of the left back flap outwards to make the left arm.'),
          check: bi('Слева из-за корпуса выступает оранжевый треугольник.', 'An orange triangle sticks out on the left.'),
        },
        {
          do: [mountain({ line: across(c('br'), 0.37), moving: tip('br') })],
          say: bi('Так же выведите правую руку.', 'Bring out the right arm in the same way.'),
          check: bi('Руки выступают по бокам одинаково.', 'The arms stick out equally on both sides.'),
        },
        {
          do: [valley({ line: O2(tip('tl'), on(X, c('tl'), 0.92)), moving: tip('tl') })],
          say: bi(
            'Загните самый кончик левой руки к корпусу, примерно на треть её длины. Серый уголок станет клешнёй.',
            'Fold the very tip of the left arm towards the body by about a third of its length. The grey corner becomes a gripper.',
          ),
          check: bi('На конце левой руки виден серый уголок.', 'A grey corner shows at the end of the left arm.'),
        },
        {
          do: [valley({ line: O2(tip('br'), on(X, c('br'), 0.92)), moving: tip('br') })],
          say: bi('Так же сделайте клешню на правой руке.', 'Make the gripper on the right arm in the same way.'),
          check: bi('Обе клешни получились одинаковыми.', 'Both grippers are the same size.'),
        },
        {
          do: [mountain({ line: across(c('tr'), 0.47), moving: tip('tr') })],
          say: bi('Выведите верхний клапан вверх почти целиком.', 'Bring the top flap up almost completely.'),
          check: bi('Над корпусом стоит большой оранжевый треугольник.', 'A large orange triangle stands above the body.'),
        },
        {
          do: [valley({ line: topEdge, moving: tip('tr') })],
          say: bi('Опустите треугольник на лицевую сторону по верхнему краю корпуса, и появится серое забрало.', 'Fold the triangle down over the front along the top edge of the body, and the grey visor appears.'),
          check: bi('На корпусе лежит серый треугольник вершиной вниз.', 'A grey triangle lies on the body, pointing down.'),
        },
        {
          do: [valley({ line: across(c('tr'), 0.17), moving: tip('tr') })],
          say: bi(
            'Загните вершину забрала вверх так, чтобы над ней остался оранжевый нос, а забрало разделилось на два серых глаза.',
            'Fold the point of the visor up, so that an orange nose sits in it and the visor splits into two grey eyes.',
          ),
          check: bi('Посередине забрала стоит маленький оранжевый треугольник, а по бокам от него два серых глаза.', 'A small orange triangle stands in the middle of the visor, with a grey eye on each side of it.'),
          mistakes: [
            {
              do: [valley({ line: across(c('tr'), 0.3), moving: tip('tr') })],
              why: bi(
                'Вершина загнута слишком высоко и выступает над головой. Разверните её и загните ниже, у самой вершины забрала.',
                'The point was folded too high and now sticks out above the head. Undo it and fold it lower, close to the point of the visor.',
              ),
            },
          ],
        },
        {
          do: [mountain({ line: across(c('bl'), 0.33), moving: tip('bl') })],
          say: bi('Выведите нижний клапан вниз, и он станет ногой.', 'Bring the bottom flap down to make the foot.'),
          check: bi('Под корпусом посередине выступает треугольник ноги.', 'A triangle sticks out below the body.'),
        },
        {
          do: [valley({ line: O2(tip('bl'), on(X, c('bl'), 0.9)), moving: tip('bl') })],
          say: bi('Загните кончик ноги вверх, чтобы на ней появился серый носок.', 'Fold the tip of the foot up so that it shows a grey toe.'),
          check: bi('Внизу на ноге виден серый уголок.', 'A grey corner shows at the bottom of the foot.'),
        },
        {
          do: [mountain({ line: across(P.mid('top'), 0.78), moving: P.mid('top'), layers: 'all' })],
          say: bi('Отогните назад левый верхний угол корпуса.', 'Fold the top left corner of the body behind.'),
          check: bi('Левый верхний угол купола срезан наискосок.', 'The top left of the dome is cut off at an angle.'),
        },
        {
          do: [mountain({ line: across(P.mid('right'), 0.78), moving: P.mid('right'), layers: 'all' })],
          say: bi('Так же отогните назад правый верхний угол корпуса.', 'Fold the top right corner of the body behind in the same way.'),
          check: bi('Купол срезан с обеих сторон одинаково.', 'The dome is cut off evenly on both sides.'),
        },
        {
          do: [mountain({ line: across(P.mid('left'), 0.88), moving: P.mid('left'), layers: 'all' })],
          say: bi('Отогните назад кончик левого нижнего угла, чтобы бочонок стал округлым и снизу.', 'Fold the tip of the bottom left corner behind, so that the barrel is rounded at the bottom too.'),
          check: bi('Левый нижний угол корпуса немного срезан.', 'The bottom left corner is slightly cut off.'),
        },
        {
          do: [mountain({ line: across(P.mid('bottom'), 0.88), moving: P.mid('bottom'), layers: 'all' })],
          say: bi('Так же отогните правый нижний угол. Дроид с клешнями готов.', 'Fold the bottom right corner behind in the same way. The droid with grippers is finished.'),
          check: bi('Корпус скруглён на всех четырёх углах, а по бокам и снизу выступают руки с клешнями и нога с носком.', 'The body is rounded at all four corners, and the arms with grippers and the foot with its toe stick out.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.pip-droid.v2 */ [[0.0121, 0.5354], [0.1464, 0.6697], [0.1464, 0.698], [0.302, 0.8536], [0.698, 0.8536], [0.8536, 0.698], [0.8536, 0.6697], [0.9879, 0.5354], [0.9879, 0.4646], [0.8536, 0.3303], [0.8536, 0.2313], [0.7687, 0.1464], [0.6131, 0.1464], [0.5424, 0.0757], [0.4576, 0.0757], [0.3869, 0.1464], [0.2313, 0.1464], [0.1464, 0.2313], [0.1464, 0.3303], [0.0121, 0.4646]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const pipDroidGallery = {
  slug: 'pip-droid',
  name: bi('Дроид Пип', 'Pip the Droid'),
  archetype: bi('маленький дроид-бочонок', 'a little barrel droid'),
  recognisedBy: bi(
    'Дроида узнают по приземистому оранжевому корпусу-бочонку, широкому серому забралу и одной ноге под корпусом.',
    'The droid is recognised by the squat orange barrel body, the wide grey visor and the single foot under the body.',
  ),
  rightsCheck: bi(
    'У Пипа нет бело-синего купола, панелей и линз, как у дроидов из фильмов. Он оранжевый, с одним забралом во всю ширину и руками по бокам, а имя придумано для курса.',
    'Pip has no white-and-blue dome, panels or lenses of film droids: it is orange, with one visor across the whole face and arms at the sides, and the name was invented for the course.',
  ),
  models: ['origami.model.pip-droid', 'origami.model.pip-droid.v2'],
};
