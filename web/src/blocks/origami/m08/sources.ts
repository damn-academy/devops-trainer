// Sources of module 8 and of the modular models. Each id is the key an
// `origin.sources` entry or a lesson cites; the shared list
// blocks/origami/sources.ts takes these entries (one line each) when P0's
// list lands. Every fact in the module's lessons was checked against the
// source it cites (log: arts/origami/build/log-p4.md).

import type { SourceLink, Sources } from '../../../core/types';

const w = (title: string, page: string): SourceLink => ({ title, url: `https://en.wikipedia.org/wiki/${page}` });
const wr = (title: string, page: string): SourceLink => ({ title, url: `https://ru.wikipedia.org/wiki/${encodeURI(page)}` });

export const M08_SOURCES: Record<string, SourceLink> = {
  'wiki-platonic': w('Platonic solid — Wikipedia', 'Platonic_solid'),
  'wiki-euler-char': w('Euler characteristic — Wikipedia', 'Euler_characteristic'),
  'wiki-deltahedron': w('Deltahedron — Wikipedia', 'Deltahedron'),
  'wiki-archimedean': w('Archimedean solid — Wikipedia', 'Archimedean_solid'),
  'wiki-truncated-octahedron': w('Truncated octahedron — Wikipedia', 'Truncated_octahedron'),
  'wiki-fullerene': w('Fullerene — Wikipedia', 'Fullerene'),
  'wiki-dual': w('Dual polyhedron — Wikipedia', 'Dual_polyhedron'),
  'wiki-stellation': w('Stellation — Wikipedia', 'Stellation'),
  'wiki-four-colour': w('Four color theorem — Wikipedia', 'Four_color_theorem'),
  'wiki-hexagonal-prism': w('Hexagonal prism — Wikipedia', 'Hexagonal_prism'),
  'wiki-kepler-poinsot': w('Kepler–Poinsot polyhedron — Wikipedia', 'Kepler%E2%80%93Poinsot_polyhedron'),
  'wiki-menger': w('Menger sponge — Wikipedia', 'Menger_sponge'),
  'wiki-jeannine-mosely': w('Jeannine Mosely — Wikipedia', 'Jeannine_Mosely'),
  'wiki-modular-origami': w('Modular origami — Wikipedia', 'Modular_origami'),
  'wiki-sonobe': w('Sonobe — Wikipedia', 'Sonobe'),
  'phpp-sonobe': { title: 'The History of the Sonobe Module — The Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthesonobemodule.htm' },
  'mosely-sponge': { title: 'The Business Card Menger Sponge — Jeannine Mosely', url: 'https://theiff.org/oexhibits/menger02.html' },
  'ru-platonic': wr('Правильный многогранник — Википедия', 'Правильный_многогранник'),
  'ru-euler': wr('Эйлерова характеристика — Википедия', 'Эйлерова_характеристика'),
  'ru-menger': wr('Губка Менгера — Википедия', 'Губка_Менгера'),
  'ru-stellation': wr('Образование звёздчатой формы — Википедия', 'Образование_звёздчатой_формы'),
  'ru-dual': wr('Двойственный многогранник — Википедия', 'Двойственный_многогранник'),
  'ru-modular': wr('Модульное оригами — Википедия', 'Модульное_оригами'),
};

const S = M08_SOURCES;

/** Sources of a lesson: the English list, and the Russian list with the Russian pages first where they exist. */
export function src(en: string[], ru: string[] = []): Sources {
  return { en: en.map((k) => S[k]), ru: [...ru.map((k) => S[k]), ...en.map((k) => S[k])] };
}
