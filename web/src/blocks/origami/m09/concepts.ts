// Concepts of module 9 (plan §6, М9). «Бумага» and «вода» are everyday words,
// so the glossary scan is off for terms that read as ordinary speech. «Shaping»
// is an ordinary English word, and wet folding is named ahead in the paper
// lessons («о котором пойдёт речь через урок»), so their scan is off too.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], scan = true): Concept => ({ id, term: bi(term[0], term[1]), short: bi(short[0], short[1]), introducedIn, ...(scan ? {} : { scan: false }) });

export const M09_CONCEPTS: Concept[] = [
  c('origami.paper-grain', 'origami.paper', ['направление волокон', 'grain'], ['Направление, вдоль которого лежит большая часть волокон машинной бумаги; вдоль него лист гнётся легче и складка получается ровнее, а поперёк него на толстой бумаге появляются трещины.', 'The direction most fibres of machine-made paper lie in; along it the sheet bends more easily and folds come out cleaner, while across it thick paper cracks.']),
  c('origami.paper-weight-gsm', 'origami.paper', ['плотность бумаги', 'paper weight'], ['Масса квадратного метра листа в граммах (г/м²): ками весит около 60 г/м², офисная бумага 80 г/м², слоновья кожа 110 г/м²; чем больше число, тем толще и жёстче лист.', 'The mass of a square metre of the sheet in grams (gsm): kami weighs about 60 gsm, office paper 80 gsm, elephant hide 110 gsm; the larger the number, the thicker and stiffer the sheet.']),
  c('origami.sizing', 'origami.paper', ['проклейка', 'sizing'], ['Вещество, которое вводят в бумажную массу или наносят на готовый лист, чтобы бумага меньше впитывала воду; при мокром складывании проклейка размягчается, а высохнув, держит форму.', 'A substance added to the pulp or applied to the finished sheet so that the paper absorbs less water; in wet folding the sizing softens and, once dry, holds the shape.']),
  c('origami.tissue-foil', 'origami.choosing-paper', ['фольга с тишью', 'tissue foil'], ['Бумага-бутерброд из тонкой фольги и папиросной бумаги: фольга держит любой изгиб, а тишью делает лист приятным на вид; её берут для сложных моделей и для форм, которые нужно изогнуть.', 'A sandwich of thin foil and tissue paper: the foil holds any bend, and the tissue makes the sheet look good; it is used for complex models and for shapes that need curving.']),
  c('origami.wet-folding', 'origami.wet-folding', ['мокрое складывание', 'wet folding'], ['Приём, который придумал Акира Ёсидзава: проклеенную бумагу увлажняют, складывают и лепят влажной, а высохнув, она держит плавные изгибы без складок.', 'A technique invented by Akira Yoshizawa: sized paper is dampened, folded and modelled while damp, and once dry it holds smooth curves without creases.'], false),
  c('origami.shaping', 'origami.shaping', ['лепка', 'shaping'], ['Последний этап модели, когда плоскую форму превращают в объёмную: изгибают поверхности, раскрывают и скругляют части руками, без новых линий складок.', 'The last stage of a model, when the flat form is made three-dimensional: surfaces are curved and parts opened and rounded by hand, without new fold lines.'], false),
];
