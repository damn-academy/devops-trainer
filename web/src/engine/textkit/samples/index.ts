// Sample texts of phase 0: short public-domain passages (Tolstoy, Chekhov) in
// modern spelling, marked `sample: true`, until the course's own clean texts
// replace them. The JSON files are produced by scripts/textkit-annotate.mjs
// from the .md sources and the .rules.yaml overrides next to them.

import type { AnnotatedText } from '../types';
import chekhovFatThin from './chekhov-fat-thin-1.json';
import chekhovLady from './chekhov-lady-1.json';
import ownHomogeneous from './own-homogeneous-1.json';
import ownIntro from './own-intro-1.json';
import ownOptional from './own-optional-1.json';
import ownDashColon1 from './own-dash-colon-1.json';
import ownOrthRoots1 from './own-orth-roots-1.json';
import ownOrthSuffixes1 from './own-orth-suffixes-1.json';
import ownOrthNn1 from './own-orth-nn-1.json';
import ownOrthNeNi1 from './own-orth-ne-ni-1.json';
import ownOrthHyphen1 from './own-orth-hyphen-1.json';
import ownOrthCapital1 from './own-orth-capital-1.json';
import ownOrthNames1 from './own-orth-names-1.json';
import ownOrthPractice1 from './own-orth-practice-1.json';
import ownOrthPractice2 from './own-orth-practice-2.json';
import ownTypoQuotes1 from './own-typo-quotes-1.json';
import ownTypoDashes1 from './own-typo-dashes-1.json';
import ownTypoNbsp1 from './own-typo-nbsp-1.json';
import ownTypoPractice1 from './own-typo-practice-1.json';
import ownLists1 from './own-lists-1.json';
import ownLists2 from './own-lists-2.json';
import tolstoyAnna from './tolstoy-anna-1.json';

/** The classic passages: the default set of the trainers on #/lab/proof and in the practice lesson. */
export const SAMPLE_TEXTS: AnnotatedText[] = [chekhovFatThin, chekhovLady, tolstoyAnna] as unknown as AnnotatedText[];

/** The course's own sentence sets for the lessons of one topic; chosen by id, not offered by default. */
export const TOPIC_TEXTS: AnnotatedText[] = [
  ownHomogeneous, ownIntro, ownOptional, ownDashColon1,
  ownOrthRoots1, ownOrthSuffixes1, ownOrthNn1, ownOrthNeNi1, ownOrthHyphen1, ownOrthCapital1, ownOrthNames1, ownOrthPractice1, ownOrthPractice2, ownTypoQuotes1, ownTypoDashes1, ownTypoNbsp1, ownTypoPractice1, ownLists1, ownLists2,
] as unknown as AnnotatedText[];

const ALL = [...SAMPLE_TEXTS, ...TOPIC_TEXTS];

export function textById(id: string): AnnotatedText | undefined {
  return ALL.find((t) => t.id === id);
}
