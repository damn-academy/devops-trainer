// The model catalogue of the origami course (FOLD-ENGINE.md §11): the index
// of every listed model, its filters, the search in both languages and the
// sort orders. Pure functions over ModelDef data, so the catalogue page, the
// share pages and the tests use the same rules. The models themselves come
// from catalog-data.ts (every model file under blocks/origami/models/).

import { bi, type Bi, type Lang } from '../../core/i18n';
import { baseConcept, origamiTerm } from '../../blocks/origami/concepts';
import type { Category, ModelDef, Occasion, SheetShape } from './types';

/** Categories that never appear in the catalogue: demo models of the engine and exam models (R-P14-1). */
const UNLISTED: readonly Category[] = ['demo', 'exam'];

export const CATEGORY_LABELS: Record<Category, Bi> = {
  bases: bi('Базовые формы', 'Bases'),
  units: bi('Модули для сборки', 'Units'),
  traditional: bi('Традиционные модели', 'Traditional models'),
  'new-year': bi('Новый год', 'New Year'),
  modular: bi('Модульные модели', 'Modular models'),
  boxes: bi('Коробки и конверты', 'Boxes and envelopes'),
  action: bi('Модели с действием', 'Action models'),
  animals: bi('Звери', 'Animals'),
  birds: bi('Птицы', 'Birds'),
  insects: bi('Насекомые', 'Insects'),
  flowers: bi('Цветы и растения', 'Flowers and plants'),
  vehicles: bi('Транспорт', 'Vehicles'),
  masks: bi('Маски и шлемы', 'Masks and helmets'),
  tessellations: bi('Тесселяции', 'Tessellations'),
  geometric: bi('Геометрические модели', 'Geometric models'),
  characters: bi('Галерея персонажей', 'Character gallery'),
  design: bi('Спроектированные модели', 'Designed models'),
  exam: bi('Экзаменационные модели', 'Exam models'),
  demo: bi('Демонстрационные модели', 'Demonstration models'),
};

/** The order of the category filter. */
export const CATEGORY_ORDER: Category[] = [
  'traditional', 'new-year', 'characters', 'animals', 'birds', 'insects', 'flowers', 'vehicles', 'masks',
  'boxes', 'action', 'modular', 'units', 'tessellations', 'geometric', 'design', 'bases',
];

export const OCCASION_LABELS: Record<Occasion, Bi> = {
  'new-year': bi('Новый год', 'New Year'),
  valentine: bi('День святого Валентина', 'Valentine’s Day'),
  birthday: bi('День рождения', 'Birthday'),
  wedding: bi('Свадьба', 'Wedding'),
  children: bi('Для детей', 'For children'),
  table: bi('Сервировка стола', 'Table setting'),
  'gift-wrap': bi('Упаковка подарка', 'Gift wrapping'),
  party: bi('Праздник', 'Party'),
};

export const SHAPE_LABELS: Record<SheetShape, Bi> = {
  square: bi('квадрат', 'square'),
  rect: bi('прямоугольник', 'rectangle'),
  a4: bi('лист A4', 'A4 sheet'),
  letter: bi('лист Letter', 'Letter sheet'),
  bill: bi('купюра', 'banknote'),
  hexagon: bi('шестиугольник', 'hexagon'),
  pentagon: bi('пятиугольник', 'pentagon'),
  octagon: bi('восьмиугольник', 'octagon'),
  strip: bi('полоска', 'strip'),
  circle: bi('круг', 'circle'),
  custom: bi('лист особой формы', 'custom sheet'),
};

/** The words of the difficulty scale (plan §4). */
export const DIFFICULTY_LABELS: Record<1 | 2 | 3 | 4 | 5, Bi> = {
  1: bi('очень просто: от 5 до 10 шагов и только простые сгибы долиной и горой', 'very easy: 5 to 10 steps, only simple valley and mountain folds'),
  2: bi('просто: от 10 до 20 шагов, одна базовая форма и обратные складки', 'easy: 10 to 20 steps, one base and reverse folds'),
  3: bi('средне: от 20 до 35 шагов, складки-лепестки и утопленные внутрь углы', 'intermediate: 20 to 35 steps, petal folds and sinks'),
  4: bi('сложно: от 35 до 60 шагов, закрытое утапливание и складывание по намеченным сгибам', 'complex: 35 to 60 steps, closed sinks and collapses'),
  5: bi('очень сложно: больше 60 шагов, мокрое складывание или модели, спроектированные с нуля', 'very complex: more than 60 steps, wet folding or models designed from scratch'),
};

/** A short word of the scale for cards. */
export const DIFFICULTY_SHORT: Record<1 | 2 | 3 | 4 | 5, Bi> = {
  1: bi('очень просто', 'very easy'),
  2: bi('просто', 'easy'),
  3: bi('средне', 'intermediate'),
  4: bi('сложно', 'complex'),
  5: bi('очень сложно', 'very complex'),
};

/**
 * The address name of a model: 'origami.model.crane' → 'crane'; other kinds
 * keep their kind, so a base and a model of the same name do not collide:
 * 'origami.base.frog' → 'base-frog', 'origami.unit.sonobe' → 'unit-sonobe'.
 */
export function modelSlug(id: string): string {
  const parts = id.split('.');
  if (parts[0] !== 'origami' || parts.length < 3) return parts.join('-');
  const [, kind, ...rest] = parts;
  const name = rest.join('-');
  return kind === 'model' ? name : `${kind}-${name}`;
}

/** Whether a model is shown in the catalogue, its search and its share pages. */
export function isListed(m: ModelDef): boolean {
  return !m.catalog.hidden && !UNLISTED.includes(m.catalog.category);
}

/** One card of the catalogue, with what the filters and the search read. */
export interface CatalogEntry {
  id: string;
  slug: string;
  title: Bi;
  blurb: Bi;
  difficulty: 1 | 2 | 3 | 4 | 5;
  minutes: number;
  sheets: number;
  category: Category;
  occasions: Occasion[];
  /** Base model ids, `origami.base.bird`. */
  bases: string[];
  /** Concept ids of techniques. */
  techniques: string[];
  shape: SheetShape;
  tags: string[];
  featured: boolean;
  /** When the model was added (YYYY-MM-DD), if the model says; the "new" sort reads it. */
  added?: string;
  /** Lower-case words of the titles, tags and labels in both languages, for the search. */
  words: string;
}

/** Lower case, ё as е, punctuation as spaces: the form both the index and the query are compared in. */
export function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const termWords = (id: string): string => {
  const t = origamiTerm(id)?.term;
  return t ? `${t.ru} ${t.en}` : '';
};

export function entryOf(m: ModelDef): CatalogEntry {
  const bases = m.catalog.bases ?? [];
  const techniques = m.catalog.techniques ?? [];
  const occasions = m.catalog.occasions ?? [];
  const added = (m as ModelDef & { added?: string }).added;
  const cat = CATEGORY_LABELS[m.catalog.category];
  const words = normalise(
    [
      m.title.ru,
      m.title.en,
      ...m.catalog.tags,
      cat ? `${cat.ru} ${cat.en}` : '',
      ...occasions.map((o) => `${OCCASION_LABELS[o]?.ru ?? ''} ${OCCASION_LABELS[o]?.en ?? ''}`),
      ...bases.map((b) => termWords(baseConcept(b))),
      ...techniques.map(termWords),
    ].join(' '),
  );
  return {
    id: m.id,
    slug: modelSlug(m.id),
    title: m.title,
    blurb: m.blurb,
    difficulty: m.difficulty,
    minutes: m.minutes,
    sheets: m.catalog.sheets,
    category: m.catalog.category,
    occasions,
    bases,
    techniques,
    shape: m.paper.shape,
    tags: m.catalog.tags,
    featured: !!m.catalog.featured,
    ...(added ? { added } : {}),
    words,
  };
}

/** The catalogue index: every listed model, in id order. */
export function buildIndex(models: Iterable<ModelDef>): CatalogEntry[] {
  return [...models].filter(isListed).map(entryOf).sort((a, b) => a.id.localeCompare(b.id));
}

/** The filters of the catalogue page; an empty field does not filter. */
export interface CatalogFilter {
  query?: string;
  difficulty?: number[];
  category?: Category;
  technique?: string;
  base?: string;
  /** 'one': a single sheet; 'many': two sheets or more (modular models). */
  sheets?: 'one' | 'many';
  occasion?: Occasion;
  shape?: SheetShape;
  /** "Only what I can fold now": the learner has done the lessons of every base and technique the model needs. */
  canFold?: boolean;
}

/** The concepts a model needs: its bases (as base concepts) and its techniques. */
export function requirements(e: Pick<CatalogEntry, 'bases' | 'techniques'>): string[] {
  return [...new Set([...e.bases.map(baseConcept), ...e.techniques])];
}

/**
 * Entries matching the filter. `known` says whether the learner has done the
 * lesson of a concept; it is read only by `canFold`. Every word of the query
 * must start a word of the entry, so «жур» finds the crane and «star» the stars.
 */
export function filterEntries(entries: CatalogEntry[], f: CatalogFilter, known: (concept: string) => boolean = () => false): CatalogEntry[] {
  const q = normalise(f.query ?? '').split(' ').filter(Boolean);
  return entries.filter((e) => {
    if (f.difficulty?.length && !f.difficulty.includes(e.difficulty)) return false;
    if (f.category && e.category !== f.category) return false;
    if (f.technique && !e.techniques.includes(f.technique)) return false;
    if (f.base && !e.bases.includes(f.base)) return false;
    if (f.sheets === 'one' && e.sheets !== 1) return false;
    if (f.sheets === 'many' && e.sheets < 2) return false;
    if (f.occasion && !e.occasions.includes(f.occasion)) return false;
    if (f.shape && e.shape !== f.shape) return false;
    if (f.canFold && !requirements(e).every(known)) return false;
    if (q.length) {
      const words = ` ${e.words}`;
      if (!q.every((w) => words.includes(` ${w}`))) return false;
    }
    return true;
  });
}

export type CatalogSort = 'difficulty' | 'time' | 'new';

/** Entries in the chosen order; ties go by title in the page language. */
export function sortEntries(entries: CatalogEntry[], by: CatalogSort, lang: Lang): CatalogEntry[] {
  const title = (a: CatalogEntry, b: CatalogEntry) => a.title[lang].localeCompare(b.title[lang], lang);
  const cmp: Record<CatalogSort, (a: CatalogEntry, b: CatalogEntry) => number> = {
    difficulty: (a, b) => a.difficulty - b.difficulty || a.minutes - b.minutes || title(a, b),
    time: (a, b) => a.minutes - b.minutes || a.difficulty - b.difficulty || title(a, b),
    new: (a, b) => (b.added ?? '').localeCompare(a.added ?? '') || Number(b.featured) - Number(a.featured) || title(a, b),
  };
  return [...entries].sort(cmp[by]);
}

/** The values present in the index for each filter, so the page offers only filters that find something. */
export function facets(entries: CatalogEntry[]): {
  categories: Category[];
  techniques: string[];
  bases: string[];
  occasions: Occasion[];
  shapes: SheetShape[];
  difficulties: number[];
  many: boolean;
} {
  const uniq = <T>(xs: T[]) => [...new Set(xs)];
  const categories = uniq(entries.map((e) => e.category));
  return {
    categories: CATEGORY_ORDER.filter((c) => categories.includes(c)),
    techniques: uniq(entries.flatMap((e) => e.techniques)).sort(),
    bases: uniq(entries.flatMap((e) => e.bases)).sort(),
    occasions: (Object.keys(OCCASION_LABELS) as Occasion[]).filter((o) => entries.some((e) => e.occasions.includes(o))),
    shapes: (Object.keys(SHAPE_LABELS) as SheetShape[]).filter((s) => entries.some((e) => e.shape === s)),
    difficulties: uniq(entries.map((e) => e.difficulty)).sort(),
    many: entries.some((e) => e.sheets > 1),
  };
}

/**
 * «Похожие модели»: models of the same category or base that share most
 * bases and techniques, close in difficulty; never the model itself.
 */
export function similar(e: CatalogEntry, entries: CatalogEntry[], n = 6): CatalogEntry[] {
  const score = (o: CatalogEntry) =>
    (o.category === e.category ? 3 : 0) +
    2 * o.bases.filter((b) => e.bases.includes(b)).length +
    o.techniques.filter((t) => e.techniques.includes(t)).length +
    o.occasions.filter((x) => e.occasions.includes(x)).length -
    Math.abs(o.difficulty - e.difficulty);
  return entries
    .filter((o) => o.id !== e.id)
    .map((o) => ({ o, s: score(o) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.o.id.localeCompare(b.o.id))
    .slice(0, n)
    .map((x) => x.o);
}

/** The label of a base model id, from the base's concept: 'origami.base.bird' → «базовая форма „птица“». */
export function baseLabel(id: string): Bi {
  return origamiTerm(baseConcept(id))?.term ?? bi(id, id);
}

/** The label of a technique concept id. */
export function techniqueLabel(id: string): Bi {
  return origamiTerm(id)?.term ?? bi(id, id);
}

/** The catalogue page's heading and lede; the share pages use them too. */
export const CATALOG_TITLE: Bi = bi('Каталог моделей оригами', 'Origami model catalogue');
export const CATALOG_LEDE: Bi = bi(
  'Выберите любую модель и сложите её прямо сейчас: у каждой есть схема в нотации Ёсидзавы — Рэндлетта, объёмная анимация, которая показывает сборку шаг за шагом, и проверка после каждого шага. Фильтры подбирают модели по сложности, категории, базовой форме, приёму и поводу, а отметка «Только то, что я уже могу сложить» оставляет модели, все приёмы которых вы прошли в курсе.',
  'Pick any model and fold it right now: each has a diagram in Yoshizawa–Randlett notation, a 3D build you can step through and a self-check after every step. The filters find models by difficulty, category, base, technique and occasion, and “Only what I can fold now” keeps the models whose techniques you have already done in the course.',
);
