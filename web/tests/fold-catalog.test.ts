// @vitest-environment jsdom
// The origami model catalogue (FOLD-ENGINE.md §11): routes in both languages,
// the index drops hidden, demo and exam models (R-P14-1), address names are
// unique, filters, search in both languages, sorting, similar models, the
// filters in the address, the concept and source lists, and the course entry.
import { describe, expect, it, vi } from 'vitest';
import { ORIGAMI_TERMS, baseConcept, origamiTerm } from '../src/blocks/origami/concepts';
import { ORIGAMI_SOURCES, origamiSource } from '../src/blocks/origami/sources';
import { origamiCatalogPage, origamiModelPage, readQuery, writeQuery } from '../src/app/origami-catalog';
import { setLang } from '../src/core/i18n';
import { PRODUCTS, categoryById } from '../src/core/products';
import { parseRoute, routePath } from '../src/core/router';
import { buildIndex, facets, filterEntries, isListed, modelSlug, normalise, requirements, similar, sortEntries } from '../src/engine/fold/catalog';
import { ALL_MODELS, CATALOG, modelBySlug } from '../src/engine/fold/catalog-data';
import type { ModelDef } from '../src/engine/fold/types';

const model = (id: string, over: Omit<Partial<ModelDef>, 'catalog'> & { catalog?: Partial<ModelDef['catalog']> } = {}): ModelDef =>
  ({
    id,
    title: { ru: `Модель ${id}`, en: `Model ${id}` },
    blurb: { ru: 'Описание.', en: 'Description.' },
    origin: { kind: 'traditional', note: { ru: 'н', en: 'n' }, sources: [] },
    paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' },
    difficulty: 2,
    minutes: 10,
    steps: [],
    expect: { flat: { silhouette: [] } },
    ...over,
    catalog: { category: 'traditional', tags: [], sheets: 1, ...over.catalog },
  }) as ModelDef;

const crane = model('origami.model.crane', { title: { ru: 'Журавль', en: 'Crane' }, difficulty: 2, minutes: 15, catalog: { category: 'traditional', tags: ['bird', 'птица'], bases: ['origami.base.bird'], techniques: ['origami.inside-reverse'], occasions: ['wedding'] } });
const flapping = model('origami.model.flapping-bird', { title: { ru: 'Машущая птица', en: 'Flapping bird' }, difficulty: 2, minutes: 12, catalog: { category: 'action', tags: [], bases: ['origami.base.bird'] } });
const star = model('origami.model.star-five', { title: { ru: 'Пятиконечная звезда', en: 'Five-point star' }, difficulty: 3, minutes: 30, paper: { shape: 'pentagon', sizeCm: [15, 15], front: 'paper.gold', back: 'paper.white' }, catalog: { category: 'new-year', tags: ['звезда'], occasions: ['new-year'] } });
const cube = model('origami.model.sonobe-cube-6', { title: { ru: 'Куб из шести модулей Сонобе', en: 'Six-unit Sonobe cube' }, difficulty: 3, minutes: 40, catalog: { category: 'modular', tags: [], sheets: 6 } });
const base = model('origami.base.frog', { title: { ru: 'Базовая форма «лягушка»', en: 'Frog base' }, catalog: { category: 'bases', tags: [] } });
const frog = model('origami.model.frog', { title: { ru: 'Лягушка', en: 'Frog' }, catalog: { category: 'animals', tags: [] } });
const examModel = model('origami.model.exam-one', { catalog: { category: 'animals', tags: [], hidden: true } });
const demo = model('origami.demo.valley', { catalog: { category: 'demo', tags: [] } });
const sample = [crane, flapping, star, cube, base, frog, examModel, demo];
const index = buildIndex(sample);

describe('origami catalogue routes', () => {
  it('parses and prints the catalogue and model addresses in both languages', () => {
    for (const l of ['ru', 'en']) {
      expect(parseRoute(`/${l}/origami/models`)).toEqual({ name: 'origami' });
      expect(parseRoute(`/${l}/origami/model/crane`)).toEqual({ name: 'origami', slug: 'crane' });
    }
    expect(routePath({ name: 'origami' })).toBe('/origami/models');
    expect(routePath({ name: 'origami', slug: 'base-frog' })).toBe('/origami/model/base-frog');
    expect(parseRoute('/ru/origami').name).toBe('notfound');
    expect(parseRoute('/ru/origami/model').name).toBe('notfound');
  });
});

describe('the catalogue index', () => {
  it('drops hidden exam models and engine demos, keeps bases', () => {
    expect(isListed(examModel)).toBe(false);
    expect(isListed(demo)).toBe(false);
    expect(index.map((e) => e.id)).toEqual(['origami.base.frog', 'origami.model.crane', 'origami.model.flapping-bird', 'origami.model.frog', 'origami.model.sonobe-cube-6', 'origami.model.star-five']);
  });

  it('gives a base and a model of the same name different addresses', () => {
    expect(modelSlug('origami.model.frog')).toBe('frog');
    expect(modelSlug('origami.base.frog')).toBe('base-frog');
    expect(modelSlug('origami.unit.sonobe')).toBe('unit-sonobe');
    expect(new Set(index.map((e) => e.slug)).size).toBe(index.length);
  });

  it('searches titles, tags and labels in both languages, ё as е, by word starts', () => {
    const find = (query: string) => filterEntries(index, { query }).map((e) => e.id);
    expect(find('жур')).toEqual(['origami.model.crane']);
    expect(find('CRANE')).toEqual(['origami.model.crane']);
    expect(find('звезда')).toEqual(['origami.model.star-five']);
    expect(find('пятиконечная звёзда')).toEqual(['origami.model.star-five']);
    expect(find('star')).toEqual(['origami.model.star-five']);
    expect(find('bird base')).toEqual(['origami.model.crane', 'origami.model.flapping-bird']);
    expect(find('ird')).toEqual([]);
    expect(normalise('Ёлка, «звезда»!')).toBe('елка звезда');
  });

  it('filters by difficulty, category, base, technique, sheets, occasion and paper shape', () => {
    const ids = (f: Parameters<typeof filterEntries>[1]) => filterEntries(index, f).map((e) => e.id);
    expect(ids({ difficulty: [3] })).toEqual(['origami.model.sonobe-cube-6', 'origami.model.star-five']);
    expect(ids({ category: 'action' })).toEqual(['origami.model.flapping-bird']);
    expect(ids({ base: 'origami.base.bird' })).toEqual(['origami.model.crane', 'origami.model.flapping-bird']);
    expect(ids({ technique: 'origami.inside-reverse' })).toEqual(['origami.model.crane']);
    expect(ids({ sheets: 'many' })).toEqual(['origami.model.sonobe-cube-6']);
    expect(ids({ sheets: 'one' })).not.toContain('origami.model.sonobe-cube-6');
    expect(ids({ occasion: 'new-year' })).toEqual(['origami.model.star-five']);
    expect(ids({ shape: 'pentagon' })).toEqual(['origami.model.star-five']);
  });

  it('keeps only what the learner can fold when asked', () => {
    const known = new Set(['origami.bird-base']);
    const can = filterEntries(index, { canFold: true }, (c) => known.has(c)).map((e) => e.id);
    expect(can).toContain('origami.model.flapping-bird');
    expect(can).not.toContain('origami.model.crane');
    expect(requirements(index.find((e) => e.id === 'origami.model.crane')!)).toEqual(['origami.bird-base', 'origami.inside-reverse']);
  });

  it('sorts by difficulty, time and novelty', () => {
    expect(sortEntries(index, 'time', 'en').map((e) => e.minutes)).toEqual([10, 10, 12, 15, 30, 40]);
    const byD = sortEntries(index, 'difficulty', 'ru').map((e) => e.difficulty);
    expect(byD).toEqual([...byD].sort());
    const dated = buildIndex([{ ...crane, added: '2027-01-02' } as ModelDef, { ...star, added: '2027-02-01' } as ModelDef]);
    expect(sortEntries(dated, 'new', 'en').map((e) => e.id)).toEqual(['origami.model.star-five', 'origami.model.crane']);
  });

  it('offers only filters that find something and suggests similar models', () => {
    const f = facets(index);
    expect(f.categories).toEqual(['traditional', 'new-year', 'animals', 'action', 'modular', 'bases']);
    expect(f.many).toBe(true);
    expect(f.occasions).toEqual(['new-year', 'wedding']);
    const near = similar(index.find((e) => e.id === 'origami.model.crane')!, index);
    expect(near[0].id).toBe('origami.model.flapping-bird');
    expect(near.map((e) => e.id)).not.toContain('origami.model.crane');
  });

  it('keeps the filters in the address', () => {
    const st = readQuery('?q=журавль&d=2,1&c=birds&b=origami.base.bird&s=many&o=new-year&p=square&can=1&sort=time&c2=x');
    expect(st).toEqual({ sort: 'time', query: 'журавль', difficulty: [2, 1], category: 'birds', base: 'origami.base.bird', sheets: 'many', occasion: 'new-year', shape: 'square', canFold: true });
    expect(readQuery(writeQuery(st))).toEqual({ ...st, difficulty: [1, 2] });
    expect(writeQuery({ sort: 'difficulty' })).toBe('');
    expect(readQuery('?c=nonsense&d=9').category).toBeUndefined();
  });
});

describe('the models of the course', () => {
  it('lists every model file once, with unique ids and catalogue addresses', () => {
    expect(new Set(ALL_MODELS.map((m) => m.id)).size).toBe(ALL_MODELS.length);
    const slugs = CATALOG.map((e) => e.slug);
    const twice = [...new Set(slugs.filter((x, i) => slugs.indexOf(x) !== i))];
    expect(twice, `catalogue addresses used by more than one model: ${twice.join(', ')}`).toEqual([]);
    for (const e of CATALOG) expect(modelBySlug(e.slug)?.model.id).toBe(e.id);
    for (const m of ALL_MODELS) if (m.catalog.hidden || m.catalog.category === 'exam' || m.catalog.category === 'demo') expect(CATALOG.some((e) => e.id === m.id), m.id).toBe(false);
  });

  it('names bases, techniques and sources that the course knows', () => {
    for (const m of ALL_MODELS) {
      for (const b of m.catalog.bases ?? []) expect(origamiTerm(baseConcept(b)), `${m.id}: base ${b}`).toBeDefined();
      for (const x of m.catalog.techniques ?? []) expect(origamiTerm(x), `${m.id}: technique ${x}`).toBeDefined();
      for (const id of m.origin.sources) expect(origamiSource(id), `${m.id}: source ${id}`).toBeDefined();
    }
  });
});

describe('concepts, sources and the course entry', () => {
  it('lists every concept of plan §6 once, with both languages', () => {
    expect(new Set(ORIGAMI_TERMS.map((x) => x.id)).size).toBe(ORIGAMI_TERMS.length);
    expect(ORIGAMI_TERMS.length).toBeGreaterThan(140);
    for (const x of ORIGAMI_TERMS) {
      expect(x.id).toMatch(/^origami\.[a-z0-9-]+$/);
      expect(x.term.ru && x.term.en, x.id).toBeTruthy();
      expect(x.module).toBeGreaterThanOrEqual(1);
      expect(x.module).toBeLessThanOrEqual(18);
    }
    for (const b of ['kite', 'fish', 'preliminary', 'waterbomb', 'bird', 'frog', 'blintz', 'windmill', 'cupboard']) expect(origamiTerm(baseConcept(`origami.base.${b}`)), b).toBeDefined();
  });

  it('gives every source a title and an https or http address', () => {
    for (const [id, s] of Object.entries(ORIGAMI_SOURCES)) {
      expect(s.title, id).toBeTruthy();
      expect(s.url, id).toMatch(/^https?:\/\//);
    }
    expect(origamiSource('gilad-database')).toBe(ORIGAMI_SOURCES['gilad-db']);
  });

  it('registers the origami course in the arts category', () => {
    const p = PRODUCTS.find((x) => x.id === 'origami');
    expect(p).toMatchObject({ kind: 'course', category: 'arts' });
    expect(p!.hidden).toBeFalsy();
    expect(categoryById('arts')?.title.en).toBe('Arts and crafts');
  });
});

describe('the catalogue and model pages', () => {
  // The pages read the card index and then load the model files they show; wait until the page is no longer busy.
  const settle = async (page: { el: HTMLElement }) => {
    await import('../src/engine/fold/catalog-index');
    await vi.waitFor(() => expect(page.el.querySelector('[aria-busy=true]')).toBeNull(), { timeout: 10_000, interval: 5 });
  };

  it('renders the catalogue with search, filters and one card per listed model', async () => {
    // A browser draws a card's picture when the card scrolls into view. jsdom has no
    // IntersectionObserver, and without one every picture is folded at once, which takes
    // longer the more models the catalogue lists; the stub keeps the pictures lazy here.
    const g = globalThis as { IntersectionObserver?: unknown };
    const had = g.IntersectionObserver;
    g.IntersectionObserver ??= class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    try {
      await cataloguePages();
    } finally {
      g.IntersectionObserver = had;
    }
  });

  const cataloguePages = async () => {
    for (const l of ['ru', 'en'] as const) {
      setLang(l);
      const page = origamiCatalogPage();
      await settle(page);
      expect(page.el.querySelector('h1')?.textContent).toBe(l === 'ru' ? 'Каталог моделей оригами' : 'Origami model catalogue');
      expect(page.el.querySelector('input[type=search]')).not.toBeNull();
      expect(page.el.querySelector('[role=status]')?.textContent).toBeTruthy();
      expect(page.el.querySelectorAll('.oc-card')).toHaveLength(CATALOG.length);
      for (const a of page.el.querySelectorAll<HTMLAnchorElement>('.oc-card a')) expect(a.getAttribute('href')).toMatch(new RegExp(`^/${l}/origami/model/`));
      page.dispose?.();
    }
  };

  it('renders a model page, and a clear message for an unknown model', async () => {
    setLang('ru');
    const missing = origamiModelPage('no-such-model');
    await settle(missing);
    expect(missing.el.textContent).toContain('Такой модели нет в каталоге');
    const first = CATALOG[0];
    if (!first) return;
    const page = origamiModelPage(first.slug);
    await settle(page);
    expect(page.el.querySelector('h1')?.textContent).toBe(first.title.ru);
    expect(page.el.querySelector('.oc-facts')).not.toBeNull();
    expect(page.el.querySelector('.oc-diagram')).not.toBeNull();
    page.dispose?.();
  });
});
