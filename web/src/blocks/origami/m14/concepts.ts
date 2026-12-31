// Concepts of module 14 «Проектирование по дереву: круги и реки» (course
// plan §6, row М14). Each is introduced in exactly one lesson of the module;
// the route-wide glossary scan is off, as in Kubernetes Deep Dive, because
// words like «дерево» and «река» are everyday words.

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

export const M14_CONCEPTS: Concept[] = [
  c('origami.tree', 'origami.tree', ['дерево модели', 'tree of a model'], [
    'Дерево модели — палочная фигура будущей модели, в которой каждая палочка имеет длину. Концы палочек, от которых больше ничего не отходит, называются листьями и становятся клапанами базы: ногами, усиками, хвостом. Палочки между развилками описывают тело, и их длины задают, на каком расстоянии друг от друга растут клапаны.',
    'The tree of a model is a stick figure of the model to be, in which every stick has a length. The ends of sticks from which nothing else grows are called leaves, and they become the flaps of the base: legs, antennae, a tail. The sticks between branchings describe the body, and their lengths set how far apart the flaps grow.',
  ], { ru: ['дерева модели', 'дереву модели', 'деревом модели', 'деревья моделей'], en: ['trees of models'] }),
  c('origami.uniaxial-base', 'origami.tree', ['одноосная база', 'uniaxial base'], [
    'Одноосная база — база, все клапаны которой лежат вдоль одной прямой, оси, и складываются к ней как веер. Если смотреть на такую базу сверху, её тень совпадает с деревом модели: каждый клапан проецируется в палочку своей длины. Журавлиная база «птица» — простейший пример одноосной базы, и метод кругов и рек проектирует такие базы.',
    'A uniaxial base is a base whose flaps all lie along one straight line, the axis, and fold up against it like a fan. Seen from above, the shadow of such a base is the tree of the model: every flap projects to a stick of its own length. The bird base of the crane is the simplest uniaxial base, and the circle and river method designs bases of this kind.',
  ], { ru: ['одноосной базы', 'одноосную базу', 'одноосной базе', 'одноосные базы', 'одноосных баз'], en: ['uniaxial bases'] }),
  c('origami.circle-packing', 'origami.circles', ['упаковка кругов', 'circle packing'], [
    'Упаковка кругов — расстановка на квадрате кругов, по одному на каждый клапан, без перекрытий. Радиус круга равен длине клапана, а центр отмечает точку бумаги, которая станет кончиком клапана. Круги могут выходить за край листа, но центры обязаны оставаться на бумаге.',
    'A circle packing is an arrangement of circles on the square, one per flap, with no overlaps. The radius of a circle equals the length of its flap, and the centre marks the point of the paper that becomes the tip of the flap. Circles may overhang the edge of the sheet, but the centres must stay on the paper.',
  ], { ru: ['упаковки кругов', 'упаковку кругов', 'упаковкой кругов', 'упаковке кругов', 'упаковки'], en: ['circle packings'] }),
  c('origami.scale-of-base', 'origami.circles', ['масштаб базы', 'scale of the base'], [
    'Масштаб базы — число, которое переводит длины дерева в длины на бумаге: палочка длины 1 становится клапаном длины m в долях стороны квадрата. Чем больше масштаб, тем крупнее и толще выходит модель из того же листа. Масштаб упаковки равен наименьшему отношению расстояния между центрами кругов к длине пути между их листьями по дереву.',
    'The scale of the base is the number that turns lengths of the tree into lengths on the paper: a stick of length 1 becomes a flap of length m, measured in sides of the square. The larger the scale, the bigger and thicker the model that comes out of the same sheet. The scale of a packing is the smallest ratio of the distance between two circle centres to the length of the path between their leaves along the tree.',
  ], { ru: ['масштаба базы', 'масштабу базы', 'масштабом базы', 'масштабе базы'], en: [] }),
  c('origami.river', 'origami.rivers', ['река', 'river'], [
    'Река — полоса постоянной ширины на узоре складок, которая соответствует внутренней палочке дерева, то есть отрезку тела между двумя развилками. Ширина реки равна длине этой палочки в масштабе базы. Река огибает круги и отделяет одну группу клапанов от другой, так что клапаны по разные стороны реки растут на расстоянии длины этого отрезка тела.',
    'A river is a band of constant width in the crease pattern that stands for an inner stick of the tree, a stretch of body between two branchings. The width of the river is the length of that stick at the scale of the base. A river winds between circles and separates one group of flaps from another, so the flaps on its two sides grow that stretch of body apart.',
  ], { ru: ['реки', 'реку', 'рекой', 'реке', 'реки', 'рек', 'рекам', 'реками'], en: ['rivers'] }),
  c('origami.active-path', 'origami.active-paths', ['активный путь', 'active path'], [
    'Активный путь — пара клапанов, круги которых касаются: расстояние между центрами на бумаге в точности равно длине пути между листьями по дереву, умноженной на масштаб. На отрезке активного пути после складывания вся бумага ложится на ось базы, поэтому эти отрезки становятся складками-осями и делят квадрат на многоугольники.',
    'An active path is a pair of flaps whose circles touch: the distance between the centres on the paper is exactly the length of the path between the leaves along the tree, times the scale. All of the paper along an active path lands on the axis of the base when folded, so these segments become axial creases and cut the square into polygons.',
  ], { ru: ['активного пути', 'активному пути', 'активным путём', 'активном пути', 'активные пути', 'активных путей', 'активными путями'], en: ['active paths'] }),
  c('origami.molecule', 'origami.active-paths', ['молекула складок', 'crease molecule'], [
    'Молекула складок — готовый узор складок, который заполняет один многоугольник активных путей и складывает его в кусок одноосной базы. Для треугольника это молекула «заячье ухо»: три биссектрисы углов встречаются в центре вписанной окружности. Для многоугольников с большим числом сторон Роберт Ланг описал универсальную молекулу: стороны сдвигают внутрь, пока многоугольник не распадётся на меньшие или не стянется в точку.',
    'A crease molecule is a ready-made crease pattern that fills one polygon of active paths and folds it into a piece of a uniaxial base. For a triangle it is the rabbit-ear molecule: the three angle bisectors meet at the centre of the inscribed circle. For polygons with more sides Robert Lang described the universal molecule: the sides are moved inward until the polygon splits into smaller ones or shrinks to a point.',
  ], { ru: ['молекулы складок', 'молекулу складок', 'молекулой складок', 'молекулы', 'молекулу', 'молекулой', 'молекул'], en: ['crease molecules', 'molecules'] }),
];
