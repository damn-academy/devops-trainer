// Learning material of module 8 (verb patterns): words, phrasal verbs of
// plans and habits, the dialogue drill, the role-play scenarios and the
// writing tasks. The English text is the target language; it is never
// translated by the interface switch. The clips are in the same audio
// manifest as modules 1 to 7 (audio.json).
//
// The story time of the course: the week before the holidays. Emma's team
// has its last lunch of the year, and Mrs Okafor asks everyone what they
// enjoyed doing and what they want to do next year. George, who works at
// Lumen (modules 3 and 7), has an end-of-year talk with his manager Marta.
// The situations are half work (the year's review, a team page, a new
// project) and half everyday life (resolutions, a weekend away, hobbies).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import type { Scenario } from '../../engine/trainers/scenario';

export const WORDS_M8: LexItem[] = [
  { id: 'resolution#promise', word: 'resolution', pos: 'noun', forms: ['resolutions'], meaning: 'a promise to yourself to do something or to stop doing something, often for the new year', example: 'Think of it as a New Year’s resolution.', audio: 'word-resolution', ru: 'новогоднее обещание, решение' },
  { id: 'organise#arrange', word: 'organise', pos: 'verb', forms: ['organised', 'organising', 'organises', 'organize', 'organized', 'organizing'], meaning: 'to plan and arrange an event or an activity', example: 'He had really enjoyed organising the Friday football.', audio: 'word-organise', ru: 'организовывать' },
  { id: 'biscuit#sweet', word: 'biscuit', pos: 'noun', forms: ['biscuits'], meaning: 'a small, flat, dry cake, usually sweet', example: 'Next year he wants to stop eating biscuits at his desk.', audio: 'word-biscuit', ru: 'печенье' },
  { id: 'hide#keep-secret', word: 'hide', pos: 'verb', forms: ['hid', 'hidden', 'hiding', 'hides'], meaning: 'to put something where other people cannot see or find it', example: 'Priya promised to hide the biscuit tin.', audio: 'word-hide', ru: 'прятать' },
  { id: 'terrible-at#bad', word: 'terrible', pos: 'adjective', meaning: 'very bad; terrible at something: very bad at doing it', example: 'I’m terrible at remembering new words.', audio: 'word-terrible', ru: 'ужасный; плохо даётся' },
  { id: 'sticky-note#paper', word: 'sticky note', pos: 'noun', forms: ['sticky notes'], meaning: 'a small piece of paper that sticks to things, for writing short notes on', example: 'She is going to try writing new words on sticky notes.', audio: 'word-sticky-note', ru: 'стикер для заметок' },
  { id: 'evening-class#course', word: 'evening class', pos: 'noun', forms: ['evening classes'], meaning: 'a course for adults that meets in the evening, after work', example: 'He’s looking forward to starting an evening class in January.', audio: 'word-evening-class', ru: 'вечерние курсы' },
  { id: 'presentation#talk', word: 'presentation', pos: 'noun', forms: ['presentations'], meaning: 'a talk in which you show and explain something to a group of people', example: 'I felt very nervous before my first big presentation.', audio: 'word-presentation', ru: 'презентация, выступление' },
  { id: 'practise#again', word: 'practise', pos: 'verb', forms: ['practised', 'practising', 'practises', 'practice', 'practiced', 'practicing'], meaning: 'to do something again and again so that you get better at it', example: 'Mrs Okafor made me practise it three times.', audio: 'word-practise', ru: 'отрабатывать, репетировать' },
  { id: 'lead#manage', word: 'lead', pos: 'verb', forms: ['led', 'leading', 'leads'], meaning: 'to be in charge of a group of people or a piece of work', example: 'I hope to lead a project of my own next year.', audio: 'word-lead', ru: 'руководить, вести' },
];

export const PARTICLES_M8: ParticleMeaning[] = [
  { id: 'round-reach', particle: 'round to', meaning: 'round to: past other things, you finally reach it', motion: 'in' },
  { id: 'on-continue', particle: 'on', meaning: 'on and on: the action does not stop', motion: 'away' },
  { id: 'up-grow', particle: 'up', meaning: 'up: something is added and grows, a name on a list or money in the bank', motion: 'up' },
  { id: 'into-hobby', particle: 'into', meaning: 'into a hobby: you go inside it, and it becomes part of your life', motion: 'in' },
  { id: 'down-less', particle: 'down on', meaning: 'down: less of something', motion: 'down' },
  { id: 'to-fixed', particle: 'to', meaning: 'to a plan: you stay fixed to it and do not leave it', motion: 'in' },
  { id: 'out-test', particle: 'out', meaning: 'out into use: you test something to see what it is like', motion: 'out' },
];

export const PHRASAL_M8: PhrasalVerb[] = [
  { verb: 'get round to', meaning: 'round-reach', gloss: 'to finally do something you have planned to do for a long time', example: 'I finally got round to fixing my bike.' },
  { verb: 'keep on', meaning: 'on-continue', gloss: 'to continue doing something, often again and again', example: 'He kept on buying biscuits on the way to work.' },
  { verb: 'sign up for', meaning: 'up-grow', gloss: 'to put your name on a list to take part in something', example: 'Priya has signed up for a Spanish course.' },
  { verb: 'save up', meaning: 'up-grow', gloss: 'to keep money so that you can buy something later', example: 'We’re saving up for a trip in the summer.' },
  { verb: 'get into', meaning: 'into-hobby', gloss: 'to start enjoying an activity and doing it often', example: 'Omar got into drawing when he was at school.' },
  { verb: 'cut down on', meaning: 'down-less', gloss: 'to eat, drink or do less of something', example: 'Tom wants to cut down on sugar.' },
  { verb: 'stick to', meaning: 'to-fixed', gloss: 'to continue doing what you planned or promised and not change it', example: 'It’s hard to stick to a resolution after January.' },
  { verb: 'try out', meaning: 'out-test', gloss: 'to use something new to see what it is like', example: 'I’d like to try out the new climbing wall.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M8: LexItem[] = [
  { id: 'get-round-to#finally', word: 'get round to', pos: 'phrasal verb', forms: ['got round to', 'getting round to', 'gets round to'], meaning: 'to finally do something you have planned to do for a long time', example: 'I finally got round to fixing my bike.', audio: 'word-get-round-to', ru: 'наконец взяться за что-то; руки дошли' },
  { id: 'keep-on#continue', word: 'keep on', pos: 'phrasal verb', forms: ['kept on', 'keeping on', 'keeps on'], meaning: 'to continue doing something, often again and again', example: 'He kept on buying biscuits on the way to work.', audio: 'word-keep-on', ru: 'продолжать (делать снова и снова)' },
  { id: 'sign-up-for#join', word: 'sign up for', pos: 'phrasal verb', forms: ['signed up for', 'signing up for', 'signs up for', 'sign up'], meaning: 'to put your name on a list to take part in something', example: 'Priya has signed up for a Spanish course.', audio: 'word-sign-up-for', ru: 'записаться (на курс)' },
  { id: 'save-up#money', word: 'save up', pos: 'phrasal verb', forms: ['saved up', 'saving up', 'saves up'], meaning: 'to keep money so that you can buy something later', example: 'We’re saving up for a trip in the summer.', audio: 'word-save-up', ru: 'копить (деньги)' },
  { id: 'get-into#hobby', word: 'get into', pos: 'phrasal verb', forms: ['got into', 'getting into', 'gets into'], meaning: 'to start enjoying an activity and doing it often', example: 'Omar got into drawing when he was at school.', audio: 'word-get-into', ru: 'увлечься' },
  { id: 'cut-down-on#less', word: 'cut down on', pos: 'phrasal verb', forms: ['cutting down on', 'cuts down on'], meaning: 'to eat, drink or do less of something', example: 'Tom wants to cut down on sugar.', audio: 'word-cut-down-on', ru: 'сократить, есть или делать меньше' },
  { id: 'stick-to#plan', word: 'stick to', pos: 'phrasal verb', forms: ['stuck to', 'sticking to', 'sticks to'], meaning: 'to continue doing what you planned or promised and not change it', example: 'It’s hard to stick to a resolution after January.', audio: 'word-stick-to', ru: 'придерживаться (плана)' },
  { id: 'try-out#test', word: 'try out', pos: 'phrasal verb', forms: ['tried out', 'trying out', 'tries out'], meaning: 'to use something new to see what it is like', example: 'I’d like to try out the new climbing wall.', audio: 'word-try-out', ru: 'опробовать' },
];

export const PHRASAL_SENTENCES_M8: { text: string; answers: string[] }[] = [
  { text: 'I’ve wanted to paint the kitchen for a year, but I never ___ it.', answers: ['get round to', 'got round to'] },
  { text: 'I asked him to stop, but he ___ talking.', answers: ['kept on'] },
  { text: 'Have you ___ the yoga class on Tuesdays?', answers: ['signed up for'] },
  { text: 'We’re ___ for a new car, so we don’t eat out much.', answers: ['saving up'] },
  { text: 'My sister ___ running last year, and now she runs every morning.', answers: ['got into'] },
  { text: 'The doctor told me to ___ coffee: no more than two cups a day.', answers: ['cut down on'] },
  { text: 'We made a plan for the weekend, and we should ___ it.', answers: ['stick to'] },
  { text: 'A climbing wall has just opened in town. Shall we go and ___ the new wall on Saturday?', answers: ['try out'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (I'd → i had, can't → cannot), as grade.ts
// replyText makes it. The -ing word is never a noun like morning or something.
const u = (ru: string, en: string, re: RegExp[], raw: RegExp[] = []) => ({ label: { ru, en }, re, raw });
const ING = String.raw`(?!(nothing|something|anything|everything|morning|evening|meeting|building|wedding|ceiling|thing|king|ring|spring|during|sing|bring)\b)[a-z]{2,}ing\b`;
/** A like or a dislike with -ing: I enjoy cooking, she loves drawing, I don't mind waiting, I can't stand queuing. */
export const LIKE_ING = new RegExp(String.raw`\b(enjoy|enjoys|enjoyed|like|likes|liked|love|loves|loved|hate|hates|hated|mind|minds|stand|prefer|prefers|preferred|fancy)\s+((really|most|most of all|especially|very much)\s+)?(is\s+)?${ING}`);
/** Stopping or giving up an action: I'd like to stop checking, he gave up smoking. */
export const STOP_ING = new RegExp(String.raw`\b(stop|stops|stopped|stopping|give up|gave up|giving up|quit)\s+${ING}`);
/** A plan or a wish with to: I want to learn, I'd like to try, we've decided to move, I hope to lead. */
export const TO_PLAN = /\b(want|wants|wanted|(would|had)\s+((really|also|still|just|very much)\s+)?(like|love|prefer)|hope|hopes|hoping|plan|plans|planning|plan is|decided|decide|intend|intends|promise|promised|keen|aim|aims)\s+to\s+(?!(the|a|an|my|your|our|his|her|their|work|school|bed|church|town)\b)[a-z]+/;
/** A plan with to that is not about stopping, so one sentence with want to stop does not count twice in the module check. */
export const TO_PLAN_NEW = new RegExp(TO_PLAN.source.replace(String.raw`\s+to\s+(?!(`, String.raw`\s+to\s+(?!(stop|quit|give|cut|`));
/** A preposition with -ing: thinking about taking, interested in learning, looking forward to working, before leaving. */
const INDUSTRY = String.raw`(?!(marketing|banking|engineering|accounting|nursing|consulting|advertising|publishing|training|housing|shopping|parking|catering|clothing|teaching|retail)\b)`;
export const PREP_ING = new RegExp(String.raw`\b(about|of|in|at|for|before|after|without|instead of|forward to|used to|into|by|on|from)\s+${INDUSTRY}${ING}`);
/** A memory with remember or forget + -ing: I remember sending them. */
export const REMEMBER_ING = new RegExp(String.raw`\b(remember|remembers|remembered|forget|forgot|recall|recalls)\s+${ING}`);
/** Make, let or help with a person and the bare verb: could you let me leave, she made me practise. */
export const LET_BARE = /\b(let|lets|make|makes|made|help|helps|helped)\s+(me|us|him|her|them|you)\s+(?!to\b|(nothing|something|anything|everything)\b)[a-z]+(?<!ing)\b/;

/** The same for the replies a learner pastes without an AI: lower case, straight apostrophes. */
const LIKE_SELF = /\b(enjoy|like|love|hate|mind|stand|prefer|fancy)\w*\s+(really\s+)?(?!(nothing|something|anything|everything|morning|evening|meeting)\b)[a-z]{2,}ing\b/;
const PLAN_SELF = /\b(want|would like|'d like|would love|'d love|'d really like|would really like|hope|plan|decided?|promise)\w*\s+to\s+(?!(the|a|an|my|work|school)\b)[a-z]+/;

export const DIALOGUE_M8: DialogueLine[] = [
  { clip: 'dlg-m8-01', speaker: 'marta', text: 'George, before the holidays I’d like to talk about your year. What have you enjoyed doing most?' },
  { clip: 'dlg-m8-02', speaker: 'george', text: 'I’ve really enjoyed working with the new designers on the catalogue.', keys: ['designers', 'catalogue'], units: [
    u('что нравится делать: enjoy, like или love + -ing (I’ve enjoyed working)', 'what you like doing: enjoy, like or love + -ing (I’ve enjoyed working)', [LIKE_ING]),
  ] },
  { clip: 'dlg-m8-03', speaker: 'marta', text: 'I’m glad. And is there anything you’d like to stop doing?' },
  { clip: 'dlg-m8-04', speaker: 'george', text: 'I’d like to stop checking every invoice by hand. It takes hours.', keys: ['invoice', 'hand'], units: [
    u('что прекратить: stop + -ing (stop checking)', 'what to stop: stop + -ing (stop checking)', [STOP_ING]),
  ] },
  { clip: 'dlg-m8-05', speaker: 'marta', text: 'That makes sense. What do you want to do next year?' },
  { clip: 'dlg-m8-06', speaker: 'george', text: 'I want to learn more about lighting design. I’m thinking about taking a course.', keys: ['lighting', 'design', 'course'], units: [
    u('план: want, would like или hope + to + глагол (I want to learn)', 'a plan: want, would like or hope + to + a verb (I want to learn)', [TO_PLAN]),
    u('предлог и форма на -ing (thinking about taking)', 'a preposition with -ing (thinking about taking)', [PREP_ING]),
  ] },
  { clip: 'dlg-m8-07', speaker: 'marta', text: 'Good idea. Would you mind leading the work on the spring catalogue too?' },
  { clip: 'dlg-m8-08', speaker: 'george', text: 'Not at all. I’m looking forward to working on it.', keys: ['forward', 'working'], units: [
    u('look forward to + -ing (looking forward to working)', 'look forward to + -ing (looking forward to working)', [PREP_ING]),
  ] },
  { clip: 'dlg-m8-09', speaker: 'marta', text: 'Great. Oh, and remember to send me your holiday dates.' },
  { clip: 'dlg-m8-10', speaker: 'george', text: 'I remember sending them last week, on Monday.', keys: ['sent', 'sending', 'monday', 'email', 'dates'], units: [
    u('воспоминание: remember + -ing (I remember sending them)', 'a memory: remember + -ing (I remember sending them)', [REMEMBER_ING]),
  ] },
  { clip: 'dlg-m8-11', speaker: 'marta', text: 'Oh, so you did. Sorry, I forgot to check. Anything else?' },
  { clip: 'dlg-m8-12', speaker: 'george', text: 'Yes. Could you let me leave early on the twenty-third?', keys: ['twenty-third', 'friday', 'holiday'], units: [
    u('let + человек + глагол без to (let me leave)', 'let + a person + the verb without to (let me leave)', [LET_BARE]),
  ] },
];

export const SPEAKERS_M8 = { marta: 'Marta', george: bi('Вы', 'You') };

export const REVIEW_SCENARIO: Scenario = {
  id: 'en-b1.year-review',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Hannah', 'year', 'project', 'projects', 'team', 'next', 'course', 'learn', 'work', 'job', 'office', 'meeting', 'meetings', 'client', 'clients', 'training', 'plan', 'enjoy', 'stop', 'report', 'reports', 'email', 'emails', 'app', 'website', 'shop', 'new'],
  title: bi('Итоги года с руководителем', 'An end-of-year review with your team leader'),
  task: bi('Руководитель вашей команды Ханна проводит с каждым короткий разговор об итогах года. Она спросит, чем вам больше всего нравилось заниматься, что вы хотели бы перестать делать и чем хотите заняться в следующем году, а потом предложит выбрать один из двух проектов. Отвечайте о своей работе или о работе, которую придумаете. Вам понадобятся enjoy, like или love с формой на -ing, want, would like или hope с to, stop с формой на -ing и хотя бы один предлог с формой на -ing (interested in, thinking about, looking forward to).', 'Your team leader, Hannah, is having a short end-of-year talk with each person. She will ask what you enjoyed doing most, what you would like to stop doing and what you want to do next year, and then offer you a choice of two projects. Talk about your own job or one you make up. You will need enjoy, like or love with -ing, want, would like or hope with to, stop with -ing and at least one preposition with -ing (interested in, thinking about, looking forward to).'),
  character: 'Hannah, the learner’s friendly team leader in her forties, taking notes on a laptop. She asks open questions and follows up on the answers.',
  goal: 'Find out what the learner enjoyed doing this year, what they would like to stop doing, and what they want to do next year, so the learner uses verb + -ing (enjoy, like, don’t mind, can’t stand), stop + -ing, and want/would like/hope/decide + to. Then offer two projects: a new client website or training the new people in the team. Ask which one they would prefer and why, so the learner says something like “I’m interested in working with clients” or “I’d prefer to train the new people”. Once, ask something with remember or forget (Did you remember to send the holiday form?), and see whether the learner uses the form for the meaning they want.',
  limits: 'Level B1: everyday office vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use verb patterns naturally in your own turns (Would you mind…, I’d like you to…).',
  opening: 'Thanks for coming. So, looking back on this year, what have you enjoyed doing most?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'That’s great to hear. And is there anything you’d like to stop doing?',
    'What do you want to do next year?',
    'I have two projects for you: a new client website, or training the new people in the team. Which one would you prefer, and why?',
    'By the way, did you remember to send the holiday form?',
    'Thanks, this was really useful. I’ll send you a short summary tomorrow.',
  ],
  watch: 'pattern',
  variations: [
    'Be in a hurry: ask for one thing to stop and one plan, in one sentence each.',
    'Suggest a course the company could pay for, and ask whether the learner would like to do it.',
    'Mention that the learner once forgot to send a report, and ask what would help next time.',
  ],
  criteria: [
    { id: 'likes', title: bi('Вы говорите, что нравится и что нет: глагол + -ing', 'You say what you like and dislike: verb + -ing'), rubric: '0: no likes or dislikes, or to after enjoy/mind (I enjoy to work); 1: one like with -ing, other attempts with to or the bare verb; 2: two or more likes with -ing, one slip; 3: enjoy, like, love, don’t mind, can’t stand + -ing used for real likes, no slips (I’ve enjoyed working with clients).' },
    { id: 'plans', title: bi('Вы говорите о планах: want, would like, hope + to', 'You talk about plans: want, would like, hope + to'), rubric: '0: no plans, or -ing after want/hope (I want learning); 1: one plan with to, others with -ing or the bare verb; 2: two or more plans with to, one slip; 3: want, would like, hope, decide, plan + to, no slips (I’d like to learn more about design).' },
    { id: 'stop', title: bi('Вы говорите, что хотите перестать делать: stop + -ing', 'You say what you want to stop doing: stop + -ing'), rubric: '0: no stop, or stop + to for “no longer” (I want to stop to check emails); 1: stop with the bare verb (stop check); 2: stop + -ing, but for something the learner does not mean to give up; 3: stop + -ing for something to give up (I’d like to stop checking emails at night).' },
    { id: 'interaction', title: bi('Вы отвечаете на вопросы и объясняете выбор', 'You answer the questions and explain your choice'), rubric: '0: one-word answers; 3: answers each question, chooses a project with a reason, uses a preposition + -ing (interested in, thinking about, looking forward to).' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('что вам нравится или не нравится делать: глагол + -ing', 'what you like or dislike doing: verb + -ing'), re: LIKE_SELF },
    { label: bi('план с want, would like или hope и to', 'a plan with want, would like or hope and to'), re: PLAN_SELF },
  ],
};

/** The same skill at home: planning a weekend away with a friend. */
export const WEEKEND_SCENARIO: Scenario = {
  id: 'en-b1.weekend-away',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Sam', 'weekend', 'february', 'go', 'going', 'visit', 'travel', 'away', 'stay', 'staying', 'idea', 'plan', 'place', 'town', 'sea', 'lake', 'ski', 'skiing', 'friends', 'relax', 'relaxing', 'sleep', 'see', 'seeing', 'eat', 'food', 'restaurant', 'hotel', 'spa', 'hiking', 'walk', 'walking', 'mountains', 'hills', 'museum', 'museums', 'city', 'train', 'car', 'cook', 'cooking', 'swim', 'swimming', 'book', 'room', 'money', 'rain', 'cold', 'trip', 'beach', 'lake', 'cabin'],
  title: bi('Выходные за городом', 'A weekend away'),
  task: bi('Ваш друг Сэм хочет вместе уехать на выходные в феврале и предлагает варианты: отель со спа, поход в горы или город с музеями. Скажите, что вам нравится делать, а чего вы терпеть не можете, предложите что-нибудь сами (How about going…?) и договоритесь о плане. В конце скажите, чего вы ждёте с нетерпением. Вам понадобятся глаголы с формой на -ing (enjoy, love, can’t stand, don’t mind), глаголы с to (want, would like, decide) и look forward to с формой на -ing.', 'Your friend Sam wants the two of you to go away for a weekend in February and suggests a spa hotel, hiking in the mountains or a city with museums. Say what you enjoy doing and what you can’t stand, suggest something yourself (How about going…?) and agree on a plan. At the end, say what you are looking forward to. You will need verbs with -ing (enjoy, love, can’t stand, don’t mind), verbs with to (want, would like, decide) and look forward to with -ing.'),
  character: 'Sam, the learner’s energetic friend in their thirties, who loves outdoor sports and gets excited about plans.',
  goal: 'Plan a weekend away in February together. Suggest three ideas one by one (a spa hotel, hiking in the mountains, a city with museums) and ask what the learner thinks, so the learner says what they enjoy, don’t mind or can’t stand doing (-ing). Once, suggest something with how about + -ing, and wait for the learner to suggest something too. Ask what they would like to do on the first evening (to). Agree on one plan, and at the end ask what the learner is looking forward to, so the learner says “I’m looking forward to + -ing”.',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use verb patterns naturally in your own turns (How about going…, I’d love to…, I can’t stand…).',
  opening: 'So, February! I really need a break. Do you fancy going to the mountains for a weekend?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'OK, what about a spa hotel instead? What do you think?',
    'Or how about visiting a city with lots of museums?',
    'Have you got any ideas? What would you suggest?',
    'And what would you like to do on the first evening?',
    'Perfect, let’s do it! What are you looking forward to most?',
    'Me too! I’ll book it tonight.',
  ],
  watch: 'pattern',
  variations: [
    'Say you can’t stand cold weather, so the mountains might be a bad idea, and ask for another idea.',
    'Say you have to save up, so the plan must be cheap.',
  ],
  criteria: [
    { id: 'likes', title: bi('Вы говорите, что нравится и что нет', 'You say what you like and dislike'), rubric: '0: no likes or dislikes, or to after enjoy (I enjoy to swim); 3: I love walking in the hills; I can’t stand sitting in a car for hours.' },
    { id: 'plans', title: bi('Вы предлагаете и договариваетесь', 'You suggest and agree on a plan'), rubric: '0: no suggestion; 3: How about taking the train?; I’d like to visit the old town; Let’s book the hotel.' },
    { id: 'forward', title: bi('Вы говорите, чего ждёте', 'You say what you are looking forward to'), rubric: '0: nothing, or look forward to + the bare verb (I look forward to see it); 3: I’m really looking forward to swimming in the lake.' },
    { id: 'interaction', title: bi('Вы отвечаете на предложения и объясняете', 'You respond to the suggestions and give reasons'), rubric: '0: one-word answers; 3: a reason for each choice, answers Sam’s questions.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('что вам нравится или не нравится делать: глагол + -ing', 'what you like or dislike doing: verb + -ing'), re: LIKE_SELF },
    { label: bi('предложение или план с to (would like to, want to, decide to)', 'a suggestion or a plan with to (would like to, want to, decide to)'), re: PLAN_SELF },
  ],
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

export const WRITE_LIKES: WriteTask = {
  id: 'en-b1.write.likes',
  cefr: 'B1',
  title: bi('О себе: что нравится и что вы планируете', 'About me: likes and plans'),
  brief: bi(
    'Выберите одну из двух ситуаций и напишите по-английски текст от 70 до 130\u00a0слов. Первая ситуация рабочая: в вашей компании появилась страница «Знакомьтесь, наша команда», и каждый пишет о себе несколько строк. Расскажите, чем вам нравится заниматься на работе и вне её, чего вы стараетесь избегать и чем хотели бы заняться в следующем году. Вторая ситуация домашняя: в январе вы впервые встретитесь с партнёром по языковому обмену, и он попросил вас заранее рассказать о себе. Расскажите, что вы любите делать в свободное время, чем интересуетесь и что хотели бы делать вместе на встречах. В обеих ситуациях в тексте должно быть хотя бы одно предложение о том, что вам нравится или не нравится делать (I enjoy cooking), одно о планах с to (I’d like to learn) и одно с предлогом и формой на -ing (I’m interested in learning, I’m looking forward to meeting you).',
    'Choose one of two situations and write a text in English, 70 to 130 words. Situation one is at work: your company has a new “Meet the team” page, and everyone writes a few lines about themselves. Say what you enjoy doing at work and outside it, what you try to avoid, and what you would like to do next year. Situation two is at home: in January you will meet your language exchange partner for the first time, and they have asked you to tell them about yourself first. Say what you like doing in your free time, what you are interested in and what you would like to do together when you meet. In both, include at least one sentence about what you like or dislike doing (I enjoy cooking), one about plans with to (I’d like to learn), and one with a preposition and -ing (I’m interested in learning, I’m looking forward to meeting you).',
  ),
  what: 'a short text by a B1 learner of English about their likes, dislikes and plans, with verb + -ing, verb + to and preposition + -ing',
  minWords: 70,
  maxWords: 130,
  words: [...WORDS_M8, ...PHRASAL_WORDS_M8].map((w) => w.word),
  watch: 'pattern',
  needs: [
    u('что нравится или не нравится делать: enjoy, love, like, don’t mind, can’t stand, avoid + -ing', 'what you like or dislike doing: enjoy, love, like, don’t mind, can’t stand, avoid + -ing', [LIKE_ING, new RegExp(String.raw`\b(avoid|avoids|avoided)\s+${ING}`)]),
    u('план с to: want, would like, hope, plan, decide + to', 'a plan with to: want, would like, hope, plan, decide + to', [TO_PLAN]),
    u('предлог и форма на -ing: interested in learning, looking forward to meeting, good at cooking', 'a preposition with -ing: interested in learning, looking forward to meeting, good at cooking', [PREP_ING]),
  ],
  rubric: {
    id: 'write-likes',
    title: bi('Рубрика письменного задания', 'Writing rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Текст рассказывает о вкусах и планах', 'The text covers likes and plans', [['Нет ни вкусов, ни планов, или текст не о ситуации задания', 'No likes or plans, or the text is not about the task'], ['Есть только вкусы или только планы', 'Only likes or only plans'], ['Есть и вкусы, и планы, но мало подробностей', 'Both likes and plans, with few details'], ['Вкусы и планы с подробностями и причинами, текст подходит для читателя', 'Likes and plans with details and reasons, right for the reader']]),
      crit('patterns', 'Глагольные конструкции', 'Verb patterns', [['Ни одной верной конструкции с двумя глаголами', 'Not one correct two-verb pattern'], ['Верен только один вид конструкций из трёх (глагол с -ing, глагол с to, предлог с -ing), в остальных ошибки (enjoy to, want going, interested in learn) или их нет', 'Only one of the three kinds (verb + -ing, verb + to, preposition + -ing) is right; the others are wrong (enjoy to, want going, interested in learn) or missing'], ['Верны два вида из трёх, или есть все три, но с одной-двумя ошибками', 'Two of the three kinds are right, or all three are there with one or two slips'], ['Все три вида есть, все конструкции верны, и среди них разные глаголы', 'All three kinds are there, every pattern is right, with a range of verbs']]),
      crit('range', 'Словарь и связность', 'Vocabulary and linking', [['Отдельные фразы без связи', 'Separate phrases, not linked'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Хотя бы две разные связки (because, so, but then…) и два слова или фразовых глагола модуля', 'At least two different linking words (because, so, but then…) and two words or phrasal verbs from the module'], ['Три и больше разных связок и три и больше слов модуля, все к месту', 'Three or more different linking words and three or more words from the module, all used correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in most sentences'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** A short free answer for the module 8 check: one thing you enjoy now, one habit to stop and one plan for next year. */
export const WRITE_CHECK_M8: WriteTask = {
  id: 'en-b1.write.check-m8',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Подруга спрашивает, чем вы сейчас любите заниматься и что хотите изменить в следующем году. Ответьте ей по-английски, от 30 до 70\u00a0слов: назовите одно дело, которое вам нравится делать сейчас, одно, которое вы хотите перестать делать, и одно, которое хотите начать или попробовать, и объясните почему.',
    'A friend asks what you enjoy doing these days and what you want to change next year. Answer in English, 30 to 70 words: name one thing you enjoy doing now, one thing you want to stop doing and one thing you want to start or try, and say why.',
  ),
  what: 'a short answer by a B1 learner about one thing they enjoy, one habit to stop and one plan for next year, with verb + -ing, stop + -ing and want/would like + to',
  minWords: 30,
  maxWords: 70,
  watch: 'pattern',
  needs: [
    u('что нравится делать: enjoy, love, like + -ing (I really enjoy cooking)', 'what you enjoy: enjoy, love, like + -ing (I really enjoy cooking)', [LIKE_ING]),
    u('что перестать делать: stop или give up + -ing (I want to stop eating sweets)', 'what to stop: stop or give up + -ing (I want to stop eating sweets)', [STOP_ING]),
    u('новый план с to: want, would like, hope, decide + to (I’d like to try climbing)', 'a new plan with to: want, would like, hope, decide + to (I’d like to try climbing)', [TO_PLAN_NEW]),
  ],
  rubric: {
    id: 'write-check-m8',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('patterns', 'Конструкции построены верно', 'The patterns are built correctly', [['Ни одной верной конструкции с двумя глаголами', 'Not one correct two-verb pattern'], ['Верна одна конструкция из трёх', 'One of the three patterns is right'], ['Верны две конструкции из трёх', 'Two of the three patterns are right'], ['Все три конструкции верны: глагол с -ing, stop с -ing и план с to', 'All three are right: a verb with -ing, stop with -ing and a plan with to']]),
      crit('task', 'Ответ на вопрос', 'The answer to the question', [['Нет ни одного из трёх пунктов', 'None of the three points'], ['Один пункт из трёх', 'One of the three points'], ['Все три пункта, но без причин', 'All three points, with no reasons'], ['Все три пункта, и у двух или трёх есть причина', 'All three points, two or three of them with a reason']]),
      WRITE_LIKES.rubric.criteria[3],
    ],
  },
};
