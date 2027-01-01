// Ehiroi (拾餌, "picking up food"), Hiden senbazuru orikata (Kyoto, 1797),
// Met 2013.824, image 8, left page. The plate draws a sheet whose height is
// one and a half times its width: a big square on top and a strip of two
// small squares below. The line between the big square and the left small
// square is a cut (切目) that stops short of the left edge, where the plate
// writes ツギ ("joint"); a second cut runs down between the two small
// squares to the bottom edge; the line above the right small square is
// dashed and marked 折目 ("fold"). The Kuwana society's photo of the model
// shows a big crane with a small crane at its beak.
//
// Geometry. The sheet is [0, 2/3] × [0, 1]: the big square BIG is
// [0, 2/3] × [1/3, 1], the small square SMALL is [0, 1/3]², the right small
// square is a flap that folds up onto BIG along y = 1/3 and is carried
// through every stage with BIG's creases reflected onto it (onFlap). The
// cranes stay joined by the bridge (0, 1/3)–(D, 1/3). BIG has the crane of
// crane.ts mirrored, so its beak corner is (0, 1/3); SMALL has the crane as
// it is, so its tail corner is (0, 1/3). With a single joint the flat
// placement of the second crane is free of the loop that stacks the cranes of
// Imoseyama and Inazuma: the bridge carries no crease, and the small crane
// lies beside the big one (checked over the eight placements of each crane,
// fb-ehi.ts in the build notes).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, cut, turnOver } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { collapseStage, diagonals, middles, onFlap, square, type Slit } from './_connected';
import { st, traditional } from './_kit';

const T = 1 / 3;
/** The uncut joint at the left edge: 3 % of the sheet's width, as on the plate. */
const D = 0.02;
/** Half the kerf of a cut: the cut down runs past the corner by this much, so the two cuts meet. */
const H = 0.0005;
const BIG = square([0, T], 2 * T, 0, true);
const SMALL = square([0, 0], T);
const SLITS: Slit[] = [
  [[T, -0.01], [T, T + H]],
  [[T, T], [D, T]],
];
const FIX: [number, number] = [0.0133, 0.973];
const flap = (n: number) => onFlap(n, BIG, [[T, T], [2 * T, 2 * T]], 'y', T, SLITS);
const stage = (n: number) => collapseStage(n, [BIG, SMALL], FIX, SLITS, flap(n));

export const ehiroi: ModelDef = {
  id: 'origami.model.ehiroi',
  title: bi('Эхирои', 'Ehiroi'),
  blurb: bi('Большой журавль наклонился к маленькому и держит его клювом: оба сложены из одного листа с двумя надрезами по книге 1797 года о тысяче журавлей.', 'A big crane bends down and holds a small crane in its beak: both are folded from one sheet with two cuts, after the 1797 book of a thousand cranes.'),
  origin: traditional(
    'Модель «Эхирои» (拾餌, «подбирающий корм») из книги «Хидэн сэмбадзуру ориката», вышедшей в Киото в 1797 году. На её странице нарисован лист в полтора раза выше своей ширины: сверху большой квадрат, снизу два маленьких. Левый маленький квадрат отрезан от большого, кроме узкой перемычки у левого края, которую книга подписывает словом «соединение», а правый остаётся соединён с большим по линии, отмеченной как линия сгиба. На фотографии общества «Кувана-но сэмбадзуру» маленький журавль сидит у клюва большого. Модели книги придумал Гидо Итиэн, настоятель храма Тёэн-дзи в Кувана.',
    'The Ehiroi model (拾餌, "picking up food") from Hiden senbazuru orikata, published in Kyoto in 1797. Its page draws a sheet one and a half times as tall as it is wide: a big square on top and two small squares below. The left small square is cut off from the big one except for a narrow bridge at the left edge, which the book labels "joint", and the right one stays joined to the big square along a line marked as a fold. On the photo of the Kuwana no Senbazuru society the small crane sits at the big crane\'s beak. The models of the book were designed by Gidō Ichien, abbot of the Chōen-ji temple in Kuwana.',
    ['met-senbazuru-1797', 'kuwana-gallery', 'kuwana-city', 'pphp-connected-cranes'],
  ),
  designNote: bi(
    'Книга не говорит, что делать с правым маленьким квадратом, и отмечает его край только как линию сгиба. В этой схеме он загибается на белую сторону большого квадрата и складывается вместе с ним, поэтому оказывается внутри большого журавля. Перемычка становится клювом большого журавля и хвостом маленького: так маленький журавль оказывается у клюва большого, как на фотографии общества «Кувана-но сэмбадзуру».',
    'The book does not say what to do with the right small square and marks its edge only as a fold line. In this diagram it folds onto the white side of the big square and is folded together with it, so it ends up inside the big crane. The bridge becomes the beak of the big crane and the tail of the small one: so the small crane ends up at the big crane\'s beak, as on the photo of the Kuwana no Senbazuru society.',
  ),
  catalog: {
    category: 'traditional',
    tags: ['crane', 'connected cranes', 'senbazuru', 'japan', 'cut', 'rokoan'],
    sheets: 1,
    bases: ['origami.base.preliminary', 'origami.base.bird'],
    techniques: ['origami.precrease', 'origami.petal-fold', 'origami.inside-reverse'],
  },
  paper: { shape: 'custom', polygon: [[0, 0], [2 * T, 0], [2 * T, 1], [0, 1]], sizeCm: [20, 30], front: 'paper.red', back: 'paper.white', kinds: ['washi', 'kami'], cuts: true },
  difficulty: 4,
  minutes: 35,
  steps: [
    st(
      [
        collapse({ cp: { creases: [{ a: [0, T], b: [2 * T, T], assign: 'F' }] }, fixed: P.paper(0.3, 0.8) }),
        cut({ from: P.now(T, -0.01), to: P.paper(T, T + H) }),
        cut({ from: P.now(T, T), to: P.paper(D, T) }),
      ],
      ['Положите лист белой стороной вверх, короткой стороной к себе. Проведите поперёк листа линию на высоте половины его ширины: выше неё лежит большой квадрат, ниже два маленьких. Разрежьте лист снизу вверх посередине до этой линии, а затем по линии влево, не дорезая её на два-три миллиметра до левого края.', 'Lay the sheet white side up, short side towards you. Draw a line across the sheet at a height of half its width: above it lies the big square, below it two small squares. Cut up the middle from the bottom edge to this line, and then along the line to the left, stopping two or three millimetres short of the left edge.'],
      ['Левый маленький квадрат держится за большой только перемычкой у левого края, а правый соединён с большим по всей своей верхней стороне.', 'The left small square holds on to the big one only by the bridge at the left edge, and the right one is joined to the big square along its whole upper side.'],
    ),
    st(
      collapse({ cp: { creases: [{ a: [T + H, T], b: [2 * T, T], assign: 'V' }] }, fixed: P.paper(0.3, 0.8) }),
      ['Загните правый маленький квадрат вверх на большой по линии, где они соединены. Книга отмечает эту линию как линию сгиба, поэтому её не режут.', 'Fold the right small square up onto the big one along the line where they are joined. The book marks this line as a fold, so it is not cut.'],
      ['Правый квадрат лежит на большом и закрывает его нижнюю правую четверть.', 'The right square lies on the big one and covers its lower right quarter.'],
    ),
    st(
      [...middles(BIG), ...middles(SMALL)],
      ['Сложите большой квадрат пополам по горизонтали и по вертикали и разверните, прижимая к нему загнутый квадрат. Так же наметьте средние линии маленького квадрата, не сгибая перемычку.', 'Fold the big square in half across and up and unfold, holding the folded square against it. Crease the middle lines of the small square the same way, without bending the bridge.'],
      ['На обоих квадратах видны две средние линии, а перемычка осталась ровной.', 'Both squares show two middle lines, and the bridge is still flat.'],
    ),
    st(turnOver(), ['Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.']),
    st(
      [...diagonals(BIG), ...diagonals(SMALL)],
      ['Сложите каждый квадрат по обеим диагоналям и разверните.', 'Fold each square along both diagonals and unfold.'],
      ['На каждом квадрате диагонали лежат впадинами, а средние линии гребнями.', 'On each square the diagonals are troughs and the middle lines are ridges.'],
    ),
    st(turnOver(), ['Переверните лист белой стороной вверх.', 'Turn the sheet white side up.']),
    st(
      stage(1),
      ['Сложите из каждого квадрата предварительную базовую форму, как в начале журавля. Загнутый квадрат складывается вместе с большим и уходит внутрь его формы.', 'Collapse each square into the preliminary base, as at the start of the crane. The folded square goes with the big one and ends up inside its base.'],
      ['Большая и маленькая предварительные базовые формы соединены перемычкой у своих углов.', 'The big and the small preliminary bases are joined by the bridge at their corners.'],
    ),
    st(
      stage(2),
      ['Сделайте из каждой формы базу «птица»: наметьте линии-змей и поднимите лепесток спереди и сзади.', 'Turn each base into the bird base: crease the kite lines and lift the petal at the front and at the back.'],
      ['Две базы «птица» соединены перемычкой у кончиков своих нижних углов.', 'Two bird bases are joined by the bridge at the tips of their lower points.'],
    ),
    st(
      stage(3),
      ['Сузьте нижние ноги обеих баз с обеих сторон, как в журавле.', 'Narrow the lower legs of both bases on both sides, as in the crane.'],
      ['У каждой базы две узкие ноги, и перемычка соединяет кончик ноги большой базы с кончиком ноги маленькой.', 'Each base has two narrow legs, and the bridge joins the tip of a leg of the big base with the tip of a leg of the small one.'],
    ),
    st(
      stage(4),
      ['Поднимите ноги внутренними обратными складками. У большого журавля нога с перемычкой станет шеей, а у маленького хвостом.', 'Raise the legs with inside reverse folds. On the big crane the leg with the bridge becomes the neck, and on the small crane it becomes the tail.'],
      ['У обоих журавлей шея и хвост поднялись между слоями тела.', 'On both cranes the neck and the tail rise between the layers of the body.'],
    ),
    st(
      stage(5),
      ['Отогните кончики шей внутренними обратными складками, чтобы получились головы. Клюв большого журавля остаётся соединён с хвостом маленького.', 'Bend the tips of the necks with inside reverse folds to make the heads. The beak of the big crane stays joined to the tail of the small one.'],
      ['У обоих журавлей есть головы, и маленький журавль висит у клюва большого.', 'Both cranes have heads, and the small crane hangs at the big crane\'s beak.'],
    ),
    st(
      stage(6),
      ['Опустите крылья обоих журавлей.', 'Fold down the wings of both cranes.'],
      ['Большой журавль наклонился к маленькому и держит его клювом за хвост.', 'The big crane bends down to the small one and holds it by the tail in its beak.'],
    ),
  ],
  final: { view: { yaw: 20, pitch: 25 } },
  expect: { flat: { silhouette: [[0.1952,0.9191], [0.1875,0.9377], [0.0893,1.0051], [0.264,1.0051], [0.2455,1.0127], [0.0158,1.0555], [-0.0051,1.0051], [-0.0555,0.9842], [-0.0232,0.8105], [-0.0484,0.8158], [-0.0584,0.8158], [-0.0442,0.8017], [-0.0184,0.7849], [-0.0051,0.7937], [0.0223,0.7824], [-0.036,0.7701], [-0.0431,0.763], [-0.0122,0.6883], [-0.0021,0.6883], [0.0478,0.7207], [0.0254,0.6667], [0.0299,0.6601], [0.045,0.6629], [0.0538,0.6665], [0.0538,0.6667], [0.0342,0.6667], [0.0852,0.745], [0.0659,0.7643], [0.0659,0.7916], [-0.0051,0.8067], [-0.0051,0.9107], [0.0623,0.8125], [0.0809,0.8048]], tol: 0.01 } },
};
