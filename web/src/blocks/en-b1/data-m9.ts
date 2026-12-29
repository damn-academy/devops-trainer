// Learning material of module 9 (articles in depth): words, phrasal verbs of
// correcting a text, the dialogue drill, the role-play scenarios and the
// writing tasks. The English text is the target language; it is never
// translated by the interface switch. The clips are in the same audio
// manifest as modules 1 to 8 (audio.json).
//
// The story of the module: Clare's son Leo breaks his arm in the school
// playground and spends a night in hospital; Clare goes to the hospital and
// then to the school, and her daughter Mia goes to school as usual. The
// situations are half work (a new printer, a meeting with clients, a welcome
// note for new colleagues, a first day in the office) and half everyday life
// (a dog in the park, the fridge at home, a brother in hospital).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import type { Scenario } from '../../engine/trainers/scenario';

export const WORDS_M9: LexItem[] = [
  { id: 'playground#school', word: 'playground', pos: 'noun', forms: ['playgrounds'], meaning: 'an area outside a school or in a park where children play', example: 'Leo had fallen off the climbing frame in the playground.', audio: 'word-playground', ru: 'игровая площадка, школьный двор' },
  { id: 'at-once#now', word: 'at once', pos: 'phrase', meaning: 'immediately, without waiting', example: 'I left work at once and took a taxi to the hospital.', audio: 'word-at-once', ru: 'сразу, немедленно' },
  { id: 'pale#face', word: 'pale', pos: 'adjective', forms: ['paler', 'palest'], meaning: '(about a face) with less colour than usual, because you are ill or frightened', example: 'Leo was sitting with a nurse, and he was very pale.', audio: 'word-pale', ru: 'бледный' },
  { id: 'broken#bone', word: 'broken', pos: 'adjective', meaning: '(about a bone, a machine or a thing) damaged, in pieces or not working', example: 'His arm was broken, so the doctors kept him in hospital.', audio: 'word-broken', ru: 'сломанный' },
  { id: 'nurse#hospital', word: 'nurse', pos: 'noun', forms: ['nurses'], meaning: 'a person whose job is to look after people who are ill or hurt, usually in a hospital', example: 'Nurses are always busy.', audio: 'word-nurse', ru: 'медсестра, медбрат' },
  { id: 'worried#feeling', word: 'worried', pos: 'adjective', meaning: 'unhappy because you keep thinking that something bad may happen', example: 'Mia was worried about her brother.', audio: 'word-worried', ru: 'встревоженный, взволнованный' },
  { id: 'collect#fetch', word: 'collect', pos: 'verb', forms: ['collected', 'collecting', 'collects'], meaning: 'to go to a place and take someone or something away from there', example: 'I went to the school to collect Leo’s books.', audio: 'word-collect', ru: 'забрать, зайти за' },
  { id: 'homework#school', word: 'homework', pos: 'noun, uncountable', meaning: 'work that a teacher gives a pupil to do at home', example: 'The head teacher gave me a long list of homework.', audio: 'word-homework', ru: 'домашнее задание' },
  { id: 'heal#get-better', word: 'heal', pos: 'verb', forms: ['healed', 'healing', 'heals'], meaning: '(about a wound or a bone) to become healthy again', example: 'Children heal fast.', audio: 'word-heal', ru: 'заживать' },
  { id: 'cast#arm', word: 'cast', pos: 'noun', forms: ['casts'], meaning: 'a hard cover put round a broken arm or leg to keep it still while it heals', example: 'Leo came out of hospital with a bright blue cast on his arm.', audio: 'word-cast', ru: 'гипс (на руке, ноге)' },
];

export const PARTICLES_M9: ParticleMeaning[] = [
  { id: 'over-whole', particle: 'over', meaning: 'over the whole text: every line, from top to bottom', motion: 'down' },
  { id: 'out-remove', particle: 'out', meaning: 'out of the text: it is not there any more', motion: 'empty' },
  { id: 'in-add', particle: 'in', meaning: 'into the text: it is there now', motion: 'in' },
  { id: 'out-aloud', particle: 'out', meaning: 'out loud: other people hear it', motion: 'out' },
  { id: 'out-solve', particle: 'out', meaning: 'out to the end: the problem is solved', motion: 'away' },
  { id: 'up-muddle', particle: 'up', meaning: 'up into a muddle: two things get confused', motion: 'up' },
];

export const PHRASAL_M9: PhrasalVerb[] = [
  { verb: 'go over', meaning: 'over-whole', gloss: 'to check something carefully from beginning to end', example: 'Could you go over my email before I send it?' },
  { verb: 'cross out', meaning: 'out-remove', gloss: 'to draw a line through a word because it is wrong', example: 'If a word is wrong, cross it out and write the right one above it.' },
  { verb: 'leave out', meaning: 'out-remove', gloss: 'not to include something, often by mistake', example: 'You left out “the” before “station”.' },
  { verb: 'cut out', meaning: 'out-remove', gloss: 'to remove part of a text to make it shorter or better', example: 'The note is too long, so let’s cut out the last paragraph.' },
  { verb: 'put in', meaning: 'in-add', gloss: 'to add a word or a thing where it is needed', example: 'Put in “a” before “question”.' },
  { verb: 'read out', meaning: 'out-aloud', gloss: 'to say the words of a text so that other people can hear them', example: 'Can you read out your answer, please?' },
  { verb: 'sort out', meaning: 'out-solve', gloss: 'to deal with a problem and make things right', example: 'We can sort out the problem with the booking before lunch.' },
  { verb: 'mix up', meaning: 'up-muddle', gloss: 'to think that one thing is another, or to confuse two things', example: 'I always mix up “a” and “the” when I write fast.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M9: LexItem[] = [
  { id: 'go-over#check', word: 'go over', pos: 'phrasal verb', forms: ['went over', 'gone over', 'going over', 'goes over'], meaning: 'to check something carefully from beginning to end', example: 'Could you go over my email before I send it?', audio: 'word-go-over', ru: 'просмотреть, проверить' },
  { id: 'cross-out#line', word: 'cross out', pos: 'phrasal verb', forms: ['crossed out', 'crossing out', 'crosses out'], meaning: 'to draw a line through a word because it is wrong', example: 'If a word is wrong, cross it out and write the right one above it.', audio: 'word-cross-out', ru: 'зачеркнуть' },
  { id: 'leave-out#miss', word: 'leave out', pos: 'phrasal verb', forms: ['left out', 'leaving out', 'leaves out'], meaning: 'not to include something, often by mistake', example: 'You left out “the” before “station”.', audio: 'word-leave-out', ru: 'пропустить, не включить' },
  { id: 'cut-out#remove', word: 'cut out', pos: 'phrasal verb', forms: ['cutting out', 'cuts out'], meaning: 'to remove part of a text to make it shorter or better', example: 'The note is too long, so let’s cut out the last paragraph.', audio: 'word-cut-out', ru: 'вырезать, убрать' },
  { id: 'put-in#add', word: 'put in', pos: 'phrasal verb', forms: ['putting in', 'puts in'], meaning: 'to add a word or a thing where it is needed', example: 'Put in “a” before “question”.', audio: 'word-put-in', ru: 'вставить, добавить' },
  { id: 'read-out#aloud', word: 'read out', pos: 'phrasal verb', forms: ['reading out', 'reads out'], meaning: 'to say the words of a text so that other people can hear them', example: 'Can you read out your answer, please?', audio: 'word-read-out', ru: 'прочитать вслух' },
  { id: 'sort-out#fix', word: 'sort out', pos: 'phrasal verb', forms: ['sorted out', 'sorting out', 'sorts out'], meaning: 'to deal with a problem and make things right', example: 'We can sort out the problem with the booking before lunch.', audio: 'word-sort-out', ru: 'уладить, разобраться' },
  { id: 'mix-up#confuse', word: 'mix up', pos: 'phrasal verb', forms: ['mixed up', 'mixing up', 'mixes up'], meaning: 'to think that one thing is another, or to confuse two things', example: 'I always mix up “a” and “the” when I write fast.', audio: 'word-mix-up', ru: 'перепутать' },
];

export const PHRASAL_SENTENCES_M9: { text: string; answers: string[] }[] = [
  { text: 'Could you ___ my report before I send it to the client?', answers: ['go over'] },
  { text: 'This line is wrong. Just ___ the whole line and write it again.', answers: ['cross out'] },
  { text: 'Oh no, I ___ the most important word in the email!', answers: ['left out', 'have left out', '’ve left out', "'ve left out"] },
  { text: 'The text is too long. Let’s ___ the second paragraph.', answers: ['cut out', 'leave out'] },
  { text: 'An article is missing here: you need to ___ “the” before “station”.', answers: ['put in'] },
  { text: 'Can you ___ the new rules so that everyone can hear them?', answers: ['read out'] },
  { text: 'There’s a problem with the booking, but Sam will ___ today: he knows what to do.', answers: ['sort it out'] },
  { text: 'The twins look the same, and I always ___: I call Tom Ben.', answers: ['mix them up'] },
];

// Meaning units of the learner's replies: patterns over the reply with
// contractions written out, as grade.ts replyText makes it (lower case, no
// punctuation, "can't" as cannot, "'re" as are).
const u = (ru: string, en: string, re: RegExp[], raw: RegExp[] = []) => ({ label: { ru, en }, re, raw });

export const DIALOGUE_M9: DialogueLine[] = [
  { clip: 'dlg-m9-01', speaker: 'marta', text: 'Morning, George! Are you coming to the office today?' },
  { clip: 'dlg-m9-02', speaker: 'george', text: 'Not today, I’m afraid. My daughter is ill, so I’m working from home.', keys: ['daughter', 'ill', 'working', 'home'], units: [
    u('дом без артикля: from home или at home (I’m working from home)', 'home with no article: from home or at home (I’m working from home)', [/\b(from|at) home\b/]),
  ] },
  { clip: 'dlg-m9-03', speaker: 'marta', text: 'Oh no. Is she all right?' },
  { clip: 'dlg-m9-04', speaker: 'george', text: 'She’s in bed with a cold. She’ll be back at school on Monday.', keys: ['bed', 'cold', 'back', 'school', 'Monday'], units: [
    u('кровать без артикля, когда в ней лежат: in bed', 'bed with no article when you lie in it: in bed', [/\bin bed\b/]),
    u('школа без артикля, когда в неё ходят учиться: at school или to school', 'school with no article when you go there to learn: at school or to school', [/\b(at|to) school\b/]),
  ] },
  { clip: 'dlg-m9-05', speaker: 'marta', text: 'Good. Listen, have you seen the new client’s email?' },
  { clip: 'dlg-m9-06', speaker: 'george', text: 'Yes, I read it last night. They want a meeting next week.', keys: ['read', 'night', 'meeting', 'next week'], units: [
    u('a перед встречей, о которой Марта ещё не знает: a meeting', 'a before a meeting Marta does not know about yet: a meeting', [/\ban? (\w+ )?meeting\b/]),
    u('next week без артикля', 'next week with no article', [/(?<!\bthe )\bnext week\b/]),
  ] },
  { clip: 'dlg-m9-07', speaker: 'marta', text: 'Can you book a room for Tuesday?' },
  { clip: 'dlg-m9-08', speaker: 'george', text: 'Sure. I’ll book the big room on the second floor. It has a projector.', keys: ['book', 'big room', 'second floor', 'projector'], units: [
    u('the перед комнатой, которую вы оба знаете: the big room', 'the before a room you both know: the big room', [/\bthe (\w+ )?room\b/]),
    u('the перед этажом: on the second floor', 'the with floors: on the second floor', [/\bon the (first|second|third|fourth|fifth|top|ground) floor\b/]),
  ] },
  { clip: 'dlg-m9-09', speaker: 'marta', text: 'Great. Should we order lunch for them?' },
  { clip: 'dlg-m9-10', speaker: 'george', text: 'Yes, let’s. Clients always like sandwiches, and there’s a good café near the station.', keys: ['clients', 'sandwiches', 'good café', 'station'], units: [
    u('о клиентах вообще: множественное число без the (clients like sandwiches)', 'about clients in general: a plural with no the (clients like sandwiches)', [/(?<!\bthe )\b(clients|people|customers|everyone|everybody) (always |usually |often |really )?(like|love|likes|loves|enjoy|enjoys|want|wants|prefer|prefers)\b/]),
    u('a перед кафе, о котором Марта ещё не слышала: a good café', 'a before a café Marta has not heard of: a good café', [/\ba (\w+ )?(café|cafe|place|bakery|restaurant|shop|deli)(?![a-z])/]),
  ] },
  { clip: 'dlg-m9-11', speaker: 'marta', text: 'Lovely. By the way, how’s your dad? Is he still in hospital?' },
  { clip: 'dlg-m9-12', speaker: 'george', text: 'No, he came out of hospital on Friday. He’s at home now, and he’s going back to work next week.', keys: ['came out', 'hospital', 'Friday', 'at home'], units: [
    u('больница без артикля для пациента: out of hospital или home from hospital (в американском английском out of the hospital)', 'hospital with no article for a patient: out of hospital or home from hospital (American English: out of the hospital)', [/\b(out of|home from|left|leave) (the )?hospital\b/]),
    u('дом без артикля: at home', 'home with no article: at home', [/\bat home\b|\bhome now\b|\bis home\b|\bback home\b/]),
  ] },
];

export const SPEAKERS_M9 = { marta: 'Marta', george: bi('Вы', 'You') };

/** Patterns for the replies a learner pastes without an AI: lower case, straight apostrophes. */
const THE_SELF = /\bthe [a-z]+/;
const A_SELF = /\b(a|an) [a-z]+/;
const ZERO_SELF = /\b(by (train|bike|bus|car|tram|underground)|at work|to work|at home|go(es)? home|have lunch|lunch is|for lunch|in hospital|out of hospital|from hospital|in bed|to bed|from home|at school|to school|next week|last week)\b/;

export const OFFICE_SCENARIO: Scenario = {
  id: 'en-b1.first-day',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Kai', 'kitchen', 'printer', 'lift', 'window', 'meeting room', 'lunch', 'park', 'train', 'bike', 'bus', 'building', 'office', 'floor', 'coffee', 'desk', 'seven', 'Friday'],
  title: bi('Первый день Кая', 'Kai’s first day'),
  task: bi('Сегодня в вашу команду пришёл новый коллега Кай, и вы показываете ему офис. Вот что вы знаете: кухня на втором этаже (по-английски second floor), рядом с лифтом; у окна стоит принтер, но он часто зажёвывает бумагу, поэтому все пользуются принтером в переговорной; обед в час, а по пятницам вся команда обедает вместе в парке через дорогу; большинство сотрудников приезжает на работу на поезде или на велосипеде, а за зданием есть стойка для велосипедов; офис закрывается в семь. Кай задаёт вопросы. Отвечайте полными предложениями и следите за артиклями: a или an для того, о чём Кай ещё не знает, the для того, что вы оба знаете или что здесь одно, и без артикля, когда говорите вообще (Most people come by train) или о привычных местах и делах (at work, have lunch, by bike).', 'Today a new colleague, Kai, has joined your team, and you are showing him the office. This is what you know: the kitchen is on the second floor, next to the lift; there is a printer by the window, but it often jams, so everyone uses the printer in the meeting room; lunch is at one, and on Fridays the whole team has lunch together in the park across the road; most people come to work by train or by bike, and there is a bike rack behind the building; the office closes at seven. Kai asks questions. Answer in full sentences and watch your articles: a or an for something Kai does not know yet, the for what you both know or what there is only one of, and no article when you talk in general (Most people come by train) or about everyday places and routines (at work, have lunch, by bike).'),
  character: 'Kai, a new colleague in his twenties on his first day, friendly and curious. He asks short practical questions about the office and how things work.',
  goal: 'Ask the learner where things are and how things work in the office, so the learner uses a/an for new things, the for known or unique things, and no article for general statements and set phrases. The facts the learner knows: the kitchen is on the second floor, next to the lift; there is a printer by the window, but it often jams, so people use the one in the meeting room; lunch is at one, and on Fridays the team has lunch together in the park across the road; most people come to work by train or by bike, and there is a bike rack behind the building; the office closes at seven. Ask where you can make a coffee, where you can print something, when people have lunch, and how people get to work. Once, ask about something new so the learner has to introduce it with a or an (Is there anywhere to leave my bike?). At the end, ask what time you can go home.',
  limits: 'Level B1: everyday office vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use articles naturally and correctly in your own turns.',
  opening: 'Hi! I’m Kai, it’s my first day. Where can I get a coffee around here?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Thanks! And where can I print something?',
    'When do people have lunch here?',
    'How do most people get to work?',
    'Is there anywhere to leave my bike?',
    'And what time can I go home?',
    'Great, thanks for the tour! See you at lunch.',
  ],
  watch: 'articles',
  variations: [
    'Start by asking where the toilets are, then ask about coffee.',
    'Say that you came by car today and ask where people park.',
    'Ask the learner to recommend a good place for lunch nearby.',
  ],
  criteria: [
    { id: 'known', title: bi('The для того, что вы оба знаете', 'The for what you both know'), rubric: '0: the is missing before known or unique things (kitchen is on the second floor, near station); 3: the before things in the office that both know or that are the only one (the kitchen, the printer in the meeting room, the park across the road).' },
    { id: 'new', title: bi('A или an для нового', 'A or an for something new'), rubric: '0: a missing before something new (there is bike rack) or the for it; 3: a or an when something is mentioned for the first time (there’s a bike rack behind the building, a good café).' },
    { id: 'zero', title: bi('Без артикля: вообще и в привычных сочетаниях', 'No article: in general and in set phrases'), rubric: '0: the in general statements or set phrases (by the bike, the lunch is at one); 3: no article where it is right (most people come by train, lunch is at one, at work, go home).' },
    { id: 'interaction', title: bi('Вы отвечаете на вопросы Кая полно и понятно', 'You answer Kai’s questions fully and clearly'), rubric: '0: one-word answers; 3: each answer is a full sentence that gives Kai what he needs, with a short extra detail.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('the перед тем, что вы оба знаете (the kitchen)', 'the before something you both know (the kitchen)'), re: THE_SELF },
    { label: bi('a или an перед новым (a bike rack)', 'a or an before something new (a bike rack)'), re: A_SELF },
    { label: bi('сочетание без артикля (by train, at work, have lunch)', 'a phrase with no article (by train, at work, have lunch)'), re: ZERO_SELF },
  ],
};

/** The same skill at home: a friend phones and asks about your brother, who has been in hospital. */
export const BROTHER_SCENARIO: Scenario = {
  id: 'en-b1.brother-hospital',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Ana', 'Max', 'knee', 'football', 'hospital', 'doctor', 'bed', 'home', 'work', 'evening', 'week', 'month', 'Saturday', 'nurse', 'crutches', 'leg'],
  title: bi('Как там Макс?', 'How’s Max?'),
  task: bi('Вечером вам звонит подруга Ана: она слышала, что ваш брат Макс попал в больницу. Вот что вы знаете: в субботу Макс повредил колено, когда играл в футбол; две ночи он провёл в больнице, а вчера вернулся домой; вы каждый вечер после работы ездили к нему в больницу; на этой неделе вы работаете из дома, чтобы ему помогать; врач сказал, что ему неделю нужно лежать в постели, а на работу он сможет выйти только в следующем месяце. Ана задаёт вопросы. Отвечайте и следите за артиклями: in hospital, in bed, at home и to work без артикля, когда человек там ради того, для чего это место существует, the hospital, когда речь о самом здании, a — для того, что упоминаете впервые, и the — для того, что упоминаете снова.', 'In the evening your friend Ana phones: she has heard that your brother Max was taken to hospital. This is what you know: on Saturday Max hurt his knee playing football; he spent two nights in hospital and came home yesterday; you went to the hospital every evening after work to see him; this week you are working from home to help him; the doctor said he must stay in bed for a week, and he can’t go back to work until next month. Ana asks questions. Answer and watch your articles: in hospital, in bed, at home and to work with no article when you mean what the place is for, the hospital when you mean the building, a for what you mention the first time, and the for what you mention again.'),
  character: 'Ana, the learner’s old friend in her thirties, warm and a little worried. She asks about Max, the hospital and how the learner is coping.',
  goal: 'Ask about Max so the learner uses articles with places and set phrases. The facts the learner knows: on Saturday Max hurt his knee playing football; he spent two nights in hospital and came home yesterday; the learner went to the hospital every evening after work; this week the learner is working from home to help him; the doctor said he must stay in bed for a week, and he can’t go back to work until next month. Ask what happened, whether he is still in hospital, how often the learner visited him, and when he can go back to work. Once, ask about the hospital as a building (Was the hospital nice? Was it far?), so the learner says the hospital. At the end, offer to bring something round, and see whether the learner answers with a or an for something new (a cake, a book).',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use articles naturally and correctly in your own turns.',
  opening: 'Hi! I’ve just heard about Max. What happened? Is he all right?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Oh no! Is he still in hospital?',
    'How often did you go and see him?',
    'Was the hospital nice? Was it far?',
    'When can he go back to work?',
    'Poor Max. Can I bring something round for him?',
    'Then I’ll come on Saturday. Give him a hug from me!',
  ],
  watch: 'articles',
  variations: [
    'Say that your own sister was in hospital last year and ask if the nurses were kind.',
    'Ask whether the learner can still go to work this week.',
  ],
  criteria: [
    { id: 'place', title: bi('Без артикля, когда место служит своему назначению', 'Places used for what they are for, with no article'), rubric: '0: the before places used for what they are for (in the hospital as a British patient, to the bed, from the home); 3: in hospital, in bed, at home, back to work, out of hospital.' },
    { id: 'building', title: bi('The для самого здания', 'The for the building itself'), rubric: '0: no article for the hospital as a building (I went to hospital every evening to visit); 3: I went to the hospital every evening; the hospital was near my office.' },
    { id: 'mention', title: bi('A в первый раз, the потом', 'A the first time, the after that'), rubric: '0: no articles before singular nouns (he hurt knee, doctor said); 3: a or his for the first mention, the for what Ana already knows (the doctor said, the nurses were kind).' },
    { id: 'interaction', title: bi('Вы отвечаете на вопросы Аны', 'You answer Ana’s questions'), rubric: '0: one-word answers; 3: full answers with a detail, and a reply to Ana’s offer at the end.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('место, куда ходят по назначению, без артикля (in hospital, in bed, at home)', 'a place used for what it is for, with no article (in hospital, in bed, at home)'), re: /\b(in|to|out of|from) hospital\b|\b(in|to) bed\b|\b(at|from) home\b|\b(to|at|back to) work\b/ },
    { label: bi('the перед тем, что Ана уже знает (the hospital, the doctor)', 'the before something Ana already knows (the hospital, the doctor)'), re: THE_SELF },
  ],
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

/** The note with nine article mistakes the learner corrects in the writing lesson. */
export const NOTE_WITH_MISTAKES = 'Welcome to Brightside! Our office is on the third floor of an old building near station. Most of us come to work by the bike, and there is bike rack behind building. Kitchen is next to the meeting room. The coffee there is free, but please wash your cup. The lunch is at one, and on Fridays we eat together in park across the road. If you have question, ask Sam at reception. He is very friendly person and he knows everything.';

/** The nine corrections, as the units the corrected note must have. Each label says where the mistake is and why, without the right form. */
export const FIXES = [
  u('второе предложение', 'the second sentence', [/^(?!.*\bnear station\b)(?=.*\bnear the station\b)/]),
  u('третье предложение, первая ошибка', 'the third sentence, first mistake', [/^(?!.*\bby the bike\b)(?=.*\bby bike\b)/]),
  u('третье предложение, вторая ошибка', 'the third sentence, second mistake', [/^(?!.*\bis bike rack\b)(?=.*\ba (\w+ )?(bike|cycle) (rack|shed)\b)/]),
  u('третье предложение, третья ошибка', 'the third sentence, third mistake', [/^(?!.*\bbehind building\b)(?=.*\bbehind (the|our|this|that) (\w+ )?building\b|.*\bbehind it\b)/]),
  u('четвёртое предложение', 'the fourth sentence', [/^(?!.*(?<!\bthe |\bour )\bkitchen is\b)(?=.*\b(the|our) kitchen\b)/]),
  u('шестое предложение, первая ошибка', 'the sixth sentence, first mistake', [/^(?!.*\bthe lunch is at\b)(?=.*(?<!\bthe )(?<!\bour )\blunch is at\b|.*\b(the|our) lunch break is at\b|.*\bwe have lunch at\b|.*\blunch starts at\b)/]),
  u('шестое предложение, вторая ошибка', 'the sixth sentence, second mistake', [/^(?!.*\bin park\b)(?=.*\bin the park\b)/]),
  u('седьмое предложение', 'the seventh sentence', [/^(?!.*\bhave question\b)(?=.*\b(have|got) (a question|any questions?|questions)\b)/]),
  u('последнее предложение записки Йонаса', 'the last sentence of Jonas’s note', [/^(?!.*\bis very friendly person\b)(?=.*\b(is|he is) a (very |really )?friendly (person|man|guy)\b|.*\b(is|he is) very friendly\b)/]),
];

export const WRITE_FIX: WriteTask = {
  id: 'en-b1.write.fix-note',
  cefr: 'B1',
  title: bi('Исправьте записку коллеги', 'Correct a colleague’s note'),
  brief: bi(
    'Ваш новый коллега Йонас приехал из другой страны и ещё путается в артиклях. Он написал записку для стажёров, которые придут в компанию Brightside в понедельник, и попросил вас исправить артикли, прежде чем он её разошлёт. Записка уже стоит в поле ниже. В ней девять ошибок в артиклях: где-то артикль пропущен, где-то лишний. Исправьте их прямо в поле и больше ничего в записке не меняйте. Задание засчитывается, когда исправлены все девять ошибок: после проверки платформа покажет, какие предложения записки ещё ждут правки. Потом допишите от себя два-три предложения о том, где рядом с офисом можно пообедать или как удобнее добраться до работы. Всего должно получиться от 95 до 160\u00a0слов.',
    'Your new colleague Jonas has come from another country and still mixes up his articles. He has written a note for the interns who start at Brightside on Monday and has asked you to correct the articles before he sends it. The note is already in the box below. It has nine article mistakes: in some places an article is missing, in others there is one too many. Correct them in the box and change nothing else in the note. The task counts once all nine are corrected: after a check the platform shows which sentences of the note still need a correction. Then add two or three sentences of your own about where to have lunch near the office or the best way to get to work. The whole text should be 95 to 160 words.',
  ),
  what: `a B1 learner's corrected version of a short welcome note with nine article mistakes, followed by two or three sentences of the learner's own about lunch near the office or getting to work. The original note: "${NOTE_WITH_MISTAKES}" The nine mistakes: near station (the station), by the bike (by bike), there is bike rack (a bike rack), behind building (the building), Kitchen is (The kitchen is), The lunch is at one (Lunch is at one), in park (in the park), have question (a question), very friendly person (a very friendly person). "An old building", "the meeting room", "The coffee there", "the road" and "at reception" were already correct and should stay; "at the reception" is also acceptable`,
  minWords: 95,
  maxWords: 160,
  start: NOTE_WITH_MISTAKES,
  watch: 'articles',
  needs: FIXES,
  rubric: {
    id: 'write-fix',
    title: bi('Рубрика исправленной записки', 'Rubric for the corrected note'),
    pass: 2,
    criteria: [
      crit('fixes', 'Ошибки в артиклях найдены и исправлены', 'The article mistakes are found and corrected', [['Исправлено меньше трёх ошибок', 'Fewer than three mistakes corrected'], ['Исправлено от трёх до пяти ошибок', 'Three to five mistakes corrected'], ['Исправлено от шести до восьми ошибок', 'Six to eight mistakes corrected'], ['Исправлены все девять ошибок', 'All nine mistakes corrected']]),
      crit('kept', 'Верные места не испорчены', 'What was right stays right', [['Испорчены три верных места или больше', 'Three or more correct places made wrong'], ['Испорчено два верных места', 'Two correct places made wrong'], ['Испорчено одно верное место', 'One correct place made wrong'], ['Все верные места остались верными; замена одного верного варианта другим, например at reception на at the reception, ошибкой не считается', 'Every correct place stays correct; replacing one correct form with another, such as at reception with at the reception, is not a mistake']]),
      crit('own', 'Свои предложения', 'Your own sentences', [['Своих предложений нет', 'No sentences of your own'], ['Одно своё предложение с ошибкой в артикле', 'One sentence of your own, with an article mistake'], ['Два-три своих предложения, одна ошибка в артикле', 'Two or three sentences of your own, with one article mistake'], ['Два-три своих предложения, артикли a, the и их отсутствие выбраны верно', 'Two or three sentences of your own, with a, the and no article all chosen correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибки в большинстве предложений', 'Mistakes in most sentences'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** Lina's message with five article mistakes, which the learner corrects in the module 9 check. */
export const LINA_MESSAGE = 'Hi! I start on Monday. I will come by the train, and I have question: is there canteen in building? I am vegetarian, so I do not eat the meat. See you soon, Lina';

/** The free answer of the module 9 check: correct a new colleague's message and answer her question. */
export const WRITE_CHECK_M9: WriteTask = {
  id: 'en-b1.write.check-m9',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Новая коллега Лина придёт в вашу команду в понедельник и прислала вам сообщение. Оно уже стоит в поле для ответа. В нём пять ошибок в артиклях. Исправьте их прямо в поле, больше ничего в сообщении не меняя, а потом допишите от себя одно-два предложения: ответьте Лине, где в офисе или рядом можно пообедать. Всего должно получиться от 45 до 90\u00a0слов.',
    'Lina, a new colleague, joins your team on Monday and has sent you a message. It is already in the answer box. It has five article mistakes. Correct them in the box and change nothing else in the message, then add one or two sentences of your own: tell Lina where she can have lunch in the office or nearby. The whole text should be 45 to 90 words.',
  ),
  what: `a B1 learner's corrected version of a short message with five article mistakes, followed by one or two sentences of the learner's own telling the writer where to have lunch. The original message: "${LINA_MESSAGE}" The five mistakes: by the train (by train), have question (a question), is there canteen (a canteen), in building (in the building), eat the meat (eat meat)`,
  minWords: 45,
  maxWords: 90,
  start: LINA_MESSAGE,
  watch: 'articles',
  needs: [
    u('второе предложение, первая ошибка', 'the second sentence, first mistake', [/^(?!.*\bby the train\b)(?=.*\bby train\b)/]),
    u('второе предложение, вторая ошибка', 'the second sentence, second mistake', [/^(?!.*\bhave question\b)(?=.*\b(have|got) (a question|questions|a few questions)\b)/]),
    u('вопрос Лины, первая ошибка', 'Lina’s question, first mistake', [/^(?!.*\bis there canteen\b)(?=.*\bis there a (\w+ )?canteen\b)/]),
    u('вопрос Лины, вторая ошибка', 'Lina’s question, second mistake', [/^(?!.*\bin building\b)(?=.*\bin (the|this|your|our) building\b)/]),
    u('последнее предложение Лины', 'Lina’s last sentence', [/^(?!.*\beat the meat\b)(?=.*\beat meat\b)/]),
  ],
  rubric: {
    id: 'write-check-m9',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('articles', 'Артикли выбраны верно', 'The articles are chosen correctly', [['Артиклей почти нет или почти все неверны', 'Hardly any articles, or almost all wrong'], ['Три и больше ошибок в артиклях', 'Three or more article mistakes'], ['Одна-две ошибки в артиклях', 'One or two article mistakes'], ['A, the и отсутствие артикля выбраны верно везде', 'A, the and no article are right everywhere']]),
      crit('task', 'Ошибки исправлены, и Лина получила ответ', 'The mistakes are corrected and Lina gets an answer', [['Исправлено меньше двух ошибок, ответа нет', 'Fewer than two mistakes corrected and no answer'], ['Исправлены две-три ошибки или нет ответа', 'Two or three mistakes corrected, or no answer'], ['Исправлены четыре ошибки, ответ есть', 'Four mistakes corrected, and there is an answer'], ['Исправлены все пять ошибок, а из ответа понятно, где пообедать', 'All five mistakes corrected, and the answer makes clear where to have lunch']]),
      WRITE_FIX.rubric.criteria[3],
    ],
  },
};
