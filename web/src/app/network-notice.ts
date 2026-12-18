// What the learner sees when a code chunk of the site did not arrive even
// after the retries of core/chunk-load.ts: one notice at the bottom of the
// page that says the network dropped and offers to reload. On damn.academy it
// also names the mirror in Russia; the mirror itself and self-hosted copies do
// not send learners elsewhere.

import { CHUNK_FAILED, chunkUrl, isChunkLoadError, MIRROR_URL, networkHelp } from '../core/chunk-load';
import { beforeReload } from '../core/before-reload';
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

/**
 * Whether the chunk is gone from the server rather than out of reach: the site
 * was deployed again while the page was open, and the old build's chunks
 * answer 404 (personas C1 round 2, 18.12.2026: the lab would not start, and
 * the notice spoke of a broken network). A network error answers false.
 */
export async function chunkGone(e: unknown): Promise<boolean> {
  const url = chunkUrl(e);
  if (!url || typeof fetch !== 'function') return false;
  try { return (await fetch(url, { method: 'HEAD', cache: 'no-store' })).status === 404; }
  catch { return false; }
}

/** The site was updated: a reload brings the new build; a lab platform saves itself before it (core/before-reload.ts). */
export function showUpdateNotice(): void {
  if (shown?.isConnected) shown.remove();
  const close = h('button.btn.ghost.small', { type: 'button' }, t(bi('Закрыть', 'Close')));
  const reload = h('button.btn.small', { type: 'button' }, t(bi('Перезагрузить страницу', 'Reload the page'))) as HTMLButtonElement;
  reload.addEventListener('click', () => { reload.disabled = true; void beforeReload().then(() => location.reload()); });
  shown = h('div.net-notice', { role: 'alert', 'data-kind': 'update' },
    h('p', {}, t(bi('Пока страница была открыта, вышла новая версия сайта, и часть старой версии уже не загружается. Перезагрузите страницу: платформа лабораторной сохранится перед перезагрузкой, а пройденные уроки останутся.', 'A new version of the site came out while this page was open, and part of the old version no longer loads. Reload the page: the lab platform is saved before the reload, and your completed lessons stay.'))),
    h('div.net-notice-actions', {}, reload, close));
  close.addEventListener('click', () => shown?.remove());
  document.body.append(shown);
}

/** The notice that fits a chunk that did not load: a new version, or the network. */
export async function noticeForChunk(e: unknown): Promise<void> {
  if (await chunkGone(e)) showUpdateNotice();
  else showNetworkNotice();
}

/** Vite names a stylesheet it could not preload; its dead <link> would make the next attempt skip it. */
function dropDeadStylesheet(e: unknown): void {
  const m = /Unable to preload CSS for (\S+)/.exec(e instanceof Error ? e.message : '');
  if (!m) return;
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) if (link.href === m[1]) link.remove();
}

export function installNetworkNotice(): void {
  window.addEventListener(CHUNK_FAILED, (e) => void noticeForChunk((e as CustomEvent).detail));
  // Not prevented: the error goes on to retryImport, which requests the chunk again.
  window.addEventListener('vite:preloadError', (e) => dropDeadStylesheet((e as Event & { payload?: unknown }).payload));
  // An import outside the build transform (the dev server) still ends here.
  window.addEventListener('unhandledrejection', (e) => {
    if (isChunkLoadError(e.reason)) void noticeForChunk(e.reason);
  });
}
