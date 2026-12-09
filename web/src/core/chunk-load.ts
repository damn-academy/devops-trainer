// Loading the site's own code chunks over a bad network.
//
// Every dynamic import in the app is wrapped in `retryImport` at build time
// (chunk-retry-plugin.ts). A connection that stalls for a moment, as it often
// does between Russia and the main host, used to end in "Failed to fetch
// dynamically imported module" and a lab that never started. Now the chunk is
// requested three times with growing pauses. When all attempts fail, the page
// says that part of the site did not load because of the network, and on
// damn.academy it also names the mirror in Russia.

import { bi, t, type Bi } from './i18n';
import { withRetry } from './retry';

/** Pauses before the second and the third attempt. */
export const CHUNK_DELAYS = [1000, 3000];

/** The event the page listens for when a chunk could not be loaded after every attempt. */
export const CHUNK_FAILED = 'dt:chunk-failed';

// Chromium: "Failed to fetch dynamically imported module: URL";
// Firefox: "error loading dynamically imported module: URL";
// Safari: "Importing a module script failed."; Vite: "Unable to preload CSS for URL".
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

export function isChunkLoadError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return CHUNK_ERROR.test(message);
}

/** The address of the script chunk named in the error, when the browser names it. */
export function chunkUrl(e: unknown): string | null {
  const message = e instanceof Error ? e.message : String(e ?? '');
  const m = /(https?:\/\/\S+?\.m?js)(?:[?#]\S*)?(?=$|[\s'")])/.exec(message);
  return m ? m[1] : null;
}

/**
 * The same chunk under a new address. Some browsers remember a failed module
 * request for the life of the page and answer every later import of that URL
 * with the same error without asking the network again; a query string makes
 * the request new for them. Only addresses of this site are rewritten.
 */
export function bustedUrl(url: string, attempt: number, origin: string): string | null {
  try {
    const u = new URL(url);
    if (u.origin !== origin) return null;
    u.searchParams.set('retry', String(attempt));
    return u.href;
  } catch {
    return null;
  }
}

export interface RetryImportOptions {
  delays?: number[];
  sleep?: (ms: number) => Promise<void>;
  /** How to import an address directly; tests pass a fake. */
  importUrl?: (url: string) => Promise<unknown>;
  origin?: string;
  /** Called once when every attempt failed with a chunk error. */
  onFail?: (e: unknown) => void;
}

const importUrl = (url: string) => import(/* @vite-ignore */ url);

function announce(e: unknown): void {
  if (typeof dispatchEvent === 'function' && typeof CustomEvent === 'function') dispatchEvent(new CustomEvent(CHUNK_FAILED, { detail: e }));
}

/** Runs `load` (a dynamic import); a chunk that did not arrive is requested again, up to three attempts in all. */
export function retryImport<T>(load: () => Promise<T>, o: RetryImportOptions = {}): Promise<T> {
  const origin = o.origin ?? (typeof location !== 'undefined' ? location.origin : '');
  const direct = o.importUrl ?? importUrl;
  let failed: string | null = null;
  return withRetry<T>(
    (attempt) => {
      const first = load();
      const step = attempt === 0 ? first : first.catch((e: unknown) => {
        const busted = failed && isChunkLoadError(e) ? bustedUrl(failed, attempt, origin) : null;
        if (!busted) throw e;
        return direct(busted) as Promise<T>;
      });
      return step.catch((e: unknown) => {
        failed = chunkUrl(e) ?? failed;
        throw e;
      });
    },
    // Only a chunk that did not arrive is worth another request; an error thrown by the module's own code is not.
    { delays: o.delays ?? CHUNK_DELAYS, sleep: o.sleep, retryIf: isChunkLoadError },
  ).catch((e: unknown) => {
    if (isChunkLoadError(e)) (o.onFail ?? announce)(e);
    throw e;
  });
}

const MAIN_HOSTS = new Set(['damn.academy', 'www.damn.academy']);
export const MIRROR_URL = 'https://damn-academy.ru';

/** Whether the page is served from the main host, the only place where the mirror is worth naming. */
export function onMainHost(hostname: string): boolean {
  return MAIN_HOSTS.has(hostname.toLowerCase());
}

export const NETWORK_FAILED: Bi = bi(
  'Не удалось загрузить часть сайта, потому что прервалось соединение с сетью. Перезагрузите страницу, чтобы загрузить её заново.',
  'The page could not load part of the site because the network connection dropped. Reload the page to start the download again.',
);

export const MIRROR_HINT: Bi = bi(
  'Если сайт и дальше загружается с перебоями, откройте зеркало курса damn-academy.ru: это копия сайта на сервере в России. Чтобы перенести туда прогресс, выгрузите его в «Настройках» здесь и загрузите в «Настройках» на зеркале.',
  'If the site keeps failing to load, open the copy of the course on a server in Russia: damn-academy.ru. To take your progress there, export the progress file in Settings here and import it in Settings there.',
);

/** The sentences to show after a network failure on a page served from `hostname`. */
export function networkHelp(hostname: string): string[] {
  return onMainHost(hostname) ? [t(NETWORK_FAILED), t(MIRROR_HINT)] : [t(NETWORK_FAILED)];
}

/** Only the mirror hint, for messages that already say what went wrong; empty off the main host. */
export function mirrorHint(hostname: string): string | null {
  return onMainHost(hostname) ? t(MIRROR_HINT) : null;
}
