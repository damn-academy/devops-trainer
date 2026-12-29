// Learning material of module 2 (narratives): words, phrasal verbs, the
// dialogue drill and the role-play scenario. The English text is the target
// language; it is never translated by the interface switch.

import { bi, type Bi } from '../../core/i18n';
import type { AudioManifest } from '../../engine/audio/clip';
import audio from './audio.json';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { Scenario } from '../../engine/trainers/scenario';
import type { WriteTask } from '../../engine/lang/write';

export const COURSE = 'en-b1';
export const AUDIO = audio as AudioManifest;

/** The text of a clip, from the audio manifest, so a dictation checks exactly what the voice says. */
export function clipText(id: string): string {
  const clip = AUDIO.clips.find((c) => c.id === id);
  if (!clip) throw new Error(`no audio clip ${id}`);
  return clip.lines.map((l) => l.text).join(' ');
}

export const WORDS: LexItem[] = [
  { id: 'book#arrange', word: 'book', pos: 'verb', forms: ['booked', 'booking', 'books'], meaning: 'to arrange to have a room, a seat or a ticket at a particular time', example: 'We had booked a small flat near the river.', audio: 'word-book', ru: 'бронировать' },
  { id: 'look-forward-to#wait-happily', word: 'look forward to', pos: 'phrasal verb + noun or -ing', forms: ['looking forward to', 'looked forward to'], meaning: 'to feel happy about something that is going to happen', example: 'We were really looking forward to it.', audio: 'word-look-forward-to', ru: 'ждать с нетерпением' },
  { id: 'realise#notice', word: 'realise', pos: 'verb', forms: ['realised', 'realize', 'realized'], meaning: 'to suddenly understand or notice something', example: 'Dan realised that he had left his phone in the café.', audio: 'word-realise', ru: 'понять, осознать' },
  { id: 'owner#belongs', word: 'owner', pos: 'noun', forms: ['owners'], meaning: 'the person something belongs to, such as a shop or a café', example: 'The owner told us about a festival.', audio: 'word-owner', ru: 'хозяин, хозяйка, владелец' },
  { id: 'delay#later', word: 'delay', pos: 'verb, often passive: be delayed', forms: ['delayed', 'delays'], meaning: 'to make something happen later than planned', example: 'Our flight was delayed by two hours.', audio: 'word-delay', ru: 'задерживать' },
  { id: 'luggage#bags', word: 'luggage', pos: 'noun, uncountable', meaning: 'the bags and cases you take on a journey', example: 'We left our luggage at the hotel and went for a walk.', audio: 'word-luggage', ru: 'багаж' },
  { id: 'miss#too-late', word: 'miss', pos: 'verb', forms: ['missed', 'missing', 'misses'], meaning: 'to arrive too late to get on a train, bus or plane', example: 'We missed the last train into the city.', audio: 'word-miss', ru: 'опоздать на поезд, автобус или самолёт' },
  { id: 'sightseeing#visit', word: 'sightseeing', pos: 'noun, uncountable', meaning: 'visiting famous or interesting places as a tourist', example: 'We spent the whole morning sightseeing.', audio: 'word-sightseeing', ru: 'осмотр достопримечательностей' },
  { id: 'unforgettable#remember', word: 'unforgettable', pos: 'adjective', meaning: 'so special that you will always remember it', example: 'The view from the top was unforgettable.', audio: 'word-unforgettable', ru: 'незабываемый' },
  { id: 'eventually#in-the-end', word: 'eventually', pos: 'adverb', meaning: 'in the end, after a long time or many problems', example: 'We eventually found the hotel at midnight.', audio: 'word-eventually', ru: 'в конце концов' },
];

export const PARTICLES: ParticleMeaning[] = [
  { id: 'off-depart', particle: 'off', meaning: 'away from a place: a journey starts', motion: 'away' },
  { id: 'in-enter', particle: 'in', meaning: 'into a place or a system: you arrive and register', motion: 'in' },
  { id: 'out-leave', particle: 'out', meaning: 'out of a place: you leave', motion: 'out' },
  { id: 'out-empty', particle: 'out', meaning: 'to the end of a supply: nothing is left', motion: 'empty' },
  { id: 'up-end', particle: 'up', meaning: 'to a final point: where you arrive at the end', motion: 'up' },
  { id: 'back-return', particle: 'back', meaning: 'to where you were before', motion: 'back' },
  { id: 'down-stop', particle: 'down', meaning: 'down and out of order: it stops working', motion: 'down' },
];

export const PHRASAL: PhrasalVerb[] = [
  { verb: 'set off', meaning: 'off-depart', gloss: 'to start a journey', example: 'We set off at six to catch the ferry.' },
  { verb: 'take off', meaning: 'off-depart', gloss: 'to leave the ground (a plane)', example: 'The plane took off an hour late.' },
  { verb: 'check in', meaning: 'in-enter', gloss: 'to arrive at a hotel or an airport and give your details', example: 'We checked in at the hotel after midnight.' },
  { verb: 'check out', meaning: 'out-leave', gloss: 'to pay and leave a hotel', example: 'We had to check out by eleven.' },
  { verb: 'run out of', meaning: 'out-empty', gloss: 'to have none of something left', example: 'We ran out of money on the last day.' },
  { verb: 'end up', meaning: 'up-end', gloss: 'to be in a place or situation in the end, without planning it', example: 'We ended up sleeping at the airport.' },
  { verb: 'get back', meaning: 'back-return', gloss: 'to return to a place', example: 'When we got back to the café, it was closed.' },
  { verb: 'break down', meaning: 'down-stop', gloss: 'to stop working (a car, a machine)', example: 'Our hire car broke down on the motorway.' },
];

export const PHRASAL_SENTENCES: { text: string; answers: string[] }[] = [
  { text: 'We ___ early in the morning, before it got hot.', answers: ['set off'] },
  { text: 'The plane couldn’t ___ because of the fog, so we waited for three hours.', answers: ['take off'] },
  { text: 'By the time we ___ at the hotel, the restaurant had closed.', answers: ['checked in', 'had checked in'] },
  { text: 'On the last day we ___ of the hotel at eleven and left our bags at reception.', answers: ['checked out'] },
  { text: 'We ___ of cash, so we had to find a machine.', answers: ['ran out', 'had run out'] },
  { text: 'We took the wrong bus and ___ in a village we had never heard of.', answers: ['ended up'] },
  { text: 'When we ___ to the car park, our car had gone.', answers: ['got back'] },
  { text: 'The coach ___ halfway up the mountain, so we walked the rest of the way.', answers: ['broke down'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (we'd → we had), so a natural answer in other
// words passes and a reply without the structure does not.
const u = (ru: string, en: string, ...re: RegExp[]) => ({ label: { ru, en }, re });
const PAST_BE = String.raw`(was|were)`;
const GOOD = String.raw`(great|good|amazing|lovely|fantastic|wonderful|brilliant|nice|fun|fine|ok|okay|excellent|perfect)`;

export const DIALOGUE: DialogueLine[] = [
  { clip: 'dlg-01', speaker: 'emma', text: 'Hi! You’re back! How was Edinburgh?' },
  { clip: 'dlg-02', speaker: 'george', text: 'It was great, thanks, although it didn’t start very well.', keys: ['great', 'although', 'start', 'well'], units: [
    u('оценка поездки в прошедшем времени, как в it was great', 'how the trip was, in the past: it was great',
      new RegExp(String.raw`\b(it|that|edinburgh|the trip|everything)\s+${PAST_BE}\s+(\w+\s+){0,2}${GOOD}\b`),
      new RegExp(String.raw`\b(we|i)\s+had\s+an?\s+(\w+\s+){0,2}${GOOD}\s+time\b`),
      /\b(we|i)\s+(really\s+)?(loved|enjoyed|liked)\b/),
    u('противопоставление в прошедшем времени: although it didn’t start very well', 'a contrast in the past: although it didn’t start very well',
      /\b(but|although|though|even though|except)\b(\s+\w+){0,6}\s+(did not|was|were|was not|were not|had|went|started|began|got)\b/),
  ] },
  { clip: 'dlg-03', speaker: 'emma', text: 'Oh no, what happened?' },
  { clip: 'dlg-04', speaker: 'george', text: 'Our flight was delayed by two hours, so we missed the last train into the city.', keys: ['flight', 'delayed', 'two hours', 'so', 'missed', 'last train'], units: [
    u('задержка рейса в прошедшем времени: our flight was delayed', 'the delay, in the past: our flight was delayed',
      new RegExp(String.raw`\b${PAST_BE}\s+(\w+\s+){0,3}(delayed|late|cancelled)\b`),
      /\b(flight|plane|train)\s+(left|took off|arrived|landed)\s+(\w+\s+){0,3}(late|hours? late)\b/),
    u('что вы пропустили: we missed the last train', 'what you missed: we missed the last train',
      /\b(missed|did not catch|could not catch|did not get)\b/),
    u('следствие: so или which meant', 'the result: so or which meant',
      /\b(so|which meant|that is why|and that is why|as a result|because of that|because of this)\b/),
  ] },
  { clip: 'dlg-05', speaker: 'emma', text: 'So how did you get to the hotel?' },
  { clip: 'dlg-06', speaker: 'george', text: 'We took a taxi in the end. By the time we arrived, the hotel had given our room to someone else.', keys: ['taxi', 'in the end', 'by the time', 'arrived', 'had given', 'room'], units: [
    u('как вы добрались, в past simple: we took a taxi', 'how you got there, in the past simple: we took a taxi',
      /\b(took|got|caught|found|walked|went|drove|rode|came|ended up|had to take|had to get)\b/),
    u('момент отсчёта: by the time we arrived или when we arrived', 'the reference point: by the time we arrived or when we arrived',
      /\b(by the time|when|after|as soon as)\b(\s+\w+){0,3}\s+(arrived|got there|got to|reached|came)\b/),
    u('то, что случилось раньше, в past perfect: the hotel had given our room away', 'the earlier event in the past perfect: the hotel had given our room away',
      /\bhad\s+(already\s+|just\s+)?(given|let|sold|taken|lost|cancelled|forgotten|booked|rented|\w+ed)\b/),
  ] },
  { clip: 'dlg-07', speaker: 'emma', text: 'You’re joking! What did you do?' },
  { clip: 'dlg-08', speaker: 'george', text: 'The manager found us another room, and it was even better. It had a view of the castle.', keys: ['manager', 'found', 'another room', 'better', 'view', 'castle'], units: [
    u('что сделал администратор, в past simple: found us another room', 'what the manager did, in the past simple: found us another room',
      /\b(found|gave|got|offered|moved|put|booked)\b/),
    u('сравнение: it was even better', 'a comparison: it was even better',
      /\b(better|nicer|bigger|larger|quieter|more \w+)\b/),
  ] },
  { clip: 'dlg-09', speaker: 'emma', text: 'That sounds amazing. What was the best part of the trip?' },
  { clip: 'dlg-10', speaker: 'george', text: 'Probably the day we walked up Arthur’s Seat. We were sitting at the top when the sun came out, and we could see the whole city.', keys: ['walked up', 'were sitting', 'top', 'when', 'sun came out', 'whole city'], units: [
    u('фон событий: past continuous, как в we were sitting, или past perfect с just', 'the background: the past continuous (we were sitting) or the past perfect with just',
      new RegExp(String.raw`\b${PAST_BE}\s+(just\s+|still\s+)?\w+ing\b`),
      /\bhad\s+just\s+\w+/),
    u('событие в past simple после when: when the sun came out', 'the event in the past simple after when: when the sun came out',
      /\bwhen\b(\s+\w+){0,3}\s+(came|appeared|broke|started|began|went|saw|rose|\w+ed)\b/),
  ] },
  { clip: 'dlg-11', speaker: 'emma', text: 'I’d love to go there one day.' },
  { clip: 'dlg-12', speaker: 'george', text: 'You should! I’ll send you some photos.', keys: ['should', 'send', 'photos'], units: [
    u('совет: you should', 'advice: you should', /\b(should|must|have to|ought to)\b/),
    u('предложение что-то сделать: I’ll send you some photos', 'an offer: I’ll send you some photos', /\b(i|we)\s+will\s+(\w+\s+)?(send|show|share|give|lend)\b/, /\bi\s+can\s+(send|show|share)\b/),
  ] },
];

export const SPEAKERS = { emma: 'Emma', george: bi('Вы', 'You') };

export const TRIP_SCENARIO: Scenario = {
  id: 'en-b1.trip-story',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Emma', 'trip', 'travel', 'travelled', 'flight', 'plane', 'train', 'bus', 'taxi', 'hotel', 'room', 'holiday', 'airport', 'station', 'journey', 'weekend', 'arrived', 'missed', 'delayed', 'late', 'city', 'beach', 'castle', 'walk', 'walked', 'view'],
  title: bi('Рассказ подруге о поездке', 'Tell a friend what happened on a trip'),
  task: bi('Вы вернулись из поездки, и подруга Эмма расспрашивает, как всё прошло. Расскажите ей историю по порядку: чем вы были заняты, что случилось неожиданно и что произошло до этого. Для этого вам понадобятся past simple, past continuous и past perfect.', 'You are back from a trip. Your friend Emma asks how it went. Tell the story in order: what you were doing, what happened unexpectedly and what had happened before. Use the past simple, the past continuous and the past perfect.'),
  character: 'Emma, a friendly British woman in her thirties, the learner’s friend. She is curious, reacts warmly and asks follow-up questions.',
  goal: 'Find out one thing that went wrong on the trip and how it ended, and whether the learner would go there again. Ask what the learner was doing when something happened, and what had happened before it, so the learner needs the past continuous and the past perfect.',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use the past simple, the past continuous and the past perfect naturally in your own turns.',
  opening: 'Hey, you’re back! How was the trip? Tell me everything!',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Oh no! What were you doing when it happened?',
    'And what had happened before that? Had you planned everything?',
    'So how did it all end?',
    'Would you go there again?',
    'What a trip! Thanks for telling me. Let’s have a coffee soon and you can show me the photos.',
  ],
  watch: 'past',
  variations: [
    'Mention that you went to the same city years ago and ask whether a place you remember is still there.',
    'Say that you are planning a trip yourself and ask for one piece of advice.',
    'Ask about the food and whether anything surprised the learner.',
    'Ask about the weather and how it affected the plans.',
  ],
  criteria: [
    { id: 'story', title: bi('История рассказана по порядку', 'The story is told in order'), rubric: '0: no story; 3: a clear sequence with a beginning, a problem and an ending.' },
    { id: 'tenses', title: bi('Времена рассказа выбраны верно', 'Narrative tenses'), rubric: '0: only the present; 3: the past simple, the past continuous for background and the past perfect for an earlier event, used correctly.' },
    { id: 'linking', title: bi('События связаны связками', 'Linking words'), rubric: '0: none; 3: several linkers such as when, while, by the time, then, in the end, so, although.' },
    { id: 'interaction', title: bi('Разговор поддержан', 'Conversation'), rubric: '0: one-word answers; 3: answers the questions, adds details and keeps the conversation going.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
};

// ── The free answer of the module 2 check ─────────────────────────────────────

const critM2 = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });
/** The background: was or were + -ing (we were driving), not a plan with going to. */
const PAST_CONTINUOUS = new RegExp(String.raw`\b${PAST_BE}\s+(just\s+|still\s+|already\s+)?(?!going to\b)\w+ing\b`);
/** The earlier event: had + a past participle (I'd is written out as I had). */
const PAST_PERFECT = /\bhad\s+(already\s+|just\s+|not\s+|never\s+|been\s+)?(gone|left|taken|given|seen|done|forgotten|lost|broken|eaten|begun|come|got|made|found|sold|told|said|sent|spent|stolen|written|met|run|flown|fallen|driven|known|become|brought|bought|kept|shut|put|let|cut|(?!need\b|feed\b)\w+ed)\b/;
/** The events themselves: a past simple verb that is not part of had + participle. */
const PAST_SIMPLE = /(?<!\bhad\s+(\w+\s+)?)\b(went|came|took|got|missed|arrived|left|decided|found|saw|called|lost|broke|started|began|stopped|ran|drove|walked|waited|asked|told|said|realised|realized|noticed|(?!need\b|feed\b)\w+ed)\b/;

/** A short free answer for the module 2 check: a day when something went wrong. */
export const WRITE_CHECK_M2: WriteTask = {
  id: 'en-b1.write.check-m2',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Коллега спрашивает, как прошли ваши выходные. Расскажите ей по-английски, от 30 до 70\u00a0слов, об одном случае, когда что-то пошло не так: что происходило, когда всё началось, что случилось потом и что уже произошло к тому моменту, когда вы добрались до места.',
    'A colleague asks how your weekend went. Tell her in English, 30 to 70 words, about one time when something went wrong: what was going on when it started, what happened next and what had already happened by the time you got there.',
  ),
  what: 'a short story by a B1 learner about a day when something went wrong, with the background, the events and an earlier event, told to a colleague',
  minWords: 30,
  maxWords: 70,
  watch: 'past',
  needs: [
    u('фон событий в past continuous (we were driving to the coast)', 'the background in the past continuous (we were driving to the coast)', PAST_CONTINUOUS),
    u('события в past simple (the car stopped, we called a taxi)', 'the events in the past simple (the car stopped, we called a taxi)', PAST_SIMPLE),
    u('то, что случилось раньше, в past perfect (the last bus had already left)', 'the earlier event in the past perfect (the last bus had already left)', PAST_PERFECT),
  ],
  rubric: {
    id: 'write-check-m2',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      critM2('tenses', 'Времена рассказа', 'Narrative tenses', [['Рассказ в настоящем времени или без глаголов в прошедшем', 'The story is in the present, or has no past verbs'], ['Только past simple, или в формах ошибки', 'Only the past simple, or the forms have mistakes'], ['Есть фон, события и более раннее событие, одна ошибка формы', 'The background, the events and an earlier event, with one form mistake'], ['Past continuous, past simple и past perfect стоят каждый на своём месте', 'The past continuous, the past simple and the past perfect are each in the right place']]),
      critM2('task', 'Понятный рассказ о случае', 'A clear story', [['Случая нет', 'There is no story'], ['Понятно, что что-то случилось, но не понятно что', 'Something happened, but it is not clear what'], ['Понятно, что случилось, но не понятно, чем кончилось', 'It is clear what happened, but not how it ended'], ['Понятно, что происходило, что случилось и чем кончилось', 'It is clear what was going on, what happened and how it ended']]),
      critM2('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in almost every sentence'], ['Ошибки есть, но смысла ни одна не меняет', 'Some mistakes; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};
