// Every page of the site has two share pages, /s/<slug>/ (Russian) and
// /en/s/<slug>/ (English), each with that page's own title, description and
// picture in its language (src/core/share.ts). This test fails when a page
// kind, a catalog item, a lesson, a workshop or a Time Machine page has no
// share page, when two pages share a description, when a preview is in the
// wrong language or uses the site's common picture, and when nginx or the
// deploy build would not serve them.
import { readFileSync } from 'node:fs';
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
  HOME, SHARE_ALIASES, SHARE_EXCLUDED, SHARE_LANGS, UNSHARED_LABS, aliasPath, isCourseBlock, isWorkshop,
  shareEntries, shareFiles, sharePage, sharePath, shareProblems, shareShots, shareSlug, type ShareEntry,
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
    const a: ShareEntry = { route: '#/courses', title: { ru: 'Курсы', en: 'Courses' }, description: { ru: 'Курс учит навыку.', en: 'A course teaches a skill.' } };
    expect(shareProblems([a, { ...a, route: '#/professions' }])).toHaveLength(2);
    expect(shareProblems([{ ...a, description: { ru: 'Курс учит навыку.', en: 'Курс учит навыку по-английски.' } }])).not.toEqual([]);
  });

  it('each page names its language, its own address and its own picture', () => {
    const files = shareFiles(entries);
    // Two per page, two per alias and the English front page.
    expect(files).toHaveLength(entries.length * 2 + SHARE_ALIASES.length * 2 + 1);
    for (const f of files) {
      const lang = f.file.startsWith('en/') ? 'en' : 'ru';
      const path = `/${f.file.replace(/index\.html$/, '')}`;
      expect(f.html, f.file).toContain(`<html lang="${lang}">`);
      expect(meta(f.html, 'og:locale'), f.file).toBe(lang === 'ru' ? 'ru_RU' : 'en_US');
      expect(meta(f.html, 'og:url'), f.file).toBe(`https://damn.academy${path}`);
      const img = meta(f.html, 'og:image')!;
      expect(img, f.file).not.toContain('og-image.png');
      expect(img, f.file).toMatch(lang === 'ru' ? /^https:\/\/damn\.academy\/s\/[^/]+\/og\.jpg$/ : /^https:\/\/damn\.academy\/en\/s\/[^/]+\/og\.jpg$/);
      expect(f.html, f.file).toContain(`localStorage.setItem('dt.lang','${lang}')`);
      expect(f.html, f.file).toContain(`location.replace('/?lang=${lang}#/`);
    }
    const page = files.find((f) => f.file === 'en/s/time-machine/index.html')!.html;
    expect(meta(page, 'og:title')).toBe('Kubernetes Time Machine');
    expect(meta(page, 'og:image')).toBe('https://damn.academy/en/s/time-machine/og.jpg');
  });

  it('an alias and /en/ are copies of a share page under their own address', () => {
    const files = new Map(shareFiles(entries).map((f) => [f.file, f.html]));
    for (const a of SHARE_ALIASES)
      for (const l of SHARE_LANGS) {
        const html = files.get(`${aliasPath(a.alias, l).slice(1)}index.html`)!;
        expect(meta(html, 'og:image')).toBe(`https://damn.academy${sharePath(a.route, l)}og.jpg`);
        expect(meta(html, 'og:url')).toBe(`https://damn.academy${aliasPath(a.alias, l)}`);
      }
    expect(meta(files.get('en/index.html')!, 'og:locale')).toBe('en_US');
    expect(meta(files.get('en/index.html')!, 'og:image')).toBe('https://damn.academy/en/s/home/og.jpg');
  });

  it('escapes the text and refuses a route that could break out of the script', () => {
    const page = sharePage({ route: '#/courses', title: { ru: 'a "b" <c>', en: 'e' }, description: { ru: 'd & e', en: 'f' } }, 'ru');
    expect(page).toContain('a &quot;b&quot; &lt;c&gt;');
    expect(page).toContain('d &amp; e');
    expect(() => sharePage({ route: "#/x');alert(1)//", title: { ru: '', en: '' }, description: { ru: '', en: '' } }, 'ru')).toThrow();
  });

  it('every page and language has a picture to take, keyed by its text', () => {
    const shots = shareShots(entries);
    expect(shots).toHaveLength(entries.length * 2);
    expect(new Set(shots.map((s) => s.image)).size).toBe(shots.length);
    for (const s of shots) expect(s.image).toBe(`${sharePath(s.route, s.lang).slice(1)}og.jpg`);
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
        // The picture is a plain file of the build.
        expect(served(`${p}og.jpg`), `${p}og.jpg`).toBeUndefined();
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

  it('the deploy build takes the pictures after building the site', () => {
    const build = readFileSync(`${root}../deploy/build/build.sh`, 'utf8');
    const i = build.indexOf('npm run build\n');
    const j = build.indexOf('npm run build:share');
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
    expect(build.indexOf('cp -R dist/v86')).toBeGreaterThan(j);
    expect(JSON.parse(readFileSync(`${root}package.json`, 'utf8')).scripts['build:share']).toBe('node scripts/build-share.mjs');
  });
});
