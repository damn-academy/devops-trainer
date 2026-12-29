// Learning material of module 7 (guessing): words, phrasal verbs of finding
// things out, the dialogue drill, the role-play scenarios and the writing
// tasks. The English text is the target language; it is never translated by
// the interface switch. The clips are in the same audio manifest as modules
// 1 to 6 (audio.json).
//
// The story time of the course: mid-December. Emma finds a cake on the
// office kitchen table with no name on it, and her colleagues guess who left
// it. George, who works at Lumen (module 3), and his manager Marta find a box
// with no name by the door. The situations of the module are half work (an
// empty desk, a box, a colleague who has not come to a meeting) and half
// everyday life (the neighbours' house, a photo at a station, things left
// behind after a party).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import type { Scenario } from '../../engine/trainers/scenario';
import { PP as DEDUCTION_PP } from '../../engine/lang/deduction';

export const WORDS_M7: LexItem[] = [
  { id: 'guess#not-sure', word: 'guess', pos: 'verb', forms: ['guessed', 'guessing', 'guesses'], meaning: 'to try to give an answer when you do not know it for sure', example: 'We spent two hours guessing who had left the cake.', audio: 'word-guess', ru: 'гадать, угадывать' },
  { id: 'theory#idea', word: 'theory', pos: 'noun', forms: ['theories'], meaning: 'an idea that tries to explain why something happened, but has not been proved', example: 'When the others arrived, everybody had a theory.', audio: 'word-theory', ru: 'версия, предположение' },
  { id: 'notice#see', word: 'notice', pos: 'verb', forms: ['noticed', 'noticing', 'notices'], meaning: 'to see, hear or feel something and become aware of it', example: 'Then Priya noticed the box.', audio: 'word-notice', ru: 'заметить' },
  { id: 'clue#sign', word: 'clue', pos: 'noun', forms: ['clues'], meaning: 'a sign or a piece of information that helps you find the answer to a question', example: 'The wet umbrella was the clue we had missed.', audio: 'word-clue', ru: 'улика, подсказка' },
  { id: 'mystery#unknown', word: 'mystery', pos: 'noun', forms: ['mysteries'], meaning: 'something strange that nobody can explain or understand', example: 'By ten o’clock we still hadn’t solved the mystery.', audio: 'word-mystery', ru: 'загадка, тайна' },
  { id: 'solve#answer', word: 'solve', pos: 'verb', forms: ['solved', 'solving', 'solves'], meaning: 'to find the answer to a problem or a mystery', example: 'Nobody could solve the mystery of the cake.', audio: 'word-solve', ru: 'решить, разгадать' },
  { id: 'handwriting#pen', word: 'handwriting', pos: 'noun, uncountable', meaning: 'the way a person writes letters and words with a pen', example: 'The handwriting on the note was small and very neat.', audio: 'word-handwriting', ru: 'почерк' },
  { id: 'neat#tidy', word: 'neat', pos: 'adjective', forms: ['neater', 'neatest'], meaning: 'tidy and done with care; (about a person) liking to keep things tidy', example: 'The handwriting was so neat that it couldn’t be Tom’s.', audio: 'word-neat', ru: 'аккуратный' },
  { id: 'bakery#bread', word: 'bakery', pos: 'noun', forms: ['bakeries'], meaning: 'a shop where bread and cakes are made and sold', example: 'The box came from the bakery across the road.', audio: 'word-bakery', ru: 'пекарня' },
  { id: 'certain#sure', word: 'certain', pos: 'adjective', meaning: 'completely sure, with no doubt', example: 'I’m not certain, but I think it was the director.', audio: 'word-certain', ru: 'уверенный' },
];

export const PARTICLES_M7: ParticleMeaning[] = [
  { id: 'out-answer', particle: 'out', meaning: 'out into the open: the answer or the truth becomes clear', motion: 'out' },
  { id: 'out-remove', particle: 'out', meaning: 'off the list: it is not possible any more', motion: 'empty' },
  { id: 'into-inside', particle: 'into', meaning: 'into a question: you look inside it for the facts', motion: 'in' },
  { id: 'across-chance', particle: 'across', meaning: 'across your path: you find it by chance', motion: 'away' },
  { id: 'away-secret', particle: 'away', meaning: 'away from you: a secret gets out', motion: 'away' },
  { id: 'up-whole', particle: 'up', meaning: 'up to a whole: the facts fit together', motion: 'up' },
];

export const PHRASAL_M7: PhrasalVerb[] = [
  { verb: 'figure out', meaning: 'out-answer', gloss: 'to find the answer or understand something by thinking about it', example: 'We couldn’t figure out who had left the cake.' },
  { verb: 'turn out', meaning: 'out-answer', gloss: 'to be found to be true in the end', example: 'The cake turned out to be from the director.' },
  { verb: 'make out', meaning: 'out-answer', gloss: 'to manage to see, hear or read something that is not clear', example: 'I couldn’t make out the name on the note.' },
  { verb: 'rule out', meaning: 'out-remove', gloss: 'to decide that something is not possible', example: 'Omar was off sick, so we ruled him out.' },
  { verb: 'look into', meaning: 'into-inside', gloss: 'to try to find out the facts about something', example: 'The manager promised to look into the problem.' },
  { verb: 'come across', meaning: 'across-chance', gloss: 'to find something or meet someone by chance', example: 'I came across an old photo in a drawer.' },
  { verb: 'give away', meaning: 'away-secret', gloss: 'to show a secret or a feeling without wanting to', example: 'In the end, her wet umbrella gave away her secret.' },
  { verb: 'add up', meaning: 'up-whole', gloss: 'to seem true or make sense, often in “it doesn’t add up”', example: 'His story doesn’t add up: the bakery was closed at six.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M7: LexItem[] = [
  { id: 'figure-out#understand', word: 'figure out', pos: 'phrasal verb', forms: ['figured out', 'figuring out', 'figures out'], meaning: 'to find the answer or understand something by thinking about it', example: 'We couldn’t figure out who had left the cake.', audio: 'word-figure-out', ru: 'понять, разобраться' },
  { id: 'turn-out#prove', word: 'turn out', pos: 'phrasal verb', forms: ['turned out', 'turning out', 'turns out'], meaning: 'to be found to be true in the end', example: 'The cake turned out to be from the director.', audio: 'word-turn-out', ru: 'оказаться' },
  { id: 'make-out#see', word: 'make out', pos: 'phrasal verb', forms: ['made out', 'making out', 'makes out'], meaning: 'to manage to see, hear or read something that is not clear', example: 'I couldn’t make out the name on the note.', audio: 'word-make-out', ru: 'разобрать, разглядеть' },
  { id: 'rule-out#exclude', word: 'rule out', pos: 'phrasal verb', forms: ['ruled out', 'ruling out', 'rules out'], meaning: 'to decide that something is not possible', example: 'Omar was off sick, so we ruled him out.', audio: 'word-rule-out', ru: 'исключить' },
  { id: 'look-into#find-facts', word: 'look into', pos: 'phrasal verb', forms: ['looked into', 'looking into', 'looks into'], meaning: 'to try to find out the facts about something', example: 'The manager promised to look into the problem.', audio: 'word-look-into', ru: 'разобраться, выяснить' },
  { id: 'come-across#find', word: 'come across', pos: 'phrasal verb', forms: ['came across', 'coming across', 'comes across'], meaning: 'to find something or meet someone by chance', example: 'I came across an old photo in a drawer.', audio: 'word-come-across', ru: 'наткнуться, случайно найти' },
  { id: 'give-away#reveal', word: 'give away', pos: 'phrasal verb', forms: ['gave away', 'given away', 'giving away', 'gives away'], meaning: 'to show a secret or a feeling without wanting to', example: 'In the end, her wet umbrella gave away her secret.', audio: 'word-give-away', ru: 'выдать (секрет)' },
  { id: 'add-up#make-sense', word: 'add up', pos: 'phrasal verb', forms: ['added up', 'adding up', 'adds up'], meaning: 'to seem true or make sense, often in “it doesn’t add up”', example: 'His story doesn’t add up: the bakery was closed at six.', audio: 'word-add-up', ru: 'сходиться, складываться' },
];

export const PHRASAL_SENTENCES_M7: { text: string; answers: string[] }[] = [
  { text: 'It took me an hour to ___ how the new printer works.', answers: ['figure out'] },
  { text: 'The noise in the night ___ to be the neighbours’ cat.', answers: ['turned out'] },
  { text: 'The note was wet, and I couldn’t ___ the name.', answers: ['make out'] },
  { text: 'The doctor has ___ anything serious, so don’t worry.', answers: ['ruled out'] },
  { text: 'Thanks for your email. I’ll ___ the problem today.', answers: ['look into'] },
  { text: 'I ___ a great article while I was looking for something else.', answers: ['came across'] },
  { text: 'Don’t say anything about the party, or you’ll ___ the surprise.', answers: ['give away'] },
  { text: 'Her story doesn’t ___: she said she was at home, but her car wasn’t there.', answers: ['add up'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (can't → cannot, mustn't → must not, 've →
// have), as grade.ts replyText makes it.
const u = (ru: string, en: string, re: RegExp[], raw: RegExp[] = []) => ({ label: { ru, en }, re, raw });
/** Past participles after have in a guess about the past (shared with the slip detector). */
const PP = DEDUCTION_PP;
/** A sure guess about now: he must be, it must mean, it has to be. */
export const MUST_NOW = /(?<!\b(i|we|you)\s)\b(must\s+(?!not\b|have\s)[a-z]+|(has|have|has got|have got|\w+'s got)\s+to\s+be)\b|\byou\s+must\s+be\b/;
/** A guess about now that you are not sure of: it might be, she may know, it could be. */
export const MAYBE_NOW = /(?<!\b(i|we|you)\s)\b(might|may|could)\s+(?:not\s+(?!have\s)|(?!not\s|have\s|i\s|we\s|you\s|see\b|hear\b|feel\b|smell\b|tell\b|find\b))[a-z]+\b/;
/** Impossible now: it can't be, it couldn't be. */
export const CANT_NOW = /(?<!\b(i|we|you)\s)\b(cannot|could not)\s+(?!have\s)[a-z]+\b/;
/** A sure guess about the past: they must have come, he must've left. */
export const MUST_PAST = new RegExp(String.raw`\bmust\s+have\s+${PP}\b`);
/** A guess about the past that you are not sure of: he might have sent, she may have missed, it could have been. */
export const MAYBE_PAST = new RegExp(String.raw`\b(might|may|could)\s+(not\s+)?have\s+${PP}\b`);
/** Impossible in the past: it can't have been, they couldn't have got wet. */
export const CANT_PAST = new RegExp(String.raw`\b(cannot|could not)\s+have\s+${PP}\b`);
/** Any guess with a modal, now or in the past. */
export const ANY_GUESS = [MUST_NOW, MAYBE_NOW, CANT_NOW, MUST_PAST, MAYBE_PAST, CANT_PAST];
/** The same for the replies a learner pastes without an AI: lower case, straight apostrophes. */
const GUESS_SELF = /(?<!\b(i|we|you)\s)\b(must|might|may|could|can't|cannot|couldn't)\s+(not\s+)?(?!have\s)(?!i\b|we\b|you\b)[a-z]+/;
/** A guess about the past in the replies a learner pastes without an AI. */
const GUESS_PAST_SELF = /\b(must|might|may|could|can't|cannot|couldn't)\s+(not\s+)?have\s+[a-z]+/;

export const DIALOGUE_M7: DialogueLine[] = [
  { clip: 'dlg-m7-01', speaker: 'marta', text: 'George, whose is this box by the door? There’s no name on it.' },
  { clip: 'dlg-m7-02', speaker: 'george', text: 'It must be from Paolo. It has the supplier’s tape on it.', keys: ['paolo', 'supplier', 'tape'], units: [
    u('уверенная догадка о настоящем: must + be (it must be from Paolo)', 'a sure guess about now: must + be (it must be from Paolo)', [MUST_NOW]),
  ] },
  { clip: 'dlg-m7-03', speaker: 'marta', text: 'But Paolo said the shades wouldn’t come until Thursday.' },
  { clip: 'dlg-m7-04', speaker: 'george', text: 'He might have sent them early. He sometimes does.', keys: ['sent', 'early', 'sometimes'], units: [
    u('неуверенная догадка о прошлом: might, may или could + have + третья форма (he might have sent them)', 'an unsure guess about the past: might, may or could + have + past participle (he might have sent them)', [MAYBE_PAST]),
  ] },
  { clip: 'dlg-m7-05', speaker: 'marta', text: 'It’s very light, though. Could it be the shades?' },
  { clip: 'dlg-m7-06', speaker: 'george', text: 'It can’t be the shades. They’re heavy, and this box is tiny.', keys: ['shades', 'heavy', 'tiny', 'small', 'light'], units: [
    u('невозможное сейчас: can’t + be (it can’t be the shades)', 'impossible now: can’t + be (it can’t be the shades)', [CANT_NOW]),
  ] },
  { clip: 'dlg-m7-07', speaker: 'marta', text: 'Then what do you think is in it?' },
  { clip: 'dlg-m7-08', speaker: 'george', text: 'It could be the samples Nina asked for.', keys: ['samples', 'nina'], units: [
    u('неуверенная догадка о настоящем: might, may или could + be (it could be the samples)', 'an unsure guess about now: might, may or could + be (it could be the samples)', [MAYBE_NOW, MAYBE_PAST]),
  ] },
  { clip: 'dlg-m7-09', speaker: 'marta', text: 'Oh, of course! But who left it outside? It rained all night.' },
  { clip: 'dlg-m7-10', speaker: 'george', text: 'The courier must have come before we arrived.', keys: ['courier', 'arrived', 'early', 'before'], units: [
    u('уверенная догадка о прошлом: must + have + третья форма (the courier must have come)', 'a sure guess about the past: must + have + past participle (the courier must have come)', [MUST_PAST]),
  ] },
  { clip: 'dlg-m7-11', speaker: 'marta', text: 'Then the samples might be wet. Shall we open it?' },
  { clip: 'dlg-m7-12', speaker: 'george', text: 'Yes, let’s. They can’t have got wet, because the box was in the porch.', keys: ['wet', 'porch', 'open'], units: [
    u('невозможное в прошлом: can’t + have + третья форма (they can’t have got wet)', 'impossible in the past: can’t + have + past participle (they can’t have got wet)', [CANT_PAST]),
  ] },
];

export const SPEAKERS_M7 = { marta: 'Marta', george: bi('Вы', 'You') };

export const MISSING_SCENARIO: Scenario = {
  id: 'en-b1.missing-colleague',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Omar', 'Jo', 'coat', 'chair', 'laptop', 'coffee', 'phone', 'voicemail', 'calendar', 'dentist', 'tooth', 'toothache', 'teeth', 'client', 'meeting', 'desk', 'office', 'car', 'sick', 'ill', 'home', 'back'],
  title: bi('Где же Омар?', 'Where’s Omar?'),
  task: bi('Ваш коллега Омар не пришёл на встречу с клиентом в десять. Вот что вы знаете: его пальто висит на стуле, ноутбук открыт, а кофе уже остыл; его телефон сразу переключается на автоответчик; в его календаре на девять утра записано «Dentist»; вчера он жаловался на зуб. Коллега Джо спрашивает, где может быть Омар. Стройте догадки вслух и объясняйте их уликами: в чём вы почти уверены, что возможно, а что исключено. Вам понадобятся must, might, may или could, can’t, а для прошлого — must have, might have и can’t have с третьей формой глагола.', 'Your colleague Omar has not come to a ten o’clock meeting with a client. This is what you know: his coat is on his chair, his laptop is open and his coffee has gone cold; his phone goes straight to voicemail; his calendar says “Dentist” at nine; yesterday he complained about a toothache. Your colleague Jo asks where Omar might be. Guess aloud and back up each guess with a clue: what you are almost sure of, what is possible and what is ruled out. You will need must, might, may or could and can’t, and for the past must have, might have and can’t have with the past participle.'),
  character: 'Jo, the learner’s colleague in her thirties, a little worried because the client is waiting in the meeting room. She asks short questions and wants the learner’s best guess, not facts nobody has.',
  goal: 'Find out where the learner thinks Omar is, and make the learner speculate with must, might/may/could and can’t, about now and about the past. The facts the learner knows: Omar’s coat is on his chair, his laptop is open, his coffee is cold; his phone goes to voicemail; his calendar says “Dentist” at nine; yesterday he had a toothache. Nobody knows more. Ask for the learner’s best guess (So where do you think he is?), then test it with one idea that the clues rule out (Could he be at home in bed?), so the learner has to say “He can’t be at home: his coat is here”. Ask once about the past (When do you think he came in?), so the learner has to say “He must have come in early”. At the end, ask what you should tell the client, and see whether the learner gives a careful guess (He might be back in half an hour).',
  limits: 'Level B1: everyday office vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use modals of deduction naturally in your own turns (He might be…, That can’t be right).',
  opening: 'The client is here, and Omar still isn’t. Have you seen him this morning?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'So where do you think he is?',
    'Could he be at home in bed?',
    'When do you think he came in this morning?',
    'Why isn’t he answering his phone, do you think?',
    'So what should I tell the client?',
    'OK, I’ll tell them that. Thanks, you’re a lifesaver.',
  ],
  watch: 'deduction',
  variations: [
    'Start with a theory of your own that the clues rule out: “Maybe he forgot and stayed at home?”',
    'Mention a new clue halfway through: his car is in the car park.',
    'Be in a hurry: ask the learner for one best guess in one sentence.',
    'Ask the learner how sure they are: “Are you sure, or is it just a guess?”',
  ],
  criteria: [
    { id: 'sure', title: bi('Вы говорите, в чём почти уверены и что исключено: must и can’t', 'You say what is almost certain and what is ruled out: must and can’t'), rubric: '0: no must or can’t, or mustn’t for “impossible”; 3: must and can’t used for conclusions backed by clues (He must be at the dentist; He can’t be at home: his coat is here).' },
    { id: 'possible', title: bi('Вы говорите, что возможно: might, may, could', 'You say what is possible: might, may, could'), rubric: '0: no guess of possibility, or can for it (He can be at the dentist); 3: might, may or could for an unsure guess (He might be stuck there; He could be back soon).' },
    { id: 'past', title: bi('Вы строите догадки о прошлом: must have, might have, can’t have', 'You guess about the past: must have, might have, can’t have'), rubric: '0: no guess about the past, or a past form after the modal (He must came early); 3: modal + have + past participle (He must have come in early; He might have forgotten his phone).' },
    { id: 'interaction', title: bi('Вы объясняете догадки уликами и отвечаете на вопросы', 'You back up guesses with clues and answer the questions'), rubric: '0: one-word answers or guesses with no reason; 3: each guess has a reason from the clues (because…, his coat is here), answers Jo’s questions and gives a careful answer for the client.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('догадка о настоящем с must, might, may, could или can’t', 'a guess about now with must, might, may, could or can’t'), re: GUESS_SELF },
    { label: bi('догадка о прошлом: модальный глагол, have и третья форма', 'a guess about the past: a modal, have and the past participle'), re: GUESS_PAST_SELF },
  ],
};

/** The same skill at home: things left behind after a party, and whose they might be. */
export const PARTY_SCENARIO: Scenario = {
  id: 'en-b1.after-party',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Liz', 'scarf', 'bike', 'key', 'lock', 'charger', 'phone', 'battery', 'Ana', 'Tom', 'Kate', 'blue', 'snow', 'party', 'sofa', 'left', 'forgot', 'forgotten', 'bus'],
  title: bi('Чьё это?', 'Whose is this?'),
  task: bi('Вчера у вас с соседкой по квартире Лизой были гости. Утром Лиза нашла три забытые вещи: синий шарф, ключ от велосипедного замка и зарядку для телефона. Вы помните вот что: Ана приехала на велосипеде; Том весь вечер жаловался, что у него садится телефон; Кейт ушла первой, когда пошёл снег, и она всегда носит синее. Лиза спрашивает, чьё это. Стройте догадки и объясняйте их: скажите, чья вещь наверняка, чьей она может быть и чьей быть не может, а хотя бы в одной догадке объясните, что, должно быть, случилось вчера (Kate must have left it when…).', 'Yesterday you and your flatmate Liz had friends round. In the morning Liz found three things left behind: a blue scarf, a bike lock key and a phone charger. This is what you remember: Ana came by bike; Tom complained all evening that his phone was running out of battery; Kate left first, when it started to snow, and Kate always wears blue. Liz asks whose things these are. Guess and give your reasons: whose things they must be, whose they might be and whose they can’t be, and in at least one guess say what must have happened yesterday (Kate must have left it when…).'),
  character: 'Liz, the learner’s cheerful flatmate in her late twenties, tidying up after the party with a cup of coffee. She holds up each thing and asks whose it is.',
  goal: 'Hold up the three things one by one and ask whose each one might be, so the learner guesses with must, might/may/could and can’t and gives reasons. The facts the learner knows: Ana came by bike; Tom’s phone was running out of battery all evening; Kate left first, when it started to snow, and she always wears blue. Once, suggest a person the clues rule out (Could the bike key be Tom’s? He came by bus), so the learner has to say “It can’t be Tom’s”. Once, ask about the past (How did Kate go home without her scarf?), so the learner says something like “She must have forgotten it because she left in a hurry”.',
  limits: 'Level B1: everyday home vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use modals of deduction naturally in your own turns.',
  opening: 'Morning! Look what I found on the sofa: a blue scarf, a bike key and a phone charger. Whose do you think they are?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Let’s start with the blue scarf. Whose might it be?',
    'Could the bike key be Tom’s? He came by bus.',
    'So whose is the bike key, then?',
    'And the phone charger?',
    'How did Kate go home without her scarf?',
    'Great, mystery solved! I’ll send them all a message.',
  ],
  watch: 'deduction',
  variations: [
    'Start with the scarf and say you think it is your own, then remember yours is red.',
    'Say that Ana phoned this morning and sounded worried, and ask why that might be.',
  ],
  criteria: [
    { id: 'sure', title: bi('Вы говорите, в чём почти уверены и что исключено', 'You say what is almost certain and what is ruled out'), rubric: '0: no must or can’t; 3: The scarf must be Kate’s; It can’t be Tom’s, he came by bus.' },
    { id: 'possible', title: bi('Вы говорите, что возможно', 'You say what is possible'), rubric: '0: no guess of possibility, or can for it; 3: The charger might be Tom’s; It could be anyone’s.' },
    { id: 'past', title: bi('Вы строите догадки о прошлом', 'You guess about the past'), rubric: '0: no guess about the past; 3: She must have left it when she went home in a hurry; Ana can’t have gone home by bike.' },
    { id: 'interaction', title: bi('Вы объясняете догадки и отвечаете на вопросы', 'You give reasons and answer the questions'), rubric: '0: one-word answers; 3: a reason for each guess, answers to Liz’s questions.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('догадка о настоящем с must, might, may, could или can’t', 'a guess about now with must, might, may, could or can’t'), re: GUESS_SELF },
    { label: bi('догадка о прошлом: модальный глагол, have и третья форма', 'a guess about the past: a modal, have and the past participle'), re: GUESS_PAST_SELF },
  ],
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

/** The units every text of the writing task needs: a guess about now, a guess about the past, and a guess that is not sure. */
const NEEDS_GUESS = [
  u('догадка о настоящем: must, might, may, could или can’t + be или глагол', 'a guess about now: must, might, may, could or can’t + be or a verb', [MUST_NOW, MAYBE_NOW, CANT_NOW]),
  u('догадка о прошлом: must, might, could или can’t + have + третья форма', 'a guess about the past: must, might, could or can’t + have + past participle', [MUST_PAST, MAYBE_PAST, CANT_PAST]),
  u('неуверенная догадка: might, may или could', 'a guess you are not sure of: might, may or could', [MAYBE_NOW, MAYBE_PAST]),
];

export const WRITE_GUESS: WriteTask = {
  id: 'en-b1.write.guess',
  cefr: 'B1',
  title: bi('Что, должно быть, случилось', 'What must have happened'),
  brief: bi(
    'Выберите одну из двух ситуаций и напишите по-английски сообщение от 60 до 120\u00a0слов, в котором вы строите догадки о том, что случилось. Первая ситуация рабочая: вы вернулись с обеда, а на вашем столе лежит маленькая коробка с красной лентой и запиской «Thank you for everything! — A.». Вы знаете, что Анна из бухгалтерии в пятницу ушла из компании, что Алекс из техподдержки на прошлой неделе починил ваш ноутбук и что Анна весь год сидела рядом с вами. Напишите коллеге, кто, по-вашему, оставил коробку и почему. Вторая ситуация домашняя: вы вернулись домой, окно на кухне открыто, на полу грязные следы маленьких лап, а пакет с рыбой на столе пуст. Напишите соседке по квартире, что, по-вашему, случилось. В обеих ситуациях скажите, в чём вы почти уверены, что возможно и что исключено, и объясните догадки уликами. Нужны хотя бы одна догадка о том, что происходит сейчас (it might still be in the flat), и одна о том, что уже случилось (it must have come in through the window).',
    'Choose one of two situations and write a message in English, 60 to 120 words, guessing what happened. Situation one is at work: you come back from lunch and find a small box with a red ribbon on your desk and a note: “Thank you for everything! — A.” You know that Anna from accounts left the company on Friday, that Alex from IT support fixed your laptop last week, and that Anna sat next to you all year. Write to a colleague who you think left the box and why. Situation two is at home: you come home to find the kitchen window open, small muddy paw prints on the floor, and the bag of fish you left on the table is empty. Write to your flatmate and say what you think happened. In both, say what you are almost sure of, what is possible and what is ruled out, and back up your guesses with the clues. Include at least one guess about now (it might still be in the flat) and one about what has already happened (it must have come in through the window).',
  ),
  what: 'a short message by a B1 learner of English speculating about what happened from a few clues, with modals of deduction about the present and the past',
  minWords: 60,
  maxWords: 120,
  words: [...WORDS_M7, ...PHRASAL_WORDS_M7].map((w) => w.word),
  watch: 'deduction',
  needs: NEEDS_GUESS,
  rubric: {
    id: 'write-guess',
    title: bi('Рубрика письменного задания', 'Writing rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Догадки опираются на улики', 'The guesses are backed by the clues', [['Догадок нет или они не связаны с ситуацией', 'No guesses, or guesses that have nothing to do with the situation'], ['Одна догадка, без объяснения', 'One guess with no reason'], ['Несколько догадок, у большинства есть объяснение', 'Several guesses, most with a reason'], ['Каждая догадка объяснена уликой, и вывод понятен', 'Every guess has a clue behind it, and the conclusion is clear']]),
      crit('modals', 'Модальные глаголы построены и выбраны верно', 'The modals are built and chosen correctly', [['Модальных глаголов нет или они везде с ошибкой формы', 'No modals, or a form mistake in every one'], ['Одна верная догадка, в остальных ошибки (must to, must went, mustn’t вместо can’t)', 'One correct guess; the others have mistakes (must to, must went, mustn’t for can’t)'], ['Есть догадки о настоящем и о прошлом, одна-две ошибки', 'Guesses about now and the past, with one or two slips'], ['Must, might или could и can’t выбраны по уверенности, формы о настоящем и о прошлом верны', 'Must, might or could and can’t are chosen by how sure you are, and the forms for now and the past are right']]),
      crit('range', 'Словарь и связность', 'Vocabulary and linking', [['Отдельные фразы без связи', 'Separate phrases, not linked'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Хотя бы две разные связки (because, so, but then…) и два слова или фразовых глагола модуля', 'At least two different linking words (because, so, but then…) and two words or phrasal verbs from the module'], ['Три и больше разных связок и три и больше слов модуля, все к месту', 'Three or more different linking words and three or more words from the module, all used correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in most sentences'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** A short description of a photo with guesses, for the lesson "How sure are you?". */
export const WRITE_PHOTO: WriteTask = {
  id: 'en-b1.write.photo',
  cefr: 'B1',
  title: bi('Догадки по фотографии', 'Guesses about a photo'),
  brief: bi(
    'Опишите по-английски фотографию, от 30 до 60\u00a0слов. На снимке мужчина стоит на автобусной остановке под дождём. В одной руке у него букет цветов, в другой коробка с тортом, и он то и дело смотрит на часы. Скажите, что на снимке, по-вашему, происходит, кто этот человек и куда он идёт. Нужны хотя бы одна догадка с модальным глаголом и одно выражение для описания картинки: It looks like, It looks as if, He seems to be или Judging by.',
    'Describe a photo in English, 30 to 60 words. In the photo a man is standing at a bus stop in the rain. He is holding flowers in one hand and a cake box in the other, and he keeps looking at his watch. Say what you think is happening, who the man is and where he is going. Use at least one guess with a modal and one expression for describing a picture: It looks like, It looks as if, He seems to be or Judging by.',
  ),
  what: 'a short description of a photo by a B1 learner of English (a man at a bus stop in the rain with flowers and a cake, looking at his watch), with guesses using modals and phrases like it looks like and judging by',
  minWords: 30,
  maxWords: 60,
  words: ['looks like', 'looks as if', 'seems to be', 'judging by', 'probably', 'must', 'might', 'can’t'],
  watch: 'deduction',
  needs: [
    u('догадка с модальным глаголом, например he must be going to a party или he might be late', 'a guess with a modal, for example he must be going to a party or he might be late', [MUST_NOW, MAYBE_NOW, CANT_NOW, MUST_PAST, MAYBE_PAST, CANT_PAST]),
    u('выражение для картинки: it looks like, it looks as if, he seems to be, judging by', 'a phrase for a picture: it looks like, it looks as if, he seems to be, judging by', [/\b(looks?\s+like|looks?\s+as\s+(if|though)|seems?\s+to|judging\s+(by|from))\b/]),
  ],
  rubric: {
    id: 'write-photo',
    title: bi('Рубрика описания фотографии', 'Photo description rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Догадки опираются на то, что видно на снимке', 'The guesses rest on what the photo shows', [['Догадок нет или они не связаны со снимком', 'No guesses, or guesses that have nothing to do with the photo'], ['Одна догадка без опоры на снимок', 'One guess with nothing in the photo behind it'], ['Две догадки, у одной есть опора на снимок', 'Two guesses, one of them backed by the photo'], ['Каждая догадка опирается на деталь снимка (цветы, торт, часы, дождь)', 'Every guess rests on a detail of the photo (the flowers, the cake, the watch, the rain)']]),
      crit('modals', 'Модальные глаголы и выражения для картинки', 'Modals and phrases for a picture', [['Нет ни модальных глаголов, ни выражений для картинки', 'No modals and no phrases for a picture'], ['Есть одно из двух, с ошибкой формы', 'One of the two, with a form mistake'], ['Есть и модальный глагол, и выражение для картинки, одна ошибка', 'Both a modal and a phrase for a picture, with one slip'], ['Модальные глаголы выбраны по уверенности, выражения для картинки построены верно', 'The modals are chosen by how sure you are, and the phrases for a picture are built correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in most sentences'], ['Ошибки есть, но смысла ни одна не меняет', 'Some mistakes; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** A short free answer for the module 7 check: guess where a colleague is. */
export const WRITE_CHECK_M7: WriteTask = {
  id: 'en-b1.write.check-m7',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Начальница Марта спрашивает, где ваш коллега Дэн. Вы знаете вот что: его сумки нет, компьютер выключен, а вчера вечером он сказал, что плохо себя чувствует. Ответьте Марте по-английски, от 25 до 60\u00a0слов: что, по-вашему, случилось и где сейчас Дэн. Скажите, в чём вы почти уверены, а что только возможно, и объясните догадки уликами.',
    'Your manager Marta asks where your colleague Dan is. This is what you know: his bag is not here, his computer is off, and yesterday evening he said he felt ill. Answer Marta in English, 25 to 60 words: what you think happened and where Dan is now. Say what you are almost sure of and what is only possible, and back up your guesses with the clues.',
  ),
  what: 'a short spoken-style answer by a B1 learner guessing where a colleague is (his bag is not here, his computer is off, yesterday he said he felt ill), with modals of deduction',
  minWords: 25,
  maxWords: 60,
  watch: 'deduction',
  needs: [
    u('догадка с модальным глаголом о настоящем или о прошлом (he must be at home, he might have gone to the doctor)', 'a guess with a modal about now or the past (he must be at home, he might have gone to the doctor)', ANY_GUESS),
    u('догадка о прошлом: модальный глагол + have + третья форма (he can’t have come in today)', 'a guess about the past: modal + have + past participle (he can’t have come in today)', [MUST_PAST, MAYBE_PAST, CANT_PAST]),
  ],
  rubric: {
    id: 'write-check-m7',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('modals', 'Догадки построены верно', 'The guesses are built correctly', [['Догадок с модальными глаголами нет', 'No guesses with modals'], ['Догадка есть, но с ошибкой формы', 'There is a guess, with a form mistake'], ['Догадка о настоящем верна, в догадке о прошлом ошибка', 'The guess about now is right; the guess about the past has a mistake'], ['Догадки о настоящем и о прошлом построены верно', 'The guesses about now and the past are both right']]),
      crit('task', 'Ответ опирается на улики', 'The answer uses the clues', [['Улики не упомянуты', 'No clue is used'], ['Упомянута одна улика', 'One clue is used'], ['Упомянуты две улики, но вывод неясен', 'Two clues, but the conclusion is unclear'], ['Улики объясняют вывод: сумки нет, компьютер выключен, вчера плохо себя чувствовал', 'The clues explain the conclusion: no bag, the computer off, ill yesterday']]),
      WRITE_GUESS.rubric.criteria[3],
    ],
  },
};
