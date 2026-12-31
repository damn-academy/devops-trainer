// Concepts of module 3 «Модули: Сонобе и кусудама» (plan §6, row М3). Each
// is introduced by exactly one lesson of the module; the course concept list
// (blocks/origami/concepts.ts, package P0) takes them from here.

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

export const M03_CONCEPTS: Concept[] = [
  c('origami.unit', 'origami.unit-idea', ['модуль', 'unit'],
    ['Модуль — одна из одинаковых деталей, сложенных каждая из своего листа; из нескольких модулей собирают модель без клея.', 'A unit is one of several identical pieces, each folded from its own sheet; several units are assembled into a model without glue.'],
    { ru: ['модуля', 'модулю', 'модулем', 'модуле', 'модули', 'модулей', 'модулям', 'модулями', 'модулях'], en: ['units'] }),
  c('origami.tab-pocket', 'origami.unit-idea', ['клапан и карман', 'tab and pocket'],
    ['Клапан модуля входит в карман соседнего модуля, то есть в щель между его слоями, и держится трением бумаги о бумагу.', 'A unit’s tab goes into a neighbour’s pocket, the slit between its layers, and is held there by paper rubbing on paper.'],
    { ru: ['карман', 'кармана', 'карманы', 'карманов', 'карманах'], en: ['pocket', 'pockets', 'tab', 'tabs'] }),
  c('origami.sonobe-unit', 'origami.sonobe', ['модуль Сонобе', 'Sonobe unit'],
    ['Модуль Сонобе — параллелограмм с углами 45° и 135°, у которого два клапана на концах и два кармана в квадрате посередине; из таких модулей собирают кубы, звёзды и шары.', 'The Sonobe unit is a parallelogram with angles of 45° and 135°, with two tabs at its ends and two pockets in the square in its middle; cubes, stars and balls are assembled from such units.'],
    { ru: ['модуля Сонобе', 'модулем Сонобе', 'модули Сонобе', 'модулей Сонобе'], en: ['Sonobe units'] }),
  c('origami.polyhedron-edge-vertex-face', 'origami.polyhedra-first', ['вершины, рёбра и грани', 'vertices, edges and faces'],
    ['Многогранник ограничен плоскими гранями; две грани сходятся по ребру, а рёбра сходятся в вершинах. В модульной сборке по числу рёбер или граней считают, сколько нужно модулей.', 'A polyhedron is bounded by flat faces; two faces meet along an edge, and edges meet at vertices. In a modular assembly the number of edges or faces tells how many units are needed.'],
    { ru: ['грань', 'грани', 'граней', 'ребро', 'ребра', 'рёбра', 'рёбер', 'вершина', 'вершины', 'вершин', 'многогранник', 'многогранника', 'многогранники'], en: ['face', 'faces', 'edge', 'edges', 'vertex', 'vertices', 'polyhedron', 'polyhedra'] }),
  c('origami.assembly-map', 'origami.polyhedra-first', ['сборочная карта', 'assembly map'],
    ['Сборочная карта показывает, какой модуль ложится на какое ребро или грань многогранника и в чей карман входит каждый клапан.', 'An assembly map shows which unit lies on which edge or face of the polyhedron and whose pocket each tab goes into.'],
    { ru: ['сборочной карты', 'сборочную карту', 'сборочной карте'], en: ['assembly maps'] }),
  c('origami.colouring-rule', 'origami.colouring', ['правило раскраски', 'colouring rule'],
    ['Правило раскраски говорит, где в сборке должны стоять модули разных цветов, например: в каждой пирамиде звезды встречаются три разных цвета.', 'A colouring rule says where units of different colours must go in an assembly, for example: every pyramid of the star shows three different colours.'],
    { ru: ['правила раскраски', 'правилу раскраски', 'раскраска', 'раскраски', 'раскраску'], en: ['colouring', 'colouring rules'] }),
  c('origami.kusudama', 'origami.kusudama', ['кусудама', 'kusudama'],
    ['Кусудама — бумажный шар из одинаковых деталей; в старой Японии так называли шар с благовониями, а сегодня кусудаму складывают как украшение.', 'A kusudama is a paper ball of identical pieces; in old Japan the name meant a ball of incense, and today a kusudama is folded as a decoration.'],
    { ru: ['кусудамы', 'кусудаму', 'кусудамой', 'кусудаме', 'кусудам'], en: ['kusudamas'] }),
];
