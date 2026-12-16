// Every page of the site has two share pages, /s/<slug>/ (Russian) and
// /en/s/<slug>/ (English), each with that page's own title, description and
// picture in its language (src/core/share.ts). The picture is the cover of the
// catalog item or section the page belongs to, in the page's language. This
// test fails when a page kind, a catalog item, a lesson, a workshop or a Time
// Machine page has no share page, when a catalog item or section has no cover
// in either language, when a page does not show its item's cover in its own
// language, when two pages share a description, when a preview is in the wrong
// language or uses the site's common picture, and when nginx would not serve them.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT_PAGES } from '../src/app/about-content';
import { EMULATORS, HIDDEN_EMULATORS } from '../src/app/sandbox/registry';
import { hostMarkdown } from '../src/app/workshop-host';
import { VERSIONS } from '../src/blocks/time-machine/data/versions';
import { TASKS } from '../src/blocks/time-machine/tasks';
import { setLang } from '../src/core/i18n';
import { PRODUCTS, productRoute } from '../src/core/products';
import { registry } from '../src/core/registry';
import { href, parseRoute, type Route } from '../src/core/router';
import {
  HOME, SECTION_COVERS, SHARE_ALIASES, SHARE_EXCLUDED, SHARE_LANGS, UNSHARED_LABS, aliasPath, coverPath, isCourseBlock, isWorkshop,
  shareCovers, shareEntries, shareFiles, sharePage, sharePath, shareProblems, shareSlug, type ShareEntry,
} from '../src/core/share';

const root = new URL('..', import.meta.url).pathname;
const entries = shareEntries(registry);
const routes = new Set(entries.map((e) => e.route));
const has = (r: Route) => routes.has(href(r));
const meta = (html: string, prop: string) => new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)">`).exec(html)?.[1];

describe('every page has share pages', () => {
  it('every kind of route is shared or excluded with a reason', () => {
    const src = readFileSync(`${root}src/core/router.ts`, 'utf8');
    const union = /export type Route =([\s\S]*?);\n/.exec(src)![1];
    const names = [...union.matchAll(/name: '([\w-]+)'/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(15);
    const shared = new Set(entries.map((e) => parseRoute(e.route).name));
    for (const n of names) {
      const why = SHARE_EXCLUDED[n as Route['name']];
      if (why) expect(why.length, n).toBeGreaterThan(5);
      else expect(shared.has(n as Route['name']), `route #/${n}: no share page and no reason in SHARE_EXCLUDED`).toBe(true);
    }
  });

  it('every share route opens a page of the app', () => {
    for (const e of entries) expect(parseRoute(e.route).name, e.route).not.toBe('notfound');
    expect(new Set(entries.map((e) => shareSlug(e.route))).size).toBe(entries.length);
  });

  it('every catalog item, hidden ones included, and every part of a workshop', () => {
    for (const p of PRODUCTS) {
      expect(has(productRoute(p)), p.id).toBe(true);
      if (p.kind !== 'workshop') continue;
      if (registry.widgets.has(`lab:${p.id}`)) expect(has({ name: 'workshop', id: p.id, part: 'run' }), `${p.id}/run`).toBe(true);
      for (const l of SHARE_LANGS) {
        setLang(l);
        if (hostMarkdown(p.id)) expect(has({ name: 'workshop', id: p.id, part: 'host' }), `${p.id}/host`).toBe(true);
      }
    }
  });

  it('every block, lesson, explainer and exam', () => {
    for (const b of registry.orderedBlocks(true)) expect(isCourseBlock(b.id) ? routes.has(`#/course/${b.id}`) || routes.has(`#/profession/${b.id}`) : has({ name: 'block', id: b.id }), b.id).toBe(true);
    for (const l of registry.lessons.values()) expect(has({ name: 'lesson', id: l.id }), l.id).toBe(true);
    for (const x of registry.explainers.values()) expect(has({ name: 'explainer', id: x.id }), x.id).toBe(true);
    for (const x of registry.exams.values()) expect(has({ name: 'exam', id: x.id }), x.id).toBe(true);
  });

  it('the help, the sandbox and the lab pages', () => {
    for (const r of ['#/', '#/professions', '#/courses', '#/local-lab', '#/about', '#/sandbox']) expect(routes.has(r), r).toBe(true);
    for (const pg of ABOUT_PAGES) expect(has({ name: 'about', page: pg.id }), pg.id).toBe(true);
    for (const e of [...EMULATORS, ...HIDDEN_EMULATORS]) expect(has({ name: 'sandbox', id: e.id }), e.id).toBe(true);
    for (const w of registry.widgets.values()) {
      if (!w.id.startsWith('lab:')) continue;
      const id = w.id.slice(4);
      expect(has({ name: 'lab', id }) || isWorkshop(id) || !!UNSHARED_LABS[id], `#/lab/${id}: no share page and no reason in UNSHARED_LABS`).toBe(true);
    }
  });

  it('the Time Machine: the hub, the maps, every version, every task and every stop', () => {
    for (const page of ['map', 'landscape', 'compare'] as const) expect(has({ name: 'time-machine', page }), page).toBe(true);
    expect(has({ name: 'time-machine' })).toBe(true);
    for (const v of VERSIONS) expect(has({ name: 'time-machine', version: v.id }), v.id).toBe(true);
    for (const t of TASKS) {
      expect(has({ name: 'time-machine', view: 'task', task: t.id }), t.id).toBe(true);
      t.stops.forEach((s, i) => {
        expect(has({ name: 'time-machine', view: 'task', task: t.id, version: s.version }), `${t.id} ${s.version}`).toBe(true);
        if (i) expect(has({ name: 'time-machine', view: 'compare', task: t.id, version: t.stops[i - 1].version, b: s.version }), `${t.id} ${s.version}`).toBe(true);
      });
    }
  });
});

describe('every share page has its own preview in its language', () => {
  it('titles and descriptions are the page’s own, in the page’s language', () => {
    expect(shareProblems(entries)).toEqual([]);
  });

  it('finds a description used twice or a preview in the wrong language', () => {
    const a: ShareEntry = { route: '#/courses', cover: 'home', title: { ru: 'Курсы', en: 'Courses' }, description: { ru: 'Курс учит навыку.', en: 'A course teaches a skill.' } };
    expect(shareProblems([a, { ...a, route: '#/professions' }])).toHaveLength(2);
    expect(shareProblems([{ ...a, description: { ru: 'Курс учит навыку.', en: 'Курс учит навыку по-английски.' } }])).not.toEqual([]);
  });

  it('each page names its language and its own address and shows its item’s cover in that language', () => {
    const files = shareFiles(entries);
    // Two per page, two per alias and the English front page.
    expect(files).toHaveLength(entries.length * 2 + SHARE_ALIASES.length * 2 + 1);
    const covers = new Set(shareCovers().map((c) => c.id));
    for (const f of files) {
      const lang = f.file.startsWith('en/') ? 'en' : 'ru';
      const path = `/${f.file.replace(/index\.html$/, '')}`;
      expect(f.html, f.file).toContain(`<html lang="${lang}">`);
      expect(meta(f.html, 'og:locale'), f.file).toBe(lang === 'ru' ? 'ru_RU' : 'en_US');
      expect(meta(f.html, 'og:url'), f.file).toBe(`https://damn.academy${path}`);
      const img = meta(f.html, 'og:image')!;
      expect(img, f.file).not.toContain('og-image.png');
      const m = new RegExp(`^https://damn\\.academy/covers/([a-z0-9.-]+)\\.${lang}\\.jpg$`).exec(img);
      expect(m, `${f.file}: ${img}`).toBeTruthy();
      expect(covers.has(m![1]), `${f.file}: ${m![1]} is not a cover`).toBe(true);
      expect(f.html, f.file).toContain(`localStorage.setItem('dt.lang','${lang}')`);
      expect(f.html, f.file).toContain(`location.replace('/?lang=${lang}#/`);
    }
    for (const e of entries)
      for (const l of SHARE_LANGS) {
        const html = files.find((f) => f.file === `${sharePath(e.route, l).slice(1)}index.html`)!.html;
        expect(meta(html, 'og:image'), e.route).toBe(`https://damn.academy${coverPath(e.cover, l)}`);
      }
  });

  it('every page shows the cover of its own catalog item or section', () => {
    const cover = (route: string) => entries.find((e) => e.route === route)?.cover;
    // A catalog item's own page shows its own cover.
    for (const p of PRODUCTS) expect(cover(href(productRoute(p))), p.id).toBe(shareSlug(href(productRoute(p))));
    // Pages inside an item show the item's cover.
    expect(cover(`#/lesson/${registry.blocks.get('deep')!.lessons[0]}`)).toBe('course-deep');
    expect(cover(`#/lesson/${registry.blocks.get('linux')!.lessons[0]}`)).toBe('profession-devops');
    expect(cover('#/block/linux')).toBe('profession-devops');
    expect(cover(`#/lesson/${registry.blocks.get('en-b1')!.lessons[0]}`)).toBe('course-en-b1');
    expect(cover(`#/lesson/${registry.blocks.get('proofreader')!.lessons[0]}`)).toBe('profession-proofreader');
    expect(cover('#/workshop/kubernetes-in-90-minutes/run')).toBe('workshop-kubernetes-in-90-minutes');
    for (const e of entries) {
      const name = parseRoute(e.route).name;
      if (name === 'time-machine') expect(e.cover, e.route).toBe('time-machine');
      if (name === 'about') expect(e.cover, e.route).toBe('about');
      if (name === 'sandbox') expect(e.cover, e.route).toBe('sandbox');
      if (name === 'lab' || name === 'local-lab') expect(e.cover, e.route).toBe('labs');
      // A lesson, explainer or exam of a course shows that course's cover.
      const r = parseRoute(e.route);
      const block = r.name === 'lesson' ? registry.lessons.get(r.id)?.block : undefined;
      if (block && isCourseBlock(block)) expect(e.cover, e.route).toMatch(new RegExp(`-${block.replace(/\./g, '\\.')}$`));
    }
  });

  it('every catalog item and section has a committed cover in both languages', () => {
    const ids = shareCovers().map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(SECTION_COVERS.map((c) => c.id)));
    for (const p of PRODUCTS) expect(ids, p.id).toContain(shareSlug(href(productRoute(p))));
    for (const id of ids)
      for (const l of SHARE_LANGS) {
        const file = `${root}public${coverPath(id, l)}`;
        expect(existsSync(file), `${coverPath(id, l)}: no cover; run npm run build:covers`).toBe(true);
        expect(statSync(file).size, file).toBeLessThan(250_000);
      }
  });

  it('escapes the text and refuses a route that could break out of the script', () => {
    const page = sharePage({ route: '#/courses', cover: 'home', title: { ru: 'a "b" <c>', en: 'e' }, description: { ru: 'd & e', en: 'f' } }, 'ru');
    expect(page).toContain('a &quot;b&quot; &lt;c&gt;');
    expect(page).toContain('d &amp; e');
    expect(() => sharePage({ route: "#/x');alert(1)//", cover: 'home', title: { ru: '', en: '' }, description: { ru: '', en: '' } }, 'ru')).toThrow();
  });

  it('the front page keeps its Russian preview', () => {
    const index = readFileSync(`${root}index.html`, 'utf8');
    expect(index).toContain('<html lang="ru">');
    expect(index).toContain('<meta property="og:locale" content="ru_RU" />');
    expect(index).toContain(`<meta property="og:description" content="${HOME.description.ru}" />`);
  });
});

describe('the site serves the share pages', () => {
  const conf = readFileSync(`${root}../deploy/nginx.conf`, 'utf8');
  // Regex locations in order: the first that matches a path serves it.
  const regexes = [...conf.matchAll(/location (~\*?) "([^"]+)" \{\s*([^\n]*)/g)].map((m) => ({ re: new RegExp(m[2], m[1] === '~*' ? 'i' : ''), body: m[3] }));
  const served = (p: string) => regexes.find((x) => x.re.test(p));

  it('nginx serves every share page and alias with and without the slash, from its own file', () => {
    for (const e of entries)
      for (const l of SHARE_LANGS) {
        const p = sharePath(e.route, l);
        for (const q of [p, p.slice(0, -1)]) {
          const loc = served(q);
          expect(loc?.body, q).toBe('try_files $share_path/index.html =404;');
          expect(loc!.re.exec(q)!.groups!.share_path).toBe(p.slice(0, -1));
        }
      }
    for (const a of SHARE_ALIASES)
      for (const l of SHARE_LANGS) {
        const p = aliasPath(a.alias, l);
        for (const q of [p, p.slice(0, -1)]) expect(served(q)?.re.exec(q)?.groups?.alias_path, q).toBe(p.slice(0, -1));
      }
    // /en/ is the English front page: the plain location / serves en/index.html.
    expect(served('/en/')).toBeUndefined();
    expect(conf).toMatch(/location \/ \{\s*try_files \$uri \$uri\/ =404;/);
  });

  it('the covers are plain files of the site and the deploy build takes no screenshots', () => {
    for (const id of ['home', 'course-deep'])
      for (const l of SHARE_LANGS) expect(served(coverPath(id, l)), coverPath(id, l)).toBeUndefined();
    const build = readFileSync(`${root}../deploy/build/build.sh`, 'utf8');
    expect(build).not.toMatch(/build:share|build:covers|vite preview/);
    expect(JSON.parse(readFileSync(`${root}package.json`, 'utf8')).scripts['build:covers']).toBe('node scripts/build-covers.mjs');
  });
});
