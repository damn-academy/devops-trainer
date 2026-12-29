// Learning material of module 6 (defining things): words, phrasal verbs of
// explaining and understanding, the dialogue drill, the two role-play
// scenarios and the writing tasks. The English text is the target language;
// it is never translated by the interface switch. The clips are in the same
// audio manifest as modules 1 to 5 (audio.json).
//
// The story time of the course: mid-December. Emma shows Hana, a new
// colleague, around her office and explains the people, things and words
// of the job; in the evening she plays a word game at George's flat, where
// each player explains a word without saying it. George, who works at Lumen
// (module 3), shows Nora, a new colleague at Lumen, around in the dialogue. The
// situations are half work (colleagues, machines, orders, the words of the
// job) and half everyday life (neighbours, cafés, a word game, a friend who
// looks after the flat).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import { PHRASAL_WORDS_M7 } from './data-m7';
import type { Scenario } from '../../engine/trainers/scenario';

export const WORDS_M6: LexItem[] = [
  { id: 'introduce#meet', word: 'introduce', pos: 'verb', forms: ['introduced', 'introducing', 'introduces'], meaning: 'to tell people each other’s names when they meet for the first time', example: 'First I introduced her to the people she would work with.', audio: 'word-introduce', ru: 'знакомить, представлять' },
  { id: 'show-around#tour', word: 'show around', pos: 'phrasal verb', forms: ['showed around', 'showing around', 'shows around', 'shown around'], meaning: 'to take someone round a place they do not know and show them what is there', example: 'Rita asked me to show her around.', audio: 'word-show-around', ru: 'показать (кому-то) офис, дом или город, провести по зданию' },
  { id: 'run#manage', word: 'run', pos: 'verb', forms: ['ran', 'running', 'runs'], meaning: 'to be in charge of a place or a part of a company', example: 'Marco, who runs the warehouse, is the man you call when an order is late.', audio: 'word-run', ru: 'руководить, заведовать' },
  { id: 'look-after#care', word: 'look after', pos: 'phrasal verb', forms: ['looked after', 'looking after', 'looks after'], meaning: 'to take care of someone or something', example: 'She’s the person who will look after our orders.', audio: 'word-look-after', ru: 'заботиться, присматривать, отвечать за' },
  { id: 'invoice#bill', word: 'invoice', pos: 'noun', forms: ['invoices'], meaning: 'a paper or email that tells a customer how much to pay for goods or work', example: 'She knows everything about invoices.', audio: 'word-invoice', ru: 'счёт (на оплату)' },
  { id: 'cupboard#keep', word: 'cupboard', pos: 'noun', forms: ['cupboards'], meaning: 'a piece of furniture with doors, where you keep things', example: 'I showed her the cupboard where we keep the paper.', audio: 'word-cupboard', ru: 'шкаф (с дверцами)' },
  { id: 'notebook#write', word: 'notebook', pos: 'noun', forms: ['notebooks'], meaning: 'a small book of empty pages for writing notes in', example: 'She wrote it down in a notebook that she carries everywhere.', audio: 'word-notebook', ru: 'блокнот, записная книжка' },
  { id: 'guess#answer', word: 'guess', pos: 'verb', forms: ['guessed', 'guessing', 'guesses'], meaning: 'to give an answer when you are not sure that it is right', example: 'One person explains a word without saying it, and the others guess.', audio: 'word-guess-game', ru: 'угадывать, догадываться' },
  { id: 'turn#chance', word: 'turn', pos: 'noun', forms: ['turns'], meaning: 'the time when you can or must do something, before or after other people', example: 'Then it was George’s turn.', audio: 'word-turn', ru: 'очередь (чья-то очередь)' },
  { id: 'dentist#teeth', word: 'dentist', pos: 'noun', forms: ['dentists'], meaning: 'a doctor whose job is to look after people’s teeth', example: 'A dentist is a person whose job is to look after your teeth.', audio: 'word-dentist', ru: 'зубной врач, стоматолог' },
];

export const PARTICLES_M6: ParticleMeaning[] = [
  { id: 'up-find', particle: 'up', meaning: 'up: out of a list or a book, so you can see it', motion: 'up' },
  { id: 'up-new', particle: 'up', meaning: 'up: something new appears that was not there before', motion: 'up' },
  { id: 'up-whole', particle: 'up', meaning: 'up: everything is brought together into one short whole', motion: 'up' },
  { id: 'for-instead', particle: 'for', meaning: 'for: one thing is used in place of another', motion: 'in' },
  { id: 'out-show', particle: 'out', meaning: 'out: from your head out to the other person, so they see it clearly', motion: 'out' },
  { id: 'through-steps', particle: 'through', meaning: 'through: from the start to the end, one step at a time', motion: 'away' },
  { id: 'across-chance', particle: 'across', meaning: 'across: you meet it by chance on your way', motion: 'away' },
];

export const PHRASAL_M6: PhrasalVerb[] = [
  { verb: 'look up', meaning: 'up-find', gloss: 'to find a word or a fact in a dictionary, a list or on the internet', example: 'If you don’t know a word, look it up.' },
  { verb: 'make up', meaning: 'up-new', gloss: 'to invent a story, a word or an excuse, often one that is not true', example: 'He made up a word that nobody knew.' },
  { verb: 'sum up', meaning: 'up-whole', gloss: 'to say the most important points again in a few words', example: 'Can you sum up the plan in two sentences?' },
  { verb: 'stand for', meaning: 'for-instead', gloss: 'to be a short form of a longer name or phrase', example: 'ASAP stands for “as soon as possible”.' },
  { verb: 'point out', meaning: 'out-show', gloss: 'to tell someone about a fact or a problem that they have not noticed', example: 'Hana pointed out a mistake in the invoice.' },
  { verb: 'spell out', meaning: 'out-show', gloss: 'to explain something very clearly, with every detail', example: 'Could you spell out what you need from me?' },
  { verb: 'go through', meaning: 'through-steps', gloss: 'to explain or check something from the start to the end', example: 'Let’s go through the steps together.' },
  { verb: 'come across', meaning: 'across-chance', gloss: 'to find or meet something by chance', example: 'If you come across a word you don’t know, write it down.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M6: LexItem[] = [
  { id: 'look-up#find', word: 'look up', pos: 'phrasal verb', forms: ['looked up', 'looking up', 'looks up'], meaning: 'to find a word or a fact in a dictionary, a list or on the internet', example: 'If you don’t know a word, look it up.', audio: 'word-look-up', ru: 'посмотреть, найти (в словаре, в списке)' },
  { id: 'make-up#invent', word: 'make up', pos: 'phrasal verb', forms: ['made up', 'making up', 'makes up'], meaning: 'to invent a story, a word or an excuse, often one that is not true', example: 'He made up a word that nobody knew.', audio: 'word-make-up', ru: 'выдумать, сочинить' },
  { id: 'sum-up#short', word: 'sum up', pos: 'phrasal verb', forms: ['summed up', 'summing up', 'sums up'], meaning: 'to say the most important points again in a few words', example: 'Can you sum up the plan in two sentences?', audio: 'word-sum-up', ru: 'подвести итог, коротко пересказать' },
  { id: 'stand-for#short-form', word: 'stand for', pos: 'phrasal verb', forms: ['stood for', 'standing for', 'stands for'], meaning: 'to be a short form of a longer name or phrase', example: 'ASAP stands for “as soon as possible”.', audio: 'word-stand-for', ru: 'означать, расшифровываться как (о сокращении)' },
  { id: 'point-out#notice', word: 'point out', pos: 'phrasal verb', forms: ['pointed out', 'pointing out', 'points out'], meaning: 'to tell someone about a fact or a problem that they have not noticed', example: 'Hana pointed out a mistake in the invoice.', audio: 'word-point-out', ru: 'указать (на что-то), обратить внимание' },
  { id: 'spell-out#clear', word: 'spell out', pos: 'phrasal verb', forms: ['spelled out', 'spelt out', 'spelling out', 'spells out'], meaning: 'to explain something very clearly, with every detail', example: 'Could you spell out what you need from me?', audio: 'word-spell-out', ru: 'разъяснить во всех подробностях' },
  { id: 'go-through#steps', word: 'go through', pos: 'phrasal verb', forms: ['went through', 'going through', 'goes through', 'gone through'], meaning: 'to explain or check something from the start to the end', example: 'Let’s go through the steps together.', audio: 'word-go-through', ru: 'пройтись (по шагам), разобрать по порядку' },
  // Module 7 teaches come across too: one card for the word in the whole course, with module 7's example and audio.
  PHRASAL_WORDS_M7.find((x) => x.id === 'come-across#find')!,
];

export const PHRASAL_SENTENCES_M6: { text: string; answers: string[] }[] = [
  { text: 'If you don’t know what a word means, ___ the word in a dictionary.', answers: ['look up'] },
  { text: 'That story isn’t true. He likes to ___ stories about his trips.', answers: ['make up'] },
  { text: 'We’re nearly out of time. Can you ___ the main points in two sentences?', answers: ['sum up'] },
  { text: 'What does “ASAP” ___? As soon as possible.', answers: ['stand for'] },
  { text: 'Can I ___ one small problem with the plan?', answers: ['point out'] },
  { text: 'I still don’t understand. Could you ___ exactly what you need?', answers: ['spell out', 'go through'] },
  { text: 'Let’s ___ the form together, one question at a time.', answers: ['go through'] },
  { text: 'If you ___ a word you don’t know, write it in your notebook.', answers: ['come across'] },
];

// Meaning units of the learner's replies: the patterns above, over the reply
// as typed with its punctuation kept (`marked`).
const u = (ru: string, en: string, marked: RegExp[]) => ({ label: { ru, en }, re: [] as RegExp[], marked });

// The patterns read the reply as typed, in lower case with its punctuation
// kept (`marked`): a full stop ends a clause, so words of two sentences are
// never joined into one, and a comma tells a clause between commas from one
// that says which one.
const W = String.raw`[a-zà-ÿ'-]+`;
/** A word inside a noun group: not a verb, a link word or a relative word (so "the printer is so old that" is no noun group). */
const MID = String.raw`(?!(?:is|are|was|were|am|be|been|has|have|had|do|does|did|will|can|could|would|should|must|may|so|very|too|and|but|or|not|that|this|who|whom|which|where|whose|what|it|i|you|we|they|he|she)\b)`;
/** Verbs after which a question word starts an indirect question, not a relative clause: ask the manager where the keys are. */
const ASK = String.raw`(?<!\b(?:ask|asked|asks|tell|told|tells|show|showed|know|knew|knows|remember|wonder|wondered|check|checked|find out|explain|explained)\s+)`;
const TIME = String.raw`(?!(?:week|weekend|morning|evening|afternoon|night|day|time|year|month|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b)`;
/** A noun with its article or another determiner, or a word that is a noun by itself: the colleague, a small café, someone, things. */
const nounGroup = (time = false) => String.raw`${ASK}\b(?:(?:the|a|an|this|that|these|those|my|your|our|his|her|their|its|some|any|every|each|another)\s+(?:${MID}${W}\s+){0,2}${time ? TIME : ''}${MID}${W}|someone|somebody|anyone|anybody|everyone|everybody|something|anything|everything|people|things|places|words)`;
/** Names of the module, for a subject of a clause with the relative word left out: the one Marta sent you. */
const NAMES = 'marta|hana|george|emma|rita|tom|luca|nora|ines|sam|liz|lena|marco|sofia|paolo|ana|jo|mr silva';
/** A defining clause with who, which or that: a noun group, no comma, the relative word and a verb or a subject (not a question like "who do you…"). */
const defining = (words: string) => new RegExp(String.raw`${nounGroup()}\s+(?:${words})(?:'s)?\s+(?!(?:do|does|did|is|are)\s+(?:i|you|we|they|he|she|it)\b)${W}`);
/** A relative clause about a person: the colleague who runs the warehouse, someone that speaks Portuguese. */
// "It's Luca who runs the warehouse": a name with a clause after it says which one too.
export const REL_PERSON = new RegExp(`${defining('who|whom|that').source}|\\b(?:${NAMES})\\s+(?:who|that)\\s+(?!(?:is|are|do|does)\\s+(?:i|you|we|they|he|she|it)\\b)${W}`);
/** A relative clause about a thing: the machine that prints, an order which a client needs. */
export const REL_THING = defining('which|that');
/** Whose + a noun after a noun: the woman whose desk is…, Marta, whose team deals with… ("I don't know whose bag it is" asks a question). */
export const REL_WHOSE = new RegExp(String.raw`\b(?!(?:know|knew|knows|ask|asked|wonder|wondered|remember|tell|told|check|idea|sure|out)\b)[a-zà-ÿ]+,?\s+whose\s+${W}\s+${W}`);
/** Where after a noun or a named place, with a subject and a verb after it: the café where most of us go, Café Rio, where we have lunch, the grey box is where people put things. */
export const REL_WHERE = new RegExp(String.raw`(?:${nounGroup()}|[a-zà-ÿ]+,|\b(?:is|was|that's|it's))\s+where\s+(?!(?:is|are|was|were|do|does|did|can|could|should|will|would)\b)${W}\s+${W}`);
/**
 * A clause with the relative word left out, the object one: the form you
 * need, a thing you open, the one Marta sent you, an order a client needs,
 * things they find. A time (this week you need) is not a noun it defines.
 */
export const REL_CONTACT = new RegExp(String.raw`${nounGroup(true)}\s+(?:i|you|we|they|he|she|most of us|everyone|everybody|people|${NAMES}|(?:a|an|the|my|your|our)\s+${MID}${W})\s+(?:(?:never|always|often|usually|just|really|also)\s+)?(?!(?:is|are|am|and|but|or|to|will|who|which|that|today|tomorrow|now|first|please|again|here|there)\b)${W}`);
/** A non-defining clause: a comma, then who, whom, which, whose or where, ending at a comma or a full stop, not a question (Hi Marta, where are the keys?). */
export const NONDEF = /,\s*(?:who|whom|which|whose|where)(?:'s)?\s+(?!(?:is|are|do|does|did|can|could|should|will|would)\s+(?:i|you|we|they|he|she|it|the|there)\b)[^.?!]*?(?:[,.;!]|\s$)/;

export const DIALOGUE_M6: DialogueLine[] = [
  { clip: 'dlg-m6-01', speaker: 'nora', text: 'Thanks for showing me around, George. Who’s the man by the window?' },
  { clip: 'dlg-m6-02', speaker: 'george', text: 'That’s Luca, who runs the warehouse. He’s the person you call when an order is late.', keys: ['luca', 'warehouse', 'runs', 'late'], units: [
    u('придаточное о человеке: who + глагол (Luca, who runs the warehouse)', 'a relative clause about a person: who + verb (Luca, who runs the warehouse)', [REL_PERSON, NONDEF]),
  ] },
  { clip: 'dlg-m6-03', speaker: 'nora', text: 'OK. And what’s this machine for?' },
  { clip: 'dlg-m6-04', speaker: 'george', text: 'It’s the machine that prints the labels for the boxes.', keys: ['labels', 'prints', 'boxes', 'machine'], units: [
    u('придаточное о предмете: that или which + глагол (the machine that prints)', 'a relative clause about a thing: that or which + verb (the machine that prints)', [REL_THING, REL_CONTACT, NONDEF]),
  ] },
  { clip: 'dlg-m6-05', speaker: 'nora', text: 'Where do people usually have lunch?' },
  { clip: 'dlg-m6-06', speaker: 'george', text: 'There’s a small café round the corner where most of us go.', keys: ['café', 'cafe', 'corner', 'lunch', 'most'], units: [
    u('придаточное о месте: where + подлежащее + глагол (a café where most of us go)', 'a relative clause about a place: where + subject + verb (a café where most of us go)', [REL_WHERE, REL_THING, REL_CONTACT, NONDEF]),
  ] },
  { clip: 'dlg-m6-07', speaker: 'nora', text: 'I need to send an order today. Who should I ask?' },
  { clip: 'dlg-m6-08', speaker: 'george', text: 'Ask Marta, whose team deals with all the orders.', keys: ['marta', 'team', 'orders', 'deals'], units: [
    u('whose + существительное (Marta, whose team deals with the orders)', 'whose + a noun (Marta, whose team deals with the orders)', [REL_WHOSE]),
  ] },
  { clip: 'dlg-m6-09', speaker: 'nora', text: 'Great. Is this the form I need?' },
  { clip: 'dlg-m6-10', speaker: 'george', text: 'Yes, it’s the one Marta sent you this morning.', keys: ['marta', 'sent', 'morning', 'form', 'one'], units: [
    u('придаточное без относительного слова: the one + подлежащее + глагол (the one Marta sent you)', 'a clause with the relative word left out: the one + subject + verb (the one Marta sent you)', [REL_CONTACT, REL_THING]),
  ] },
  { clip: 'dlg-m6-11', speaker: 'nora', text: 'Thanks. One more thing: what’s a rush order?' },
  { clip: 'dlg-m6-12', speaker: 'george', text: 'It’s an order which a client needs very quickly, so we send it first.', keys: ['client', 'quickly', 'first', 'order', 'needs'], units: [
    u('определение через придаточное: an order which или that + подлежащее + глагол', 'a definition with a relative clause: an order which or that + subject + verb', [REL_THING, REL_CONTACT]),
  ] },
];

export const SPEAKERS_M6 = { nora: 'Nora', george: bi('Вы', 'You') };

/** Without an AI, pasted replies count only with a relative clause in them. */
const SELF_RELATIVE = [{ label: bi('придаточное с who, which, that, where или whose', 'a relative clause with who, which, that, where or whose'), re: new RegExp([REL_PERSON, REL_THING, REL_WHOSE, REL_WHERE, REL_CONTACT, NONDEF].map((r) => `(?:${r.source})`).join('|')) }];

export const SHOWROUND_SCENARIO: Scenario = {
  id: 'en-b1.show-around',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Hana', 'Marco', 'Sofia', 'warehouse', 'desk', 'window', 'invoices', 'invoice', 'printer', 'printers', 'labels', 'boxes', 'lunch', 'café', 'cafe', 'corner', 'order', 'orders', 'rush', 'client', 'office', 'kitchen', 'colleague', 'colleagues', 'Mondays', 'grey', 'blue'],
  title: bi('Покажите новичку офис', 'Show a new colleague around'),
  task: bi('Сегодня у вас в офисе первый рабочий день новой коллеги Ханы, и вы показываете ей, что где и кто есть кто. Вот что вы знаете. Марко заведует складом, и ему звонят, когда заказ опаздывает. У Софии стол у окна, и она знает всё о счетах. Синий принтер печатает наклейки для коробок, а серый не работает по понедельникам. Обедают все в маленьком кафе за углом. А срочный заказ (a rush order) — это заказ, который клиенту нужен очень быстро, поэтому его отправляют первым. Отвечайте на вопросы Ханы и объясняйте всё своими словами. Вам понадобятся придаточные с who, which, that, where и whose, а для того, кого Хана уже знает по имени, — придаточное между запятыми.', 'Hana, a new colleague, starts today, and you are showing her where everything is and who is who. Here is what you know. Marco runs the warehouse, and people call him when an order is late. Sofia has the desk by the window, and she knows everything about invoices. The blue printer prints the labels for the boxes, and the grey one never works on Mondays. Everybody has lunch at the little café round the corner. And a rush order: a client needs it very quickly, so it goes out first. Answer Hana’s questions and explain everything in your own words. You will need relative clauses with who, which, that, where and whose, and a clause between commas for someone Hana already knows by name.'),
  character: 'Hana, the learner’s new colleague in her late twenties, on her first day. She is friendly, a little nervous, writes everything down in her notebook and asks short, practical questions.',
  goal: 'Ask the learner about people, things, places and words of the job, so the learner has to define them with relative clauses: Who’s the man by the window? Which printer do I use? What’s this cupboard for? Where do people have lunch? Who should I ask about invoices? What does “rush order” mean? The facts the learner knows: Marco runs the warehouse (people call him when an order is late); Sofia has the desk by the window and knows everything about invoices; the blue printer prints labels, the grey one never works on Mondays; everybody eats at the little café round the corner; a rush order is an order a client needs very quickly, so it is sent first. Once, point at two similar things and ask “Which one?”, so the learner needs a defining clause (the one that…). Once, mention someone by name (Oh, I met Sofia this morning) so the learner can add information with a clause between commas. Once, ask about something the learner cannot know (Who sits at that empty desk?), so the learner has to say they do not know.',
  limits: 'Level B1: everyday office vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use relative clauses naturally in your own turns (Is that the woman who…? The one that…?).',
  opening: 'Hi! Thanks for showing me around. So, who’s the man over there by the window?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'OK, and which printer do I use? There are two over there.',
    'What’s this cupboard for?',
    'Oh, I met Sofia this morning. What does she do?',
    'Where do people have lunch around here?',
    'And what does “rush order” mean?',
    'Who sits at that empty desk?',
    'Great, I’ve written it all down. Thank you so much!',
  ],
  watch: 'relative',
  variations: [
    'Start with the printers: “There are two printers here. Which one should I use?”',
    'Mix up two people on purpose (So Sofia is the one who runs the warehouse?) and let the learner correct you.',
    'Ask the learner to spell one word of the job letter by letter, because you want to write it down exactly.',
    'Be in a hurry: you have a meeting in five minutes and want the three most important things.',
  ],
  criteria: [
    { id: 'defining', title: bi('Вы объясняете, о ком и о чём речь: who, which, that без запятых', 'You say which one you mean: who, which, that without commas'), rubric: '0: no relative clauses, or which for people and who for things; 3: defining clauses with the right word (the man who runs the warehouse, the printer that prints the labels), with no repeated pronoun (not the printer that I use it).' },
    { id: 'where-whose', title: bi('Вы говорите о месте и о принадлежности: where и whose', 'You talk about places and belonging: where and whose'), rubric: '0: no where or whose, or who’s for whose; 3: the café where we have lunch, the woman whose desk is by the window.' },
    { id: 'nondefining', title: bi('Вы добавляете сведения о том, кого уже назвали: придаточное между запятыми', 'You add information about someone named: a clause between commas'), rubric: '0: that after a comma, or no clause about a named person; 3: Sofia, who has the desk by the window, knows everything about invoices.' },
    { id: 'interaction', title: bi('Вы объясняете понятно и честно говорите, чего не знаете', 'You explain clearly and say what you do not know'), rubric: '0: misses questions or invents facts; 3: answers every question with the facts given, defines “rush order” clearly, says “I don’t know” when the fact is unknown.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: SELF_RELATIVE,
};

/** The same skill at home: a word game in which the learner explains words without saying them. */
export const WORDGAME_SCENARIO: Scenario = {
  id: 'en-b1.word-game',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Liz', 'dentist', 'teeth', 'tooth', 'mouth', 'doctor', 'key', 'door', 'lock', 'open', 'opens', 'house', 'flat', 'library', 'books', 'book', 'read', 'borrow', 'quiet', 'study', 'guess', 'word', 'game'],
  title: bi('Объясните слово, не называя его', 'Explain the word without saying it'),
  task: bi('Вечером у соседки по квартире Лизы гости, и вы играете в слова: один объясняет слово, не называя его, а другие угадывают. Ваши слова — dentist (зубной врач), key (ключ) и library (библиотека). Объясните каждое слово Лизе по-английски, не называя его: кто это, что это или где это, для чего оно нужно. Потом Лиза загадает слово вам, и вы будете угадывать. Вам понадобятся It’s a person who…, It’s a thing that… или which…, It’s a place where… и It’s someone whose…', 'In the evening your flatmate Liz has friends round, and you play a word game: one player explains a word without saying it, and the others guess. Your words are dentist, key and library. Explain each word to Liz in English without saying it: who it is, what it is or where it is, and what it is for. Then Liz gives you a word, and you guess. You will need It’s a person who…, It’s a thing that… or which…, It’s a place where… and It’s someone whose…'),
  character: 'Liz, the learner’s cheerful flatmate in her late twenties, who loves games. She guesses quickly, sometimes wrongly on purpose to make the learner explain more, and laughs a lot.',
  goal: 'Ask the learner to explain their first word without saying it. Guess wrongly at least once (Is it a doctor? A nurse?), so the learner has to add a defining detail (No, it’s a doctor who looks after your teeth). Do the same for the other two words: key and library. If the learner says the word itself, laugh and say it does not count. Then explain one word yourself with relative clauses (It’s a place where you buy bread early in the morning: a bakery) and let the learner guess, and ask the learner to explain why they guessed it.',
  limits: 'Level B1: everyday home vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use relative clauses naturally in your own turns (Is it a thing that…? Is it someone who…?).',
  opening: 'OK, your turn! You’ve got three words. Explain the first one, but don’t say it!',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Is it a doctor? Or a nurse?',
    'Ha, got it! Next word: explain it without saying it.',
    'Hmm, is it a person or a thing? Tell me a bit more.',
    'Yes! OK, the last one. Go on.',
    'My turn now: it’s a place where you buy bread early in the morning. What is it?',
    'Right, a bakery! How did you guess it so fast?',
    'That was fun. Same time tomorrow?',
  ],
  watch: 'relative',
  variations: [
    'Guess very wrong answers first (Is it a cat?), so the learner has to add more detail.',
    'Ask the learner to explain a word in one sentence only.',
  ],
  criteria: [
    { id: 'defining', title: bi('Вы объясняете слово придаточным: a person who, a thing that, a place where', 'You explain with a relative clause: a person who, a thing that, a place where'), rubric: '0: no relative clauses, or which for people and what after a noun; 3: It’s a person who looks after your teeth; It’s a thing you use to open a door; It’s a place where you can borrow books.' },
    { id: 'accuracy', title: bi('Придаточное построено верно', 'The clause is built correctly'), rubric: '0: the pronoun repeated in the clause (a thing that you open the door with it) or who’s for whose; 3: no repeated pronoun, a preposition at the end where it belongs (a thing you open a door with).' },
    { id: 'clarity', title: bi('Объяснение понятно и не называет слово', 'The explanation is clear and does not say the word'), rubric: '0: says the word, or Liz cannot guess it; 3: each word is explained clearly enough to guess, with a detail added after a wrong guess.' },
    { id: 'interaction', title: bi('Вы поддерживаете игру', 'You keep the game going'), rubric: '0: one-word answers; 3: corrects wrong guesses, guesses Liz’s word and explains why.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: SELF_RELATIVE,
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

/** The units every note of the writing task needs: a defining clause, whose or where, a clause between commas. */
const NEEDS_NOTE = [
  u('придаточное, которое объясняет, о ком или о чём речь: who, which или that', 'a defining clause that says which one: who, which or that', [REL_PERSON, REL_THING, REL_CONTACT]),
  u('придаточное с whose или where', 'a clause with whose or where', [REL_WHOSE, REL_WHERE]),
  u('придаточное между запятыми о том, кто или что уже названо: Marta, who…', 'a clause between commas about someone or something already named: Marta, who…', [NONDEF]),
];

export const WRITE_NOTE: WriteTask = {
  id: 'en-b1.write.note-m6',
  cefr: 'B1',
  title: bi('Записка для того, кто вас заменит', 'A note for the person who takes over'),
  brief: bi(
    'Выберите одну из двух ситуаций и напишите по-английски записку от 60 до 120 слов, в которой вы объясняете, кто есть кто, что где лежит и для чего нужны вещи. Первая ситуация рабочая: вы уходите в отпуск на неделю, и вашу работу будет делать новый коллега Том. Объясните ему, кто такая Марта (начальница, которая подписывает заказы), кто такая Инес (коллега, у которой кабинет на втором этаже; она чинит компьютеры), где лежат запасные ключи (в сером шкафу у двери) и что в синей папке (счета, которые нужно оплатить до пятницы). Вторая ситуация домашняя: ваша подруга Лена неделю присматривает за вашей квартирой и котом. Объясните ей, кто такой мистер Силва (сосед, у которого есть запасной ключ), где лежит корм для кота (в шкафу под раковиной), где купить молоко (в магазине на углу, который открыт до десяти) и какое растение нужно поливать каждый день (большое, у окна). Начните с обращения, объясните всё своими словами и закончите так, как вы закончили бы записку коллеге или подруге.',
    'Choose one of two situations and write a note in English, 60 to 120 words, explaining who is who, where things are and what they are for. Situation one is at work: you are going on holiday for a week, and Tom, a new colleague, will do your job. Tell him about Marta (she is the manager; she signs the orders), Ines (her office is on the second floor; she fixes the computers), the spare keys (they are in the grey cupboard by the door) and the blue folder (there are invoices in it; they must be paid by Friday). Situation two is at home: your friend Lena is looking after your flat and your cat for a week. Tell her about Mr Silva (he lives next door; he has a spare key), the cat food (it is in the cupboard under the sink), milk (you can buy it at the shop on the corner; the shop is open until ten) and the plant (it is the big one by the window; it needs water every day). Start with a greeting, explain everything in your own words, and end as you would end a note to a colleague or a friend.',
  ),
  what: 'a short note by a B1 learner of English to a colleague or a friend who takes over for a week, explaining who people are, where things are and what they are for, with relative clauses',
  minWords: 60,
  maxWords: 120,
  words: [...WORDS_M6, ...PHRASAL_WORDS_M6].map((w) => w.word),
  watch: 'relative',
  needs: NEEDS_NOTE,
  rubric: {
    id: 'write-note-m6',
    title: bi('Рубрика письменного задания', 'Writing rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Всё объяснено', 'Everything is explained', [['Объяснений нет или они выдуманы', 'The explanations are missing or invented'], ['Объяснена одна вещь из четырёх', 'One of the four things is explained'], ['Объяснены две или три вещи, или все четыре, но с неточностью', 'Two or three things, or all four with a wrong detail'], ['Все четыре вещи объяснены точно, есть обращение и концовка', 'All four things exactly, with a greeting and an ending']]),
      crit('relative', 'Придаточные построены верно', 'Relative clauses are built correctly', [['Придаточных нет, или в них which о людях, what после существительного, повторённое it или him', 'No relative clauses, or which for people, what after a noun, a repeated it or him'], ['Одно придаточное верно, в остальных ошибки', 'One clause is right; the others have mistakes'], ['Есть придаточные трёх видов (которое говорит, о ком речь, с whose или where и между запятыми) с одной-двумя ошибками, или все придаточные верны, но одного вида нет', 'The three kinds of clause (one that says which one, one with whose or where, one between commas) with one or two slips, or all clauses right but one kind missing'], ['Есть придаточные всех трёх видов, все верны, запятые стоят только вокруг сведений о том, кто уже назван, и после запятой нет that', 'All three kinds of clause, all of them right, commas only round information about someone already named, and no that after a comma']]),
      crit('range', 'Словарь и связность', 'Vocabulary and linking', [['Отдельные фразы без связи', 'Separate phrases, not linked'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Хотя бы две разные связки (also, so, because…) и два слова или фразовых глагола модуля', 'At least two different linking words (also, so, because…) and two words or phrasal verbs from the module'], ['Три и больше разных связок и три и больше слов модуля, все к месту', 'Three or more different linking words and three or more words from the module, all used correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in almost every sentence'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** A short free answer for the module 6 check: explain a person and a thing to a new colleague. */
export const WRITE_CHECK_M6: WriteTask = {
  id: 'en-b1.write.check-m6',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Новая коллега Хана спрашивает вас: «Who’s Ines, and what’s the grey box by the door for?» Инес работает в технической поддержке, и её кабинет на втором этаже. В серую коробку у двери кладут вещи, которые кто-то нашёл в офисе. Ответьте Хане по-английски, от 25 до 60 слов, так, чтобы она поняла и то и другое.',
    'Hana, a new colleague, asks you: “Who’s Ines, and what’s the grey box by the door for?” Ines works in IT support, and her office is on the second floor. People put things they find in the office into the grey box by the door. Answer Hana in English, 25 to 60 words, so that she understands both.',
  ),
  what: 'a short answer by a B1 learner explaining to a new colleague who Ines is (she works in IT support; her office is on the second floor) and what the grey box by the door is for (people put things they find in the office into it), with relative clauses',
  minWords: 25,
  maxWords: 60,
  watch: 'relative',
  needs: [
    u('придаточное о человеке или о предмете: who, which, that, whose или where', 'a relative clause about the person or the thing: who, which, that, whose or where', [REL_PERSON, REL_THING, REL_WHOSE, REL_WHERE, REL_CONTACT, NONDEF]),
  ],
  rubric: {
    id: 'write-check-m6',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('relative', 'Придаточные построены верно', 'The relative clauses are built correctly', [['Придаточных нет или в них грубая ошибка (which о человеке, повторённое it)', 'No relative clauses, or a serious mistake in them (which for a person, a repeated it)'], ['Придаточное есть, но с ошибкой', 'There is a relative clause, with a mistake'], ['Одно придаточное верно, во втором ошибка или его нет', 'One clause is right; the other has a mistake or is missing'], ['Оба объяснения построены на верных придаточных', 'Both explanations use correct relative clauses']]),
      crit('task', 'Всё объяснено', 'Everything is explained', [['Ничего не объяснено', 'Nothing is explained'], ['Объяснено одно: Инес или коробка', 'One thing: Ines or the box'], ['Объяснено и то и другое, но с неверной или пропущенной подробностью', 'Both, but with a wrong or missing detail'], ['И то и другое точно: Инес из технической поддержки на втором этаже, в коробку кладут найденные вещи', 'Both exactly: Ines works in IT support on the second floor, the box is for things people find']]),
      WRITE_NOTE.rubric.criteria[3],
    ],
  },
};
