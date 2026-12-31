// Sources of module 9 and of the animals category (package P5). Every
// factual claim of a lesson cites one of these in the lesson's `sources`.
// The ids of SOURCE_IDS are the ones model files name in `origin.sources`;
// they go to the shared blocks/origami/sources.ts once P0 has created it.

import type { SourceLink, Sources } from '../../../core/types';

export const S9 = {
  wetFolding: { title: 'Wet-folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Wet-folding' },
  yoshizawa: { title: 'Akira Yoshizawa — Wikipedia', url: 'https://en.wikipedia.org/wiki/Akira_Yoshizawa' },
  ruYoshizawa: { title: 'Ёсидзава, Акира — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%81%D1%81%D0%B8%D0%B4%D0%B7%D0%B0%D0%B2%D0%B0,_%D0%90%D0%BA%D0%B8%D1%80%D0%B0' },
  paper: { title: 'Paper — Wikipedia', url: 'https://en.wikipedia.org/wiki/Paper' },
  sizing: { title: 'Sizing — Wikipedia', url: 'https://en.wikipedia.org/wiki/Sizing' },
  origamiPaper: { title: 'Origami paper — Wikipedia', url: 'https://en.wikipedia.org/wiki/Origami_paper' },
  grainBrighton: { title: 'Grain direction — worksheets for bookbinders, University of Brighton', url: 'https://blogs.brighton.ac.uk/viscommtech/bookarts/worksheets-for-bookbinders/grain-direction' },
  paperGuide: { title: 'Best Origami Paper: A Buyer’s Guide — Origami.me', url: 'https://origami.me/paper/' },
  elephantHide: { title: 'Zanders Elephant Hide Paper — Talas', url: 'https://www.talasonline.com/Elephant-Hide-Paper' },
  langDesignSecrets: { title: 'Robert J. Lang, Origami Design Secrets (2nd ed., CRC Press, 2011)', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
  gilad: { title: 'Gilad’s Origami Page — origami database', url: 'https://www.giladorigami.com' },
  giladFaces: { title: 'Animal faces, traditional — Gilad’s Origami Page', url: 'https://giladorigami.com/origami-database/Animal+faces+Traditional' },
  pphpWhale: { title: 'The History of the Simple Whale — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthesimplewhale.htm' },
} satisfies Record<string, SourceLink>;

/** Source ids used in `origin.sources` of the animal models (for the shared sources list). */
export const SOURCE_IDS: Record<string, SourceLink> = {
  'gilad-database': S9.gilad,
  'gilad-animal-faces': S9.giladFaces,
  'pphp-whale': S9.pphpWhale,
};

export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: ru.length ? ru : en });
