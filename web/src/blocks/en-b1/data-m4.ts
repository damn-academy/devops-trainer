// Learning material of module 4 (imagined worlds): words, phrasal verbs of
// deciding and changing plans, the dialogue drill, the role-play scenario and
// the writing tasks. The English text is the target language; it is never
// translated by the interface switch. The clips are in the same audio
// manifest as modules 1 to 3 (audio.json).
//
// The story time of the course: still November. Emma's mum keeps asking when
// she is coming back (module 1); after one more call Emma imagines her life in
// London again and makes a real plan for the spring. George, who works at
// Lumen (module 3), talks with her over coffee about what each of them would
// do if things were different.

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import { PAST_FORM } from '../../engine/lang/grade';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import type { Scenario } from '../../engine/trainers/scenario';

export const WORDS_M4: LexItem[] = [
  { id: 'imagine#picture', word: 'imagine', pos: 'verb', forms: ['imagined', 'imagining', 'imagines'], meaning: 'to form a picture in your mind of something that is not real or not here', example: 'I tried to imagine my life in London again.', audio: 'word-imagine', ru: 'представлять (себе), воображать' },
  { id: 'miss#feel-sad', word: 'miss', pos: 'verb', forms: ['missed', 'missing', 'misses'], meaning: 'to feel sad because someone or something is not with you any more', example: 'I miss her a lot, of course.', audio: 'word-miss-sad', ru: 'скучать (по кому-то или чему-то)' },
  { id: 'close#near', word: 'close', pos: 'adjective, adverb', forms: ['closer', 'closest'], meaning: 'near in distance; it sounds /kləʊs/, not like the verb close /kləʊz/', example: 'I wish my mum lived closer.', audio: 'word-close-near', ru: 'близкий; близко' },
  { id: 'probably#likely', word: 'probably', pos: 'adverb', meaning: 'very likely; you think it is true or will happen, but you are not sure', example: 'I’d probably go back to my old job.', audio: 'word-probably', ru: 'вероятно, наверное' },
  { id: 'honestly#truly', word: 'honestly', pos: 'adverb', meaning: 'used when you say what you really think, even if it is not what people expect', example: 'Honestly, I’m not sure.', audio: 'word-honestly', ru: 'честно говоря' },
  { id: 'offer#give', word: 'offer', pos: 'verb', forms: ['offered', 'offering', 'offers'], meaning: 'to say that you will give someone something, such as a job, if they want it', example: 'My company offered me a job in London.', audio: 'word-offer', ru: 'предлагать' },
  { id: 'choose#decide', word: 'choose', pos: 'verb', forms: ['chose', 'chosen', 'choosing', 'chooses'], meaning: 'to decide which one you want from two or more things or people', example: 'What would you do if you had to choose today?', audio: 'word-choose', ru: 'выбирать' },
  { id: 'invite#ask', word: 'invite', pos: 'verb', forms: ['invited', 'inviting', 'invites'], meaning: 'to ask someone to come to your home, to a party or to stay with you', example: 'I’ll invite my mum for a whole month.', audio: 'word-invite', ru: 'приглашать' },
  { id: 'at-least#not-more', word: 'at least', pos: 'phrase', meaning: 'used after something you have said to make it less strong, or to say when or where it is true', example: 'I don’t think I’d take it, at least not this year.', audio: 'word-at-least', ru: 'по крайней мере' },
  { id: 'feel-at-home#belong', word: 'feel at home', pos: 'phrase', forms: ['felt at home', 'feeling at home', 'feels at home'], meaning: 'to feel relaxed and happy in a place, as if you belong there', example: 'I’d feel at home here much sooner.', audio: 'word-feel-at-home', ru: 'чувствовать себя как дома' },
];

export const PARTICLES_M4: ParticleMeaning[] = [
  { id: 'down-refuse', particle: 'down', meaning: 'down: you say no to something you are offered', motion: 'down' },
  { id: 'up-stop', particle: 'up', meaning: 'up to the end: you stop trying or stop doing it', motion: 'up' },
  { id: 'off-later', particle: 'off', meaning: 'off the plan for now: it moves to a later time', motion: 'away' },
  { id: 'back-return', particle: 'back', meaning: 'back to a place where you were before', motion: 'back' },
  { id: 'up-appear', particle: 'up', meaning: 'up into view: an idea or a plan appears', motion: 'up' },
  { id: 'out-answer', particle: 'out', meaning: 'out into the open: you get to the answer', motion: 'out' },
  { id: 'on-continue', particle: 'on', meaning: 'on and forward: you do not stop', motion: 'away' },
];

export const PHRASAL_M4: PhrasalVerb[] = [
  { verb: 'turn down', meaning: 'down-refuse', gloss: 'to say no to an offer or a request', example: 'She turned down the invitation because she was busy.' },
  { verb: 'give up', meaning: 'up-stop', gloss: 'to stop trying to do something, or to stop doing it', example: 'He gave up smoking last year.' },
  { verb: 'put off', meaning: 'off-later', gloss: 'to decide to do something later than planned', example: 'Don’t put off your homework until Sunday night.' },
  { verb: 'go back', meaning: 'back-return', gloss: 'to return to a place where you were before', example: 'I wouldn’t go back to my old school.' },
  { verb: 'move back', meaning: 'back-return', gloss: 'to go back to live in a place where you lived before', example: 'After five years abroad, they moved back to their home town.' },
  { verb: 'come up with', meaning: 'up-appear', gloss: 'to think of an idea, a plan or an answer', example: 'We came up with a name for the cat.' },
  { verb: 'work out', meaning: 'out-answer', gloss: 'to find the answer to a problem by thinking about it', example: 'Can you work out how much we owe?' },
  { verb: 'carry on', meaning: 'on-continue', gloss: 'to continue doing something', example: 'Carry on talking, I’m listening.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M4: LexItem[] = [
  { id: 'turn-down#refuse', word: 'turn down', pos: 'phrasal verb', forms: ['turned down', 'turning down', 'turns down'], meaning: 'to say no to an offer or a request', example: 'If they offered me the job, I wouldn’t turn it down.', audio: 'word-turn-down', ru: 'отказаться (от предложения), отклонить' },
  { id: 'give-up#stop', word: 'give up', pos: 'phrasal verb', forms: ['gave up', 'given up', 'giving up', 'gives up'], meaning: 'to stop trying to do something, or to stop doing it', example: 'If I were you, I wouldn’t give up.', audio: 'word-give-up', ru: 'сдаться, бросить' },
  { id: 'put-off#later', word: 'put off', pos: 'phrasal verb', forms: ['putting off', 'puts off'], meaning: 'to decide to do something later than planned', example: 'We’ve put off the trip until next year.', audio: 'word-put-off', ru: 'отложить' },
  { id: 'go-back#return', word: 'go back', pos: 'phrasal verb', forms: ['went back', 'gone back', 'going back', 'goes back'], meaning: 'to return to a place where you were before', example: 'If I lived abroad, I’d go back home every summer.', audio: 'word-go-back', ru: 'вернуться' },
  { id: 'move-back#live-again', word: 'move back', pos: 'phrasal verb', forms: ['moved back', 'moving back', 'moves back'], meaning: 'to go back to live in a place where you lived before', example: 'If I lost my job here, I’d move back to London.', audio: 'word-move-back', ru: 'переехать обратно' },
  { id: 'come-up-with#think-of', word: 'come up with', pos: 'phrasal verb', forms: ['came up with', 'coming up with', 'comes up with'], meaning: 'to think of an idea, a plan or an answer', example: 'She came up with a great idea for the weekend.', audio: 'word-come-up-with', ru: 'придумать, предложить (идею)' },
  { id: 'work-out#solve', word: 'work out', pos: 'phrasal verb', forms: ['worked out', 'working out', 'works out'], meaning: 'to find the answer to a problem by thinking about it', example: 'I can’t work out what to do.', audio: 'word-work-out', ru: 'понять, сообразить, решить' },
  { id: 'carry-on#continue', word: 'carry on', pos: 'phrasal verb', forms: ['carried on', 'carrying on', 'carries on'], meaning: 'to continue doing something', example: 'If it started to rain, would you carry on walking?', audio: 'word-carry-on', ru: 'продолжать' },
];

export const PHRASAL_SENTENCES_M4: { text: string; answers: string[] }[] = [
  { text: 'They offered me a job in London, but I ___ the offer.', answers: ['turned down'] },
  { text: 'If I were you, I wouldn’t ___. You’re nearly there!', answers: ['give up'] },
  { text: 'We’ve ___ our trip until next year because of work.', answers: ['put off'] },
  { text: 'If I lived abroad, I’d ___ home every summer.', answers: ['go back'] },
  { text: 'If I lost my job here, I’d sell my flat and ___ to London for good.', answers: ['move back', 'go back'] },
  { text: 'Yesterday Ana ___ a great idea for the weekend.', answers: ['came up with'] },
  { text: 'I can’t ___ what to do. Can you help me?', answers: ['work out'] },
  { text: 'If it started to rain, would you ___ walking or go home?', answers: ['carry on'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (they're → they are; 'd is read as had), and
// patterns over the reply as typed (`raw`), where I'd stays I'd.
const u = (ru: string, en: string, re: RegExp[], raw: RegExp[] = []) => ({ label: { ru, en }, re, raw });
/** Past forms a B1 learner puts after if or wish: the step back from reality. */
const PAST = PAST_FORM;
/** An if clause with a past form: if I had, if she didn't have, if my company offered. Read over the reply as typed, so that I'd is not taken for I had. */
export const IF_PAST = new RegExp(String.raw`\bif\s+(\w+\s+){1,4}?${PAST}\b`);
/** Would (or 'd, might, could) with a verb: the result in the imagined world. Could right after if or wish and its subject is the condition or the wish (if I could live…, I wish I could speak…), not the result. */
export const WOULD = /(?<!\b(if|wish|wishes|wished)\s+(\S+\s+){0,2})(\b(would|wouldn't|wouldn’t|might|could|couldn't|couldn’t)|'d|’d)\s+(not\s+)?(\w+ly\s+)?[a-z]+/;
/** Wish with a past form: I wish I spoke, I wish she lived. */
export const WISH_PAST = new RegExp(String.raw`\bwish(es)?\s+(\w+\s+){1,4}?${PAST}\b`);

export const DIALOGUE_M4: DialogueLine[] = [
  { clip: 'dlg-m4-01', speaker: 'emma', text: 'George, can I ask you something? What would you do if you didn’t have to work?' },
  { clip: 'dlg-m4-02', speaker: 'george', text: 'If I didn’t have to work, I’d travel for a year. I’d start in South America.', keys: ['didn’t have to work', 'travel', 'a year', 'start'], units: [
    u('воображаемое условие: if + прошедшая форма (if I didn’t have to work)', 'the imagined condition: if + past form (if I didn’t have to work)', [], [IF_PAST]),
    u('последствие воображаемой ситуации: I’d или would + глагол (I’d travel)', 'the result: I’d or would + verb (I’d travel)', [], [WOULD]),
  ] },
  { clip: 'dlg-m4-03', speaker: 'emma', text: 'Really? Would you miss Lisbon?' },
  { clip: 'dlg-m4-04', speaker: 'george', text: 'Of course I would. If I lived somewhere else, I’d miss the light and the food here.', keys: ['lived somewhere else', 'miss', 'light', 'food'], units: [
    u('воображаемое условие: if + прошедшая форма (if I lived)', 'the imagined condition: if + past form (if I lived)', [], [IF_PAST]),
    u('последствие воображаемой ситуации: I’d miss', 'the result: I’d miss', [], [WOULD]),
  ] },
  { clip: 'dlg-m4-05', speaker: 'emma', text: 'I know what you mean. Is there anything you’d change about your life here?' },
  { clip: 'dlg-m4-06', speaker: 'george', text: 'I wish I spoke Portuguese as well as you do. If I knew more words, I’d talk to my neighbours more.', keys: ['wish', 'spoke Portuguese', 'knew more words', 'talk to my neighbours'], units: [
    u('сожаление о настоящем: wish + прошедшая форма (I wish I spoke)', 'a wish about now: wish + past form (I wish I spoke)', [], [WISH_PAST]),
    u('воображаемое условие: if + прошедшая форма (if I knew more words)', 'the imagined condition: if + past form (if I knew more words)', [], [IF_PAST]),
    u('последствие воображаемой ситуации: I’d + глагол (I’d talk)', 'the result: I’d + verb (I’d talk)', [], [WOULD]),
  ] },
  { clip: 'dlg-m4-07', speaker: 'emma', text: 'Your Portuguese isn’t bad! But my mum keeps asking when I’m coming home. What would you do if you were me?' },
  { clip: 'dlg-m4-08', speaker: 'george', text: 'If I were you, I’d invite her to Lisbon for a few weeks in the spring.', keys: ['if I were you', 'invite her', 'a few weeks', 'spring'], units: [
    u('совет: if I were you', 'advice: if I were you', [/\bif i (were|was) you\b/, /\bif i were in your (place|shoes)\b/, /\bin your (place|position|shoes)\b/]),
    u('что сделал бы я: I’d + глагол (I’d invite)', 'what I would do: I’d + verb (I’d invite)', [], [WOULD]),
  ] },
  { clip: 'dlg-m4-09', speaker: 'emma', text: 'That’s what I was thinking too. But what if she doesn’t like it?' },
  { clip: 'dlg-m4-10', speaker: 'george', text: 'Honestly, I think she’ll love it. If she comes in May, we’ll show her the tile workshop.', keys: ['she’ll love it', 'love it', 'comes in May', 'we’ll show her', 'workshop'], units: [
    u('реальный план: if + настоящее время (if she comes)', 'a real plan: if + present (if she comes)', [/\b(if|when)\s+(\w+\s+){1,2}?(comes|come|visits|visit|is|are|has|have|likes|like|stays|stay|gets|get|arrives|arrive|wants|want|(?!was\b)\w+s)\b/]),
    u('что будет: will + глагол (we’ll show her)', 'the result: will + verb (we’ll show her)', [/\b(will|is going to|are going to|am going to|can)\s+(?!to\b)(\w+\s+)?[a-z]+/]),
  ] },
  { clip: 'dlg-m4-11', speaker: 'emma', text: 'You’re right. I’ll call her tonight. What would you show her first?' },
  { clip: 'dlg-m4-12', speaker: 'george', text: 'I’d take her up to the castle first. The view would make her want to stay.', keys: ['take her', 'castle', 'view', 'want to stay'], units: [
    u('воображаемый план: I’d + глагол (I’d take her)', 'an imagined plan: I’d + verb (I’d take her)', [], [WOULD]),
  ] },
];

export const SPEAKERS_M4 = { emma: 'Emma', george: bi('Вы', 'You') };

export const WHATIF_SCENARIO: Scenario = {
  id: 'en-b1.what-if',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Sophie', 'work', 'job', 'live', 'life', 'money', 'holiday', 'travel', 'country', 'city', 'house', 'change', 'free', 'time', 'learn', 'world', 'wish', 'sea', 'beach', 'family', 'advice'],
  title: bi('Что бы вы сделали, если бы…', 'What would you do if…'),
  task: bi('За кофе коллега Софи задаёт вам вопросы «что бы вы сделали, если бы…»: если бы вам не нужно было работать, если бы можно было жить где угодно, если бы вы могли изменить одну вещь в своей жизни. Отвечайте честно и объясняйте почему, рассказывайте, чего вам хотелось бы, посоветуйте ей, когда она попросит совета, и задавайте ей те же вопросы. Вам понадобятся if + прошедшая форма, I’d или would и I wish.', 'Over coffee, your colleague Sophie asks you “what would you do if…” questions: if you didn’t have to work, if you could live anywhere, if you could change one thing in your life. Answer honestly and say why, talk about what you wish were different, give her advice when she asks for it, and ask her the same questions. You need if + past form, I’d or would, and I wish.'),
  character: 'Sophie, the learner’s cheerful colleague, in her thirties. She loves “what if” questions over coffee, listens with interest, shares her own dreams and asks “Why?” and “Really? What would you miss?”.',
  goal: 'Ask the learner at least three imagined questions (What would you do if…? Where would you live if…? If you could change one thing, what would it be?), so the learner needs the second conditional. Ask once what the learner wishes were different now, so the learner needs wish + past. Then ask about one real plan for the near future (What will you do if the weather is good this weekend?), so the learner has to choose the first conditional for something real. Once, tell the learner about a small problem of yours (your sister offered you a job in her café in another town, and you can’t decide) and ask: What would you do if you were me? The learner then needs If I were you, I’d… Ask for a reason when an answer is short.',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use the second conditional naturally in your own turns (If I were you, I’d… I wish I had…).',
  opening: 'Can I ask you a silly question? What would you do if you didn’t have to work?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Really? Why? What would you miss?',
    'Here’s another one: where would you live if you could live anywhere?',
    'Is there anything you wish were different now?',
    'Can I ask your advice? My sister has offered me a job in her café in another town, and I can’t decide. What would you do if you were me?',
    'And something real: what will you do if the weather is good this weekend?',
    'Ha, I love these questions. Thanks, that really helped. Back to work, I suppose!',
  ],
  watch: 'conditional',
  variations: [
    'Ask what the learner would do if they won a lot of money, and say what you would do yourself.',
    'Ask where the learner would live if they could live anywhere in the world for a year.',
    'Ask which famous person, living or from the past, the learner would like to have dinner with, and why.',
    'Ask what the learner would change about their job or their studies if they were the boss.',
    'Be a little sceptical: when the learner says what they would do, ask “Really? Would you? I don’t think I would” and give a reason.',
  ],
  criteria: [
    { id: 'conditional', title: bi('Вы строите воображаемое условие: if + прошедшая форма, would + глагол', 'You build imagined situations: if + past form, would + verb'), rubric: '0: no second conditional, or would after if every time (if I would have); 3: several correct second conditionals (If I had…, I’d…; If I were…, I’d…), with the past form after if and would only in the result.' },
    { id: 'wish', title: bi('Вы говорите о желаниях: I wish + прошедшая форма', 'You talk about wishes: I wish + past form'), rubric: '0: no wish, or wish with the present (I wish I have); 3: at least one correct wish about now (I wish I had more time, I wish I could…).' },
    { id: 'real', title: bi('Вы отличаете реальное от воображаемого', 'You tell real plans from imagined ones'), rubric: '0: would for a real plan or will for an imagined one throughout; 3: the first conditional (if + present, will) for a real plan and the second for imagined situations.' },
    { id: 'interaction', title: bi('Вы объясняете свои ответы и поддерживаете разговор', 'You give reasons and keep the conversation going'), rubric: '0: one-word answers; 3: gives reasons (because…), adds details and asks Sophie questions too.' },
    { id: 'advice', title: bi('Вы даёте совет: If I were you, I’d…', 'You give advice: If I were you, I’d…'), rubric: '0: no advice when Sophie asks for it; 3: gives advice with If I were you, I’d… (or I’d…) and a reason.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  selfNeeds: [
    { label: bi('воображаемое условие: if + прошедшая форма', 'an imagined condition: if + past form'), re: IF_PAST },
    { label: bi('последствие с would или ’d', 'a result with would or ’d'), re: WOULD },
  ],
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

export const WRITE_ANYWHERE: WriteTask = {
  id: 'en-b1.write.anywhere',
  cefr: 'B1',
  title: bi('Если бы можно было жить где угодно', 'If you could live anywhere'),
  brief: bi(
    'Напишите по-английски небольшой текст, от 80 до 150\u00a0слов, о том, где бы вы прожили год, если бы могли выбрать любое место на свете. Расскажите, что бы вы там делали и почему выбрали бы это место, чего вам не хватало бы из нынешней жизни и что вам хотелось бы изменить в ней уже сейчас (I wish I had…, I wish I could…). В конце назовите один настоящий план на ближайшее время, если он есть: If I have time next month, I’ll… Пишите своими словами, словарём пользоваться можно.',
    'Write a short text in English, 80 to 150 words, about where you would live for a year if you could choose any place in the world. Say what you would do there and why you would choose it, what you would miss from your life now, and what you wish were different about it today (I wish I had…, I wish I could…). At the end, add one real plan for the near future if you have one: If I have time next month, I’ll… Use your own words; a dictionary is fine.',
  ),
  what: 'a short text by a B1 learner of English about where they would live for a year if they could choose any place, what they would do and miss there, a wish about their life now, and one real plan',
  minWords: 80,
  maxWords: 150,
  words: [...WORDS_M4, ...PHRASAL_WORDS_M4].map((w) => w.word),
  watch: 'conditional',
  needs: [
    u('воображаемое условие: if + прошедшая форма (например, If I could live anywhere…)', 'an imagined condition: if + past form (for example, If I could live anywhere…)', [], [IF_PAST]),
    u('последствие воображаемой ситуации: I’d или would + глагол (например, I’d live…)', 'the result: I’d or would + verb (for example, I’d live…)', [], [WOULD]),
    u('сожаление о настоящем: I wish + прошедшая форма', 'a wish about now: I wish + past form', [], [WISH_PAST]),
  ],
  rubric: {
    id: 'write-anywhere',
    title: bi('Рубрика письменного задания', 'Writing rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Задание выполнено', 'The task is done', [['Текст не о воображаемом месте', 'The text is not about an imagined place'], ['Есть место и не больше одного пункта из остальных', 'The place and at most one more point'], ['Три или четыре пункта из пяти: место, занятия, причина, чего не хватало бы, фраза с I wish', 'Three or four of the five points: the place, what you would do, why, what you would miss, a wish'], ['Все пять пунктов', 'All five points']]),
      crit('conditional', 'Воображаемые условия построены верно', 'Imagined situations are built correctly', [['Нет second conditional или would стоит после if во всех предложениях', 'No second conditional, or would after if in every one'], ['Одно предложение верно, в других ошибка формы', 'One sentence is right; others have a form mistake'], ['Несколько верных предложений, одна-две ошибки', 'Several correct sentences, one or two slips'], ['Все условные предложения и wish построены верно и уместно', 'Every conditional and wish is correct and fits']]),
      crit('range', 'Словарь и связность', 'Vocabulary and linking', [['Отдельные фразы без связи', 'Separate phrases, not linked'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Хотя бы две разные связки (because, so, when…) и два слова или фразовых глагола модуля', 'At least two different linking words (because, so, when…) and two words or phrasal verbs from the module'], ['Три и больше разных связок и четыре и больше слов модуля, все к месту', 'Three or more different linking words and four or more words from the module, all used correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in almost every sentence'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** A short free answer for the module 4 check: one imagined situation and a reason. */
export const WRITE_CHECK_M4: WriteTask = {
  id: 'en-b1.write.check-m4',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Ответьте по-английски, от 30 до 70\u00a0слов: что бы вы сделали, если бы у вас вдруг появился целый свободный месяц? Объясните почему и добавьте одну фразу с I wish о том, что вам хотелось бы изменить в своей жизни сейчас.',
    'Answer in English, 30 to 70 words: what would you do if you suddenly had a whole free month? Say why, and add one sentence with I wish about something you would like to change in your life now.',
  ),
  what: 'a short answer by a B1 learner to the question “What would you do if you suddenly had a whole free month?”, with a reason and a wish about now',
  minWords: 30,
  maxWords: 70,
  watch: 'conditional',
  // The question already has the if part, so a natural answer starts with the result: I'd go to Japan because…
  needs: [
    u('последствие воображаемой ситуации: I’d или would + глагол (например, I’d go…)', 'the result: I’d or would + verb (for example, I’d go…)', [], [WOULD]),
    u('сожаление о настоящем: I wish + прошедшая форма', 'a wish about now: I wish + past form', [], [WISH_PAST]),
  ],
  rubric: {
    id: 'write-check-m4',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('conditional', 'Воображаемая ситуация и wish построены верно', 'The imagined situation and the wish are correct', [['Нет would в ответе или would стоит только после if', 'No would in the answer, or would only after if'], ['Would есть, но в форме ошибка', 'Would is there, but the form has a mistake'], ['Would построен верно; в wish ошибка или его нет', 'Would is correct; the wish has a mistake or is missing'], ['И would, и wish построены верно', 'Both would and the wish are correct']]),
      crit('task', 'Ответ на вопрос с причиной', 'An answer with a reason', [['Ответа на вопрос нет', 'The question is not answered'], ['Ответ без причины', 'An answer without a reason'], ['Ответ и причина', 'An answer and a reason'], ['Ответ, причина и фраза с I wish', 'An answer, a reason and a sentence with I wish']]),
      WRITE_ANYWHERE.rubric.criteria[3],
    ],
  },
};
