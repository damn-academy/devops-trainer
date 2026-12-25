// Slips in verb patterns (module 8 of English B1, "Verb patterns"), the ones
// Russian speakers make most often:
//   to after a verb that takes -ing ("I enjoy to cook", "he suggested to go",
//     "it's worth to visit"): enjoy, finish, avoid, mind, suggest and the
//     like take the -ing form;
//   -ing after a verb that takes to ("I want going", "we decided moving");
//   want that + a sentence ("I want that you come"), a copy of «хочу, чтобы»:
//     English says want someone to do;
//   a bare verb after want, ask, tell and the like with a person ("she asked
//     me help", "I want you come"): these take the person and to;
//   to or -ing after make and let with a person ("he made me to rewrite it",
//     "let me to go", "they made us waiting"): make and let take the bare verb;
//   a bare verb after a preposition ("before leave", "interested in learn",
//     "thank you for help me"): after a preposition a verb takes -ing;
//   look forward to + the bare verb ("I look forward to hear from you"): to is
//     a preposition here, so the verb takes -ing.
// The detectors read each clause apart (a comma, a full stop or a colon ends
// it), with contractions written out (grade.ts replyText). Every false alarm
// costs a learner a right answer, so each pattern lists only verbs whose
// pattern is fixed and skips the frames where the same words are right
// ("I'd like cooking lessons", "made it to the final", "was made to wait",
// "suggested to me that").

import { replyText } from './grade';

export interface PatternSlip { kind: 'ingVerbTo' | 'toVerbIng' | 'wantThat' | 'objectBare' | 'makeLetTo' | 'prepBase' | 'forwardTo' | 'suggestTo'; phrase: string }

/** Common verbs in their base form, for "enjoy to cook", "made me to rewrite" and the like. */
const BASE = String.raw`(go|come|leave|say|tell|take|buy|eat|drink|see|meet|get|make|do|find|give|know|think|speak|talk|write|pay|send|bring|sit|learn|open|close|clean|join|wait|stay|choose|explain|forget|remember|sign|hide|rewrite|fix|repair|become|hear|keep|put|sell|teach|study|carry|decide|drive|fly|swim|read|sing|dance|be|have|help|call|cook|visit|travel|play|watch|listen|work|live|move|change|check|use|start|finish|stop|try|run|walk|sleep|spend|save|lead|organise|organize|practise|practice|book|show|ask|answer|invite|lose|win|look|feel|wake|win|tidy|wash|paint|draw|sit|stand|relax|rest|ride|lie|share)`;
/** Base verbs that are not also common nouns, for the frames where a noun could stand ("told us work starts at nine", "after work"). */
const STRICT = String.raw`(go|come|leave|say|tell|take|buy|eat|see|meet|get|make|do|find|give|know|think|speak|write|pay|send|bring|sit|learn|open|clean|join|choose|explain|forget|remember|hide|rewrite|fix|become|hear|keep|put|sell|teach|study|carry|decide|drive|swim|read|sing|be|have|spend|lose|wake|tidy|wash|relax|ride|lie)`;
/** Words in -ing that are nouns or pronouns, not verb forms: "I want something", "made her wedding dress". */
const ING_NOUN = String.raw`(nothing|something|anything|everything|morning|evening|meeting|building|wedding|ceiling|beginning|ending|clothing|painting|drawing|thing|things|king|ring|spring|swing|wing|string|sting|sing|bring|sibling|darling|earring|pudding|stuffing|icing|lightning|during|booking|feeling|ping|sling|duckling|including|regarding|concerning|according|following|training|funding|housing|catering|parking|advertising|financing|marketing|shopping|seating|banking|packaging|recycling|heating|lighting|bedding|accommodation)`;
/** What a compound noun with an -ing word ends in: "cooking lessons", "running shoes", "swimming pool". */
const ING_HEAD = String.raw`(lessons?|class(es)?|courses?|shoes|boots|clothes|gear|equipment|pool|machine|room|services?|bags?|club|team|trip|holiday|sessions?|time|area|list|partners?|buddy|instructor|teachers?|books?|glasses|stuff|things|centre|center|skills?|experience|jobs?|days?|weekends?|tips|advice|materials|table|board|group|competition|event|habits?|style|plans?)`;
/**
 * Verbs that take -ing and never to + a verb. Stand (can't stand to see) and
 * like, love, hate, start and prefer take both; practise, give up and keep
 * are left out because to after them is often "in order to" (she practised
 * to get better).
 */
const ING_VERBS = String.raw`(enjoy|enjoys|enjoyed|enjoying|finish|finishes|finished|finishing|avoid|avoids|avoided|avoiding|(?<!\b(my|your|his|her|our|their|the|a|of|in)\s)(mind|minds|minded)|suggest|suggests|suggested|suggesting|miss|misses|missed|imagine|imagines|imagined|deny|denies|denied|admit|admits|admitted|feel like|feels like|felt like|worth)`;
/** Verbs that take to and never -ing. */
const TO_VERBS = String.raw`(want|wants|wanted|hope|hopes|hoped|hoping|decide|decides|decided|deciding|plan|plans|planned|planning|promise|promises|promised|refuse|refuses|refused|afford|agree|agrees|agreed|pretend|pretends|pretended|would like|had like)`;
/** Adjectives in -ing that follow want or would like as part of a noun phrase: "I want interesting projects", "I'd like sparkling water". */
const ING_ADJ = String.raw`(interesting|exciting|amazing|boring|relaxing|challenging|sparkling|surprising|outstanding|missing|matching|annoying|tiring|frightening)`;
/** A finite verb shortly after an -ing word: the -ing word is the subject of a clause ("I hope learning Spanish will help"). */
const FINITE_AFTER = String.raw`(?=(\s+[a-z']+){0,4}\s+(will|would|is|was|are|were|can|could|takes|took|helps|helped|makes|made|might|may|should|has|had|be|gets|costs|seems|sounds)\b)`;
/** A person as the object before a verb: me, the team, our manager, Tom (not "the decision", as in made the decision to go). */
const OBJ = String.raw`(me|you|him|her|us|them|everyone|everybody|people|the (team|kids|children|staff|students|class|boss|manager|others|guests|workers|drivers|neighbours|neighbors)|(my|our|your|his|her|their) (boss|manager|parents|mum|mom|dad|team|kids|children|son|daughter|friends?|colleagues?|brother|sister|teacher|wife|husband|partner)|tom|emma|george|marta|priya|omar|rita|okafor|sam|liz|ben|kate|nina|paolo|dan|anna|alex|kim|hannah|leo)`;
/** The verbs that take a person and then to: she asked me to help, I want you to come. Help, make, let, see and hear take the bare verb and are not here. */
const PERSON_TO = String.raw`(want|wants|wanted|would like|had like|ask|asks|asked|tell|tells|told|allow|allows|allowed|invite|invites|invited|advise|advises|advised|remind|reminds|reminded|encourage|encourages|encouraged|persuade|persuades|persuaded|force|forces|forced)`;

/** The reply split into clauses: a comma, a full stop, a colon or a dash ends one. */
function clauses(reply: string): string[] {
  return reply.split(/[.,!?;:—–()]+|\s-\s/).map((s) => s.trim()).filter(Boolean);
}

const find = (text: string, re: RegExp) => text.match(re)?.[0].trim() ?? null;

export function patternSlip(reply: string): PatternSlip | null {
  // Words in quotes are someone else's: only the learner's own sentence is checked.
  const own = reply.replace(/["“«][^"”»]*["”»]/g, ' ');
  for (const clause of clauses(own)) {
    const c = ` ${replyText(clause)} `;
    // "I want that you come": English says I want you to come.
    const that = find(c, /\b(want|wants|wanted|would like|had like)\s+that\s+(you|he|she|we|they|i|my|our|his|her|their|the|tom|emma|george|marta|priya|omar|rita|sam|ben|kate|nina|anna|alex|kim|hannah)\s+[a-z]+/);
    if (that) return { kind: 'wantThat', phrase: that };
    // "He made me to rewrite it", "let me to go", "let's to go", "they made us waiting". Not "was made to wait" (no person after made), not "made it to the final" (no verb after to).
    const makeTo = find(c, new RegExp(String.raw`\b(make|makes|made|making|let|lets|letting)\s+${OBJ}\s+to\s+${BASE}\b`)) ?? find(c, new RegExp(String.raw`\blet's\s+to\s+${BASE}\b`));
    if (makeTo && !/\b(make|made|makes) it to\b/.test(makeTo)) return { kind: 'makeLetTo', phrase: makeTo };
    const makeIng = c.match(new RegExp(String.raw`\b(make|makes|made|let|lets)\s+(me|you|him|us|them)\s+(?!${ING_NOUN}\b)([a-z]{3,}ing)\b`));
    if (makeIng) return { kind: 'makeLetTo', phrase: makeIng[0].trim() };
    // "She asked me help", "I want you come": the person, then to.
    // Have, know, think, hear and see are left out ("I can tell you have been busy", "I can tell you know it" are right), and so are expect and need ("I expect you know").
    const bareAfter = find(c, new RegExp(String.raw`\b${PERSON_TO}\s+${OBJ}\s+(not\s+)?(?!(have|know|think|hear|see|feel|mean)\b)(${STRICT}|help)\b`));
    if (bareAfter) return { kind: 'objectBare', phrase: bareAfter };
    // "He suggested me to go": suggest takes -ing or a that clause, never a person and to.
    const suggest = find(c, new RegExp(String.raw`\bsuggest(s|ed)?\s+(me|you|him|her|us|them)\s+to\s+${BASE}\b`));
    if (suggest) return { kind: 'suggestTo', phrase: suggest };
    // "I look forward to hear from you", "to work with you": to is a preposition here.
    const forward = find(c, new RegExp(String.raw`\blook(s|ed|ing)?\s+forward\s+to\s+(${BASE}|discuss|receive|chat|practise|practice)\b`));
    if (forward) return { kind: 'forwardTo', phrase: forward };
    // "Before leave", "interested in learn", "good at cook", "thank you for help me": after a preposition, -ing.
    const prep = find(c, new RegExp(String.raw`\b(before|after|without|instead of)\s+${STRICT}\b`))
      ?? find(c, new RegExp(String.raw`\b((interested|involved|succeed|succeeded|believe) in|(good|bad|better|great|terrible|brilliant|hopeless) at|(afraid|tired|fond|proud|capable|scared|sick) of|(think|thinks|thinking|thought|talk|talks|talking|talked|worried|worry|dream|dreams|dreaming) (about|of)|(insist|insists|insisted|keen) on)\s+${STRICT}\b`))
      ?? find(c, /\b(for|of|about|at|in|before|after|without|by)\s+(help|call|invite|tell|send|show|ask|give|thank|teach|meet|see|visit|pay|remind)\s+(me|him|her|us|them|you|it)\b/)
      ?? find(c, new RegExp(String.raw`\b(thank you|thanks|sorry|famous|responsible) for\s+${STRICT}\b`))
      ?? find(c, new RegExp(String.raw`\b(how|what) about\s+(to\s+)?${BASE}\b`))
      ?? find(c, new RegExp(String.raw`(\b(am|is|are|was|were|get|gets|got|getting|be|been)|'m|'re|'s)\s+used to\s+${STRICT}\b`))
      ?? find(c, new RegExp(String.raw`\bexcited about\s+${STRICT}\b`));
    if (prep) return { kind: 'prepBase', phrase: prep };
    // "I enjoy to cook", "he suggested to go", "it's worth to visit". Not "keep in mind to", not "suggested to me".
    const ingTo = c.match(new RegExp(String.raw`(?<!\b(is|was|are|were|be|been|being|am|in)\s)\b${ING_VERBS}\s+to\s+${BASE}\b`)) ?? c.match(new RegExp(String.raw`\bworth\s+to\s+${BASE}\b`));
    if (ingTo) return { kind: 'ingVerbTo', phrase: ingTo[0].trim() };
    // "I want going", "we decided moving". Not "I want something", not "I'd like cooking lessons".
    // A noun before the verb makes it a noun too: "a plan involving", "the agreed timing".
    const toIng = c.match(new RegExp(String.raw`(?<!\b(a|an|the|my|your|our|their|his|her|its|this|that|no|any|new|good|big)\s)\b${TO_VERBS}\s+(?!(${ING_NOUN}|${ING_ADJ})\b)([a-z]{2,}ing)\b(?!\s+${ING_HEAD}\b)${FINITE_AFTER.replace('(?=', '(?!')}`));
    if (toIng) return { kind: 'toVerbIng', phrase: toIng[0].trim() };
  }
  return null;
}
