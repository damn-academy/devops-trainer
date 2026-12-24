// Slips in guesses with must, might, may, could and can't (module 7 of
// English B1, "Guessing"), the ones Russian speakers make most often:
//   mustn't for "impossible" ("he mustn't be at home"): in British English
//     mustn't forbids, and the negative of a conclusion is can't;
//   can for a guess about one case ("he can be at home", from «он может
//     быть дома"): can is for what is generally possible; a guess takes
//     might, may or could; and "can have done" for could have done;
//   a past or other form right after the modal ("he must forgot", "she might
//     was") or be with a past time ("he must be ill yesterday"): the past of
//     a guess is modal + have + past participle;
//   to after the modal ("he must to be"), as after have to;
//   maybe for may be ("he maybe at home"): maybe is an adverb, the verb is
//     missing.
// The detectors read the reply with contractions written out (grade.ts
// replyText), so can't is cannot and mustn't is must not.

import { replyText } from './grade';

export interface DeductionSlip { kind: 'mustntGuess' | 'canGuess' | 'modalPast' | 'nowForPast' | 'modalTo' | 'maybeVerb'; phrase: string }

const MODAL = String.raw`(must|might|may|could|cannot|could not|might not|may not|must not)`;
/** Past participles a guess about the past needs after have. */
const PP = String.raw`(been|gone|done|seen|known|left|forgotten|taken|come|got|had|made|lost|bought|eaten|written|heard|found|met|sent|broken|stolen|told|said|put|missed|moved|\w+ed|\w+en)`;
/** Past and other finite forms that cannot follow a modal. */
const FINITE = String.raw`(was|were|went|did|had|has|is|are|am|forgot|left|took|came|saw|got|lost|knew|made|said|told|bought|ate|drank|wrote|broke|stole|ran|found|met|sent|thought|felt|kept|slept|(?!need\b|feed\b|speed\b)\w+ed)`;
const PAST_TIME = String.raw`(yesterday(?!')|last\s+(night|week|month|year|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday|summer|winter)|\w+\s+(days?|weeks?|months?|years?|hours?)\s+ago)`;
/** Where a guess about one case stands after can be: a place, a state, a person. */
/** The subjects of a guess about one person or thing: pronouns and the names of the course. */
const WHO = String.raw`(he|she|they|it|that|this|omar|emma|george|marta|rita|tom|sara|nina|paolo|ana|the neighbours)`;
const CASE = String.raw`(at home|at work|at the \w+|in the \w+|in his \w+|in her \w+|in a meeting|in bed|on holiday|on the \w+|on his way|on her way|stuck|ill|sick|asleep|away|out|busy|lost|upset|angry|there|here|right|wrong|true|him|her|them|his|hers|theirs|someone|somebody|omar|(?!boring|interesting|exciting|annoying|tiring|confusing|amazing|surprising|frightening|relaxing|embarrassing|disappointing)\w+ing)`;

export function deductionSlip(reply: string): DeductionSlip | null {
  // Words in quotes are someone else's: only the learner's own sentence is checked.
  const full = ` ${replyText(reply.replace(/["“«][^"”»]*["”»]/g, ' '))} `;
  // "He must to be": no modal takes to.
  const to = full.match(new RegExp(String.raw`\b(must|might|may|could|cannot|can)\s+(not\s+)?to\s+[a-z]+`));
  if (to) return { kind: 'modalTo', phrase: to[0].trim() };
  // "He must forgot", "she might was": a modal takes the base form.
  // The month May is not a modal: "in May was", "May is".
  const past = full.match(new RegExp(String.raw`(?<!\b(in|of|since|until|by|early|late|next|last|this|^)\s)(?<!^\s)\b${MODAL}\s+${FINITE}\b`));
  if (past) return { kind: 'modalPast', phrase: past[0].trim() };
  // "He must be ill yesterday": a guess about the past takes have been. A new clause in between (who, that, I…) is left alone.
  for (const sentence of reply.split(/[.!?;]+/)) {
    const st = ` ${replyText(sentence)} `;
    const m = st.match(new RegExp(String.raw`\b${MODAL}\s+be\s+((?:\w+\s+){0,5}?)${PAST_TIME}`));
    if (m && !/\b(who|that|which|when|because|since|after|before|until|i|we|you|he|she|they|it)\b/.test(m[2])) return { kind: 'nowForPast', phrase: m[0].trim() };
  }
  // "He mustn't be at home": in British English, mustn't forbids. Only a guess about someone counts: "you mustn't be late" and "visitors mustn't be here" are rules.
  const mustnt = full.match(new RegExp(String.raw`\b${WHO}\s+must not\s+(have\s+${PP}|be\s+(?!told\b|allowed\b|late\b|seen\b|disturbed\b|left\b)(at|in|on|from|home|there|here|ill|sick|true|right|wrong|serious|real|the|a|an|his|her|their|hers|theirs|mine|yours|very|so|that|asleep|awake|busy|ready|away|out|him|them|\w+ing)\b(?:\s+(?!and\b|but\b|because\b)[a-z]+)?)`));
  if (mustnt) return { kind: 'mustntGuess', phrase: mustnt[0].trim() };
  // "He can have forgotten": the past of a guess takes could have.
  const canHave = full.match(new RegExp(String.raw`\bcan\s+have\s+${PP}\b`));
  if (canHave) return { kind: 'canGuess', phrase: canHave[0].trim() };
  // "He can be at home": a guess about one case; general possibility ("it can be cold", "he can be very funny") is left alone.
  for (const sentence of reply.split(/[.!?;]+/)) {
    const st = ` ${replyText(sentence)} `;
    if (/\b(sometimes|often|usually|always|never|very|quite|really|so|in winter|in summer|at times|can be sure|when|if|at weekends|in the evenings?|in the mornings?|at lunchtime|on \w+days)\b/.test(st)) continue;
    const m = st.match(new RegExp(String.raw`\b${WHO}\s+can\s+be\s+${CASE}\b`));
    if (m) return { kind: 'canGuess', phrase: m[0].trim() };
  }
  // "He maybe at home": maybe is an adverb, and the sentence has no verb.
  const maybe = full.match(/\b(he|she|it|they|you|i|we|that|this|there)\s+maybe\s+(at|in|on|ill|sick|busy|right|wrong|late|stuck|away|asleep|out|tired|true|a|an|the|home|there|here|his|her|their)\b/);
  if (maybe) return { kind: 'maybeVerb', phrase: maybe[0].trim() };
  return null;
}
