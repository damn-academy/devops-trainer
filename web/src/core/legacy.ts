// Old addresses of the app. The site routed by '#/<path>' fragments, and
// links of that form are posted on social networks, sent to learners and
// written in old content. A fragment never reaches the server, so the app
// reads it on load and replaces the address with the prefixed one
// (core/router.ts) before the first page is shown. The language of an old
// link is its `?lang=` when it has one, else the stored choice, else the
// prefix the server chose for the bare root (from the cookie or the
// Accept-Language header), else the browser languages. Links that carry a
// secret (the progress transfer, /<lang>/#/p/<code>) use the same way, so
// the secret stays in the fragment and never reaches the server.
// The server's own redirects (old share pages /s/<slug>/, /w/<id>, the bare
// root) are in deploy/nginx.conf.

import { detectLang, langFromQuery, type Lang } from './i18n';
import { splitLang } from './router';

export interface Where {
  pathname: string;
  search: string;
  hash: string;
}

/** `a` and `b` query strings joined, with `lang` dropped: '?x=1' + '?y=2' → '?x=1&y=2'. */
function joinQuery(a: string, b: string): string {
  const out = new URLSearchParams(a);
  for (const [k, v] of new URLSearchParams(b)) out.append(k, v);
  out.delete('lang');
  const s = out.toString();
  return s ? `?${s}` : '';
}

/**
 * The prefixed address an old or bare address stands for, or null when the
 * address is already a prefixed one: '/#/lesson/x' → '/ru/lesson/x',
 * '/?lang=en#/block/y' → '/en/block/y', '/' → '/en/' for an English reader.
 */
export function legacyTarget(at: Where, stored: Lang | null, browser: readonly string[]): string | null {
  const prefix = splitLang(at.pathname).lang;
  const choose = (): Lang => langFromQuery(at.search) ?? stored ?? prefix ?? detectLang(null, browser);
  if (at.hash.startsWith('#/')) {
    const body = at.hash.slice(1);
    const q = body.indexOf('?');
    const path = (q < 0 ? body : body.slice(0, q)).replace(/\/+$/, '') || '/';
    return `/${choose()}${path}${joinQuery(at.search, q < 0 ? '' : body.slice(q))}`;
  }
  if (prefix) return null;
  if (at.pathname === '/' || at.pathname === '/index.html' || at.pathname === '') return `/${choose()}/${joinQuery(at.search, '')}${at.hash}`;
  return null;
}
