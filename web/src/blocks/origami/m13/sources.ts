// Sources of module 13 «Построения складыванием». Every claim of the lessons
// was checked against these pages (31.12.2026): the seven operations and
// their discoverers (the Huzita–Hatori article and Lang's page), the
// discoveries of Beloch, Abe, Messer and Haga (Mathematics of paper folding),
// Wantzel's proof and the cubic for cos 20° (Angle trisection), the
// Gauss–Wantzel theorem (Constructible polygon). The Russian side cites the
// Russian Wikipedia articles where they exist.

import type { SourceLink, Sources } from '../../../core/types';

export const S13 = {
  hhAxioms: { title: 'Huzita–Hatori axioms — Wikipedia', url: 'https://en.wikipedia.org/wiki/Huzita%E2%80%93Hatori_axioms' },
  ruHuzita: { title: 'Худзита, Хумиаки — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%A5%D1%83%D0%B4%D0%B7%D0%B8%D1%82%D0%B0,_%D0%A5%D1%83%D0%BC%D0%B8%D0%B0%D0%BA%D0%B8' },
  lang: { title: 'Robert J. Lang — Huzita-Justin Axioms', url: 'https://langorigami.com/article/huzita-justin-axioms/' },
  mathFolding: { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  ruMathFolding: { title: 'Математика оригами — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0_%D0%BE%D1%80%D0%B8%D0%B3%D0%B0%D0%BC%D0%B8' },
  trisection: { title: 'Angle trisection — Wikipedia', url: 'https://en.wikipedia.org/wiki/Angle_trisection' },
  ruTrisection: { title: 'Трисекция угла — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%A2%D1%80%D0%B8%D1%81%D0%B5%D0%BA%D1%86%D0%B8%D1%8F_%D1%83%D0%B3%D0%BB%D0%B0' },
  doublingCube: { title: 'Doubling the cube — Wikipedia', url: 'https://en.wikipedia.org/wiki/Doubling_the_cube' },
  ruDoublingCube: { title: 'Удвоение куба — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%A3%D0%B4%D0%B2%D0%BE%D0%B5%D0%BD%D0%B8%D0%B5_%D0%BA%D1%83%D0%B1%D0%B0' },
  constructiblePolygon: { title: 'Constructible polygon — Wikipedia', url: 'https://en.wikipedia.org/wiki/Constructible_polygon' },
  lillMethod: { title: 'Lill’s method — Wikipedia', url: 'https://en.wikipedia.org/wiki/Lill%27s_method' },
  hull: { title: 'Thomas C. Hull, Origametry: Mathematical Methods in Paper Folding, Cambridge University Press, 2020', url: 'https://doi.org/10.1017/9781108778633' },
  mit6849: { title: 'MIT 6.849 Geometric Folding Algorithms (Erik Demaine)', url: 'https://courses.csail.mit.edu/6.849/' },
} satisfies Record<string, SourceLink>;

export const src13 = (en: SourceLink[], ru: SourceLink[]): Sources => ({ en, ru: ru.length ? ru : en });
