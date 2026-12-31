// Concepts introduced in module 8 (plan §6, row М8). The shared registry
// blocks/origami/concepts.ts takes them with one appended line.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

export const M08_CONCEPTS: Concept[] = [
  {
    id: 'origami.platonic-solids',
    term: bi('правильный многогранник', 'Platonic solid'),
    short: bi(
      'Выпуклый многогранник, все грани которого — одинаковые правильные многоугольники, а в каждой вершине сходится одно и то же число граней; таких тел ровно пять.',
      'A convex polyhedron whose faces are all the same regular polygon, with the same number of faces meeting at every vertex; there are exactly five.',
    ),
    introducedIn: 'origami.platonic',
    forms: { ru: ['правильные многогранники', 'правильных многогранников', 'правильного многогранника', 'правильным многогранником', 'правильными многогранниками'], en: ['Platonic solids', 'regular polyhedron', 'regular polyhedra'] },
  },
  {
    id: 'origami.euler-formula',
    term: bi('формула Эйлера', 'Euler\'s formula'),
    short: bi(
      'У любого выпуклого многогранника число вершин минус число рёбер плюс число граней равно двум: V − E + F = 2.',
      'For every convex polyhedron the number of vertices minus the number of edges plus the number of faces is two: V − E + F = 2.',
    ),
    introducedIn: 'origami.euler',
    forms: { ru: ['формулы Эйлера', 'формуле Эйлера', 'формулу Эйлера', 'формулой Эйлера'], en: ['Euler formula'] },
  },
  {
    id: 'origami.dual-polyhedron',
    term: bi('двойственный многогранник', 'dual polyhedron'),
    short: bi(
      'Многогранник, вершины которого стоят в центрах граней исходного многогранника: число вершин и граней у них меняется местами, а число рёбер совпадает.',
      'A polyhedron whose vertices stand over the face centres of the original: the numbers of vertices and faces swap, and the number of edges is the same.',
    ),
    introducedIn: 'origami.stellation',
    forms: { ru: ['двойственного многогранника', 'двойственные многогранники', 'двойственным', 'двойственное тело', 'двойственные тела', 'двойник', 'двойника', 'двойники'], en: ['dual polyhedra', 'dual solid', 'dual solids'] },
  },
  {
    id: 'origami.business-card-cube',
    term: bi('куб из визиток', 'business-card cube'),
    short: bi(
      'Традиционный куб из шести визитных карточек: у каждой загнуты концы так, что середина стала квадратом, и клапаны одних карточек держат грани других.',
      'The traditional cube of six business cards: each has its ends folded so that the middle becomes a square, and the flaps of some cards hold the faces of others.',
    ),
    introducedIn: 'origami.business-card',
    forms: { ru: ['куба из визиток', 'кубы из визиток', 'кубов из визиток', 'куб из визитных карточек'], en: ['business-card cubes', 'business card cube'] },
  },
  {
    id: 'origami.three-colouring',
    term: bi('раскраска в три цвета', 'three-colouring'),
    short: bi(
      'Раскраска модулей тремя цветами, при которой у каждой пирамидки сборки все три модуля разного цвета; для звезды на октаэдре и шара на икосаэдре из модулей Сонобе она существует.',
      'A colouring of the units in three colours in which the three units of every pyramid of the assembly differ; it exists for the Sonobe octahedron and icosahedron.',
    ),
    introducedIn: 'origami.three-colouring',
    forms: { ru: ['раскраски в три цвета', 'раскраску в три цвета', 'раскраской в три цвета'], en: ['three colouring', 'three-colourings'] },
  },
  {
    id: 'origami.stellation',
    term: bi('звёздчатая форма', 'stellation'),
    short: bi(
      'Тело, которое получается, если продолжать грани или рёбра многогранника, пока они снова не встретятся: так Кеплер получил звёздчатый октаэдр из октаэдра.',
      'The solid obtained by extending the faces or edges of a polyhedron until they meet again: this is how Kepler obtained the stella octangula from the octahedron.',
    ),
    introducedIn: 'origami.stellation',
    forms: { ru: ['звёздчатые формы', 'звёздчатой формы', 'звёздчатую форму', 'звёздчатых форм'], en: ['stellations', 'stellated'] },
  },
];
