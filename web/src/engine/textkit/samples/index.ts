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
import tolstoyAnna from './tolstoy-anna-1.json';

/** The classic passages: the default set of the trainers on #/lab/proof and in the practice lesson. */
export const SAMPLE_TEXTS: AnnotatedText[] = [chekhovFatThin, chekhovLady, tolstoyAnna] as unknown as AnnotatedText[];

/** The course's own sentence sets for the lessons of one topic; chosen by id, not offered by default. */
export const TOPIC_TEXTS: AnnotatedText[] = [ownHomogeneous, ownIntro, ownOptional] as unknown as AnnotatedText[];

const ALL = [...SAMPLE_TEXTS, ...TOPIC_TEXTS];

export function textById(id: string): AnnotatedText | undefined {
  return ALL.find((t) => t.id === id);
}
