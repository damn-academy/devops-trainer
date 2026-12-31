// Sources of module 10 «Тесселяции». Each link was opened and its claim
// checked on 31.12.2026; the claim a lesson takes from it is named in the
// comment. No Russian-language source covers these facts, so the Russian
// lists show the English sources.

import type { SourceLink, Sources } from '../../../core/types';

export const M10S = {
  // Fujimoto, a Japanese schoolteacher of mathematics, self-published the first
  // origami tessellation book «Twist Origami» in 1976 (after David Lister);
  // Resch patented tessellation designs (filed 1966); Fujimoto's tessellations
  // fold flat and are locked, most of Huffman's (1925–1999) are 3D and rigidly
  // foldable; Huffman designed over a hundred tessellations.
  huffmanTess: {
    title: 'E. D. Demaine, M. L. Demaine, D. A. Koschitz, “Reconstructing David Huffman’s Origami Tessellations”, Journal of Mechanical Design 135 (2013)',
    url: 'https://erikdemaine.org/papers/HuffmanTess_JMD2013/',
  },
  // In the 1960s Fujimoto was the first to explore twist fold tessellations in
  // any systematic way; tessellations connect twist folds with pleats; Resch
  // patented tessellation patterns in his work on kinetic sculpture; Chris
  // Palmer, inspired by zellij of the Alhambra, folds tessellations from silk.
  origami: { title: 'Origami — Wikipedia (section “Origami tessellations”)', url: 'https://en.wikipedia.org/wiki/Origami' },
  // The reference book on twists and tessellations (CRC Press).
  langTwists: {
    title: 'Robert J. Lang, Twists, Tilings, and Tessellations: Mathematical Methods for Geometric Origami (CRC Press)',
    url: 'https://langorigami.com/publication/twists-tilings-and-tessellations-mathematical-methods-for-geometric-origami/',
  },
  // Miura fold: parallelograms, straight creases with mirrored neighbours,
  // zigzag creases with translated neighbours; each zigzag all mountain or all
  // valley, each straight line alternating; unpacked in one motion by pulling
  // opposite ends; folds with every parallelogram flat.
  miuraWiki: { title: 'Miura fold — Wikipedia', url: 'https://en.wikipedia.org/wiki/Miura_fold' },
  // Koryo Miura, Japanese astrophysicist, intended the fold for solar arrays;
  // in 1995 a solar panel of this design was unfolded on the Space Flyer Unit.
  jplMiura: { title: 'Solar Power, Origami-Style — NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/solar-power-origami-style/' },
  // Space Flyer Unit: launched 18 March 1995, retrieved by STS-72 on
  // 13 January 1996; carried the Two Dimensional Solar Array experiment.
  jaxaSfu: { title: 'Space Flyer Unit (SFU) — ISAS/JAXA', url: 'https://www.isas.jaxa.jp/en/missions/spacecraft/past/sfu.html' },
  // The rigid kinematics of the Miura unit cell used by the widget
  // origami.m10.miura (H, S, L, V as functions of the fold angle).
  schenkGuest: {
    title: 'M. Schenk, S. D. Guest, “Geometry of Miura-folded metamaterials”, PNAS 110 (2013) 3276–3281',
    url: 'https://doi.org/10.1073/pnas.1217998110',
  },
  // Ron Resch (1939–2009): artist and computer scientist; 1960–1966
  // investigation of structures from folded paper; the Vegreville pysanka (1975).
  resch: { title: 'Ron Resch — Wikipedia', url: 'https://en.wikipedia.org/wiki/Ron_Resch' },
  // US patent 3,407,558, filed 24 January 1966, granted 29 October 1968.
  reschPatent: {
    title: 'R. D. Resch, Self-supporting structural unit having a series of repetitious geometrical modules, US Patent 3,407,558 (1968)',
    url: 'https://patents.google.com/patent/US3407558A/en',
  },
  // Chris K. Palmer's site and his book «Shadowfolds» (geometric designs in fabric).
  palmer: { title: 'The Art of Chris K. Palmer — Shadowfolds', url: 'https://www.shadowfolds.com/' },
  // Rights: designs and diagrams of modern authors are described, not reproduced.
  langCopyright: { title: 'Robert J. Lang, Copyright', url: 'https://langorigami.com/copyright/' },
} satisfies Record<string, SourceLink>;

/** Sources of a lesson; the Russian list repeats the English one when no Russian source exists. */
export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: ru.length ? ru : en });
