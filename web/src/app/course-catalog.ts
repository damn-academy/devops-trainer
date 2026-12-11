import { h } from '../core/dom';
import { bi, t } from '../core/i18n';
import { CATEGORIES, catalogGroups, type CategoryId, type Product } from '../core/products';

// Card sizes for the course shelf, in catalog order: a large card, two medium,
// a row of small ones and a wide one. Shelves longer than the pattern repeat it.
const BENTO = ['l', 'm', 'm', 's', 's', 's', 'w', 's'];

export function courseCatalog(products: Product[], tile: (p: Product, size?: string) => HTMLElement): HTMLElement {
  // One grid in category order: the categories have no headings on the page
  // (the filter above names them), and a category of one course would leave a
  // large card alone in its row.
  const ordered = catalogGroups(products).flatMap(group => group.products);
  return h('div.course-shelves', {},
    h('section.catalog-shelf', {},
      h('ul.catalog-grid.bento', {}, ...ordered.map((p, i) => tile(p, BENTO[i % BENTO.length])))));
}

const FILTER_KEY = 'dt.catalogCategory';

/** The category the catalog was last filtered by in this tab, or null for all. */
export function savedCategory(): CategoryId | null {
  try {
    const v = sessionStorage.getItem(FILTER_KEY);
    return CATEGORIES.some(c => c.id === v) ? (v as CategoryId) : null;
  } catch {
    return null;
  }
}

/** Keeps only the products of a category; null keeps all. */
export function inCategory(products: Product[], category: CategoryId | null): Product[] {
  return category ? products.filter(p => p.category === category) : products;
}

/**
 * The category filter of the catalog: a row of chips, "All" and every
 * category that has products. Picking one calls onPick and is remembered for
 * the tab, so the courses page and home open with the same filter.
 */
export function categoryFilter(products: Product[], current: CategoryId | null, onPick: (c: CategoryId | null) => void): HTMLElement | null {
  const present = CATEGORIES.filter(c => products.some(p => p.category === c.id));
  if (present.length < 2) return null;
  const name = `catalog-category-${Math.random().toString(36).slice(2, 8)}`;
  const chip = (id: CategoryId | null, label: string) => {
    const input = h('input', { type: 'radio', name, value: id ?? '' }) as HTMLInputElement;
    input.checked = current === id;
    input.addEventListener('change', () => {
      if (!input.checked) return;
      try {
        if (id) sessionStorage.setItem(FILTER_KEY, id);
        else sessionStorage.removeItem(FILTER_KEY);
      } catch { /* Storage is optional. */ }
      onPick(id);
    });
    return h('label.chip', { 'data-category': id ?? 'all' }, input, label);
  };
  return h('div.chips.catalog-filter', { role: 'radiogroup', 'aria-label': t(bi('Категория', 'Category')) },
    chip(null, t(bi('Все', 'All'))),
    ...present.map(c => chip(c.id, t(c.title))));
}
