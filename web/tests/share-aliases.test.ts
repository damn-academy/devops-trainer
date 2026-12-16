// Short course addresses (scripts/share-aliases.mjs): the generated pages, the
// nginx locations that serve them and the sitemap entries stay in step.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error — plain ES module without type declarations
import { ALIASES, aliasPage, aliasPath, writeAliases } from '../scripts/share-aliases.mjs';
import { productById } from '../src/core/products';

type Alias = { alias: string; route: string; title: { ru: string; en: string }; description: { ru: string; en: string } };
const aliases = ALIASES as Alias[];
const root = new URL('..', import.meta.url).pathname;

describe('course aliases', () => {
  it('names /deep, a course of the catalog (hidden ones included), and /time-machine', () => {
    expect(aliases.map((a) => a.alias)).toEqual(['deep', 'time-machine']);
    for (const a of aliases) {
      if (a.route.startsWith('#/course/')) expect(productById(a.route.replace('#/course/', ''))?.kind).toBe('course');
      else expect(a.route).toBe('#/time-machine');
      expect(a.title.ru && a.title.en && a.description.ru && a.description.en).toBeTruthy();
    }
  });

  it('writes a page per language that sets the language and opens the route', () => {
    const out = mkdtempSync(join(tmpdir(), 'aliases-'));
    try {
      expect(writeAliases(out)).toEqual(['/deep/', '/en/deep/', '/time-machine/', '/en/time-machine/']);
      const ru = readFileSync(join(out, 'deep', 'index.html'), 'utf8');
      const en = readFileSync(join(out, 'en', 'deep', 'index.html'), 'utf8');
      expect(ru).toContain(`localStorage.setItem('dt.lang','ru')`);
      expect(ru).toContain(`location.replace('/#/course/deep')`);
      expect(ru).toContain('<link rel="canonical" href="https://damn.academy/deep/">');
      expect(en).toContain(`localStorage.setItem('dt.lang','en')`);
      expect(en).toContain('<meta property="og:url" content="https://damn.academy/en/deep/">');
      expect(en).toContain('<meta property="og:image" content="https://damn.academy/og-image.png">');
      const tm = readFileSync(join(out, 'en', 'time-machine', 'index.html'), 'utf8');
      expect(tm).toContain('<meta property="og:image" content="https://damn.academy/og-time-machine.png">');
      expect(tm).toContain('<meta property="og:locale" content="en_US">');
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it('escapes the preview text and refuses aliases that would shadow the site', () => {
    const page = aliasPage({ alias: 'x', route: '#/course/x', title: { ru: 'a "b" <c>', en: 'e' }, description: { ru: 'd & e', en: 'f' } }, 'ru');
    expect(page).toContain('a &quot;b&quot; &lt;c&gt;');
    expect(page).toContain('d &amp; e');
    for (const bad of ['en', 's', 'learn', 'v86', 'Deep', '../x'])
      expect(() => aliasPage({ alias: bad, route: '#/course/x', title: { ru: '', en: '' }, description: { ru: '', en: '' } }, 'ru')).toThrow();
    expect(() => aliasPage({ alias: 'x', route: "#/course/x');alert(1)//", title: { ru: '', en: '' }, description: { ru: '', en: '' } }, 'ru')).toThrow();
  });

  it('the committed pages match the generator', () => {
    for (const a of aliases)
      for (const lang of ['ru', 'en'] as const)
        expect(readFileSync(join(root, 'public', aliasPath(a.alias, lang), 'index.html'), 'utf8')).toBe(aliasPage(a, lang));
  });

  it('nginx serves every alias with and without the slash, and nothing else', () => {
    const conf = readFileSync(join(root, '..', 'deploy', 'nginx.conf'), 'utf8');
    const m = conf.match(/location ~ "(\^\(\?<alias_path>[^"]+)" \{\s*try_files \$alias_path\/index\.html =404;/);
    expect(m).toBeTruthy();
    const re = new RegExp(m![1]);
    for (const a of aliases)
      for (const p of [`/${a.alias}`, `/${a.alias}/`, `/en/${a.alias}`, `/en/${a.alias}/`]) expect(re.exec(p)?.groups?.alias_path).toBe(p.replace(/\/$/, ''));
    for (const p of ['/deeper', '/deep/x', '/s/deep', '/en/en/deep', '/']) expect(re.test(p)).toBe(false);
  });

  it('the sitemap lists every alias in both languages', () => {
    const map = readFileSync(join(root, 'public', 'sitemap.xml'), 'utf8');
    for (const a of aliases) for (const lang of ['ru', 'en'] as const) expect(map).toContain(`<loc>https://damn.academy${aliasPath(a.alias, lang)}</loc>`);
  });
});
