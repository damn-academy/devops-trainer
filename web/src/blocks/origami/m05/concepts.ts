// Concepts of module 5 «Техника: точность, утапливание, сложные приёмы»
// (plan §6, М5). Everyday words such as «точность» and «ступенька» are also
// ordinary Russian, so the glossary scan is off; the order inside the course
// is kept by introducedIn and the lessons' introduces/uses.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string]): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
});

export const M05_CONCEPTS: Concept[] = [
  c('origami.reference-point', 'origami.accuracy', ['опорная точка как система', 'reference point system'], [
    'Каждая складка модели строится от точек и линий, которые уже есть на листе, поэтому точность одной складки переходит во все следующие.',
    'Every fold of a model is built from points and lines already on the sheet, so the accuracy of one fold carries into all the folds that follow.',
  ]),
  c('origami.accuracy', 'origami.accuracy', ['точность складывания', 'folding accuracy'], [
    'Насколько точно складка проходит через свои опорные точки; ошибка в начале схемы растёт с каждым шагом, который на неё опирается.',
    'How exactly a fold passes through its reference points; an error early in a diagram grows with every step that builds on it.',
  ]),
  c('origami.blintz-base', 'origami.blintz-windmill-cupboard', ['блинчик', 'blintz base'], [
    'Квадрат, у которого все четыре угла загнуты к центру; получается квадрат вдвое меньшей площади с четырьмя треугольными клапанами.',
    'A square with all four corners folded to the centre; it becomes a square of half the area with four triangular flaps.',
  ]),
  c('origami.windmill-base', 'origami.blintz-windmill-cupboard', ['мельница', 'windmill base'], [
    'Базовая форма с четырьмя клапанами, развёрнутыми по кругу, как крылья мельницы; её складывают из «шкафа» в обе стороны, вытягивая и расплющивая углы.',
    'A base with four flaps turned around the centre like the sails of a windmill; it is folded from the cupboard base made both ways by pulling out and squashing the corners.',
  ]),
  c('origami.cupboard-base', 'origami.blintz-windmill-cupboard', ['шкаф', 'cupboard base'], [
    'Квадрат, у которого два противоположных края загнуты к средней линии, так что получаются две створки, как у дверей шкафа.',
    'A square with two opposite edges folded to the centre line, so that two flaps meet in the middle like the doors of a cupboard.',
  ]),
  c('origami.rabbit-ear', 'origami.rabbit-ear', ['заячье ухо', 'rabbit ear'], [
    'Приём, при котором треугольник складывают по трём биссектрисам его углов, и из него поднимается узкий клапан, похожий на ухо.',
    'A move in which a triangle is folded along the bisectors of its three angles, and a narrow flap like an ear rises out of it.',
  ]),
  c('origami.open-sink', 'origami.sinks', ['открытое утапливание', 'open sink'], [
    'Вершину многослойной формы вдавливают внутрь так, что слои на время раскрываются, а потом снова ложатся плоско и симметрично.',
    'The tip of a layered form is pushed inside so that the layers open for a moment and then lie flat and symmetric again.',
  ]),
  c('origami.closed-sink', 'origami.sinks', ['закрытое утапливание', 'closed sink'], [
    'Вершину вдавливают внутрь, не раскрывая слоёв: бумага выворачивается в замкнутом кармане, и сложить такой шаг жёстко, не изгибая граней, нельзя.',
    'The tip is pushed inside without opening the layers: the paper turns inside out within a closed pocket, and such a step cannot be folded rigidly without bending the faces.',
  ]),
  c('origami.pleat', 'origami.pleat-crimp-swivel', ['ступенька', 'pleat'], [
    'Две параллельные складки, долина и гора, рядом друг с другом: полоса бумаги ложится зигзагом, и лист становится короче на двойную ширину полосы.',
    'Two parallel folds, a valley and a mountain, next to each other: a strip of paper lies in a zigzag, and the sheet becomes shorter by twice the width of the strip.',
  ]),
  c('origami.crimp', 'origami.pleat-crimp-swivel', ['излом', 'crimp'], [
    'Ступенька, выполненная на клапане из нескольких слоёв, которые складываются внутрь двумя обратными складками; так модели сгибают лапы и шею.',
    'A pleat made on a flap of several layers that fold inside with two reverse folds; this is how models bend legs and necks.',
  ]),
  c('origami.swivel', 'origami.pleat-crimp-swivel', ['поворотная складка', 'swivel fold'], [
    'Складка, при которой часть клапана поворачивается вокруг точки, а соседний участок бумаги ложится маленьким треугольником, чтобы лист остался плоским.',
    'A fold in which part of a flap turns about a point while a neighbouring patch of paper lies down as a small triangle, so the sheet stays flat.',
  ]),
  c('origami.haga-thirds', 'origami.haga-thirds', ['деление на трети по Хаге', 'Haga thirds'], [
    'Способ найти треть стороны без линейки: угол квадрата кладут на середину противоположной стороны, и загнутый край отмечает на соседней стороне точку, которая отделяет от нижнего угла треть стороны.',
    'A way to find a third of a side without a ruler: a corner of the square goes to the midpoint of the opposite side, and the folded edge marks the point on the adjacent side that lies a third of the side from the bottom corner.',
  ]),
  c('origami.collapse', 'origami.collapse', ['складывание по заготовленным складкам', 'collapse'], [
    'Все складки делают заранее, а потом складывают лист по ним разом, так что многие грани приходят на место одновременно.',
    'All the creases are made in advance, and then the sheet is folded along them at once, so many faces move into place together.',
  ]),
];
