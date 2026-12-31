// Sources of module 15 «Box pleating». Every factual claim of the module's
// lessons cites one of these.

import type { SourceLink } from '../../../core/types';

export const M15_SOURCES = {
  ods2: {
    title: 'Robert J. Lang, Origami Design Secrets: Mathematical Methods for an Ancient Art, 2nd ed., CRC Press, 2011',
    url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/',
  },
  creasePatterns: { title: 'Robert J. Lang, Crease Patterns for Folders', url: 'https://langorigami.com/article/crease-patterns-for-folders/' },
  computational: { title: 'Robert J. Lang, Computational Origami (design software)', url: 'https://langorigami.com/article/computational-origami/' },
  bpStudio: { title: 'Box Pleating Studio (MIT License) — GitHub', url: 'https://github.com/MuTsunTsai/box-pleating-studio' },
  bpStudioApp: { title: 'Box Pleating Studio — documentation and app', url: 'https://bp-studio.github.io/' },
  mathFolding: { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  treemaker: { title: 'Robert J. Lang, TreeMaker', url: 'https://langorigami.com/article/treemaker/' },
} satisfies Record<string, SourceLink>;
