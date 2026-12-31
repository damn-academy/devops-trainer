// The concepts module 18 introduces. They go into the course glossary once
// the shared list blocks/origami/concepts.ts exists (package P0).

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

export const M18_CONCEPTS: Concept[] = [
  {
    id: 'origami.orikata',
    term: bi('ориката', 'orikata'),
    short: bi(
      'Ориката — японское церемониальное складывание: обёртки для подарков, знаки вроде носи и фигуры для свадебного обряда, которые складывают по правилам этикета, а не для развлечения.',
      'Orikata is Japanese ceremonial folding: gift wrappers, tokens such as noshi and figures for the wedding ceremony, folded by the rules of etiquette rather than for fun.',
    ),
    introducedIn: 'origami.ritual-paper',
    // Modules 1–2 cite the 1797 book «Хидэн сэмбадзуру ориката» by its title; the term itself is explained here.
    scan: false,
  },
  {
    id: 'origami.senbazuru',
    term: bi('сэмбадзуру', 'senbazuru'),
    short: bi(
      'Сэмбадзуру, «тысяча журавлей», сегодня означает связку из тысячи сложенных журавлей, а в книге 1797 года так называли журавлей, сложенных из одного листа с надрезами и оставшихся связанными друг с другом.',
      'Senbazuru, “a thousand cranes”, today means a string of a thousand folded cranes, while the 1797 book used the word for cranes folded from one cut sheet and left joined to each other.',
    ),
    introducedIn: 'origami.senbazuru-1797',
    forms: { en: ['senbazuru'] },
    // The same book title appears in modules 1–2 before this lesson explains the word.
    scan: false,
  },
  {
    id: 'origami.froebel-gifts',
    term: bi('дары и занятия Фрёбеля', 'Fröbel’s gifts and occupations'),
    short: bi(
      'Дары и занятия Фрёбеля — система детского сада Фридриха Фрёбеля: дары были наборами предметов, а занятия, среди которых было складывание бумаги, ребёнок выполнял сам.',
      'Fröbel’s gifts and occupations are the system of Friedrich Fröbel’s kindergarten: the gifts were sets of objects, and the occupations, paperfolding among them, were work the child did himself.',
    ),
    introducedIn: 'origami.europe-froebel',
    forms: { ru: ['дарами и занятиями Фрёбеля', 'дарах и занятиях Фрёбеля', 'даров и занятий Фрёбеля'] },
  },
  {
    id: 'origami.creative-origami',
    term: bi('творческое оригами', 'creative origami'),
    short: bi(
      'Творческое оригами, по-японски сосаку, — складывание, при котором автор придумывает новую модель, а не повторяет известную; так называется одна из книг Акиры Ёсидзавы.',
      'Creative origami, sōsaku in Japanese, is folding in which the author invents a new model instead of repeating a known one; it is also the title of one of Akira Yoshizawa’s books.',
    ),
    introducedIn: 'origami.yoshizawa',
    forms: { ru: ['творческого оригами', 'творческому оригами', 'творческим оригами', 'творческом оригами'] },
  },
  {
    id: 'origami.yoshizawa-randlett',
    term: bi('система Ёсидзавы — Рэндлетта', 'Yoshizawa–Randlett system'),
    short: bi(
      'Система Ёсидзавы — Рэндлетта — набор значков для схем оригами, который ввёл Акира Ёсидзава в 1954 году, а Сэмюэл Рэндлетт и Роберт Харбин дополнили и приняли как стандарт.',
      'The Yoshizawa–Randlett system is the set of symbols for origami diagrams introduced by Akira Yoshizawa in 1954 and extended and adopted as the standard by Samuel Randlett and Robert Harbin.',
    ),
    introducedIn: 'origami.notation-history',
    // Module 1 introduces the notation itself (origami.notation) under this name; this lesson tells its history.
    scan: false,
    forms: { ru: ['системы Ёсидзавы — Рэндлетта', 'системой Ёсидзавы — Рэндлетта', 'систему Ёсидзавы — Рэндлетта', 'системе Ёсидзавы — Рэндлетта'] },
  },
  {
    id: 'origami.design-revolution',
    term: bi('революция проектирования', 'design revolution'),
    short: bi(
      'Революцией проектирования называют переход конца XX века, после которого модели стали не искать перебором, а проектировать: автор задаёт число и длину клапанов, а узор складок вычисляет по методу упаковки кругов.',
      'The design revolution is the transition of the late 20th century after which models stopped being found by trial and began to be designed: the author sets the number and length of flaps and computes the crease pattern by the circle-packing method.',
    ),
    introducedIn: 'origami.math-revolution',
    forms: { ru: ['революции проектирования', 'революцию проектирования', 'революцией проектирования'] },
  },
];
