// Slips in guesses with must, might, may, could and can't (module 7 of
// English B1, "Guessing"), the ones learners make most often:
//   mustn't for "impossible" ("he mustn't be at home"): in British English
//     mustn't forbids, and the negative of a conclusion is can't. Only the
//     contracted mustn't is flagged: "must not" written in full is how
//     American English says a negative conclusion;
//   can for a guess about one case ("he can be at home"): can is for what is
//     generally possible; a guess takes might, may or could; and "can have
//     done" for could have done;
//   a past or other form right after the modal ("he must forgot", "she might
//     was") or be with a past time ("he must be ill yesterday"): the past of
//     a guess is modal + have + past participle;
//   a past form after have ("he must have went"), and "must of" for must've;
//   to after the modal ("he must to be"), as after have to;
//   maybe for may be ("he maybe at home") and may be with a second verb
//     ("she may be is at home").
// The detectors read the reply with contractions written out (grade.ts
// replyText), so can't is cannot and mustn't is must not. Every false alarm
// costs a learner a right answer (a slip zeroes a written task), so each
// pattern skips the frames where the same words are correct English.

import { replyText } from './grade';

export interface DeductionSlip { kind: 'mustntGuess' | 'canGuess' | 'modalPast' | 'haveParticiple' | 'modalOf' | 'nowForPast' | 'modalTo' | 'maybeVerb' | 'beBase'; phrase: string }

const MODAL = String.raw`(must|might|may|could|cannot|could not|might not|may not|must not)`;
/** Past participles a guess about the past takes after have: the common irregular ones and the regular -ed and -en forms. */
export const PP = String.raw`(been|gone|done|seen|known|left|forgotten|taken|come|got|gotten|had|made|lost|bought|eaten|written|heard|found|met|sent|broken|stolen|told|said|put|given|brought|caught|felt|slept|thought|kept|run|read|paid|sat|stood|understood|drunk|won|hurt|spent|sold|taught|built|lent|fallen|ridden|driven|flown|begun|woken|hidden|shut|cut|let|meant|fought|chosen|worn|torn|thrown|grown|drawn|shown|become|swum|rung|sung|hit|set|held|fed|led|dreamt|learnt|burnt|\w+ed|\w+en)`;
/** Past and other finite forms that cannot follow a modal. The regular -ed is read only on words of five letters and more, and not on -eed (proceed, succeed) or short words (shed, bed). */
const FINITE = String.raw`(was|were|went|did|had|has|is|are|am|forgot|left|took|came|saw|got|lost|knew|made|said|told|bought|ate|drank|wrote|broke|stole|ran|found|met|sent|thought|felt|kept|slept|(?!\w*eed\b)\w{3,}ed)`;
/** Past forms and base forms that are wrong after have in "must have went". */
const NOT_PP = String.raw`(went|came|did|saw|took|ate|wrote|drank|broke|stole|gave|began|knew|spoke|chose|ran|forgot|flew|rode|drove|swam|rang|sang|grew|threw|drew|was|were|go|see|take|do|eat|write|forget|leave|buy|find|get|lose|send|break|give|know)`;
const PAST_TIME = String.raw`(yesterday(?!')|last\s+(night|week|month|year|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday|summer|winter)|\w+\s+(days?|weeks?|months?|years?|hours?)\s+ago)`;
/** The names of the module's people, so that "Dan can be at home" counts like "he can be at home". */
const NAMES = String.raw`(omar|emma|george|marta|rita|tom|sara|nina|paolo|ana|dan|anna|alex|kim|sam|jo|liz|kate|ben|nadia|priya|okafor|mark|lisa|paul)`;
/** The subjects of a guess about one person or thing. */
const WHO = String.raw`(he|she|they|it|that|this|${NAMES})`;
/** Where a guess about one case stands after can be: a place, a state, a person, a thing. */
const CASE = String.raw`(at home|at work|at the \w+|in the \w+|in his \w+|in her \w+|in a meeting|in bed|on holiday|on the \w+|on (his|her|their|its) way|stuck|ill|sick|asleep|away|out|busy|lost|upset|angry|there|here|right|wrong|true|him|her|them|his|hers|theirs|someone|somebody|from \w+|the (?!best\b|worst\b|most\b|\w+est\b)\w+|a (?!lot\b|problem\b|good\b|bit\b)\w+|an \w+|\w+'s|${NAMES}|(?!boring|interesting|exciting|annoying|tiring|confusing|amazing|surprising|frightening|relaxing|embarrassing|disappointing|charming)\w+ing)`;
/** Words that make a can-sentence general, about ability or about the future, where can is right. */
const CAN_RIGHT = /\b(sometimes|often|usually|always|never|very|quite|really|so|in winter|in summer|at times|sure|when|if|while|unless|at weekends|in the evenings?|in the mornings?|at lunchtime|on \w+days|tomorrow|next|soon|later|by|in (a|an|half an|\w+) (minutes?|hours?|days?|weeks?)|in (january|february|march|april|june|july|august|september|october|november|december)|depends|anything|anyone|wants|agreed|allowed|let)\b/;
/** Words that make mustn't a rule about what is not allowed, not a guess. */
const MUSTNT_RULE = /\b(when|while|until|without|before|after|if|unless|during|allowed|again|ever|never)\b/;

/** The reply split into sentences, each with its final mark kept. */
function sentences(reply: string): string[] {
  return reply.match(/[^.!?;:]+[.!?;:]*/g) ?? [];
}

export function deductionSlip(reply: string): DeductionSlip | null {
  // Words in quotes are someone else's: only the learner's own sentence is checked.
  // The month May (capital letter) is not the modal; phone spellings mustnt and mustve are read as the contractions.
  const own = reply.replace(/["“«][^"”»]*["”»]/g, ' ').replace(/\bMay\b/g, 'Maymonth').replace(/\b(must|might)nt\b/gi, "$1n't").replace(/\b(must|might|could|should|would)ve\b/gi, "$1've");
  const full = ` ${replyText(own)} `;
  const parts = sentences(own);

  // "He must of left": it is always have (must've sounds like "must of").
  const of = full.match(new RegExp(String.raw`\b(must|might|may|could|should|would|cannot|could not)\s+of\s+[a-z]+`));
  if (of) return { kind: 'modalOf', phrase: of[0].trim() };
  // "He must to be": no modal takes to. "Everything I could to help" is not a modal before a verb but "all I could (do) to help".
  const to = full.match(new RegExp(String.raw`(?<!\b(all|everything|anything|what|whatever|as|best)\s+(\w+\s+){1,3})\b(must|might|may|could|cannot|can)\s+(not\s+)?to\s+[a-z]+`));
  if (to) return { kind: 'modalTo', phrase: to[0].trim() };
  // "He must be go": after be comes -ing ("must be going"), not the base verb.
  const beBase = full.match(new RegExp(String.raw`\b(must|might|may|could|can't|cannot|can not)\s+(not\s+)?be\s+(go|come|wait|work|sleep|leave|eat|drink|rain|look|play|run|stay|sit|stand|walk|drive|travel|cook|read|write|talk|meet|celebrate|visit|carry|buy|take|bring|watch)\b`));
  if (beBase) return { kind: 'beBase', phrase: beBase[0].trim() };
  // "He must have went": after have comes the past participle.
  const have = full.match(new RegExp(String.raw`\b${MODAL}\s+have\s+${NOT_PP}\b`));
  if (have) return { kind: 'haveParticiple', phrase: have[0].trim() };
  // "He must forgot", "she might was": a modal takes the base form. The month May is not a modal: "in May was".
  const past = full.match(new RegExp(String.raw`(?<!\b(in|of|since|until|by|early|late|next|last|this)\s)\b${MODAL}\s+${FINITE}\b`));
  if (past) return { kind: 'modalPast', phrase: past[0].trim() };
  // "She may be is at home", "he maybe at home": may be is the verb, maybe is an adverb. Questions ("Is this maybe the box?") are left alone.
  for (const sentence of parts) {
    if (/\?\s*$/.test(sentence)) continue;
    const st = ` ${replyText(sentence)} `;
    const m = st.match(/\bmay be\s+(is|are|was|were|am)\b/) ?? st.match(/\b(he|she|it|they|you|i|we|that|this|there)\s+maybe\s+(at|in|on|ill|sick|busy|right|wrong|late|stuck|away|asleep|out|tired|true|a|an|the|home|there|here|his|her|their)\b/);
    if (m) return { kind: 'maybeVerb', phrase: m[0].trim() };
  }
  // "He must be ill yesterday": a guess about the past takes have been. A past time that belongs to a noun or a reason
  // ("ill from yesterday", "the parcel from last week", "the same man as last week") or a new clause in between is left alone.
  for (const sentence of parts) {
    const st = ` ${replyText(sentence)} `;
    const m = st.match(new RegExp(String.raw`\b${MODAL}\s+be\s+((?:\w+\s+){0,5}?)(${PAST_TIME}|since\s+(yesterday|last\s+\w+|\w+day))`));
    if (m && !/\b(who|that|which|when|because|since|after|before|until|i|we|you|he|she|they|it|from|like|as|of|than|about|over|the|a|an|same|one)\b/.test(m[2])) return { kind: 'nowForPast', phrase: m[0].trim() };
  }
  // "He mustn't be at home": in British English, mustn't forbids. Only the contraction, only a guess about someone,
  // and not a rule ("you mustn't be late", "he mustn't be here when the boss arrives").
  for (const sentence of parts) {
    if (!/\bmustn['’]?t\b/i.test(sentence)) continue;
    const st = ` ${replyText(sentence)} `;
    if (MUSTNT_RULE.test(st)) continue;
    const m = st.match(new RegExp(String.raw`\b(${WHO}|the \w+)\s+must not\s+(have\s+${PP}|be\s+(?!told\b|allowed\b|late\b|seen\b|disturbed\b|left\b)(at home|at work|at the \w+|in the (office|building)|from \w+|the \w+|our \w+|your \w+|my \w+|\w+'s|home|there|here|ill|sick|true|right|wrong|serious|real|asleep|awake|busy|ready|away|out|him|them|his|hers|theirs|mine|yours|\w+ing)\b(?:\s+(?!and\b|but\b|because\b)[a-z]+)?)`));
    if (m) return { kind: 'mustntGuess', phrase: m[0].trim() };
  }
  // "He can have forgotten": the past of a guess takes could have.
  const canHave = full.match(new RegExp(String.raw`\bcan\s+have\s+${PP}\b`));
  if (canHave) return { kind: 'canGuess', phrase: canHave[0].trim() };
  // "He can be at home": a guess about one case; general possibility, ability and the future
  // ("it can be cold here", "he can be very funny", "she can be there in ten minutes") are left alone.
  for (const sentence of parts) {
    if (/\?\s*$/.test(sentence)) continue;
    const st = ` ${replyText(sentence)} `;
    if (CAN_RIGHT.test(st)) continue;
    const m = st.match(new RegExp(String.raw`\b(${WHO}|the \w+)\s+can\s+be\s+${CASE}\b`));
    if (m) return { kind: 'canGuess', phrase: m[0].trim() };
  }
  return null;
}
