// Concepts of module 4 «Новогодняя мастерская» (COURSE-PLAN.ru.md §6, row М4).
// Each is introduced in exactly one lesson of this module; the course list
// (blocks/origami/concepts.ts, owned by P0) takes M04_CONCEPTS with one line.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M04_CONCEPTS: Concept[] = [
  c('origami.pentagon-from-square', 'origami.polygons', ['пятиугольник из квадрата', 'pentagon from a square'], [
    'Правильный пятиугольник получают из квадрата складыванием: лист складывают пополам и делят развёрнутый угол в 180° у середины сгиба на пять углов по 36°, а потом отрезают лишнее одним прямым разрезом или подворачивают его. Точный угол в 36° строят от золотого сечения, которое складывается из диагонали прямоугольника 1 × 2.',
    'A regular pentagon is made from a square by folding: the sheet is folded in half and the straight angle of 180° at the middle of the fold is divided into five angles of 36°, after which the excess is cut away with one straight cut or folded under. The exact 36° angle is built from the golden ratio, which is folded from the diagonal of a 1 × 2 rectangle.',
  ], { ru: ['пятиугольника из квадрата', 'пятиугольник из квадрата'], en: ['pentagons from a square'] }),
  c('origami.hexagon-from-square', 'origami.polygons', ['шестиугольник из квадрата', 'hexagon from a square'], [
    'Правильный шестиугольник получают из квадрата, построив угол в 60°: угол квадрата кладут на среднюю линию так, чтобы складка прошла через соседний угол. Шесть углов по 60° вокруг центра дают шестиугольник и все шестилучевые модели: снежинки и звёзды.',
    'A regular hexagon is made from a square by building a 60° angle: a corner of the square is laid on the centre crease so that the fold passes through the neighbouring corner. Six 60° angles around the centre give the hexagon and every six-pointed model: snowflakes and stars.',
  ], { ru: ['шестиугольника из квадрата'], en: ['hexagons from a square'] }),
  c('origami.strip-folding', 'origami.stars', ['складывание полоски', 'strip folding'], [
    'Складывание полоски — работа с длинным узким листом, у которого длина во много раз больше ширины. Полоску не делят на клапаны, как квадрат, а завязывают, оборачивают вокруг уже сложенной части или перегибают под углом; так складывают звезду удачи и рождественскую трость, у которой квадрат сначала складывают в узкую полосу.',
    'Strip folding is working with a long narrow sheet whose length is many times its width. A strip is not divided into flaps like a square: it is knotted, wrapped round the part already folded or bent at an angle; this is how the lucky star is folded, and the candy cane, whose square is first folded into a narrow strip.',
  ], { ru: ['полоски', 'полоску', 'полосок'], en: ['strips', 'strip'] }),
  c('origami.lock', 'origami.decorations', ['замок модели', 'lock'], [
    'Замок — складка, которая держит модель собранной без клея: угол заправлен под клапан, клапан вставлен в карман, конец полоски заведён под слой. Замок держится трением бумаги о бумагу, поэтому он надёжен, только когда складки острые и клапан входит в карман на всю глубину.',
    'A lock is a fold that keeps a model together without glue: a corner tucked under a flap, a flap pushed into a pocket, the end of a strip slipped under a layer. A lock holds by the friction of paper on paper, so it is reliable only when the creases are sharp and the flap goes all the way into its pocket.',
  ], { ru: ['замка', 'замком', 'замки', 'замков'], en: ['locks'] }),
  c('origami.fold-and-cut-practice', 'origami.snowflakes', ['складывание с одним разрезом', 'fold and cut'], [
    'Складывание с одним разрезом — приём, при котором лист складывают плоско, делают один прямой разрез ножницами и разворачивают: из одного разреза выходит снежинка, звезда или многоугольник. Математики доказали, что так можно вырезать любую фигуру с прямыми сторонами; доказательство разбирает модуль 16.',
    'Fold and cut is a technique in which a sheet is folded flat, cut once in a straight line and unfolded: one cut gives a snowflake, a star or a polygon. Mathematicians have proved that any shape with straight sides can be cut out this way; module 16 goes through the proof.',
  ], { ru: ['одним разрезом', 'одного разреза'], en: ['fold-and-cut'] }),
  c('origami.garland', 'origami.decorations', ['гирлянда', 'garland'], [
    'Гирлянда в оригами — цепочка одинаковых моделей на нитке, закреплённых без клея: модели надевают на нитку через сгиб или загибают вокруг неё полоску бумаги. Расстояние между моделями держат узелки или бусины на нитке.',
    'A garland in origami is a chain of identical models on a thread, fixed without glue: the models are threaded through a fold or a strip of paper is folded round the thread. Knots or beads on the thread keep the spacing between the models.',
  ], { ru: ['гирлянды', 'гирлянду', 'гирляндой', 'гирлянд'], en: ['garlands'] }),
  c('origami.paper-weaving', 'origami.decorations', ['плетение из бумаги', 'paper weaving'], [
    'Плетение из бумаги соединяет детали так же, как ткацкий станок соединяет нитки: сложенная пополам полоска раскрывается, и в неё продевают полоску соседней детали. Каждая полоска оказывается зажата слоями соседней, и модель держится трением без клея; так плетут рождественское сердечко из двух деталей с надрезами и узел звезды Фрёбеля из четырёх полосок.',
    'Paper weaving joins pieces the way a loom joins threads: a strip folded in half is opened, and a strip of the neighbouring piece is passed into it. Each strip is gripped by the layers of its neighbour, and the model holds by friction without glue; this is how the Christmas heart is woven from two slit pieces and the knot of the Fröbel star from four strips.',
  ], { ru: ['плетения из бумаги', 'плетение', 'плетения'], en: ['weaving', 'woven'] }),
];
