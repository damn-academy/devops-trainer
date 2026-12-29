// Learning material of module 1 (life so far): words, phrasal verbs of a new
// start, the dialogue drill and the role-play scenario. The English text is
// the target language; it is never translated by the interface switch. The
// clips are in the same audio manifest as module 2 (audio.json).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { Scenario } from '../../engine/trainers/scenario';
import type { WriteTask } from '../../engine/lang/write';

export const WORDS_M1: LexItem[] = [
  { id: 'abroad#other-country', word: 'abroad', pos: 'adverb', meaning: 'in or to a country that is not your own', example: 'It’s the first time I’ve lived abroad.', audio: 'word-abroad', ru: 'за границей, за границу' },
  { id: 'nervous#worried', word: 'nervous', pos: 'adjective', meaning: 'a little worried or afraid about something that is going to happen', example: 'At the beginning I was really nervous.', audio: 'word-nervous', ru: 'взволнованный, нервничающий' },
  { id: 'get-lost#way', word: 'get lost', pos: 'phrase', forms: ['got lost', 'getting lost', 'gets lost'], meaning: 'to not know where you are or how to find your way', example: 'I got lost every time I left the flat.', audio: 'word-get-lost', ru: 'заблудиться' },
  { id: 'neighbourhood#area', word: 'neighbourhood', pos: 'noun', forms: ['neighbourhoods', 'neighborhood'], meaning: 'the area of a town around the place where you live', example: 'I’ve found a flat in a quiet neighbourhood near the river.', audio: 'word-neighbourhood', ru: 'район' },
  { id: 'colleague#work', word: 'colleague', pos: 'noun', forms: ['colleagues'], meaning: 'a person you work with', example: 'I’ve made friends with two of my colleagues.', audio: 'word-colleague', ru: 'коллега' },
  { id: 'improve#better', word: 'improve', pos: 'verb', forms: ['improved', 'improving', 'improves'], meaning: 'to get better, or to make something better', example: 'My Portuguese has improved a lot recently.', audio: 'word-improve', ru: 'улучшаться, улучшать' },
  { id: 'recently#not-long-ago', word: 'recently', pos: 'adverb', meaning: 'not long ago; in the last few days or weeks', example: 'My Portuguese has improved a lot recently.', audio: 'word-recently', ru: 'недавно' },
  { id: 'so-far#until-now', word: 'so far', pos: 'phrase', meaning: 'until now', example: 'My mum has visited me twice so far.', audio: 'word-so-far', ru: 'пока что, до сих пор' },
  { id: 'decide#choose', word: 'decide', pos: 'verb', forms: ['decided', 'deciding', 'decides'], meaning: 'to choose what you are going to do after thinking about it', example: 'I haven’t decided yet.', audio: 'word-decide', ru: 'решать, решить' },
  { id: 'experience#event', word: 'experience', pos: 'noun', forms: ['experiences'], meaning: 'something that happens to you and affects how you feel', example: 'All in all, it’s been an amazing experience.', audio: 'word-experience', ru: 'впечатление, случай из жизни; опыт' },
];

export const PARTICLES_M1: ParticleMeaning[] = [
  { id: 'in-belong', particle: 'in', meaning: 'into a place: you start living or belonging there', motion: 'in' },
  { id: 'away-leave', particle: 'away', meaning: 'away from a place: you leave it behind', motion: 'away' },
  { id: 'out-known', particle: 'out', meaning: 'out into the open: something hidden becomes known', motion: 'out' },
  { id: 'up-start', particle: 'up', meaning: 'up into your hands: you start something new', motion: 'up' },
  { id: 'down-stay', particle: 'down', meaning: 'down and still: you stop moving and stay', motion: 'down' },
  { id: 'back-remember', particle: 'back', meaning: 'back in time: you remember', motion: 'back' },
];

export const PHRASAL_M1: PhrasalVerb[] = [
  { verb: 'move in', meaning: 'in-belong', gloss: 'to start living in a new home', example: 'We moved in on a rainy Saturday.' },
  { verb: 'settle in', meaning: 'in-belong', gloss: 'to start to feel comfortable in a new place or job', example: 'It took me a few weeks to settle in.' },
  { verb: 'move away', meaning: 'away-leave', gloss: 'to leave your town and go to live somewhere else', example: 'Most of my school friends have moved away.' },
  { verb: 'find out', meaning: 'out-known', gloss: 'to learn a fact that you did not know', example: 'Did you find out who lives upstairs?' },
  { verb: 'take up', meaning: 'up-start', gloss: 'to start a new hobby or activity', example: 'I’ve taken up running since I moved here.' },
  { verb: 'pick up', meaning: 'up-start', gloss: 'to start to know a language or a skill by hearing or doing it, without studying', example: 'She’s picked up a lot of Portuguese at work.' },
  { verb: 'settle down', meaning: 'down-stay', gloss: 'to start living a calm life in one place', example: 'He travelled for years, but now he’s settled down.' },
  { verb: 'look back on', meaning: 'back-remember', gloss: 'to think about something in your past', example: 'I look back on my first week here and laugh.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M1: LexItem[] = [
  { id: 'move-in#phrasal', word: 'move in', pos: 'phrasal verb', forms: ['moved in', 'moving in', 'moves in'], meaning: 'to start living in a new home', example: 'We moved in on a rainy Saturday.', audio: 'word-move-in', ru: 'въехать, заселиться' },
  { id: 'settle-in#phrasal', word: 'settle in', pos: 'phrasal verb', forms: ['settled in', 'settling in', 'settles in'], meaning: 'to start to feel comfortable in a new place or job', example: 'It took me a few weeks to settle in.', audio: 'word-settle-in', ru: 'освоиться, обжиться' },
  { id: 'move-away#phrasal', word: 'move away', pos: 'phrasal verb', forms: ['moved away', 'moving away', 'moves away'], meaning: 'to leave your town and go to live somewhere else', example: 'Most of my school friends have moved away.', audio: 'word-move-away', ru: 'уехать, переехать в другое место' },
  { id: 'find-out#phrasal', word: 'find out', pos: 'phrasal verb', forms: ['found out', 'finding out', 'finds out'], meaning: 'to learn a fact that you did not know', example: 'Did you find out who lives upstairs?', audio: 'word-find-out', ru: 'узнать, выяснить' },
  { id: 'take-up#phrasal', word: 'take up', pos: 'phrasal verb', forms: ['took up', 'taken up', 'taking up', 'takes up'], meaning: 'to start a new hobby or activity', example: 'I’ve taken up running since I moved here.', audio: 'word-take-up', ru: 'заняться, начать (хобби)' },
  { id: 'pick-up#phrasal', word: 'pick up', pos: 'phrasal verb', forms: ['picked up', 'picking up', 'picks up'], meaning: 'to learn something by hearing or doing it, without studying', example: 'She’s picked up a lot of Portuguese at work.', audio: 'word-pick-up', ru: 'нахвататься, выучить без занятий' },
  { id: 'settle-down#phrasal', word: 'settle down', pos: 'phrasal verb', forms: ['settled down', 'settling down', 'settles down'], meaning: 'to start living a calm life in one place', example: 'He travelled for years, but now he’s settled down.', audio: 'word-settle-down', ru: 'осесть, остепениться' },
  { id: 'look-back-on#phrasal', word: 'look back on', pos: 'phrasal verb', forms: ['looked back on', 'looking back on', 'looks back on'], meaning: 'to think about something in your past', example: 'I look back on my first week here and laugh.', audio: 'word-look-back-on', ru: 'вспоминать, оглядываться на' },
];

export const PHRASAL_SENTENCES_M1: { text: string; answers: string[] }[] = [
  { text: 'We ___ last weekend, and there are still boxes everywhere.', answers: ['moved in'] },
  { text: 'How’s the new job? Have you ___ yet?', answers: ['settled in'] },
  { text: 'All my friends from university have ___, so I hardly see them now.', answers: ['moved away'] },
  { text: 'I’ve just ___ that the shop downstairs closes at six.', answers: ['found out'] },
  { text: 'Since he retired, he has ___ painting.', answers: ['taken up'] },
  { text: 'I never studied Spanish; I just ___ a few words on holiday.', answers: ['picked up'] },
  { text: 'After ten years of travelling, she has ___ in a small town by the sea.', answers: ['settled down'] },
  { text: 'When I ___ my first year here, I remember how nervous I was.', answers: ['look back on'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (I've → I have; 's stays as it is, because it
// can be is or has), so a natural answer in other words passes and a reply
// without the structure does not.
const u = (ru: string, en: string, ...re: RegExp[]) => ({ label: { ru, en }, re });
/** have/has, including the contracted 's of he's, she's, it's. */
const HAVE = String.raw`(have|has|(he|she|it|that|there)'s)`;
const PP = String.raw`(been|known|lived|worked|had|found|made|met|got|started|learnt|learned|joined|taken|seen|done|rented|bought|moved|visited|travelled|traveled|stayed|studied|picked up|settled in|settled|improved|\w+ed)`;
const FOR_SINCE = String.raw`\b(for|since)\b`;

export const DIALOGUE_M1: DialogueLine[] = [
  { clip: 'dlg-m1-01', speaker: 'emma', text: 'Hi, I don’t think we’ve met. I’m Emma.' },
  { clip: 'dlg-m1-02', speaker: 'george', text: 'Nice to meet you. I’m new here. I moved to Lisbon in September.', keys: ['nice to meet you', 'new', 'moved', 'September'], units: [
    u('приветствие: nice to meet you', 'a greeting: nice to meet you', /\b(nice|pleased|good|great|lovely)\s+to\s+meet\s+you\b/, /\b(hi|hello|hey)\b/),
    u('когда вы приехали, в past simple: I moved here in September', 'when you arrived, in the past simple: I moved here in September',
      /\b(moved|came|arrived|got here|got to)\b/, new RegExp(String.raw`\b(i|we)\s+${HAVE}\s+(been|lived)\s+(\w+\s+){0,3}(for|since)\b`)),
  ] },
  { clip: 'dlg-m1-03', speaker: 'emma', text: 'Oh, welcome! How long have you been working with Sofia?' },
  { clip: 'dlg-m1-04', speaker: 'george', text: 'I’ve been working with her for about two months. Before that, I worked in a bank in Manchester.', keys: ['been working', 'for', 'two months', 'before that', 'worked'], units: [
    u('как долго, в present perfect с for или since: I’ve been working with her for two months', 'how long, in the present perfect with for or since: I’ve been working with her for two months',
      new RegExp(String.raw`\b(have|has)\s+(been\s+\w+ing|${PP})\b.*${FOR_SINCE}`), new RegExp(String.raw`^\s*(for|since)\s+\w+`)),
    u('что было раньше, в past simple: before that, I worked in a bank', 'what you did before, in the past simple: before that, I worked in a bank',
      /(?<!\b(have|has)\s+(\w+\s+)?)\b(worked|was|were|lived|studied|had|did|taught|ran)\b/),
  ] },
  { clip: 'dlg-m1-05', speaker: 'emma', text: 'And have you settled in?' },
  { clip: 'dlg-m1-06', speaker: 'george', text: 'Slowly. I’ve found a flat, but I haven’t made many friends yet.', keys: ['found', 'flat', 'but', 'haven’t made', 'friends', 'yet'], units: [
    u('что уже сделано, в present perfect: I’ve found a flat', 'something done, in the present perfect: I’ve found a flat',
      new RegExp(String.raw`\b${HAVE}\s+(already\s+|just\s+)?${PP}\b`), /\b(yes|yeah|i think so|mostly|more or less)\b/),
    u('чего ещё нет, в present perfect с not: I haven’t made many friends yet', 'something not done yet, in the present perfect: I haven’t made many friends yet',
      /\b(have|has)\s+not\s+(\w+\s+){0,2}\w+/, /\bnot\s+yet\b/, /\bstill\s+(have|has)\s+not\b/),
  ] },
  { clip: 'dlg-m1-07', speaker: 'emma', text: 'Have you ever lived abroad before?' },
  { clip: 'dlg-m1-08', speaker: 'george', text: 'No, never. It’s the first time I’ve lived outside the UK.', keys: ['no', 'never', 'first time', 'lived'], units: [
    u('опыт в present perfect (I’ve never lived abroad) или законченный период в past simple (I lived in Spain for a year)', 'your experience in the present perfect (I’ve never lived abroad) or a finished period in the past simple (I lived in Spain for a year)',
      /\b(have|has)\s+(never\s+|not\s+|ever\s+|always\s+)?(lived|been|worked|stayed|travelled|traveled|studied)\b/, /\b(lived|worked|stayed|studied|spent|was|were)\b(\s+\w+){0,4}\s+(for|in|when)\b/, /\bfirst time\b/),
  ] },
  { clip: 'dlg-m1-09', speaker: 'emma', text: 'And how’s your Portuguese?' },
  { clip: 'dlg-m1-10', speaker: 'george', text: 'It’s getting better. I’ve been taking lessons since October, and I’ve picked up quite a lot at work.', keys: ['getting better', 'been taking', 'since October', 'picked up'], units: [
    u('как долго вы учите язык: I’ve been taking lessons since October', 'how long you have been learning: I’ve been taking lessons since October',
      new RegExp(String.raw`\b(have|has)\s+(been\s+\w+ing|had|taken|studied|learnt|learned|done)\b.*${FOR_SINCE}`), /\b(started|began)\b.*\b(in|ago|last)\b/),
    u('как идут дела: it’s getting better или I’ve picked up a lot', 'how it’s going: it’s getting better, or I’ve picked up a lot',
      /\b(getting better|improving|improved|picked up|learnt|learned|better|not bad|ok|okay|good|terrible|slowly)\b/),
  ] },
  { clip: 'dlg-m1-11', speaker: 'emma', text: 'Well, if you need anything, just ask. I’ve lived here for years.' },
  { clip: 'dlg-m1-12', speaker: 'george', text: 'Thanks, that’s really kind. Let’s have a coffee next week.', keys: ['thanks', 'kind', 'let’s', 'coffee'], units: [
    u('благодарность: thanks, that’s kind', 'saying thank you: thanks, that’s kind', /\b(thanks|thank you|cheers|kind of you|that is kind|that's kind|very kind|really kind)\b/),
    u('предложение встретиться: let’s have a coffee', 'suggesting you meet: let’s have a coffee', /\b(let's|let us|lets|shall we|would you like|why don't we|why do not we|we could|maybe we can|we can|we should|how about|do you fancy|fancy a|do you want to)\b/),
  ] },
];

export const SPEAKERS_M1 = { emma: 'Emma', george: bi('Вы', 'You') };

export const NEWCOMER_SCENARIO: Scenario = {
  id: 'en-b1.new-in-town',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Emma', 'party', 'moved', 'move', 'city', 'town', 'here', 'live', 'lived', 'living', 'flat', 'job', 'work', 'working', 'colleague', 'colleagues', 'friends', 'neighbours', 'settled', 'arrived', 'language', 'Lisbon'],
  title: bi('Знакомство на вечеринке у коллеги', 'Meeting someone at a colleague’s party'),
  task: bi('Вы недавно переехали в другой город и пришли на вечеринку к коллеге. Эмма живёт здесь давно и хочет с вами познакомиться. Расскажите ей, как давно вы здесь, что успели сделать после переезда и чего ещё не успели, и расспросите её саму. Для этого вам понадобятся present perfect, present perfect continuous, for и since, а для законченного прошлого past simple.', 'You have recently moved to a new city and are at a colleague’s party. Emma has lived here for years and wants to get to know you. Tell her how long you have been here, what you have done since you moved and what you have not done yet, and ask her about herself. You need the present perfect, the present perfect continuous, for and since, and the past simple for the finished past.'),
  character: 'Emma, a friendly British woman in her thirties who has lived in the city for years. She is curious, warm and a good listener, and she likes to give local tips.',
  goal: 'Find out how long the learner has lived and worked here, what they have done since they arrived, one thing they have not done yet, and whether they have ever lived abroad before. Ask "How long have you…?" at least once, so the learner needs for or since with the present perfect, and ask about one finished past event (when they arrived, what they did before), so the learner needs the past simple.',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use the present perfect, the present perfect continuous and the past simple naturally in your own turns.',
  opening: 'Hi! I don’t think we’ve met. Are you new here?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Welcome! How long have you lived here?',
    'And when did you arrive? What did you do before you came here?',
    'What have you done since you arrived? Have you seen much of the city yet?',
    'Is there anything you haven’t done yet?',
    'Have you ever lived abroad before?',
    'Well, it’s lovely to meet you. If you need any local tips, just ask me!',
  ],
  watch: 'perfect',
  variations: [
    'Mention that you moved here yourself ten years ago and ask whether the learner has found a favourite café yet.',
    'Say that you are thinking of taking up a new hobby and ask whether the learner has taken up anything since they moved.',
    'Ask what the learner has found most difficult since they arrived.',
    'Ask how the learner found their flat and how long they have been living there.',
  ],
  criteria: [
    { id: 'howlong', title: bi('Вы говорите, как долго что-то длится, с for, since и present perfect', 'How long: for, since and the present perfect'), rubric: '0: the present simple with for or since (I live here for two months); 3: the present perfect or the present perfect continuous with for or since, used correctly.' },
    { id: 'perfect', title: bi('Вы различаете present perfect и past simple', 'Present perfect and past simple'), rubric: '0: one past form for everything; 3: the present perfect for life up to now and news, the past simple with a finished time (in May, two weeks ago, before that).' },
    { id: 'questions', title: bi('Вы задали вопросы собеседнице', 'You asked questions back'), rubric: '0: no questions; 3: at least two natural questions back, such as How long have you lived here?' },
    { id: 'interaction', title: bi('Вы поддерживаете разговор', 'Keeping the conversation going'), rubric: '0: one-word answers; 3: answers the questions, adds details and keeps the conversation going.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
};

// ── The free answer of the module 1 check ─────────────────────────────────────

const critM1 = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });
/** How long, up to now: have or has + a past participle (or been + -ing), with for or since later in the sentence. */
const PERFECT_FOR_SINCE = new RegExp(String.raw`\b${HAVE}\s+(\w+\s+)?(been\s+\w+ing|${PP})\b[^.!?]*${FOR_SINCE}`);
/** When it started: a past simple verb, not after have, has or had, with a finished time in the same sentence. */
const PAST_WITH_TIME = new RegExp(String.raw`(?<!\b(have|has|had)\s+(\w+\s+)?)\b(moved|came|started|began|arrived|joined|left|decided|got|took|found|became|was|were|(?!need\b|feed\b)\w+ed)\b[^.!?]*\b(ago|in (19|20)\d\d|last (year|month|week|summer|winter|spring|autumn)|in (january|february|march|april|may|june|july|august|september|october|november|december)|when (i|he|she) was|when (we|they) were)\b`);

/** A short free answer for the module 1 check: a new colleague asks how long you have been here. */
export const WRITE_CHECK_M1: WriteTask = {
  id: 'en-b1.write.check-m1',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Новая коллега спрашивает о вас. Ответьте ей по-английски, от 25 до 60\u00a0слов: как давно вы живёте в своём городе или работаете там, где работаете сейчас, когда вы туда переехали или пришли и что нового вы сделали за последнее время.',
    'A new colleague asks about you. Answer her in English, 25 to 60 words: how long you have lived in your town or worked where you work now, when you moved there or started, and one new thing you have done lately.',
  ),
  what: 'a short answer by a B1 learner to a new colleague: how long they have lived or worked somewhere, when they moved there or started, and one new thing they have done lately',
  minWords: 25,
  maxWords: 60,
  watch: 'perfect',
  needs: [
    u('как давно, в present perfect с for или since (I’ve lived here for three years)', 'how long, in the present perfect with for or since (I’ve lived here for three years)', PERFECT_FOR_SINCE),
    u('когда это началось, в past simple с прошедшим временем (I moved here in 2021, I started two years ago)', 'when it started, in the past simple with a finished time (I moved here in 2021, I started two years ago)', PAST_WITH_TIME),
  ],
  rubric: {
    id: 'write-check-m1',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      critM1('tenses', 'Present perfect и past simple на своих местах', 'The present perfect and the past simple in the right places', [['Present perfect нет, или «как давно» сказано в настоящем времени', 'No present perfect, or “how long” is in the present simple'], ['Present perfect есть, но с ошибкой формы или с законченным временем (in 2019)', 'There is a present perfect, but with a form mistake or with a finished time (in 2019)'], ['Время выбрано верно почти везде, есть одна ошибка', 'The tense is right almost everywhere, with one slip'], ['Present perfect с for или since и past simple с законченным временем стоят на своих местах', 'The present perfect with for or since and the past simple with a finished time are each in the right place']]),
      critM1('task', 'Ответ на вопросы коллеги', 'The colleague gets her answers', [['О себе ничего не сказано', 'Nothing is said about you'], ['Есть один пункт из трёх', 'One of the three points'], ['Есть два пункта из трёх', 'Two of the three points'], ['Все три пункта: как давно, когда это началось и что нового', 'All three points: how long, when it started and something new']]),
      critM1('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in almost every sentence'], ['Ошибки есть, но смысла ни одна не меняет', 'Some mistakes; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};
