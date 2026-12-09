// What the learner sees when a code chunk of the site did not arrive even
// after the retries of core/chunk-load.ts: one notice at the bottom of the
// page that says the network dropped and offers to reload. On damn.academy it
// also names the mirror in Russia; the mirror itself and self-hosted copies do
// not send learners elsewhere.

import { CHUNK_FAILED, isChunkLoadError, MIRROR_URL, networkHelp } from '../core/chunk-load';
import { h } from '../core/dom';
import { bi, t } from '../core/i18n';

const MIRROR_HOST = new URL(MIRROR_URL).host;

/** A paragraph in which the mirror's name is a link to it. */
export function helpParagraph(text: string, cls = 'p'): HTMLElement {
  const at = text.indexOf(MIRROR_HOST);
  if (at < 0) return h(cls, {}, text);
  return h(cls, {}, text.slice(0, at), h('a', { href: MIRROR_URL, rel: 'noopener' }, MIRROR_HOST), text.slice(at + MIRROR_HOST.length));
}

/** The network help for this page as paragraphs. */
export function networkHelpNodes(hostname = location.hostname): HTMLElement[] {
  return networkHelp(hostname).map((s) => helpParagraph(s));
}

let shown: HTMLElement | null = null;

export function showNetworkNotice(): void {
  if (shown?.isConnected) return;
  const close = h('button.btn.ghost.small', { type: 'button' }, t(bi('Закрыть', 'Close')));
  const reload = h('button.btn.small', { type: 'button', onclick: () => location.reload() }, t(bi('Перезагрузить страницу', 'Reload the page')));
  shown = h('div.net-notice', { role: 'alert' }, ...networkHelpNodes(), h('div.net-notice-actions', {}, reload, close));
  close.addEventListener('click', () => shown?.remove());
  document.body.append(shown);
}

/** Vite names a stylesheet it could not preload; its dead <link> would make the next attempt skip it. */
function dropDeadStylesheet(e: unknown): void {
  const m = /Unable to preload CSS for (\S+)/.exec(e instanceof Error ? e.message : '');
  if (!m) return;
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) if (link.href === m[1]) link.remove();
}

export function installNetworkNotice(): void {
  window.addEventListener(CHUNK_FAILED, () => showNetworkNotice());
  // Not prevented: the error goes on to retryImport, which requests the chunk again.
  window.addEventListener('vite:preloadError', (e) => dropDeadStylesheet((e as Event & { payload?: unknown }).payload));
  // An import outside the build transform (the dev server) still ends here.
  window.addEventListener('unhandledrejection', (e) => {
    if (isChunkLoadError(e.reason)) showNetworkNotice();
  });
}
