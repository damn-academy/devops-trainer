// Every page of the site has a prebuilt page in every language at its real
// address, /<lang>/<path>/index.html, with that page's own title, description,
// picture, canonical address and hreflang pairs (src/core/share.ts). The
// picture is the cover of the catalog item or section the page belongs to, in
// the page's language. This test fails when a page kind, a catalog item, a
// lesson, a workshop or a Time Machine page has no page, when a catalog item
// or section has no cover in either language, when a page does not show its
// item's cover in its own language, when two pages share a description, when
// a preview is in the wrong language or uses the site's common picture, when
// nginx would not serve the pages, and when an old share page (/s/<slug>/,
// /en/s/<slug>/) would not be redirected to its page in its language.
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
import { parseRoute, routePath, type Route } from '../src/core/router';
import {
  HOME, SECTION_COVERS, SHARE_ALIASES, SHARE_EXCLUDED, SHARE_LANGS, UNSHARED_LABS, coverPath, isCourseBlock, isWorkshop, oldSharePath,
  pageFile, pageHtml, pageMeta, pagePath, shareCovers, shareEntries, shareFiles, shareProblems, shareSlug, shellFile, type ShareEntry,
} from '../src/core/share';

const root = new URL('..', import.meta.url).pathname;
const entries = shareEntries(registry);
const routes = new Set(entries.map((e) => e.route));
const has = (r: Route) => routes.has(routePath(r));
const meta = (html: string, prop: string) => new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`).exec(html)?.[1];
const shell = readFileSync(`${root}index.html`, 'utf8');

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
      else expect(shared.has(n as Route['name']), `route /${n}: no page and no reason in SHARE_EXCLUDED`).toBe(true);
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
    for (const b of registry.orderedBlocks(true)) expect(isCourseBlock(b.id) ? routes.has(`/course/${b.id}`) || routes.has(`/profession/${b.id}`) : has({ name: 'block', id: b.id }), b.id).toBe(true);
    for (const l of registry.lessons.values()) expect(has({ name: 'lesson', id: l.id }), l.id).toBe(true);
    for (const x of registry.explainers.values()) expect(has({ name: 'explainer', id: x.id }), x.id).toBe(true);
    for (const x of registry.exams.values()) expect(has({ name: 'exam', id: x.id }), x.id).toBe(true);
  });

  it('the help, the sandbox and the lab pages', () => {
    for (const r of ['/', '/professions', '/courses', '/local-lab', '/about', '/sandbox']) expect(routes.has(r), r).toBe(true);
    for (const pg of ABOUT_PAGES) expect(has({ name: 'about', page: pg.id }), pg.id).toBe(true);
    for (const e of [...EMULATORS, ...HIDDEN_EMULATORS]) expect(has({ name: 'sandbox', id: e.id }), e.id).toBe(true);
    for (const w of registry.widgets.values()) {
      if (!w.id.startsWith('lab:')) continue;
      const id = w.id.slice(4);
      expect(has({ name: 'lab', id }) || isWorkshop(id) || !!UNSHARED_LABS[id], `/lab/${id}: no page and no reason in UNSHARED_LABS`).toBe(true);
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
    const a: ShareEntry = { route: '/courses', cover: 'home', title: { ru: 'Курсы', en: 'Courses' }, description: { ru: 'Курс учит навыку.', en: 'A course teaches a skill.' } };
    expect(shareProblems([a, { ...a, route: '/professions' }])).toHaveLength(2);
    expect(shareProblems([{ ...a, description: { ru: 'Курс учит навыку.', en: 'Курс учит навыку по-английски.' } }])).not.toEqual([]);
  });

  it('each page names its language, its own address and the other languages, and shows its item’s cover in that language', () => {
    const files = shareFiles(entries, shell);
    // One per page and language, one per alias and language, and the generic page of each section.
    expect(files).toHaveLength((entries.length + SHARE_ALIASES.length + 1) * SHARE_LANGS.length);
    expect(new Set(files.map((f) => f.file)).size).toBe(files.length);
    const covers = new Set(shareCovers().map((c) => c.id));
    const generic = new Set(SHARE_LANGS.map(shellFile));
    for (const f of files) {
      const lang = f.file.split('/')[0];
      expect(SHARE_LANGS, f.file).toContain(lang);
      expect(f.html, f.file).toContain(`<html lang="${lang}">`);
      expect(meta(f.html, 'og:locale'), f.file).toBe(lang === 'ru' ? 'ru_RU' : 'en_US');
      // The page is the app itself: its scripts start it at this address, without a redirect.
      expect(f.html, f.file).toContain('<script type="module" src="/src/main.ts"></script>');
      expect(f.html, f.file).not.toContain('location.replace');
      expect(f.html.match(/<title>/g), f.file).toHaveLength(1);
      expect(f.html.match(/<meta name="description"/g), f.file).toHaveLength(1);
      const img = meta(f.html, 'og:image')!;
      expect(img, f.file).not.toContain('og-image.png');
      const m = new RegExp(`^https://damn\\.academy/covers/([a-z0-9.-]+)\\.${lang}\\.jpg$`).exec(img);
      expect(m, `${f.file}: ${img}`).toBeTruthy();
      expect(covers.has(m![1]), `${f.file}: ${m![1]} is not a cover`).toBe(true);
      if (generic.has(f.file)) {
        // A page that is not prebuilt gets this one: it names no address of its own.
        expect(f.html, f.file).not.toContain('rel="canonical"');
        expect(meta(f.html, 'og:url'), f.file).toBeUndefined();
        continue;
      }
      const path = `/${f.file.replace(/index\.html$/, '')}`.replace(/(.)\/$/, '$1');
      expect(meta(f.html, 'og:url'), f.file).toBe(`https://damn.academy${path === `/${lang}` ? `${path}/` : path}`);
    }
    for (const e of entries)
      for (const l of SHARE_LANGS) {
        const html = files.find((f) => f.file === pageFile(e.route, l))!.html;
        expect(meta(html, 'og:image'), e.route).toBe(`https://damn.academy${coverPath(e.cover, l)}`);
        expect(html, e.route).toContain(`<link rel="canonical" href="https://damn.academy${pagePath(e.route, l)}" />`);
        for (const o of SHARE_LANGS) expect(html, e.route).toContain(`<link rel="alternate" hreflang="${o}" href="https://damn.academy${pagePath(e.route, o)}" />`);
        expect(html, e.route).toContain(`<link rel="alternate" hreflang="x-default" href="https://damn.academy${pagePath(e.route, SHARE_LANGS[0])}" />`);
      }
    // An alias is a page of its own whose canonical address is its route.
    for (const a of SHARE_ALIASES)
      for (const l of SHARE_LANGS) {
        const html = files.find((f) => f.file === pageFile(`/${a.alias}`, l))!.html;
        expect(meta(html, 'og:url'), a.alias).toBe(`https://damn.academy/${l}/${a.alias}`);
        expect(html, a.alias).toContain(`<link rel="canonical" href="https://damn.academy${pagePath(a.route, l)}" />`);
        expect(parseRoute(`/${a.alias}`), a.alias).toEqual(parseRoute(a.route));
      }
  });

  it('every page shows the cover of its own catalog item or section', () => {
    const cover = (route: string) => entries.find((e) => e.route === route)?.cover;
    // A catalog item's own page shows its own cover.
    for (const p of PRODUCTS) expect(cover(routePath(productRoute(p))), p.id).toBe(shareSlug(routePath(productRoute(p))));
    // Pages inside an item show the item's cover.
    expect(cover(`/lesson/${registry.blocks.get('deep')!.lessons[0]}`)).toBe('course-deep');
    expect(cover(`/lesson/${registry.blocks.get('linux')!.lessons[0]}`)).toBe('profession-devops');
    expect(cover('/block/linux')).toBe('profession-devops');
    expect(cover(`/lesson/${registry.blocks.get('en-b1')!.lessons[0]}`)).toBe('course-en-b1');
    expect(cover(`/lesson/${registry.blocks.get('proofreader')!.lessons[0]}`)).toBe('profession-proofreader');
    expect(cover('/workshop/kubernetes-in-90-minutes/run')).toBe('workshop-kubernetes-in-90-minutes');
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
    for (const p of PRODUCTS) expect(ids, p.id).toContain(shareSlug(routePath(productRoute(p))));
    for (const id of ids)
      for (const l of SHARE_LANGS) {
        const file = `${root}public${coverPath(id, l)}`;
        expect(existsSync(file), `${coverPath(id, l)}: no cover; run npm run build:covers`).toBe(true);
        expect(statSync(file).size, file).toBeLessThan(250_000);
      }
  });

  it('escapes the text and refuses a route that could break out of an attribute', () => {
    const page = pageHtml(shell, pageMeta({ route: '/courses', cover: 'home', title: { ru: 'a "b" <c>', en: 'e' }, description: { ru: 'd & e', en: 'f' } }, 'ru'));
    expect(page).toContain('a &quot;b&quot; &lt;c&gt;');
    expect(page).toContain('d &amp; e');
    expect(() => pageMeta({ route: '/x"><script>', cover: 'home', title: { ru: '', en: '' }, description: { ru: '', en: '' } }, 'ru')).toThrow();
  });

  it('the app shell keeps its Russian preview', () => {
    expect(shell).toContain('<html lang="ru">');
    expect(shell).toContain('<meta property="og:locale" content="ru_RU" />');
    expect(shell).toContain(`<meta property="og:description" content="${HOME.description.ru}" />`);
  });
});

/** The redirect of an old share page by the rules of deploy/nginx.conf, or undefined. */
function oldShareTarget(conf: string, path: string): string | undefined {
  const m = /location ~ "(\^\/\(\?:\(\?<s_lang>[^"]+)" \{([\s\S]*?)\n {4}\}/.exec(conf);
  if (!m) throw new Error('nginx.conf: no location of the old share pages');
  const at = new RegExp(m[1]).exec(path);
  if (!at) return undefined;
  const lang = at.groups!.s_lang || 'ru';
  const slug = at.groups!.slug;
  for (const rule of m[2].matchAll(/if \(\$slug ~ "([^"]+)"\) \{ return 301 ([^;]+); \}/g)) {
    const hit = new RegExp(rule[1]).exec(slug);
    if (hit) return rule[2].replace(/\$old_lang/g, lang).replace(/\$is_args\$args/g, '').replace(/\$(\d)/g, (_, n: string) => hit[Number(n)]);
  }
  return /return 301 ([^;]+);\s*$/.exec(m[2])![1].replace(/\$old_lang/g, lang).replace(/\$is_args\$args/g, '');
}

describe('the site serves the pages and redirects the old addresses', () => {
  const conf = readFileSync(`${root}../deploy/nginx.conf`, 'utf8');
  // Regex locations in order: the first that matches a path serves it.
  const regexes = [...conf.matchAll(/location (~\*?) "([^"]+)" \{\s*([^\n]*)/g)].map((m) => ({ re: new RegExp(m[2], m[1] === '~*' ? 'i' : ''), src: m[2], body: m[3] }));
  const served = (p: string) => regexes.find((x) => x.re.test(p));

  it('nginx serves every page and alias with and without the slash, from its own file', () => {
    const pages = [...entries.map((e) => e.route), ...SHARE_ALIASES.map((a) => `/${a.alias}`)];
    for (const route of pages)
      for (const l of SHARE_LANGS) {
        const p = pagePath(route, l);
        for (const q of [p, p.endsWith('/') ? p.slice(0, -1) : `${p}/`]) {
          const loc = served(q);
          expect(loc?.body, q).toBe('try_files $uri $uri/index.html /$page_lang/app.html;');
          expect(loc!.re.exec(q)!.groups!.page_lang).toBe(l);
          // try_files $uri/index.html names the prebuilt file.
          expect(`${q.replace(/\/$/, '')}/index.html`.slice(1), q).toBe(pageFile(route, l));
        }
      }
  });

  it('every language of the site has its section and its line in the root redirect', () => {
    const section = /location ~ "\^\/\(\?<page_lang>([a-z|]+)\)/.exec(conf)![1].split('|');
    expect(section.sort()).toEqual([...SHARE_LANGS].sort());
    for (const map of ['dt_lang_stored', 'dt_lang_root']) {
      const body = new RegExp(`map \\$\\w+ \\$${map} \\{([^}]*)\\}`).exec(conf)![1];
      for (const l of SHARE_LANGS) expect(body, `${map}: ${l}`).toMatch(new RegExp(`\\n\\s*${l} ${l};`));
    }
    const browser = /map \$http_accept_language \$dt_lang_browser \{([^}]*)\}/.exec(conf)![1];
    for (const l of SHARE_LANGS.slice(1)) expect(browser, l).toMatch(new RegExp(` ${l};`));
    expect(conf).toMatch(/location = \/ \{[\s\S]*?return 302 \/\$dt_lang_root\/\$is_args\$args;/);
  });

  it('the root redirect follows the browser languages as the app does', () => {
    const rule = /"~\*([^"]+)" en;/.exec(conf)![1];
    const nginx = (header: string) => (new RegExp(rule, 'i').test(header) ? 'en' : 'ru');
    for (const header of ['en-US,en;q=0.9', 'en', 'de-DE,de;q=0.9,en;q=0.8', 'ru-RU,ru;q=0.9,en;q=0.8', 'en-US,en;q=0.9,ru;q=0.5', 'de-DE', '', 'fr, ru'])
      expect(nginx(header), header).toBe(header.split(',').some((x) => /^\s*ru\b/i.test(x)) ? 'ru' : header.split(',').some((x) => /^\s*en\b/i.test(x)) ? 'en' : 'ru');
  });

  it('every old share page lands on its page in its language', () => {
    for (const e of entries)
      for (const l of SHARE_LANGS) {
        const old = oldSharePath(e.route, l);
        expect(served(old)?.re.source, old).toContain('s_lang');
        expect(served(old.slice(0, -1))?.re.source, old).toContain('s_lang');
        expect(oldShareTarget(conf, old), old).toBe(pagePath(e.route, l));
      }
    expect(oldShareTarget(conf, '/s/no-such-page/')).toBe('/ru/');
  });

  it('old short addresses land on their pages', () => {
    const target = (path: string) => {
      const loc = served(path);
      if (!loc) return undefined;
      const block = conf.slice(conf.indexOf(`"${loc.src}"`));
      const ret = /return 301 ([^;]+);/.exec(block)![1];
      const g = loc.re.exec(path)!.groups ?? {};
      const lang = g.w_lang || 'ru';
      return ret.replace(/\$old_lang/g, lang).replace(/\$is_args\$args/g, '').replace(/\$(\w+)/g, (_, k: string) => g[k] ?? `$${k}`);
    };
    expect(target('/w/kubernetes-in-90-minutes')).toBe('/ru/workshop/kubernetes-in-90-minutes');
    expect(target('/en/w/kubernetes-in-90-minutes/')).toBe('/en/workshop/kubernetes-in-90-minutes');
    expect(target('/w/build-and-break-a-cloud')).toBe('/ru/workshop/kubernetes-in-90-minutes');
    expect(target('/en/w/build-and-break-a-cloud')).toBe('/en/workshop/kubernetes-in-90-minutes');
    expect(target('/deep')).toBe('/ru/deep');
    expect(target('/time-machine/')).toBe('/ru/time-machine');
    expect(parseRoute('/deep')).toEqual({ name: 'course', id: 'deep' });
  });

  it('the covers are plain files of the site and the deploy build takes no screenshots', () => {
    for (const id of ['home', 'course-deep'])
      for (const l of SHARE_LANGS) expect(served(coverPath(id, l)), coverPath(id, l)).toBeUndefined();
    const build = readFileSync(`${root}../deploy/build/build.sh`, 'utf8');
    expect(build).not.toMatch(/build:share|build:covers|vite preview/);
    expect(JSON.parse(readFileSync(`${root}package.json`, 'utf8')).scripts['build:covers']).toBe('node scripts/build-covers.mjs');
  });
});
