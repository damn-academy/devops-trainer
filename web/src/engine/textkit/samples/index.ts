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
import ownOrthRoots2 from './own-orth-roots-2.json';
import ownOrthSuffixes2 from './own-orth-suffixes-2.json';
import ownOrthNn2 from './own-orth-nn-2.json';
import ownOrthNeNi2 from './own-orth-ne-ni-2.json';
import ownOrthHyphen2 from './own-orth-hyphen-2.json';
import ownOrthCapital2 from './own-orth-capital-2.json';
import ownOrthNames2 from './own-orth-names-2.json';
import ownHomogeneous2 from './own-homogeneous-2.json';
import ownDetached1 from './own-detached-1.json';
import ownIntro2 from './own-intro-2.json';
import ownComplex1 from './own-complex-1.json';
import ownSpeech1 from './own-speech-1.json';
import ownDashColon2 from './own-dash-colon-2.json';
import ownTypoQuotes2 from './own-typo-quotes-2.json';
import ownTypoDashes2 from './own-typo-dashes-2.json';
import ownTypoNbsp2 from './own-typo-nbsp-2.json';
import ownJobRoles1 from './own-job-roles-1.json';
import ownJobRoles2 from './own-job-roles-2.json';
import ownJobPath1 from './own-job-path-1.json';
import ownJobPath2 from './own-job-path-2.json';
import ownJobPlaces1 from './own-job-places-1.json';
import ownJobPlaces2 from './own-job-places-2.json';
import ownNormLexical1 from './own-norm-lexical-1.json';
import ownNormLexical2 from './own-norm-lexical-2.json';
import ownNormGrammar1 from './own-norm-grammar-1.json';
import ownNormGrammar2 from './own-norm-grammar-2.json';
import ownProcCheck1 from './own-proc-check-1.json';
import ownProcDocs1 from './own-proc-docs-1.json';
import ownProcMarks1 from './own-proc-marks-1.json';
import ownProcMarks2 from './own-proc-marks-2.json';
import ownProcPractice1 from './own-proc-practice-1.json';
import ownProcPractice2 from './own-proc-practice-2.json';
import ownProcReading1 from './own-proc-reading-1.json';
import ownProcReading2 from './own-proc-reading-2.json';
import ownProcRounds1 from './own-proc-rounds-1.json';
import ownProcSpeed1 from './own-proc-speed-1.json';
import ownProcSpeed2 from './own-proc-speed-2.json';
import ownGramPredicate1 from './own-gram-predicate-1.json';
import ownGramPredicate2 from './own-gram-predicate-2.json';
import ownGramAgreement1 from './own-gram-agreement-1.json';
import ownGramAgreement2 from './own-gram-agreement-2.json';
import ownGramGovern1 from './own-gram-govern-1.json';
import ownGramGovern2 from './own-gram-govern-2.json';
import ownGramParticiple1 from './own-gram-participle-1.json';
import ownGramParticiple2 from './own-gram-participle-2.json';
import ownGramOrder1 from './own-gram-order-1.json';
import ownGramOrder2 from './own-gram-order-2.json';
import ownGramPractice1 from './own-gram-practice-1.json';
import ownGramPractice2 from './own-gram-practice-2.json';
import ownGramCheck1 from './own-gram-check-1.json';
import ownNormCheck1 from './own-norm-check-1.json';
import tolstoyAnna from './tolstoy-anna-1.json';

/** The classic passages: the default set of the trainers on #/lab/proof and in the practice lesson. */
export const SAMPLE_TEXTS: AnnotatedText[] = [chekhovFatThin, chekhovLady, tolstoyAnna] as unknown as AnnotatedText[];

/** The course's own sentence sets for the lessons of one topic; chosen by id, not offered by default. */
export const TOPIC_TEXTS: AnnotatedText[] = [
  ownHomogeneous, ownIntro, ownOptional, ownDashColon1,
  ownOrthRoots1, ownOrthSuffixes1, ownOrthNn1, ownOrthNeNi1, ownOrthHyphen1, ownOrthCapital1, ownOrthNames1, ownOrthPractice1, ownOrthPractice2, ownTypoQuotes1, ownTypoDashes1, ownTypoNbsp1, ownTypoPractice1, ownLists1, ownLists2,
  ownOrthRoots2,
  ownOrthSuffixes2,
  ownOrthNn2,
  ownOrthNeNi2,
  ownOrthHyphen2,
  ownOrthCapital2,
  ownOrthNames2,
  ownHomogeneous2,
  ownDetached1,
  ownIntro2,
  ownComplex1,
  ownSpeech1,
  ownDashColon2,
  ownTypoQuotes2,
  ownTypoDashes2,
  ownTypoNbsp2,
  ownJobRoles1,
  ownJobRoles2,
  ownJobPath1,
  ownJobPath2,
  ownJobPlaces1,
  ownJobPlaces2,
  ownNormLexical1,
  ownNormLexical2,
  ownNormGrammar1,
  ownNormGrammar2,
  // Module 7, the proofreading process (proof.marks and the timed pages)
  ownProcCheck1,
  ownProcDocs1,
  ownProcMarks1,
  ownProcMarks2,
  ownProcPractice1,
  ownProcPractice2,
  ownProcReading1,
  ownProcReading2,
  ownProcRounds1,
  ownProcSpeed1,
  ownProcSpeed2,
  ownGramPredicate1,
  ownGramPredicate2,
  ownGramAgreement1,
  ownGramAgreement2,
  ownGramGovern1,
  ownGramGovern2,
  ownGramParticiple1,
  ownGramParticiple2,
  ownGramOrder1,
  ownGramOrder2,
  ownGramPractice1,
  ownGramPractice2,
  ownGramCheck1,
  ownNormCheck1,
] as unknown as AnnotatedText[];

const ALL = [...SAMPLE_TEXTS, ...TOPIC_TEXTS];

export function textById(id: string): AnnotatedText | undefined {
  return ALL.find((t) => t.id === id);
}
