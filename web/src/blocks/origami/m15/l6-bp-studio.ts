// Module 15, lesson 6 «Box Pleating Studio» (plus): the external MIT-licensed
// program for box-pleated design, what it adds to the course's own fold.design
// and where to find it. Text only; the program is linked, not embedded.

import type { Lesson } from '../../../core/types';
import { bi, note, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const bpStudioLesson: Lesson = {
  id: 'origami.bp-studio',
  block: 'origami',
  title: bi('Box Pleating Studio', 'Box Pleating Studio'),
  summary: bi(
    'Box Pleating Studio — свободная программа под лицензией MIT для проектирования сеточных моделей. Она строит дерево, раскладывает клапаны на сетке и рассчитывает схемы сгибов, в том числе растягивающие вставки, которые экономят бумагу. Курс не встраивает её, а даёт ссылку: после этого модуля вы понимаете всё, что она показывает.',
    'Box Pleating Studio is a free program under the MIT licence for designing grid models. It builds the tree, lays out flaps on the grid and computes crease patterns, including stretch gadgets that save paper. The course does not embed it but links to it: after this module you understand everything it shows.',
  ),
  introduces: [],
  uses: ['origami.box-pleating', 'origami.pleat-flap', 'origami.tree', 'origami.flap', 'origami.crease-pattern'],
  tier: 'plus',
  minutes: 15,
  sources: src([S.bpStudio, S.bpStudioApp, S.computational]),
  sections: [
    text(
      'hook',
      'Модель с двадцатью клапанами на сетке 32 × 32 вручную раскладывают вечер, а каждое изменение длины одного клапана сдвигает половину чертежа. Для таких проектов сообщество написало свои программы, и одну из них стоит знать по имени.',
      'A model with twenty flaps on a 32 × 32 grid takes an evening to lay out by hand, and every change to the length of one [[origami.flap|flap]] shifts half the drawing. The community has written programs for such designs, and one of them is worth knowing by name.',
      'hook',
    ),
    text(
      'what',
      '[Box Pleating Studio](https://bp-studio.github.io/) — свободная программа с открытым кодом под лицензией MIT; она работает в браузере, а исходный код лежит на [GitHub](https://github.com/MuTsunTsai/box-pleating-studio). Её документация называет сеточный подход более предсказуемым, чем систему 22,5° и упаковку кругов, и программа построена вокруг того же порядка работы, что и этот модуль: вы рисуете дерево, раскладываете клапаны на сетке, а программа следит за наложениями и строит [[origami.crease-pattern|схему сгибов]], или развёртку. Роберт Ланг в обзоре программ для проектирования сравнивает её с TreeMaker, которую вы видели в прошлом модуле, и отмечает, что она умеет рассчитывать растягивающие вставки, разработанные её автором вместе с Лангом.\n\nНаш виджет fold.design решает учебные задачи курса: проверяет раскладку, считает масштаб, вставляет полосы прививки. Box Pleating Studio пригодится, когда вы начнёте проектировать свои модели всерьёз, в том числе для итогового проекта. Узор, который она построила, полезно перенести в fold.design и проверить на складываемость теоремами модуля 12.',
      '[Box Pleating Studio](https://bp-studio.github.io/) is a free open-source program under the MIT licence; it runs in the browser, and the source code is on [GitHub](https://github.com/MuTsunTsai/box-pleating-studio). Its documentation calls the grid approach more predictable than the 22.5° system and circle packing, and the program is built around the same workflow as this module: you draw the tree, lay out flaps on the grid, and the program watches for overlaps and builds the [[origami.crease-pattern|crease pattern]]. Robert Lang, in his overview of design programs, compares it with TreeMaker, which you saw in the previous module, and notes that it can compute stretch gadgets developed by its author together with Lang.\n\nOur widget fold.design handles the course’s exercises: it checks a layout, computes the scale and inserts grafted strips. Box Pleating Studio will be useful once you start designing your own models in earnest, including for the final project. A pattern it has built is worth carrying over into fold.design and checking for flat-foldability with the theorems of module 12.',
    ),
    note(
      'summary',
      'Box Pleating Studio — свободная программа под лицензией MIT, которая раскладывает клапаны дерева на сетке, следит за наложениями и строит схему сгибов. Она пригодится для собственных проектов, а построенные в ней узоры стоит проверять теоремами модуля 12.',
      'Box Pleating Studio is a free program under the MIT licence that lays out the flaps of a tree on the grid, watches for overlaps and builds the crease pattern. It is useful for your own designs, and the patterns built in it are worth checking with the theorems of module 12.',
    ),
  ],
};
