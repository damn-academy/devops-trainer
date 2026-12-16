// Short addresses of courses: https://damn.academy/<alias> (Russian) and
// /en/<alias> (English) open a route of the app. Each is a small static page
// with its own preview tags that sets the language and forwards the reader to
// the route, like the share pages of build-share.mjs. The list is explicit, so
// it also works for hidden courses, which the catalog does not link to.
// deploy/nginx.conf serves each alias with `location = /<alias>` (and
// `/<alias>/`, `/en/<alias>`, `/en/<alias>/`); public/sitemap.xml lists them.
//
//   node scripts/build-share.mjs --aliases   writes only these pages (no browser)

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const SITE = 'https://damn.academy';

/** alias → route and the preview text in both languages. */
export const ALIASES = [
  {
    alias: 'deep',
    route: '#/course/deep',
    title: { ru: 'Kubernetes Deep Dive', en: 'Kubernetes Deep Dive' },
    description: {
      ru: 'Как Kubernetes устроен изнутри, начиная с контейнера: пространства имён, корень контейнера из слоёв образа, контрольные группы, сеть контейнера и программа runc, которая собирает из всего этого контейнер.',
      en: 'How Kubernetes works on the inside, starting with the container: namespaces, a root made of image layers, control groups, the container network and the runc runtime.',
    },
  },
  {
    alias: 'time-machine',
    route: '#/time-machine',
    image: 'og-time-machine.png',
    title: { ru: 'Kubernetes Time Machine', en: 'Kubernetes Time Machine' },
    description: {
      ru: 'Все версии Kubernetes от v0.2 (2014) до v1.37 (2026) во вкладке браузера: настоящий control plane каждой версии, десять задач на разных версиях, карта функциональности и сравнение любых версий.',
      en: 'Every Kubernetes version from v0.2 (2014) to v1.37 (2026) in a browser tab: the real control plane of each version, ten tasks across versions, a functionality map and a comparison of any versions.',
    },
  },
];

/** Top-level paths the site already uses: an alias never shadows them. */
export const RESERVED = ['en', 's', 'learn', 'assets', 'v86', 'rv64', 'registry', 'media', 'templates', 'check', 'healthz', 'index.html', 'sw.js'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The public path of an alias in a language: /deep/ or /en/deep/. */
export const aliasPath = (alias, lang) => `${lang === 'ru' ? '' : '/en'}/${alias}/`;

/** The page of one alias in one language. */
export function aliasPage(a, lang) {
  if (!/^[a-z][a-z0-9-]*$/.test(a.alias) || RESERVED.includes(a.alias)) throw new Error(`bad alias ${a.alias}`);
  if (!/^#\/[\w./-]+$/.test(a.route)) throw new Error(`bad route ${a.route} of alias ${a.alias}`);
  const path = aliasPath(a.alias, lang);
  const title = a.title[lang];
  const desc = a.description[lang];
  const img = `${SITE}/${a.image ?? 'og-image.png'}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — damn.academy</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="damn.academy">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${img}">
<meta property="og:locale" content="${lang === 'ru' ? 'ru_RU' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<script>try{localStorage.setItem('dt.lang','${lang}')}catch(e){}location.replace('/${a.route}')</script>
</head>
<body><p><a href="/${a.route}">${esc(title)}</a></p></body>
</html>
`;
}

/** Write every alias page under `out` (web/public): <alias>/index.html and en/<alias>/index.html. */
export function writeAliases(out, aliases = ALIASES) {
  const written = [];
  for (const a of aliases)
    for (const lang of ['ru', 'en']) {
      const dir = join(out, lang === 'ru' ? '' : 'en', a.alias);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'index.html'), aliasPage(a, lang));
      written.push(aliasPath(a.alias, lang));
    }
  return written;
}
