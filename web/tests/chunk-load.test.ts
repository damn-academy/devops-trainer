// A code chunk that did not arrive is requested again (core/chunk-load.ts),
// every dynamic import of the build goes through that retry
// (core/chunk-retry-plugin.ts), and the help after a final failure names the
// mirror only on the main host.
import { describe, expect, it, vi } from 'vitest';
import { bustedUrl, chunkUrl, isChunkLoadError, MIRROR_HINT, mirrorHint, NETWORK_FAILED, networkHelp, onMainHost, retryImport } from '../src/core/chunk-load';
import { wrapDynamicImports } from '../src/core/chunk-retry-plugin';
import { t } from '../src/core/i18n';

const ORIGIN = 'https://damn.academy';
const URL_JS = `${ORIGIN}/assets/context-DSJt8rec.js`;
const chromeError = () => new TypeError(`Failed to fetch dynamically imported module: ${URL_JS}`);
const noSleep = { sleep: async () => {}, origin: ORIGIN };

describe('chunk errors', () => {
  it('recognises the messages of Chromium, Firefox, Safari and the Vite preload helper', () => {
    expect(isChunkLoadError(chromeError())).toBe(true);
    expect(isChunkLoadError(new TypeError(`error loading dynamically imported module: ${URL_JS}`))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error(`Unable to preload CSS for ${ORIGIN}/assets/a.css`))).toBe(true);
    expect(isChunkLoadError(new TypeError('x is not a function'))).toBe(false);
  });

  it('takes the chunk address from the message and makes a new one on the same site only', () => {
    expect(chunkUrl(chromeError())).toBe(URL_JS);
    expect(chunkUrl(new TypeError('Importing a module script failed.'))).toBeNull();
    expect(bustedUrl(URL_JS, 2, ORIGIN)).toBe(`${URL_JS}?retry=2`);
    expect(bustedUrl('https://evil.example/x.js', 1, ORIGIN)).toBeNull();
  });
});

describe('retryImport', () => {
  it('requests a chunk again after a dropped connection and returns the module', async () => {
    const waits: number[] = [];
    let calls = 0;
    const load = async () => {
      if (++calls < 3) throw chromeError();
      return { ok: true };
    };
    const mod = await retryImport(load, { ...noSleep, importUrl: async () => Promise.reject(chromeError()), sleep: async (ms) => void waits.push(ms) });
    expect(mod).toEqual({ ok: true });
    expect(calls).toBe(3);
    expect(waits).toEqual([1000, 3000]);
  });

  it('falls back to a new address when the browser keeps answering with the remembered failure', async () => {
    const importUrl = vi.fn(async (u: string) => ({ from: u }));
    const mod = await retryImport(async () => { throw chromeError(); }, { ...noSleep, importUrl });
    expect(mod).toEqual({ from: `${URL_JS}?retry=1` });
    expect(importUrl).toHaveBeenCalledTimes(1);
  });

  it('gives up after three attempts and reports the failure once', async () => {
    const onFail = vi.fn();
    let calls = 0;
    const err = new TypeError('Importing a module script failed.');
    await expect(retryImport(async () => { calls++; throw err; }, { ...noSleep, onFail })).rejects.toBe(err);
    expect(calls).toBe(3);
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it('does not repeat an error thrown by the module itself', async () => {
    const onFail = vi.fn();
    let calls = 0;
    await expect(retryImport(async () => { calls++; throw new TypeError('x is not a function'); }, { ...noSleep, onFail })).rejects.toThrow('x is not a function');
    expect(calls).toBe(1);
    expect(onFail).not.toHaveBeenCalled();
  });
});

describe('network help', () => {
  it('names the mirror only on damn.academy', () => {
    expect(onMainHost('damn.academy')).toBe(true);
    expect(onMainHost('www.damn.academy')).toBe(true);
    expect(onMainHost('damn-academy.ru')).toBe(false);
    expect(onMainHost('academy.example.com')).toBe(false);
    expect(onMainHost('localhost')).toBe(false);
  });

  it('adds the mirror and the way to move progress to the message on the main host', () => {
    expect(networkHelp('damn.academy')).toEqual([t(NETWORK_FAILED), t(MIRROR_HINT)]);
    expect(mirrorHint('damn.academy')).toContain('damn-academy.ru');
  });

  it('says only what happened on the mirror and on a self-hosted copy', () => {
    for (const host of ['damn-academy.ru', 'learn.company.local']) {
      expect(networkHelp(host)).toEqual([t(NETWORK_FAILED)]);
      expect(mirrorHint(host)).toBeNull();
    }
  });
});

describe('chunk retry build step', () => {
  it('wraps every dynamic import of a module path, after Cyrillic text too', () => {
    const code = "const s = 'Узкое место';\nexport const a = () => import('./panel');\nexport const b = async () => (await import(`./context`)).where;\n";
    const out = wrapDynamicImports(code, 'x.ts', '/h.ts')!;
    expect(out.startsWith('import { retryImport as __dtRetryImport } from "/h.ts";\n')).toBe(true);
    expect(out).toContain("const s = 'Узкое место';");
    expect(out).toContain("__dtRetryImport(() => import('./panel'))");
    expect(out).toContain('(await __dtRetryImport(() => import(`./context`))).where');
  });

  it('leaves imports of computed addresses and code without dynamic imports alone', () => {
    expect(wrapDynamicImports('const m = await import(/* @vite-ignore */ url);', 'x.ts', '/h.ts')).toBeNull();
    expect(wrapDynamicImports("import { a } from './a';\nexport type T = typeof import('./b');", 'x.ts', '/h.ts')).toBeNull();
  });
});
