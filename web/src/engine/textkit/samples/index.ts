// Sample texts of phase 0: short public-domain passages (Tolstoy, Chekhov) in
// modern spelling, marked `sample: true`, until the course's own clean texts
// replace them. The JSON files are produced by scripts/textkit-annotate.mjs
// from the .md sources and the .rules.yaml overrides next to them.

import type { AnnotatedText } from '../types';
import chekhovFatThin from './chekhov-fat-thin-1.json';
import chekhovLady from './chekhov-lady-1.json';
import tolstoyAnna from './tolstoy-anna-1.json';

export const SAMPLE_TEXTS: AnnotatedText[] = [chekhovFatThin, chekhovLady, tolstoyAnna] as unknown as AnnotatedText[];

export function textById(id: string): AnnotatedText | undefined {
  return SAMPLE_TEXTS.find((t) => t.id === id);
}
