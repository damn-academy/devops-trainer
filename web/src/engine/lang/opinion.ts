// Slips in the language of discussion (module 10 of English B1,
// "Discussion"), the ones Russian speakers make most often:
//   be + agree ("I am agree", "I'm not agree", "are you agree?"), a copy of
//     «я согласен»: in English agree is a verb, so I agree, I don't agree;
//   how instead of what before "do you think" ("How do you think?", "how do
//     you think about it?"), a copy of «как вы думаете?»: English asks What do
//     you think?; "How do you think we should do it?" is right and passes;
//   an opinion said twice ("In my opinion, I think…");
//   "according to me", "to my opinion", "for my opinion", "on my mind" as an
//     opener, copies of «по-моему», «на мой взгляд»: English says in my
//     opinion, I think, if you ask me;
//   depend of or depend from («зависит от»): English says depends on;
//   discuss about («обсудить о»): discuss takes its object directly;
//   agree to + a person or an opinion ("I agree to you"): English says agree
//     with you; agree to stays right for a plan or a request (agreed to the
//     trial);
//   explain me / explain us («объясни мне»): English says explain to me or
//     explain it to me;
//   sorry for interrupt («извините за то, что перебиваю»): after for the verb
//     takes -ing (sorry for interrupting), or sorry to interrupt;
//   a bit of + an adjective ("a bit of expensive", «немного дорого»): a bit
//     goes straight before an adjective, a bit of only before a noun;
//   less + a plural that can be counted ("less copies", «меньше копий»):
//     English says fewer copies, and keeps less for what is not counted.
// The detectors read each sentence apart, with contractions written out
// (grade.ts replyText). Every false alarm costs a learner a right answer, so
// each pattern is narrow and skips the frames where the same words are right
// ("how do you think we should start", "she listened to my opinion", "it's
// been on my mind", "I agreed to the plan", "to my mind", "agree to Tom's
// plan", "agree to her request", "agree to us leaving early", "how did you
// think of that?", "depends, of course, on", "discussed about ten options").

import { replyText } from './grade';

export interface OpinionSlip { kind: 'beAgree' | 'howThink' | 'opinionTwice' | 'accordingToMe' | 'dependOf' | 'discussAbout' | 'agreeToPerson' | 'explainMe' | 'sorryFor' | 'bitOf' | 'lessCount'; phrase: string }

/**
 * A person or what a person says, after agree to: "agree to you", "agree to
 * Tom's opinion". A name or a pronoun is a person only when no noun or -ing
 * form follows it: "agree to Tom's plan", "agree to her request" and "agree
 * to us leaving early" say yes to a plan, which is right. Them is left out:
 * "they agreed to them" is as often about ideas as about people. The people of
 * a discussion count too: "agree to the owners", "agree to everyone".
 */
const ING = String.raw`(?!\s+[a-z]+ing\b)`;
const NAME = String.raw`(tom|emma|george|marta|priya|omar|rita|sam|hannah|okafor)(?!'s\b)${ING}`;
const PERSON = String.raw`((you|him|me|us)${ING}|her(?=\s*$|\s+(but|because|and|so|on|about|here|there|completely|totally|at|now|that)\b)|${NAME}|(my|your|his|her|their|our|tom's|priya's) (opinion|view|point|colleague|friend|boss|manager)|(the|our|my|your) (owners?|boss|manager|director|client|colleagues?|team)${ING}|(everyone|everybody|people|all of you)${ING})`;
/**
 * Adjectives a learner softens with a bit: "a bit expensive", never "a bit of
 * expensive". The adjective must end the phrase ("a bit of expensive for us"):
 * before a noun it belongs to the noun ("a bit of careful planning" is right).
 */
const ADJ = String.raw`(expensive|cheap|late|early|long|short|far|slow|fast|tired|difficult|hard|easy|small|big|noisy|cold|hot|warm|boring|loud|busy|strange|heavy|high|low|old|young|quiet|dark|worried|nervous|complicated|risky|soon|sad|angry|upset|unfair|unclear|different|[a-z]{4,}(ive|ous|ful|ible))(?=\s*$|\s+(for|to|but|and|because|now|today|tonight|here|there|in|at|on|than|from|with|so|or|really|actually|i)\b)`;

/** The reply split into sentences: a full stop, a question or exclamation mark or a semicolon ends one. */
function sentences(reply: string): string[] {
  return reply.split(/[.!?;]+/).map((s) => s.trim()).filter(Boolean);
}

/** The sentence split into clauses at commas, colons and dashes. */
function clauses(sentence: string): string[] {
  return sentence.split(/[,:—–()]+|\s-\s/).map((s) => s.trim()).filter(Boolean);
}

const find = (text: string, re: RegExp) => text.match(re)?.[0].trim() ?? null;

/** The first known slip of the reply, or null. */
export function opinionSlip(reply: string): OpinionSlip | null {
  return opinionSlips(reply)[0] ?? null;
}

/**
 * Every known slip of the reply, in the order of the sentences and, inside a
 * sentence, of the checks: a sentence with two slips names both at once, so
 * the learner does not fix one, check again and find the next in the same place.
 */
export function opinionSlips(reply: string): OpinionSlip[] {
  const out: OpinionSlip[] = [];
  // Words in quotes are someone else's: only the learner's own sentence is checked.
  const own = reply.replace(/["“«][^"”»]*["”»]/g, ' ');
  for (const sentence of sentences(own)) {
    const s = ` ${replyText(sentence)} `;
    // "I am agree", "I'm not agree", "we are agree", "are you agree": agree is a verb.
    const be = find(s, /\b(i am|i'm|we are|they are|you are|he is|she is|everyone is|everybody is|am i|are you|are we|is he|is she)\s+(not\s+|really\s+|completely\s+|totally\s+|fully\s+|absolutely\s+)?(agree|disagree)\b/);
    if (be) out.push({ kind: 'beAgree', phrase: be });
    // "How do you think?", "how do you think about the plan?": English asks what. "How do you think we should do it?" is right.
    // "How did you think of that?" and "how do you think of such ideas?" ask how someone came up with an idea, which is right.
    // "How do you think, is it a good idea?": the calque often ends its clause at a comma and asks the question after it.
    const howClause = clauses(sentence).map((c) => ` ${replyText(c)} `).find((c) => /\bhow (do|did|would) (you|they|we) think\s*$/.test(c));
    const how = (howClause ? find(howClause, /\bhow (do|did|would) (you|they|we) think\s*$/) : null) ?? find(s, /\bhow (do|did|would) (you|they|we) think( about [a-z' ]+| of (?!(that|this|it|such|an? idea|ideas|good|new|all|them|those|these|something|everything)\b)[a-z' ]+)?( (everyone|everybody|guys|all|tom|emma|george|marta|priya|omar|rita|sam|hannah|dan|nina))?\s*$/);
    if (how) out.push({ kind: 'howThink', phrase: how });
    // "In my opinion, I think…": the opinion is said twice.
    const twice = find(s, /\b(in my opinion|in my view|from my point of view|to my mind)\s+i (think|believe|suppose|guess|feel)\b/) ?? find(s, /\bi (think|believe) (that )?in my (opinion|view)\b/);
    if (twice) out.push({ kind: 'opinionTwice', phrase: twice });
    // "According to me", or "to my opinion" / "for my opinion" / "on my mind" as an opener of the sentence or a clause.
    // "According to my opinion" joins two slips in one and is the commonest of them (persona Natalya, round of module 10).
    const according = find(s, /\baccording to (me|my (opinion|view|mind))\b/);
    if (according) out.push({ kind: 'accordingToMe', phrase: according });
    for (const c of clauses(sentence)) {
      const x = replyText(c);
      const opener = x.match(/^(but |and |so |well )?((to|for|by|on) my (opinion|view)|on my mind)$/) ?? x.match(/^(but |and |so |well )?(to|for|by) my opinion\b/);
      // "On my mind" opens a clause only as a copy of «на мой взгляд»; "it's been on my mind" has its own subject first.
      // "To my mind" is a normal British opener (Cambridge: in my opinion), so it is not here.
      if (opener) { out.push({ kind: 'accordingToMe', phrase: opener[0].replace(/^(but|and|so|well) /, '').trim() }); break; }
    }
    // "It depends of the weather", "depends from". "It depends, of course, on the price" is right: the commas are gone in s.
    const depend = find(s, /\b(depend|depends|depended|depending|dependent) (of(?! course\b)|from|of course (of|from))\b/);
    if (depend) out.push({ kind: 'dependOf', phrase: depend });
    // "Let's discuss about it": discuss takes its object directly. "Our discussion about it" is right.
    // "We discussed about ten options" is right: about there means "roughly" before a number.
    const discuss = find(s, /\b(discuss|discusses|discussed|discussing) about\b(?!\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|a hundred|a dozen|half)\b)/);
    if (discuss) out.push({ kind: 'discussAbout', phrase: discuss });
    // "I agree to you": agree with a person or an opinion; agree to stays right for a plan (agreed to the trial).
    const agreeTo = find(s, new RegExp(String.raw`\b(agree|agrees|agreed|agreeing)\s+(completely\s+|totally\s+|fully\s+)?to\s+${PERSON}\b(?!\s+to\b)`));
    if (agreeTo) out.push({ kind: 'agreeToPerson', phrase: agreeTo });
    // "Can you explain me why…", "explain us the plan": explain to me.
    // "That would explain us being late" is right: me or us there is the subject of an -ing form.
    const explain = find(s, /\b(explain|explains|explained|explaining)\s+(me|us)\b(?!\s+[a-z]+ing\b)/);
    if (explain) out.push({ kind: 'explainMe', phrase: explain });
    // "Sorry for interrupt": after for the verb takes -ing, or sorry to interrupt.
    const sorry = find(s, /\bsorry (for|about) (interrupt|disturb|bother|cut in)\b/);
    if (sorry) out.push({ kind: 'sorryFor', phrase: sorry });
    // "It's a bit of expensive": a bit goes straight before an adjective. "A bit of a problem", "a bit of time" are right.
    const bit = find(s, new RegExp(String.raw`\ba (bit|little) of (too\b|${ADJ})`));
    if (bit) out.push({ kind: 'bitOf', phrase: bit });
    // "Less copies": with a plural that can be counted English says fewer. "Less time", "less money" are right.
    const less = find(s, /\bless (copies|people|cars|meetings|hours|days|weeks|things|mistakes|questions|customers|pages|emails|books|chairs|desks|options|problems|calls|messages|staff members|colleagues|dogs|trips|workers|users|clients|reports|events)\b/);
    if (less) out.push({ kind: 'lessCount', phrase: less });
  }
  return out;
}
