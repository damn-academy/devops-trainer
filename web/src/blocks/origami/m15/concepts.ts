// Concepts of module 15 «Box pleating» (course plan §6, row М15). Each is
// introduced by exactly one lesson of the module. The route-wide glossary
// scan is off: the words are ordinary origami vocabulary, and the order is
// checked through the lessons' introduces/uses.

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

export const M15_CONCEPTS: Concept[] = [
  c('origami.box-pleating', 'origami.box-pleating', ['box pleating', 'box pleating'], [
    'Box pleating — способ проектировать модели на квадратной сетке, где все складки идут по линиям сетки или по диагоналям её клеток под 45°. Клапан длины L в таком проекте занимает не круг, а квадрат с полустороной L, поэтому опорные точки находятся делением стороны на равные части, а узор складок получается регулярным и предсказуемым.',
    'Box pleating is a way of designing models on a square grid in which every crease runs along a grid line or along a diagonal of a grid cell at 45°. A flap of length L takes not a circle but a square of half-side L, so reference points are found by dividing the edge into equal parts, and the crease pattern comes out regular and predictable.',
  ], { ru: ['бокс-плитинг', 'коробчатая складка', 'коробчатой складки'], en: ['box-pleated', 'box-pleating'] }),
  c('origami.22-5-grid', 'origami.22-5', ['система 22,5°', '22.5° system'], [
    'Система 22,5° — проекты, в которых все складки идут под углами, кратными 22,5°, то есть шестнадцатой части полного оборота. Птичья база, журавль и лилия принадлежат этой системе. Опорные точки в ней строятся складыванием биссектрис, а не делением стороны, и такие проекты часто экономнее сеточных.',
    'The 22.5° system covers designs whose creases all run at multiples of 22.5°, a sixteenth of a full turn. The bird base, the crane and the lily belong to it. Its reference points are built by folding angle bisectors rather than by dividing the edge, and such designs are often more economical than grid designs.',
  ], { ru: ['22,5°', 'системы 22,5°', 'сетка 22,5°'], en: ['22.5 degree', '22.5-degree'] }),
  c('origami.pleat-flap', 'origami.bp-flaps', ['клапан из складок-ступенек', 'pleated flap'], [
    'Клапан из складок-ступенек — клапан, который в box pleating собирается из полосы бумаги, сложенной гармошкой параллельно линиям сетки. Угловой клапан занимает четверть своего квадрата, краевой — половину, а клапан в середине листа — весь квадрат, поэтому длинные клапаны выгоднее ставить в углы.',
    'A pleated flap is a flap that box pleating gathers from a strip of paper pleated parallel to the grid lines. A corner flap uses a quarter of its square, an edge flap half of it and a flap in the middle of the sheet the whole square, so long flaps are best placed in the corners.',
  ], { ru: ['клапаны из складок-ступенек', 'клапана из складок-ступенек'], en: ['pleated flaps'] }),
  c('origami.grafting', 'origami.grafting', ['прививка', 'grafting'], [
    'Прививка — приём, при котором в готовый узор складок вставляют полосу бумаги вдоль линии сетки. Узор по обе стороны полосы сдвигается без изменений, а сама полоса складывается в лишнюю складку-ступеньку. Так получают чешую, пальцы и узоры на поверхности модели, не перепроектируя её заново.',
    'Grafting is a technique that inserts a strip of paper into a finished crease pattern along a grid line. The pattern on both sides of the strip shifts unchanged, and the strip itself folds into an extra pleat. That is how designers add scales, toes and surface textures without redesigning the model from scratch.',
  ], { ru: ['прививки', 'прививку', 'прививкой', 'прививок'], en: ['graft', 'grafts'] }),
  c('origami.colour-change', 'origami.colour-change', ['смена цвета', 'colour change'], [
    'Смена цвета — приём, при котором часть модели показывает обратную сторону бумаги: у двухцветного листа это даёт белые клыки, полосы или глаза на цветном теле. Сторона, которую видно на клапане, зависит от того, сколько раз бумагу в этом месте перевернули, поэтому для смены цвета клапан выворачивают, а запас бумаги под выворот часто добавляют прививкой.',
    'Colour change is a technique by which part of a model shows the back of the paper: with two-coloured paper it gives white fangs, stripes or eyes on a coloured body. Which side shows on a flap depends on how many times the paper there has been turned over, so the flap is reversed for a colour change, and the paper the reversal needs is often added by grafting.',
  ], { ru: ['смены цвета', 'смену цвета', 'сменой цвета'], en: ['color change', 'colour-change', 'colour changes'] }),
];
