import { h } from '../core/dom';
import { catalogGroups, type Product } from '../core/products';

// Card sizes for the course shelf, in catalog order: a large card, two medium,
// a row of small ones and a wide one. Shelves longer than the pattern repeat it.
const BENTO = ['l', 'm', 'm', 's', 's', 's', 'w', 's'];

export function courseCatalog(products: Product[], tile: (p: Product, size?: string) => HTMLElement): HTMLElement {
  // One grid in shelf order: the shelves have no headings on the page, and a
  // shelf of one course would leave a large card alone in its row.
  const ordered = catalogGroups(products).flatMap(group => group.products);
  return h('div.course-shelves', {},
    h('section.catalog-shelf', {},
      h('ul.catalog-grid.bento', {}, ...ordered.map((p, i) => tile(p, BENTO[i % BENTO.length])))));
}
