// Sources of module 3 «Модули: Сонобе и кусудама». Every factual claim of the
// lessons was checked against the page cited for it (31.12.2026): the history
// and the unit counts of the Sonobe unit, the history and the name of the
// kusudama, the counts of vertices, edges and faces of the regular solids and
// the edge colourings behind the three-colour rule. Russian Wikipedia is
// cited where it has an article on the subject; otherwise the Russian side
// cites the same pages.

import type { SourceLink, Sources } from '../../../core/types';

export const M = {
  sonobe: { title: 'Sonobe — Wikipedia', url: 'https://en.wikipedia.org/wiki/Sonobe' } as SourceLink,
  modular: { title: 'Modular origami — Wikipedia', url: 'https://en.wikipedia.org/wiki/Modular_origami' } as SourceLink,
  ruModular: { title: 'Модульное оригами — Википедия', url: 'https://ru.wikipedia.org/wiki/Модульное_оригами' } as SourceLink,
  kusudama: { title: 'Kusudama — Wikipedia', url: 'https://en.wikipedia.org/wiki/Kusudama' } as SourceLink,
  ruKusudama: { title: 'Кусудама — Википедия', url: 'https://ru.wikipedia.org/wiki/Кусудама' } as SourceLink,
  euler: { title: 'Euler characteristic — Wikipedia (vertices, edges and faces of the Platonic solids)', url: 'https://en.wikipedia.org/wiki/Euler_characteristic' } as SourceLink,
  platonic: { title: 'Platonic solid — Wikipedia', url: 'https://en.wikipedia.org/wiki/Platonic_solid' } as SourceLink,
  ruPlatonic: { title: 'Правильный многогранник — Википедия', url: 'https://ru.wikipedia.org/wiki/Правильный_многогранник' } as SourceLink,
  triakisOcta: { title: 'Triakis octahedron — Wikipedia', url: 'https://en.wikipedia.org/wiki/Triakis_octahedron' } as SourceLink,
  triakisIcosa: { title: 'Triakis icosahedron — Wikipedia', url: 'https://en.wikipedia.org/wiki/Triakis_icosahedron' } as SourceLink,
  edgeColouring: { title: 'Edge coloring — Wikipedia (Tait colorings of cubic graphs)', url: 'https://en.wikipedia.org/wiki/Edge_coloring' } as SourceLink,
  yoshizawaRandlett: { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' } as SourceLink,
};

export const src = (en: SourceLink[], ru: SourceLink[] = en): Sources => ({ en, ru });
