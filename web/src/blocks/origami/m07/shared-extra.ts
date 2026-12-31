// Sources of module 7 that are not in the package list (m05/shared.ts S3).
// Each one was opened and read before a lesson cited it: what the lessons
// take from it is noted next to the link.

import type { SourceLink, Sources } from '../../../core/types';
import { S3 } from '../m05/shared';

export const S7: Record<string, SourceLink> = {
  // «The conditions for a stable rocket are that the center of pressure must be located below the center of gravity»; weight in the nose moves the centre of gravity forward.
  'nasa-rocket-stability': { title: 'NASA Glenn Research Center, Beginner’s Guide to Aeronautics: Rocket Stability', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/rocket-stability/' },
  // «When there is no rotation about the cg the aircraft is said to be trimmed»; the horizontal stabilizer and elevator produce lift that can be varied.
  'nasa-trim': { title: 'NASA, Beginner’s Guide to Aeronautics: Trimmed Aircraft', url: 'https://www.nasa.gov/aeronautics/aeronautics-stem/bga/trimmed-aircraft/' },
};

const pick = (k: string): SourceLink => {
  const l = S7[k] ?? S3[k];
  if (!l) throw new Error(`m07: unknown source ${k}`);
  return l;
};
/** Sources of a lesson by key, from S3 and S7. */
export const src7 = (en: string[], ru: string[] = en): Sources => ({ en: en.map(pick), ru: ru.map(pick) });
