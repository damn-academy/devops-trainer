// Concepts of module 13 «Построения складыванием» (plan §6, row М13). Each
// is introduced by one lesson of the module; the seven operations are seven
// concepts of lesson origami.axioms under the common concept
// origami.huzita-justin. Everyday words («складка», «угол») are not
// scanned; the terms below appear in the prose only from their lessons on.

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

export const M13_CONCEPTS: Concept[] = [
  c('origami.huzita-justin', 'origami.axioms', ['операции Худзиты — Жюстена', 'Huzita–Justin operations'], [
    'Семь способов провести одну складку, совмещая уже существующие точки и линии листа: через две точки, точку на точку, линию на линию, перпендикуляр через точку, точку на линию через другую точку, две точки на две линии сразу и точку на линию поперёк другой линии. Роберт Ланг доказал, что других способов определить одну складку такими совмещениями нет.',
    'The seven ways to make one fold by aligning points and lines already on the sheet: through two points, a point onto a point, a line onto a line, a perpendicular through a point, a point onto a line through another point, two points onto two lines at once, and a point onto a line across another line. Robert Lang proved that no other alignments define a single fold.',
  ]),
  c('origami.o1', 'origami.axioms', ['операция О1', 'operation O1'], [
    'Через две точки проходит одна и только одна складка. Это бумажный аналог линейки: прямую через две точки.',
    'Exactly one fold passes through two points. It is the paper counterpart of the straightedge: the line through two points.',
  ]),
  c('origami.o2', 'origami.axioms', ['операция О2', 'operation O2'], [
    'Одну точку можно положить на другую единственной складкой; это серединный перпендикуляр к отрезку между ними.',
    'One point can be laid on another by exactly one fold; it is the perpendicular bisector of the segment between them.',
  ]),
  c('origami.o3', 'origami.axioms', ['операция О3', 'operation O3'], [
    'Одну линию можно положить на другую. Если линии пересекаются, складка идёт по одной из двух биссектрис угла между ними; если они параллельны, складка проходит посередине.',
    'One line can be laid on another. If the lines cross, the fold runs along one of the two bisectors of the angle between them; if they are parallel, the fold runs halfway between them.',
  ]),
  c('origami.o4', 'origami.axioms', ['операция О4', 'operation O4'], [
    'Через точку проходит одна и только одна складка, перпендикулярная данной линии: руками её делают, складывая линию саму на себя.',
    'Exactly one fold passes through a point perpendicular to a given line: by hand you make it by folding the line onto itself.',
  ]),
  c('origami.o5', 'origami.axioms', ['операция О5', 'operation O5'], [
    'Складка через точку q, которая кладёт точку p на линию. Образ p лежит на окружности с центром q, поэтому решений не больше двух: О5 делает работу циркуля.',
    'A fold through a point q that lays a point p on a line. The image of p lies on the circle centred at q, so there are at most two solutions: O5 does the compass’s job.',
  ]),
  c('origami.o6', 'origami.axioms', ['операция О6', 'operation O6'], [
    'Складка, которая одновременно кладёт точку p1 на линию l1 и точку p2 на линию l2. Условие сводится к уравнению третьей степени, поэтому решений бывает до трёх, и эта операция делает бумагу сильнее циркуля и линейки.',
    'A fold that lays a point p1 on a line l1 and a point p2 on a line l2 at the same time. The condition comes down to an equation of the third degree, so there can be up to three solutions, and this operation is what makes paper stronger than compass and straightedge.',
  ]),
  c('origami.o7', 'origami.axioms', ['операция О7', 'operation O7'], [
    'Складка, перпендикулярная линии l2, которая кладёт точку p на линию l1. Такая складка существует не всегда, а если существует, то одна.',
    'A fold perpendicular to a line l2 that lays a point p on a line l1. Such a fold does not always exist, and when it does, it is unique.',
  ]),
  c('origami.haga-theorems', 'origami.haga', ['теоремы Хаги', 'Haga’s theorems'], [
    'Кадзуо Хага описал складки, которые делят сторону квадрата на рациональные доли без измерений. В первой теореме правый нижний угол кладут на точку верхней стороны, которая отстоит на x от правого верхнего угла, и сложенный нижний край отмечает на левой стороне точку на расстоянии 2x/(1 + x) от левого верхнего угла; при x = 1/2 это 2/3.',
    'Kazuo Haga described folds that divide the side of a square into rational fractions without measuring. In the first theorem the bottom right corner is laid on a point of the top side x away from the top right corner, and the folded bottom edge marks a point on the left side 2x/(1 + x) below the top left corner; for x = 1/2 that is 2/3.',
  ], { ru: ['теорема Хаги', 'теоремы Хаги', 'теореме Хаги', 'теорему Хаги'], en: ['Haga’s theorem'] }),
  c('origami.ruler-compass-limits', 'origami.limits', ['пределы циркуля и линейки', 'limits of compass and straightedge'], [
    'Циркуль и линейка строят только числа, которые получаются из данных сложением, вычитанием, умножением, делением и квадратными корнями. Поэтому ими нельзя построить ∛2 и cos 20°: эти числа — корни неприводимых кубических уравнений. Пьер Ванцель доказал это в 1837 году.',
    'Compass and straightedge construct only numbers obtained from the given ones by addition, subtraction, multiplication, division and square roots. So they cannot construct ∛2 or cos 20°: these numbers are roots of irreducible cubic equations. Pierre Wantzel proved this in 1837.',
  ]),
  c('origami.angle-trisection', 'origami.trisection', ['трисекция угла', 'angle trisection'], [
    'Деление угла на три равные части. Циркулем и линейкой оно невозможно для произвольного угла, а складкой Хисаси Абэ, описанной в 1980 году, делается для любого острого угла.',
    'Dividing an angle into three equal parts. Compass and straightedge cannot do it for an arbitrary angle, and Hisashi Abe’s fold, reported in 1980, does it for any acute angle.',
  ], { ru: ['трисекции угла', 'трисекцию угла', 'трисекцией угла', 'трисекция', 'трисекции', 'трисекцию'], en: ['trisection', 'trisect'] }),
  c('origami.doubling-cube', 'origami.cube-root', ['удвоение куба', 'doubling the cube'], [
    'Древняя задача построить ребро куба вдвое большего объёма, то есть отрезок в ∛2 раз длиннее данного. Циркулем и линейкой она не решается, а складкой Петера Мессера (1986) решается одним движением на листе, разделённом на трети.',
    'The ancient problem of constructing the edge of a cube of twice the volume, that is, a segment ∛2 times as long as a given one. Compass and straightedge cannot solve it, and Peter Messer’s fold (1986) solves it in one move on a sheet divided into thirds.',
  ], { ru: ['удвоения куба', 'удвоению куба', 'удвоением куба'], en: ['double the cube'] }),
  c('origami.beloch-fold', 'origami.beloch', ['складка Белох', 'Beloch fold'], [
    'Складка, которая одновременно кладёт две точки на две линии, то есть операция О6, использованная для решения уравнения. Маргерита Пьяццолла Белох показала в 1936 году, что так решается любое кубическое уравнение.',
    'A fold that lays two points on two lines at once, that is, operation O6 used to solve an equation. Margherita Piazzolla Beloch showed in 1936 that any cubic equation is solved this way.',
  ]),
  c('origami.cubic-equation', 'origami.beloch', ['кубическое уравнение', 'cubic equation'], [
    'Уравнение вида a3·x³ + a2·x² + a1·x + a0 = 0. У него один или три вещественных корня, и в общем случае они не выражаются одними квадратными корнями, поэтому циркулю и линейке недоступны.',
    'An equation of the form a3·x³ + a2·x² + a1·x + a0 = 0. It has one, two (if a root is repeated) or three real roots, and in general they are not expressed by square roots alone, which puts them beyond compass and straightedge.',
  ], { ru: ['кубического уравнения', 'кубическому уравнению', 'кубические уравнения', 'кубических уравнений', 'кубическим уравнением'], en: ['cubic equations', 'cubic'] }),
  c('origami.lill-method', 'origami.beloch', ['метод Лилля', 'Lill’s method'], [
    'Способ, который в 1867 году придумал австрийский инженер Эдуард Лилль: коэффициенты уравнения откладывают ломаной с поворотами налево на 90°, а корень находят как ломаную с прямыми углами, которая отражается от её звеньев и приходит в конец; корень равен −tg начального угла.',
    'A method devised in 1867 by the Austrian engineer Eduard Lill: the coefficients of the equation are laid off as a path turning left by 90°, and a root is found as a right-angled path that bounces off its segments and arrives at the end; the root is −tan of the starting angle.',
  ], { ru: ['метода Лилля', 'методу Лилля', 'методом Лилля', 'путь Лилля', 'пути Лилля'], en: ['Lill’s path'] }),
  c('origami.heptagon', 'origami.heptagon', ['правильный семиугольник', 'regular heptagon'], [
    'Многоугольник с семью равными сторонами и углами. По теореме Гаусса — Ванцеля его нельзя построить циркулем и линейкой, а складками можно, потому что число 2cos(2π/7) — корень кубического уравнения x³ + x² − 2x − 1 = 0.',
    'A polygon with seven equal sides and angles. By the Gauss–Wantzel theorem it cannot be constructed with compass and straightedge, but it can be folded, because 2cos(2π/7) is a root of the cubic x³ + x² − 2x − 1 = 0.',
  ], { ru: ['правильного семиугольника', 'правильный семиугольник', 'семиугольник', 'семиугольника'], en: ['heptagon'] }),
];
