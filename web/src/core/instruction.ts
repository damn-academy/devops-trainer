// The instruction policy of language courses: "the more advanced, the more
// English". A lesson of a language course has two layers. The target
// language (examples, dialogues, exercises, answers: `En` strings) is never
// translated. The explanation layer (rule boxes, how-to panels, feedback) is
// a Bi, and the course's CEFR level decides how much of it a learner with the
// Russian interface sees in Russian. A learner with the English interface
// always reads graded English: the `en` half of a Bi is written for learners
// of any first language, not as a translation of the Russian.
//
// Design: ~/projects/damn-academy/english/RESEARCH.md, section 2.2.

import type { Lang } from './i18n';
import type { Cefr } from './types';

export interface InstructionPlan {
  /** The language of rule boxes and explanations. */
  rules: Lang;
  /**
   * Where Russian still appears when the rules are in English:
   *  - 'full': the Russian explanation is shown open next to the English rule box;
   *  - 'detail': a Russian summary of each rule box under «Подробнее»;
   *  - 'contrast': only glossary cards and notes on how Russian differs;
   *  - 'none': nowhere.
   */
  russian: 'full' | 'detail' | 'contrast' | 'none';
  /** The classroom language of feedback from trainers and the AI tutor. */
  feedback: 'ru' | 'en' | 'en-gloss';
}

/** The plan for a course level and an interface language (RESEARCH.md, table of section 2.2). */
export function instructionPlan(level: Cefr, ui: Lang): InstructionPlan {
  if (ui === 'en') return { rules: 'en', russian: 'none', feedback: 'en' };
  switch (level) {
    case 'A1':
      return { rules: 'ru', russian: 'full', feedback: 'ru' };
    case 'A2':
      return { rules: 'en', russian: 'full', feedback: 'ru' };
    case 'B1':
      return { rules: 'en', russian: 'detail', feedback: 'en-gloss' };
    case 'B2':
      return { rules: 'en', russian: 'contrast', feedback: 'en' };
    case 'C1':
    case 'C2':
      return { rules: 'en', russian: 'none', feedback: 'en' };
  }
}

/** The marker of Russian learner text drafted by an agent and waiting for the owner's rewrite; the linter warns on it. */
export const RU_DRAFT = 'RU-DRAFT:';
