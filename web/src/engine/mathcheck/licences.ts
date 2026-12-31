// Licence notices of the libraries this engine loads. The minifier strips
// comments from the built files, so each loader registers its library's
// notice here as a string: the notice then stays in the chunk that loads the
// library, and `loadedLicences()` lists what the page has loaded. The full
// texts are in ./licenses/ and in the repository's THIRD-PARTY.md.

const loaded = new Set<string>();

export const NOTICES = {
  katex: 'KaTeX 0.19.6. MIT License. Copyright (c) 2013-2020 Khan Academy and other contributors. https://github.com/KaTeX/KaTeX/blob/main/LICENSE',
  mathlive: 'MathLive 0.112.1. MIT License. Copyright (c) 2017 - present Arno Gourdol. https://github.com/arnog/mathlive/blob/master/LICENSE.txt',
  algebrite: 'Algebrite 1.4.0. MIT License. Copyright (c) 2017 all Algebrite contributors. https://github.com/davidedc/Algebrite/blob/master/LICENSE; big-integer 1.6.52 by Peter Olson, The Unlicense.',
} as const;

export function notice(lib: keyof typeof NOTICES): void {
  loaded.add(NOTICES[lib]);
}

/** Notices of the libraries loaded on this page so far. */
export function loadedLicences(): string[] {
  return [...loaded];
}
