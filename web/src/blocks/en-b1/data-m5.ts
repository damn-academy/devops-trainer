// Learning material of module 5 (who said what): words, phrasal verbs of
// calls and messages, the dialogue drill, the role-play scenario and the
// writing tasks. The English text is the target language; it is never
// translated by the interface switch. The clips are in the same audio
// manifest as modules 1 to 4 (audio.json).
//
// The story time of the course: early December. Emma spends a Monday
// answering her manager's phone and passes on the messages, at work and at
// home. George, who works at Lumen (module 3), passes on the calls of the
// morning to his manager Marta: the situations of the module are half work
// (a supplier, a client, a manager, IT support) and half everyday life (a
// neighbour, the doctor's receptionist, a landlord, family).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import type { Scenario } from '../../engine/trainers/scenario';

export const WORDS_M5: LexItem[] = [
  { id: 'message#words', word: 'message', pos: 'noun', forms: ['messages'], meaning: 'a piece of information that you send or leave for someone when you cannot speak to them yourself', example: 'When Rita called, I passed on all the messages.', audio: 'word-message', ru: 'сообщение, записка' },
  { id: 'mention#say', word: 'mention', pos: 'verb', forms: ['mentioned', 'mentioning', 'mentions'], meaning: 'to talk or write about someone or something briefly, without giving details', example: 'She mentioned that my mum had called her.', audio: 'word-mention', ru: 'упоминать' },
  { id: 'explain#make-clear', word: 'explain', pos: 'verb', forms: ['explained', 'explaining', 'explains'], meaning: 'to tell someone about something so that they understand it', example: 'I called the client back and explained the problem.', audio: 'word-explain', ru: 'объяснять' },
  { id: 'promise#will-do', word: 'promise', pos: 'verb', forms: ['promised', 'promising', 'promises'], meaning: 'to tell someone that you will certainly do something', example: 'I promised I would check with the warehouse.', audio: 'word-promise', ru: 'обещать' },
  { id: 'remind#not-forget', word: 'remind', pos: 'verb', forms: ['reminded', 'reminding', 'reminds'], meaning: 'to tell someone about something again so that they do not forget it', example: 'Can you remind me to call the bank tomorrow?', audio: 'word-remind', ru: 'напоминать' },
  { id: 'complain#not-happy', word: 'complain', pos: 'verb', forms: ['complained', 'complaining', 'complains'], meaning: 'to say that you are not happy or not satisfied with something', example: 'He complained that his order had not arrived.', audio: 'word-complain', ru: 'жаловаться' },
  { id: 'confirm#make-sure', word: 'confirm', pos: 'verb', forms: ['confirmed', 'confirming', 'confirms'], meaning: 'to say or show that something is true or that it will really happen', example: 'Could you call me back to confirm the address?', audio: 'word-confirm', ru: 'подтверждать' },
  { id: 'appointment#meeting', word: 'appointment', pos: 'noun', forms: ['appointments'], meaning: 'an arranged time to see someone, for example a doctor or a bank manager', example: 'The receptionist asked if I could move my appointment to Monday.', audio: 'word-appointment', ru: 'запись (к врачу), назначенная встреча' },
  { id: 'warehouse#store', word: 'warehouse', pos: 'noun', forms: ['warehouses'], meaning: 'a large building where a company keeps goods before it sends them to shops or customers', example: 'The warehouse told me they couldn’t send anything until Wednesday.', audio: 'word-warehouse', ru: 'склад' },
  { id: 'off-sick#ill', word: 'off sick', pos: 'phrase', meaning: 'not at work because you are ill', example: 'My manager was off sick, so I answered her phone.', audio: 'word-off-sick', ru: 'на больничном' },
];

export const PARTICLES_M5: ParticleMeaning[] = [
  { id: 'on-next', particle: 'on', meaning: 'on to the next person: the words move forward', motion: 'away' },
  { id: 'on-wait', particle: 'on', meaning: 'on: you stay on the line and wait', motion: 'away' },
  { id: 'back-reply', particle: 'back', meaning: 'back to the person who called or wrote first', motion: 'back' },
  { id: 'through-reach', particle: 'through', meaning: 'through to the other person: the call reaches them', motion: 'in' },
  { id: 'up-end', particle: 'up', meaning: 'up to the end: the call is over', motion: 'up' },
  { id: 'in-inside', particle: 'in', meaning: 'in: the missing information goes inside', motion: 'in' },
];

export const PHRASAL_M5: PhrasalVerb[] = [
  { verb: 'pass on', meaning: 'on-next', gloss: 'to give someone a message or information that another person gave you', example: 'Could you pass on the message to Rita?' },
  { verb: 'get back to', meaning: 'back-reply', gloss: 'to answer someone later, by phone, email or in person', example: 'I said Rita would get back to him.' },
  { verb: 'call back', meaning: 'back-reply', gloss: 'to phone someone again, or to phone someone who phoned you', example: 'I called the client back after lunch.' },
  { verb: 'hold on', meaning: 'on-wait', gloss: 'to wait for a short time, especially on the phone', example: 'Hold on a second, I’ll find a pen.' },
  { verb: 'put through', meaning: 'through-reach', gloss: 'to connect someone on the phone to the person they want', example: 'Can you put me through to the manager, please?' },
  { verb: 'get through', meaning: 'through-reach', gloss: 'to manage to speak to someone on the phone', example: 'I tried to call the bank, but I couldn’t get through.' },
  { verb: 'hang up', meaning: 'up-end', gloss: 'to end a phone call', example: 'He hung up before I could ask his name.' },
  { verb: 'fill in', meaning: 'in-inside', gloss: 'to tell someone what has happened while they were away', example: 'When Rita came back, I filled her in on the calls.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M5: LexItem[] = [
  { id: 'pass-on#give', word: 'pass on', pos: 'phrasal verb', forms: ['passed on', 'passing on', 'passes on'], meaning: 'to give someone a message or information that another person gave you', example: 'Could you pass on the message to Rita?', audio: 'word-pass-on', ru: 'передать (сообщение)' },
  { id: 'get-back-to#answer', word: 'get back to', pos: 'phrasal verb', forms: ['got back to', 'getting back to', 'gets back to'], meaning: 'to answer someone later, by phone, email or in person', example: 'I said Rita would get back to him.', audio: 'word-get-back-to', ru: 'ответить позже, перезвонить' },
  { id: 'call-back#phone-again', word: 'call back', pos: 'phrasal verb', forms: ['called back', 'calling back', 'calls back'], meaning: 'to phone someone again, or to phone someone who phoned you', example: 'I called the client back after lunch.', audio: 'word-call-back', ru: 'перезвонить' },
  { id: 'hold-on#wait', word: 'hold on', pos: 'phrasal verb', forms: ['held on', 'holding on', 'holds on'], meaning: 'to wait for a short time, especially on the phone', example: 'Hold on a second, I’ll find a pen.', audio: 'word-hold-on', ru: 'подождать (у телефона)' },
  { id: 'put-through#connect', word: 'put through', pos: 'phrasal verb', forms: ['putting through', 'puts through'], meaning: 'to connect someone on the phone to the person they want', example: 'Can you put me through to the manager, please?', audio: 'word-put-through', ru: 'соединить (по телефону)' },
  { id: 'get-through#reach', word: 'get through', pos: 'phrasal verb', forms: ['got through', 'getting through', 'gets through'], meaning: 'to manage to speak to someone on the phone', example: 'I tried to call the bank, but I couldn’t get through.', audio: 'word-get-through', ru: 'дозвониться' },
  { id: 'hang-up#end-call', word: 'hang up', pos: 'phrasal verb', forms: ['hung up', 'hanging up', 'hangs up'], meaning: 'to end a phone call', example: 'He hung up before I could ask his name.', audio: 'word-hang-up', ru: 'повесить трубку' },
  { id: 'fill-in#tell-news', word: 'fill in', pos: 'phrasal verb', forms: ['filled in', 'filling in', 'fills in'], meaning: 'to tell someone what has happened while they were away', example: 'When Rita came back, I filled her in on the calls.', audio: 'word-fill-in', ru: 'ввести в курс дела' },
];

export const PHRASAL_SENTENCES_M5: { text: string; answers: string[] }[] = [
  { text: 'Rita isn’t here today, but I’ll ___ your message when she’s back.', answers: ['pass on'] },
  { text: 'I don’t know the price yet, but I’ll ___ you this afternoon.', answers: ['get back to'] },
  { text: 'Sorry, I’m driving. Can I ___ you ___ in ten minutes?', answers: ['call back'] },
  { text: '___ a moment, please. I’ll check the order.', answers: ['hold on'] },
  { text: 'Good morning. Could you ___ me ___ to the accounts department?', answers: ['put through'] },
  { text: 'I called the doctor’s five times, but I couldn’t ___.', answers: ['get through'] },
  { text: 'Don’t ___! I haven’t finished.', answers: ['hang up'] },
  { text: 'You missed the meeting, so let me ___ you ___ on what we decided.', answers: ['fill in'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (they're → they are; 'd is read as had), and
// patterns over the reply as typed (`raw`), where I'd stays I'd.
const u = (ru: string, en: string, re: RegExp[], raw: RegExp[] = []) => ({ label: { ru, en }, re, raw });
/** A form one step back in a report: was, could, would, had, a past form. */
const BACK = String.raw`(was|were|had|could|would|might|should|did not|could not|would not|was not|were not|had not|knew|got|went|came|left|wanted|needed|(?<!\b(be|been|being)\s)\w+ed)`;
/** A reported statement with a form one step back: he said the shades were ready, she told me she couldn't come. */
export const SAID_BACK = new RegExp(String.raw`\b(said|told (me|him|her|us|them|you|\w+)|explained|mentioned|complained|promised)\s+(that\s+)?(\w+\s+){1,8}?${BACK}\b`);
/** A report of words still true, without the step back (correct, though less usual): he said the shades are ready. */
export const SAID_STILL = /\b(said|told (me|him|her|us|them|you|\w+))\s+(that\s+)?(\w+\s+){1,6}?(is|are|will|can|has|have)\b/;
/** Said or told with 'd for would, written as typed: she said she'd call. */
export const SAID_D = /\b(said|told (me|him|her|us|them|you|\w+)|promised)\s+(that\s+)?\w+('d|’d)\s+[a-z]+/;
/** A reported yes/no question: asked if we wanted, wanted to know whether I could. */
export const ASKED_IF = new RegExp(String.raw`\b(asked|wanted to know|wondered)\s+((me|him|her|us|them|you)\s+)?(if|whether)\s+(\w+\s+){1,3}?${BACK}\b`);
/** A reported question with a question word: asked when the lamps would arrive, asked where I had put it. */
export const ASKED_WH = new RegExp(String.raw`\b(asked|wanted to know|wondered)\s+((me|him|her|us|them|you)\s+)?(when|where|why|how|what|who|which|how much|how many|how long)\s+(\w+\s+){1,7}?${BACK}\b`);
/** A reported request: asked me to send, told us not to wait, asked him to call. */
export const ASK_TO = /\b(ask|asked|asks|tell|told|tells|remind|reminded|want|wanted|wants|get|got)\s+(me|him|her|us|them|you|(?!that\b|it\b|to\b)[a-z]+)\s+((not\s+)?to\s+[a-z]+|if\s+\w+\s+(can|could|will|would)\b)/;
/** Told with the person it is told to. */
export const TOLD_SOMEONE = /\btold\s+(me|him|her|us|them|you|(?!that\b|the truth\b|a lie\b|a story\b)[a-z]+)\s+(that\s+|about\s+|)?\w+/;
/** Words passed on at once, in the present: he says he is stuck, she says she'll be late. */
export const SAYS_NOW = /\b(says|is saying)\s+(that\s+)?(\w+\s+){1,6}?(is|are|am|will|can|has|have|was|were|would|could|needs|wants)\b/;
/** A question passed on at once: he asks if you can start, she wants to know when. */
export const ASKS_NOW = /\b(asks|is asking|wants to know)\s+((me|him|her|us|them|you)\s+)?(if|whether|when|where|why|how|what)\s+\w+/;

export const DIALOGUE_M5: DialogueLine[] = [
  { clip: 'dlg-m5-01', speaker: 'marta', text: 'Hi George, I’m back. Did anyone call while I was at the meeting?' },
  { clip: 'dlg-m5-02', speaker: 'george', text: 'Yes, Paolo from the glass supplier called. He said the new shades were ready.', keys: ['paolo', 'supplier', 'shades', 'ready'], units: [
    u('пересказ утверждения: said + форма на шаг назад (he said the shades were ready)', 'a reported statement: said + a form one step back (he said the shades were ready)', [SAID_BACK, SAID_STILL]),
  ] },
  { clip: 'dlg-m5-03', speaker: 'marta', text: 'Great. Did he say when he could deliver them?' },
  { clip: 'dlg-m5-04', speaker: 'george', text: 'He said he couldn’t deliver them until Thursday, because his van was broken.', keys: ['thursday', 'deliver', 'van'], units: [
    u('пересказ утверждения: said + couldn’t (he said he couldn’t deliver them)', 'a reported statement: said + couldn’t (he said he couldn’t deliver them)', [SAID_BACK, SAID_STILL]),
  ] },
  { clip: 'dlg-m5-05', speaker: 'marta', text: 'Thursday is fine. Did he ask anything?' },
  { clip: 'dlg-m5-06', speaker: 'george', text: 'He asked if we wanted the shades in one box or in two.', keys: ['box', 'boxes', 'one', 'two'], units: [
    u('пересказ вопроса без вопросительного слова: asked if + подлежащее + глагол (he asked if we wanted)', 'a reported yes/no question: asked if + subject + verb (he asked if we wanted)', [ASKED_IF]),
  ] },
  { clip: 'dlg-m5-07', speaker: 'marta', text: 'Two, please. They break easily. Did the client in Porto write back?' },
  { clip: 'dlg-m5-08', speaker: 'george', text: 'Yes, Nina asked when the new lamps would arrive.', keys: ['nina', 'lamps', 'arrive'], units: [
    u('пересказ вопроса с вопросительным словом: asked when + подлежащее + would (asked when the lamps would arrive)', 'a reported question with a question word: asked when + subject + would (asked when the lamps would arrive)', [ASKED_WH]),
  ] },
  { clip: 'dlg-m5-09', speaker: 'marta', text: 'And what did you tell her?' },
  { clip: 'dlg-m5-10', speaker: 'george', text: 'I told her that you would get back to her this afternoon.', keys: ['get back', 'afternoon', 'call', 'write'], units: [
    u('told + кому сказали (I told her)', 'told + the person (I told her)', [TOLD_SOMEONE]),
    u('шаг назад: would вместо will (you would get back to her)', 'one step back: would for will (you would get back to her)', [SAID_BACK, SAID_STILL], [SAID_D]),
  ] },
  { clip: 'dlg-m5-11', speaker: 'marta', text: 'Perfect. Could you ask Paolo to call me tomorrow morning?' },
  { clip: 'dlg-m5-12', speaker: 'george', text: 'Sure. I’ll ask him to call you before ten.', keys: ['paolo', 'call', 'ten', 'morning'], units: [
    u('просьба: ask + кого + to + глагол (I’ll ask him to call you)', 'a request: ask + the person + to + verb (I’ll ask him to call you)', [ASK_TO]),
  ] },
];

export const SPEAKERS_M5 = { marta: 'Marta', george: bi('Вы', 'You') };

export const MESSAGES_SCENARIO: Scenario = {
  id: 'en-b1.messages',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Sam', 'Paolo', 'Nina', 'supplier', 'client', 'order', 'late', 'days', 'price', 'list', 'computer', 'support', 'tonight', 'called', 'phoned', 'rang', 'message', 'messages', 'note', 'notes'],
  title: bi('Кто звонил, пока меня не было?', 'Did anyone call while I was out?'),
  task: bi('Вы весь день отвечали на звонки вместо коллеги Сэма, и у вас есть три записки. Поставщик Паоло сказал: «The order will be two days late». Клиентка Нина спросила: «Can you send me the new price list?» Техническая поддержка попросила: «Please don’t turn off your computer tonight». Сэм вернулся и спрашивает, кто звонил. Передайте ему все три сообщения своими словами, ответьте на его вопросы, а если чего-то не знаете, так и скажите. Вам понадобятся said и told, asked if и asked when, а для просьб asked и told с to. Сэм вернулся в тот же день, поэтому tonight остаётся tonight.', 'You answered the phone all day for your colleague Sam, and you have three notes. Paolo, the supplier, said: “The order will be two days late.” Nina, a client, asked: “Can you send me the new price list?” IT support asked: “Please don’t turn off your computer tonight.” Sam is back and asks who called. Pass on all three messages in your own words, answer his questions, and say so when you do not know something. You will need said and told, asked if and asked when, and asked or told with to for requests. Sam is back on the same day, so tonight stays tonight.'),
  character: 'Sam, the learner’s friendly colleague in his forties, back from a long meeting. He is a little tired, asks short questions, takes notes and wants exact details: who called, what they said, what they wanted.',
  goal: 'Ask who called while you were out. For each message the learner mentions, ask one follow-up question about the details (Did he say why? What exactly did she ask? Did they say when?), so the learner has to report statements, questions and requests. The facts the learner knows: Paolo said the order would be two days late (no reason given); Nina asked if Sam could send her the new price list; IT support asked Sam not to turn off his computer that night. If the learner does not mention all three messages, ask “Anything else?”. Once, ask about something the learner cannot know (Did Paolo say why?), so the learner has to say “He didn’t say”. At the end, ask the learner to pass on a message for you: “If Nina calls again, could you tell her I’ll send the list tomorrow?”, and see whether the learner confirms with a report (I’ll tell her you’ll send it…).',
  limits: 'Level B1: everyday office vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use reported speech naturally in your own turns (So he said…, She asked if…).',
  opening: 'Hi, I’m back at last. Did anyone call while I was in the meeting?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Who was it? What did they say exactly?',
    'Did they say why?',
    'Anything else? Did anyone ask me something?',
    'What exactly did they ask? And did anyone want me to do anything?',
    'OK. If Nina calls again, could you tell her I’ll send the list tomorrow?',
    'Perfect, thanks a lot. I’ll write it all down.',
  ],
  watch: 'reported',
  variations: [
    'Start by asking about Paolo: “Did Paolo call? I’m waiting for that order.”',
    'Mishear one detail on purpose (So Nina wants the old price list?) and let the learner correct you.',
    'Ask the learner to repeat one message more slowly, because you are writing it down.',
    'Be in a hurry: ask the learner to tell you all the messages quickly before your next meeting.',
  ],
  criteria: [
    { id: 'statements', title: bi('Вы пересказываете утверждения: said или told и форма на шаг назад', 'You report statements: said or told and a form one step back'), rubric: '0: repeats the direct words (He said: “The order will be late”) or uses said me; 3: reports Paolo’s message and its details with said or told and the step back (He said the order would be two days late; He didn’t say why).' },
    { id: 'questions', title: bi('Вы пересказываете вопросы: asked if, asked when, порядок слов утверждения', 'You report questions: asked if, asked when, statement word order'), rubric: '0: keeps the question order (She asked can you send…); 3: reported questions with if or a question word and statement order (She asked if you could send her the new price list).' },
    { id: 'requests', title: bi('Вы пересказываете просьбы: asked или told + to', 'You report requests: asked or told + to'), rubric: '0: no request reported, or without to (They asked you don’t turn off…); 3: asked/told + person + (not) to + verb (They asked you not to turn off your computer).' },
    { id: 'interaction', title: bi('Вы передаёте всё нужное и честно говорите, чего не знаете', 'You pass on everything needed and say what you do not know'), rubric: '0: misses messages or invents details; 3: all three messages, answers the follow-ups, says “He didn’t say” when the detail is unknown, confirms the last request.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
};

/** The same skill at home: a flatmate back from a weekend away asks what happened, and the learner passes on three messages. */
export const HOME_SCENARIO: Scenario = {
  id: 'en-b1.messages-home',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Liz', 'landlord', 'plumber', 'Tuesday', 'neighbour', 'downstairs', 'washing', 'machine', 'leaking', 'mum', 'mother', 'parents', 'call', 'called', 'phone', 'phoned', 'tonight', 'weekend'],
  title: bi('Пока тебя не было', 'While you were away'),
  task: bi('Ваша соседка по квартире Лиза вернулась домой после выходных у родителей. Пока её не было, случилось три вещи. Хозяин квартиры сказал: «The plumber will come on Tuesday morning». Сосед снизу спросил: «Is your washing machine still leaking?» Мама Лизы позвонила на домашний телефон и попросила: «Please call me back tonight». Расскажите Лизе всё это своими словами и ответьте на её вопросы. Сегодня воскресенье, вечер.', 'Your flatmate Liz is back home after a weekend at her parents’. While she was away, three things happened. The landlord said: “The plumber will come on Tuesday morning.” The neighbour from downstairs asked: “Is your washing machine still leaking?” Liz’s mum called the home phone and asked: “Please call me back tonight.” Tell Liz all this in your own words and answer her questions. It is Sunday evening.'),
  character: 'Liz, the learner’s cheerful flatmate in her late twenties, just back from a weekend at her parents’. She drops her bag, asks what happened, and reacts to each piece of news.',
  goal: 'Ask whether anything happened while you were away. For each piece of news the learner mentions, ask one follow-up question (Did he say what time? What did you tell him? Did she say why?), so the learner has to report a statement, a question and a request. The facts the learner knows: the landlord said the plumber would come on Tuesday morning (no time given); the neighbour downstairs asked if the washing machine was still leaking; Liz’s mum asked Liz to call her back tonight. If the learner forgets one, ask “Anything else?”. Once, ask about something the learner cannot know, so the learner has to say “She didn’t say”.',
  limits: 'Level B1: everyday home vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use reported speech naturally in your own turns.',
  opening: 'Hi, I’m back! The weekend was lovely. Did anything happen while I was away?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Oh really? What did they say?',
    'Did they say what time?',
    'Anything else? Did anyone ask anything?',
    'And did my mum call? What did she want?',
    'Did she say why?',
    'Thanks for passing it all on. I’ll call her back tonight.',
  ],
  watch: 'reported',
  variations: [
    'Start by asking about the washing machine: “Oh no, I forgot about the washing machine. Did anyone say anything?”',
    'Be worried about your mum’s call and ask several questions about it.',
  ],
  criteria: [
    { id: 'statements', title: bi('Вы пересказываете утверждения', 'You report statements'), rubric: '0: repeats the direct words or uses said me; 3: reports the landlord’s message with said or told and the step back (He said the plumber would come on Tuesday morning).' },
    { id: 'questions', title: bi('Вы пересказываете вопросы', 'You report questions'), rubric: '0: keeps the question order; 3: He asked if the washing machine was still leaking.' },
    { id: 'requests', title: bi('Вы пересказываете просьбы', 'You report requests'), rubric: '0: no request reported, or without to; 3: Your mum asked you to call her back tonight.' },
    { id: 'interaction', title: bi('Вы передаёте всё нужное и честно говорите, чего не знаете', 'You pass on everything needed and say what you do not know'), rubric: '0: misses news or invents details; 3: all three messages, answers the follow-ups, says “He didn’t say” when a detail is unknown.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

/** The units every report of the writing task needs: a statement one step back, a question, a request. */
const NEEDS_REPORT = [
  u('пересказ утверждения: said или told + форма на шаг назад', 'a reported statement: said or told + a form one step back', [SAID_BACK, SAID_STILL], [SAID_D]),
  u('пересказ вопроса: asked if или asked + вопросительное слово, порядок слов утверждения', 'a reported question: asked if or asked + a question word, in statement order', [ASKED_IF, ASKED_WH]),
  u('пересказ просьбы: asked или told + кого + to + глагол', 'a reported request: asked or told + the person + to + verb', [ASK_TO]),
];

export const WRITE_MESSAGES: WriteTask = {
  id: 'en-b1.write.messages',
  cefr: 'B1',
  title: bi('Передайте сообщения', 'Pass on the messages'),
  brief: bi(
    'Выберите одну из двух ситуаций и напишите по-английски записку от 60 до 120 слов, в которой вы передаёте всё, что вам сказали. Первая ситуация рабочая: вы весь день отвечали на звонки вместо коллеги Алекса. Мистер Хаддад из банка сказал: «The meeting on Friday has moved to three o’clock» и спросил: «Can Alex bring last year’s report?», а техническая поддержка попросила: «Please don’t install the update until Monday». Вторая ситуация домашняя: вы присматривали за квартирой подруги Лены. Регистратор поликлиники сказала: «Dr Silva won’t be in tomorrow» и спросила: «Can Lena come next Tuesday instead?», а хозяин квартиры попросил: «Please leave the key under the mat on Saturday». Начните с обращения, передайте все три сообщения своими словами и закончите так, как вы закончили бы записку коллеге или подруге.',
    'Choose one of two situations and write a message in English, 60 to 120 words, passing on everything you were told. Situation one is at work: you answered the phone all day for your colleague Alex. Mr Haddad from the bank said, “The meeting on Friday has moved to three o’clock,” and asked, “Can Alex bring last year’s report?” IT support asked, “Please don’t install the update until Monday.” Situation two is at home: you were looking after your friend Lena’s flat. The receptionist at the doctor’s said, “Dr Silva won’t be in tomorrow,” and asked, “Can Lena come next Tuesday instead?” The landlord asked, “Please leave the key under the mat on Saturday.” Start with a greeting, pass on all three messages in your own words, and end as you would end a note to a colleague or a friend.',
  ),
  what: 'a short message by a B1 learner of English passing on three messages (a statement, a question and a request) that other people left for a colleague or a friend, in reported speech',
  minWords: 60,
  maxWords: 120,
  words: [...WORDS_M5, ...PHRASAL_WORDS_M5].map((w) => w.word),
  watch: 'reported',
  needs: NEEDS_REPORT,
  rubric: {
    id: 'write-messages',
    title: bi('Рубрика письменного задания', 'Writing rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Все сообщения переданы', 'Every message is passed on', [['Сообщения не переданы или выдуманы', 'The messages are missing or invented'], ['Передано одно сообщение из трёх', 'One of the three messages'], ['Переданы два сообщения или все три, но с неточностью в деталях (день, время, кто)', 'Two messages, or all three with a wrong detail (a day, a time, who)'], ['Все три сообщения переданы точно, есть обращение и концовка', 'All three messages exactly, with a greeting and an ending']]),
      crit('reported', 'Пересказ построен верно', 'Reported speech is built correctly', [['Чужие слова повторены как есть, в кавычках, или с said me', 'The words are repeated as they were said, in quotes, or with said me'], ['Один пересказ верен, в остальных ошибка формы или порядка слов', 'One report is right; the others have a form or word-order mistake'], ['Все три вида пересказа есть, одна-две ошибки (шаг назад, порядок слов вопроса, to в просьбе)', 'All three kinds of report, with one or two slips (the step back, question order, to in a request)'], ['Утверждение, вопрос и просьба пересказаны верно, а слова о времени согласованы с днём, когда записку прочтут: в тот же день tomorrow остаётся tomorrow, на следующий день лучше назвать день недели', 'The statement, the question and the request are all right, and the time words fit the day the note is read: on the same day tomorrow stays tomorrow; the next day, name the day of the week']]),
      crit('range', 'Словарь и связность', 'Vocabulary and linking', [['Отдельные фразы без связи', 'Separate phrases, not linked'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Хотя бы две разные связки (also, so, because…) и два слова или фразовых глагола модуля', 'At least two different linking words (also, so, because…) and two words or phrasal verbs from the module'], ['Три и больше разных связок и три и больше слов модуля, все к месту', 'Three or more different linking words and three or more words from the module, all used correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in most sentences'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/** A short free answer for the module 5 check: pass on a colleague's voice message. */
export const WRITE_CHECK_M5: WriteTask = {
  id: 'en-b1.write.check-m5',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'В восемь утра коллега Дэн оставил голосовое сообщение для вашей начальницы Марты: «I’m stuck in traffic, so I’ll be about half an hour late. Can Marta start the meeting without me?» Марта пришла в десять. Передайте ей сообщение Дэна по-английски, от 25 до 60 слов, начав с Dan called this morning.',
    'At eight in the morning your colleague Dan left a voice message for your manager, Marta: “I’m stuck in traffic, so I’ll be about half an hour late. Can Marta start the meeting without me?” Marta comes in at ten. Pass Dan’s message on to her in English, 25 to 60 words, starting with Dan called this morning.',
  ),
  what: 'a short spoken-style message by a B1 learner passing on a colleague’s voice message (“I’m stuck in traffic, so I’ll be about half an hour late. Can Marta start the meeting without me?”) to the manager, in reported speech',
  minWords: 25,
  maxWords: 60,
  watch: 'reported',
  needs: [
    u('пересказ утверждения: said + форма на шаг назад (he said he would be late)', 'a reported statement: said + a form one step back (he said he would be late)', [SAID_BACK, SAID_STILL, SAYS_NOW], [SAID_D]),
    u('пересказ вопроса или просьбы: asked if you could или asked you to start', 'a reported question or request: asked if you could, or asked you to start', [ASKED_IF, ASKED_WH, ASK_TO, ASKS_NOW]),
  ],
  rubric: {
    id: 'write-check-m5',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('reported', 'Утверждение и вопрос пересказаны верно', 'The statement and the question are reported correctly', [['Слова Дэна повторены как есть или с said me', 'Dan’s words are repeated as they were said, or with said me'], ['Пересказ есть, но с ошибкой формы или порядка слов', 'There is a report, with a form or word-order mistake'], ['Утверждение пересказано верно, в пересказе вопроса ошибка', 'The statement is right; the reported question has a mistake'], ['И утверждение, и вопрос пересказаны верно', 'Both the statement and the question are reported correctly']]),
      crit('task', 'Всё передано', 'Everything is passed on', [['Сообщение не передано', 'The message is not passed on'], ['Передана одна часть: опоздание или вопрос', 'One part: the delay or the question'], ['Обе части, но неточно (сколько опоздает, почему)', 'Both parts, but not exactly (how late, why)'], ['Обе части точно: пробка, полчаса, просьба начать без него', 'Both parts exactly: traffic, half an hour, start without him']]),
      WRITE_MESSAGES.rubric.criteria[3],
    ],
  },
};
