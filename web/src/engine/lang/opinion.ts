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
//     explain it to me.
// The detectors read each sentence apart, with contractions written out
// (grade.ts replyText). Every false alarm costs a learner a right answer, so
// each pattern is narrow and skips the frames where the same words are right
// ("how do you think we should start", "she listened to my opinion", "it's
// been on my mind", "I agreed to the plan").

import { replyText } from './grade';

export interface OpinionSlip { kind: 'beAgree' | 'howThink' | 'opinionTwice' | 'accordingToMe' | 'dependOf' | 'discussAbout' | 'agreeToPerson' | 'explainMe'; phrase: string }

/** A person or what a person says, after agree to: "agree to you", "agree to Tom's opinion". */
const PERSON = String.raw`(you|him|her|them|me|us|tom|emma|george|marta|priya|omar|rita|sam|hannah|okafor|(my|your|his|her|their|our|tom's|priya's) (opinion|view|point|colleague|friend|boss|manager))`;

/** The reply split into sentences: a full stop, a question or exclamation mark or a semicolon ends one. */
function sentences(reply: string): string[] {
  return reply.split(/[.!?;]+/).map((s) => s.trim()).filter(Boolean);
}

/** The sentence split into clauses at commas, colons and dashes. */
function clauses(sentence: string): string[] {
  return sentence.split(/[,:—–()]+|\s-\s/).map((s) => s.trim()).filter(Boolean);
}

const find = (text: string, re: RegExp) => text.match(re)?.[0].trim() ?? null;

export function opinionSlip(reply: string): OpinionSlip | null {
  // Words in quotes are someone else's: only the learner's own sentence is checked.
  const own = reply.replace(/["“«][^"”»]*["”»]/g, ' ');
  for (const sentence of sentences(own)) {
    const s = ` ${replyText(sentence)} `;
    // "I am agree", "I'm not agree", "we are agree", "are you agree": agree is a verb.
    const be = find(s, /\b(i am|i'm|we are|they are|you are|he is|she is|everyone is|everybody is|am i|are you|are we|is he|is she)\s+(not\s+|really\s+|completely\s+|totally\s+|fully\s+|absolutely\s+)?(agree|disagree)\b/);
    if (be) return { kind: 'beAgree', phrase: be };
    // "How do you think?", "how do you think about the plan?": English asks what. "How do you think we should do it?" is right.
    const how = find(s, /\bhow (do|did|would) (you|they|we) think( about [a-z' ]+| of [a-z' ]+)?( (everyone|everybody|guys|all|tom|emma|george|marta|priya|omar|rita|sam|hannah|dan|nina))?\s*$/);
    if (how) return { kind: 'howThink', phrase: how };
    // "In my opinion, I think…": the opinion is said twice.
    const twice = find(s, /\b(in my opinion|in my view|from my point of view|to my mind)\s+i (think|believe|suppose|guess|feel)\b/) ?? find(s, /\bi (think|believe) (that )?in my (opinion|view)\b/);
    if (twice) return { kind: 'opinionTwice', phrase: twice };
    // "According to me", or "to my opinion" / "for my opinion" / "on my mind" as an opener of the sentence or a clause.
    const according = find(s, /\baccording to me\b/);
    if (according) return { kind: 'accordingToMe', phrase: according };
    for (const c of clauses(sentence)) {
      const x = replyText(c);
      const opener = x.match(/^(but |and |so |well )?((to|for|by|on) my (opinion|mind|view)|on my mind)$/) ?? x.match(/^(but |and |so |well )?(to|for|by) my opinion\b/);
      // "On my mind" opens a clause only as a copy of «на мой взгляд»; "it's been on my mind" has its own subject first.
      if (opener) return { kind: 'accordingToMe', phrase: opener[0].replace(/^(but|and|so|well) /, '').trim() };
    }
    // "It depends of the weather", "depends from".
    const depend = find(s, /\b(depend|depends|depended|depending|dependent) (of|from)\b/);
    if (depend) return { kind: 'dependOf', phrase: depend };
    // "Let's discuss about it": discuss takes its object directly. "Our discussion about it" is right.
    const discuss = find(s, /\b(discuss|discusses|discussed|discussing) about\b/);
    if (discuss) return { kind: 'discussAbout', phrase: discuss };
    // "I agree to you": agree with a person or an opinion; agree to stays right for a plan (agreed to the trial).
    const agreeTo = find(s, new RegExp(String.raw`\b(agree|agrees|agreed|agreeing)\s+(completely\s+|totally\s+|fully\s+)?to\s+${PERSON}\b(?!\s+(to|that)\b)`));
    if (agreeTo) return { kind: 'agreeToPerson', phrase: agreeTo };
    // "Can you explain me why…", "explain us the plan": explain to me.
    const explain = find(s, /\b(explain|explains|explained|explaining)\s+(me|us)\b/);
    if (explain) return { kind: 'explainMe', phrase: explain };
  }
  return null;
}
