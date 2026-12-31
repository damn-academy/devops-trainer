// Sources of module 4 «Новогодняя мастерская». Every link was opened and the
// claims the lessons take from it were checked on 31.12.2026. Russian pages are
// given where Wikipedia has an article on the same subject; otherwise the
// Russian side cites the same primary pages.

import type { SourceLink, Sources } from '../../../core/types';

export const M = {
  pentagon: { title: 'Pentagon — Wikipedia', url: 'https://en.wikipedia.org/wiki/Pentagon' } as SourceLink,
  goldenRatio: { title: 'Golden ratio — Wikipedia', url: 'https://en.wikipedia.org/wiki/Golden_ratio' } as SourceLink,
  foldingMath: { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' } as SourceLink,
  froebelStar: { title: 'Froebel star — Wikipedia', url: 'https://en.wikipedia.org/wiki/Froebel_star' } as SourceLink,
  froebel: { title: 'Friedrich Fröbel — Wikipedia', url: 'https://en.wikipedia.org/wiki/Friedrich_Fr%C3%B6bel' } as SourceLink,
  hearts: { title: 'Pleated Christmas hearts — Wikipedia', url: 'https://en.wikipedia.org/wiki/Pleated_Christmas_hearts' } as SourceLink,
  foldCut: { title: 'Erik Demaine — The Fold-and-Cut Problem', url: 'https://erikdemaine.org/foldcut/' } as SourceLink,
  foldCutTheorem: { title: 'Fold-and-cut theorem — Wikipedia', url: 'https://en.wikipedia.org/wiki/Fold-and-cut_theorem' } as SourceLink,
  snowflake: { title: 'Snowflake — Wikipedia', url: 'https://en.wikipedia.org/wiki/Snowflake' } as SourceLink,
  sonobe: { title: 'Sonobe — Wikipedia', url: 'https://en.wikipedia.org/wiki/Sonobe' } as SourceLink,
  ruPentagon: { title: 'Правильный пятиугольник — Википедия', url: 'https://ru.wikipedia.org/wiki/Правильный_пятиугольник' } as SourceLink,
  ruGolden: { title: 'Золотое сечение — Википедия', url: 'https://ru.wikipedia.org/wiki/Золотое_сечение' } as SourceLink,
  ruFroebel: { title: 'Фрёбель, Фридрих — Википедия', url: 'https://ru.wikipedia.org/wiki/Фрёбель,_Фридрих' } as SourceLink,
  ruSnowflake: { title: 'Снежинка — Википедия', url: 'https://ru.wikipedia.org/wiki/Снежинка' } as SourceLink,
};

/** The sources of a lesson: English links, and Russian ones first on the Russian side with the English ones after them. */
export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: [...ru, ...en] });
