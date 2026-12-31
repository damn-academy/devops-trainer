// @vitest-environment jsdom
// Workshops as a product kind: categories for every product, the routes of a
// workshop, the old lab address, the catalog filter and the workshop pages.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { homePage } from '../src/app/home';
import { coursesPage } from '../src/app/courses-page';
import { movedHash, routeNeeds } from '../src/app/route-needs';
import { hostMarkdown, workshopHostPage, workshopPage } from '../src/app/workshop-page';
import { setLang } from '../src/core/i18n';
import { CATEGORIES, PRODUCTS, catalogGroups, productById, productRoute, visibleProducts } from '../src/core/products';
import { href, localHref, parseRoute } from '../src/core/router';

const ID = 'kubernetes-in-90-minutes';
const TITLE_EN = 'Kubernetes in 90 minutes: namespaces, the reconcile loop, operators, autoscaling and GitOps';

afterEach(() => {
  setLang('ru');
  sessionStorage.clear();
});

describe('categories', () => {
  it('gives every product a known category', () => {
    const ids = CATEGORIES.map((c) => c.id);
    expect(ids).toEqual(['infra', 'tools', 'business', 'languages', 'text-media', 'science', 'arts']);
    for (const p of PRODUCTS) expect(ids, p.id).toContain(p.category);
  });

  it('groups products in category order', () => {
    expect(catalogGroups(PRODUCTS).map((g) => g.category)).toEqual(['infra', 'tools', 'business', 'languages', 'text-media', 'science', 'arts']);
  });
});

describe('the workshop kind', () => {
  it('registers the cloud workshop with its facts', () => {
    const w = productById(ID)!;
    expect(w).toMatchObject({ kind: 'workshop', category: 'infra' });
    expect(w.title.en).toBe(TITLE_EN);
    expect(w.title.ru).toBe('Kubernetes за 90 минут: namespaces, reconcile loop, операторы, автомасштабирование и GitOps');
    expect(w.workshop!.minutes).toBe(90);
    expect(w.workshop!.held[0]!.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(visibleProducts('workshop')).toContain(w);
  });

  it('parses and builds the workshop routes', () => {
    for (const hash of [localHref(`#/workshop/${ID}`), localHref(`#/workshop/${ID}/run`), localHref(`#/workshop/${ID}/host`)]) expect(href(parseRoute(hash))).toBe(hash);
    expect(parseRoute(localHref(`#/workshop/${ID}/run`))).toEqual({ name: 'workshop', id: ID, part: 'run' });
    expect(parseRoute(localHref(`#/workshop/${ID}/other`)).name).toBe('notfound');
    expect(href(productRoute(productById(ID)!))).toBe(localHref(`#/workshop/${ID}`));
  });

  it('loads the lab for the interactive part only', () => {
    const lookup = { lessonBlock: () => undefined };
    expect(routeNeeds({ name: 'workshop', id: ID, part: 'run' }, lookup)).toEqual({ kind: 'item', id: `lab:${ID}` });
    expect(routeNeeds({ name: 'workshop', id: ID }, lookup)).toEqual({ kind: 'pages' });
    expect(routeNeeds({ name: 'workshop', id: ID, part: 'host' }, lookup)).toEqual({ kind: 'pages' });
  });

  it('moves the old lab address to the interactive part, keeping the query', () => {
    expect(movedHash(parseRoute(localHref('#/lab/cloud-90')), localHref('#/lab/cloud-90'))).toBe(localHref(`#/workshop/${ID}/run`));
    expect(movedHash(parseRoute(localHref('#/lab/cloud-90?autostart=1')), localHref('#/lab/cloud-90?autostart=1'))).toBe(localHref(`#/workshop/${ID}/run?autostart=1`));
    expect(movedHash(parseRoute(localHref('#/lab/multinode')), localHref('#/lab/multinode'))).toBeNull();
  });

  it('moves the former workshop id to the new one, keeping the part and the query', () => {
    const old = 'build-and-break-a-cloud';
    expect(movedHash(parseRoute(localHref(`#/workshop/${old}`)), localHref(`#/workshop/${old}`))).toBe(localHref(`#/workshop/${ID}`));
    expect(movedHash(parseRoute(localHref(`#/workshop/${old}/run?autostart=1`)), localHref(`#/workshop/${old}/run?autostart=1`))).toBe(localHref(`#/workshop/${ID}/run?autostart=1`));
    expect(movedHash(parseRoute(localHref(`#/workshop/${old}/host`)), localHref(`#/workshop/${old}/host`))).toBe(localHref(`#/workshop/${ID}/host`));
    expect(movedHash(parseRoute(localHref(`#/workshop/${ID}`)), localHref(`#/workshop/${ID}`))).toBeNull();
  });

  it('keeps the plan on the product page equal to the parts of the lab', async () => {
    const { PARTS } = await import('../src/engine/cloudlab/steps');
    const plan = productById(ID)!.workshop!.plan!;
    expect(plan.map((x) => x.minutes)).toEqual(PARTS.map((p) => p.minutes));
    expect(plan.map((x) => x.title)).toEqual(PARTS.map((p) => p.title));
  });

  it('keeps the short links and the old ones in nginx', () => {
    const conf = readFileSync(join(__dirname, '..', '..', 'deploy', 'nginx.conf'), 'utf8');
    expect(conf).toContain('return 301 /$old_lang/workshop/kubernetes-in-90-minutes$is_args$args;');
    expect(conf).toMatch(/w\/build-and-break-a-cloud\/\?\$/);
    expect(conf).not.toMatch(/\/workshop\/build-and-break-a-cloud/);
  });
});

describe('the catalog', () => {
  it('shows a category filter and a workshops section on home', () => {
    setLang('en');
    const el = homePage().el;
    const chips = [...el.querySelectorAll('.catalog-filter .chip')].map((c) => c.getAttribute('data-category'));
    expect(chips[0]).toBe('all');
    expect(chips).toContain('infra');
    expect(el.querySelector('.catalog-workshops a.catalog-tile')?.getAttribute('href')).toBe(localHref(`#/workshop/${ID}`));
  });

  it('filters the sections of home by category', () => {
    const el = homePage().el;
    const business = el.querySelector<HTMLInputElement>('.catalog-filter .chip[data-category="business"] input')!;
    business.checked = true;
    business.dispatchEvent(new Event('change'));
    expect(el.querySelector('.catalog-workshops')).toBeNull();
    const tiles = [...el.querySelectorAll('.catalog-tile')].map((a) => a.getAttribute('href'));
    expect(tiles.length).toBeGreaterThan(0);
    for (const h of tiles) expect(productById(h!.split('/').pop()!)?.category).toBe('business');
  });

  it('opens the courses page with the category chosen on home', () => {
    sessionStorage.setItem('dt.catalogCategory', 'science');
    const tiles = [...coursesPage().el.querySelectorAll('.catalog-tile')].map((a) => a.getAttribute('href'));
    expect(tiles).toEqual([localHref('#/course/scithink')]);
  });
});

describe('the workshop pages', () => {
  it('renders the landing with Start and Run it yourself', () => {
    setLang('en');
    const el = workshopPage(ID).el;
    expect(el.querySelector('h1')?.textContent).toBe(TITLE_EN);
    const links = [...el.querySelectorAll('.workshop-actions a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual([localHref(`#/workshop/${ID}/run`), localHref(`#/workshop/${ID}/host`)]);
    expect(el.textContent).toContain('90 minutes');
    expect(el.textContent).toContain('Stevens Institute of Technology');
    expect(el.textContent).not.toMatch(/cloud-90/i);
    expect(el.querySelectorAll('.workshop-learn li').length).toBeGreaterThanOrEqual(9);
    expect(el.querySelectorAll('.workshop-plan li')).toHaveLength(8);
    expect(el.textContent).toContain('namespace');
  });

  it('renders the presenter material from the Markdown file of each language', () => {
    for (const lang of ['ru', 'en'] as const) {
      setLang(lang);
      expect(hostMarkdown(ID)).toBe(readFileSync(join(__dirname, '..', 'src', 'workshops', ID, `host.${lang}.md`), 'utf8'));
      const el = workshopHostPage(ID).el;
      expect(el.querySelector('h1')?.textContent).toBe(hostMarkdown(ID)!.split('\n')[0]!.replace(/^#\s+/, ''));
    }
  });

  it('shows not found for an unknown workshop', () => {
    expect(workshopPage('nope').el.querySelector('h1')).toBeNull();
  });
});
