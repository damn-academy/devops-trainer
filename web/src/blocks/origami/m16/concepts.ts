// Concepts of module 16 «Один разрез, жёсткое оригами и киригами» (course plan
// §6, row М16). Each is introduced in exactly one lesson of the module. The
// route-wide glossary scan is off: the order inside the course is checked by
// the lesson's introduces/uses.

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

export const M16_CONCEPTS: Concept[] = [
  c('origami.fold-and-cut-theorem', 'origami.fold-and-cut', ['теорема об одном разрезе', 'fold-and-cut theorem'], [
    'Теорема об одном разрезе утверждает, что любой рисунок из прямых отрезков на листе (многоугольник, несколько многоугольников, вложенные фигуры и даже отдельные отрезки) можно получить так: сложить лист плоско и сделать один полный прямой разрез. Доказали её в 1998 году двумя способами: Эрик и Мартин Демейны с Анной Любив через прямой скелет и Маршалл Берн, Эрик Демейн, Дэвид Эппстайн и Барри Хейз через упаковку кругов.',
    'The fold-and-cut theorem states that any drawing made of straight segments on a sheet (a polygon, several polygons, nested shapes and even separate segments) can be produced like this: fold the sheet flat and make one complete straight cut. It was proven in 1998 in two ways: by Erik and Martin Demaine with Anna Lubiw through the straight skeleton, and by Marshall Bern, Erik Demaine, David Eppstein and Barry Hayes through disk packing.',
  ], { ru: ['теоремы об одном разрезе', 'теореме об одном разрезе', 'теорему об одном разрезе', 'теоремой об одном разрезе'], en: [] }),
  c('origami.straight-skeleton', 'origami.fold-and-cut', ['прямой скелет', 'straight skeleton'], [
    'Прямой скелет многоугольника — след, который оставляют его вершины, когда все стороны одновременно и с одной скоростью сдвигаются внутрь, оставаясь параллельными себе. Вершины идут по биссектрисам углов, стороны укорачиваются и исчезают, фигура распадается на части, пока не стянется в точки и отрезки. Линии этого следа и становятся главными складками в доказательстве теоремы об одном разрезе: при сложении по ним все стороны фигуры ложатся на одну прямую.',
    'The straight skeleton of a polygon is the trace its vertices leave when all sides move inwards at the same time and at the same speed, staying parallel to themselves. The vertices travel along the angle bisectors, sides shorten and vanish, and the shape splits into parts until it shrinks to points and segments. The lines of this trace become the main creases in the proof of the fold-and-cut theorem: folded along them, all sides of the shape come to lie on one line.',
  ], { ru: ['прямого скелета', 'прямому скелету', 'прямым скелетом', 'прямом скелете'], en: ['straight skeletons'] }),
  c('origami.rigid-origami', 'origami.rigid', ['жёсткое оригами', 'rigid origami'], [
    'Жёсткое оригами — складывание, при котором грани между складками остаются плоскими на всём пути от листа до сложенной формы, а двигаются только сами складки, как шарниры. Так складываются листы металла, пластика и солнечные панели, которые нельзя изогнуть. Складка Миуры складывается жёстко, у неё одна степень свободы: угол одной складки задаёт положение всех остальных. Многие привычные модели и базы так не складываются, потому что по дороге бумага на время прогибается.',
    'Rigid origami is folding in which the faces between creases stay flat all the way from the sheet to the folded shape, and only the creases themselves move, like hinges. Sheets of metal and plastic and solar panels, which cannot bend, fold this way. The Miura fold folds rigidly and has one degree of freedom: the angle of one crease sets the position of all the others. Many familiar models and bases do not fold this way, because the paper bends for a while on the way.',
  ], { ru: ['жёсткого оригами', 'жёсткому оригами', 'жёстким оригами', 'жёстком оригами'], en: [] }),
  c('origami.yoshimura-pattern', 'origami.yoshimura', ['паттерн Ёсимуры', 'Yoshimura pattern'], [
    'Паттерн Ёсимуры — узор из одинаковых ромбов, каждый из которых разделён складкой на два треугольника. В него сминается тонкостенный цилиндр, например банка, когда его сжимают вдоль оси: стенка теряет устойчивость и прогибается внутрь ромбами. Японский инженер Ёсимару Ёсимура описал эту форму математически, английский перевод его работы вышел в 1955 году. Жёстко узор не складывается: при сжатии грани должны растягиваться, поэтому цилиндр переходит в него рывком, при потере устойчивости.',
    'The Yoshimura pattern is a pattern of identical rhombi, each divided by a crease into two triangles. A thin-walled cylinder, a can for example, crumples into it when compressed along its axis: the wall loses stability and buckles inwards in rhombi. The Japanese engineer Yoshimaru Yoshimura described this shape mathematically; the English translation of his work came out in 1955. The pattern does not fold rigidly: under compression the faces would have to stretch, so the cylinder passes into it with a jump, when it loses stability.',
  ], { ru: ['паттерна Ёсимуры', 'паттерну Ёсимуры', 'паттерном Ёсимуры', 'паттерне Ёсимуры'], en: [] }),
  c('origami.kirigami', 'origami.kirigami', ['киригами', 'kirigami'], [
    'Киригами — складывание с разрезами: кроме складок, на листе делают надрезы, и лист превращается в объёмную форму без клея. Название составлено из японских слов «кири» (резать) и «ками» (бумага). Самый известный пример — открытка-раскладушка, у которой при раскрытии поднимается объёмная фигура. Инженеры используют киригами, чтобы делать растяжимые материалы: ряды надрезов позволяют жёсткому листу удлиняться во много раз.',
    'Kirigami is folding with cuts: besides creases, the sheet gets slits, and it turns into a three-dimensional shape without glue. The name is made from the Japanese words kiri (to cut) and kami (paper). The best-known example is the pop-up card, in which a three-dimensional figure rises as the card opens. Engineers use kirigami to make stretchable materials: rows of slits let a stiff sheet lengthen many times over.',
  ], { ru: [], en: [] }),
];
