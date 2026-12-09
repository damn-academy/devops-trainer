// Morphology through Az.js (MIT) with the OpenCorpora dictionaries (CC BY-SA).
// In the browser the library and its dictionaries (about 11 MB) load only
// when a trainer first asks for a word, as a classic script and files served
// by Vite with hashed names; the service worker keeps them afterwards. In
// Node (the annotation pipeline and the tests) they are read from
// node_modules. The library is loaded as a script rather than imported,
// because its UMD wrapper reaches for `require('fs')` in bundled code.

export interface Parse {
  word: string;
  lemma: string;
  pos: string;
  gr: string[];
  /** Found in the dictionary, not guessed by the suffix. */
  known: boolean;
  score: number;
}

/** The subset of Az.js this module uses. */
export interface AzLike {
  load(url: string, type: string, cb: (err: unknown, data?: unknown) => void): void;
  Morph: ((word: string, opts?: Record<string, unknown>) => AzParse[]) & { init(path: string, cb: (err: unknown) => void): void };
}

export interface AzParse {
  word: string;
  parser: string;
  score: number;
  typos?: number;
  stutter?: number;
  tag: { POST?: string; toString(): string } & Record<string, unknown>;
  normalize(): { word: string };
  inflect(grammemes: string[] | Record<string, string>): { word: string } | false;
}

export interface Morph {
  parse(word: string): Parse[];
  /** The exact word form is in the dictionary (case and ё ignored). */
  isKnown(word: string): boolean;
  /** Inflect a word form to other grammemes; null when the dictionary has no such form. */
  inflect(word: string, lemma: string, pos: string, grammemes: string[]): string | null;
  az: AzLike;
}

export function wrapAz(az: AzLike): Morph {
  const raw = (word: string) => az.Morph(word, { typos: 0, stutter: 0 });
  const toParse = (p: AzParse): Parse => {
    const tag = String(p.tag);
    const [head, rest = ''] = tag.split(' ');
    const [pos, ...lex] = head.split(',');
    return { word: p.word, lemma: p.normalize().word, pos, gr: [...lex, ...rest.split(',').filter(Boolean)], known: p.parser === 'Dictionary', score: p.score };
  };
  return {
    az,
    parse: (word) => raw(word).map(toParse),
    isKnown: (word) => {
      const w = word.toLowerCase().replace(/ё/g, 'е');
      return raw(word).some((p) => p.parser === 'Dictionary' && !p.typos && !p.stutter && p.word.toLowerCase().replace(/ё/g, 'е') === w);
    },
    inflect: (word, lemma, pos, grammemes) => {
      const p = raw(word).find((x) => x.normalize().word === lemma && String(x.tag).startsWith(pos));
      const out = p?.inflect(grammemes);
      return out ? out.word : null;
    },
  };
}

let loading: Promise<Morph> | null = null;

/** Node: load Az.js and the dictionaries from a directory (node_modules/az/dicts). */
export function loadMorphFrom(az: AzLike, dictDir: string): Promise<Morph> {
  return new Promise((resolve, reject) => az.Morph.init(dictDir, (err) => (err ? reject(err) : resolve(wrapAz(az)))));
}

/** Browser: load the script and the dictionaries once, on first use. */
export function loadMorph(): Promise<Morph> {
  loading ??= (async () => {
    const [{ default: script }, urls] = await Promise.all([import('az/dist/az.min.js?url'), import('./morph-dicts')]);
    const g = globalThis as unknown as { Az?: AzLike };
    if (!g.Az) {
      await new Promise<void>((resolve, reject) => {
        const el = document.createElement('script');
        el.src = script;
        el.onload = () => resolve();
        el.onerror = () => reject(new Error(`cannot load ${script}`));
        document.head.append(el);
      });
    }
    const az = g.Az!;
    // Az asks for "<dir>/<file>"; answer with the hashed URL Vite gave the file.
    const load = az.load.bind(az);
    az.load = (url, type, cb) => load(urls.DICT_URLS[url.split('/').pop()!] ?? url, type, cb);
    return loadMorphFrom(az, 'az-dicts');
  })();
  loading.catch(() => { loading = null; });
  return loading;
}
