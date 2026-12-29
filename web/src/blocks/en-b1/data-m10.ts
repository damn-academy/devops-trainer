// Learning material of module 10 (discussion): words, phrasal verbs of
// discussion, the dialogue drill, the role-play scenarios and the writing
// tasks. The English text is the target language; it is never translated by
// the interface switch. The clips are in the same audio manifest as modules
// 1 to 9 (audio.json).
//
// The story time of the course: a Monday in January. The owners of Emma's
// company want to close the office on Fridays, and Mrs Okafor asks the team
// what they think before she answers. George, who works at Lumen (modules 3,
// 7 and 8), argues with his manager Marta about the printed catalogue. The
// situations are half work (the Friday office, the catalogue, the weekly
// meeting) and half everyday life (a flatmate who wants a dog, a street
// without cars).

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { WriteTask } from '../../engine/lang/write';
import type { Scenario } from '../../engine/trainers/scenario';

export const WORDS_M10: LexItem[] = [
  { id: 'opinion#view', word: 'opinion', pos: 'noun', forms: ['opinions'], meaning: 'what you think about something', example: 'They’ve asked for our opinion before they decide.', audio: 'word-opinion', ru: 'мнение' },
  { id: 'agree#same-view', word: 'agree', pos: 'verb', forms: ['agreed', 'agreeing', 'agrees'], meaning: 'to have the same opinion as someone else', example: 'I agree with Omar up to a point.', audio: 'word-agree', ru: 'соглашаться' },
  { id: 'concentrate#attention', word: 'concentrate', pos: 'verb', forms: ['concentrated', 'concentrating', 'concentrates'], meaning: 'to give all your attention to what you are doing', example: 'My flat is tiny, and I can’t concentrate there.', audio: 'word-concentrate', ru: 'сосредоточиться' },
  { id: 'advantage#good-side', word: 'advantage', pos: 'noun', forms: ['advantages'], meaning: 'something good about a plan or a thing that helps you', example: 'There are advantages and drawbacks.', audio: 'word-advantage', ru: 'преимущество, плюс' },
  { id: 'drawback#bad-side', word: 'drawback', pos: 'noun', forms: ['drawbacks'], meaning: 'something bad about a plan or a thing, a problem it brings', example: 'The main drawback is for new people.', audio: 'word-drawback', ru: 'недостаток, минус' },
  { id: 'interrupt#cut-in', word: 'interrupt', pos: 'verb', forms: ['interrupted', 'interrupting', 'interrupts'], meaning: 'to start speaking while another person is still speaking', example: 'Sorry to interrupt, but could I just add something?', audio: 'word-interrupt', ru: 'перебивать' },
  { id: 'convinced#sure', word: 'convinced', pos: 'adjective', meaning: 'completely sure that something is true or right', example: 'I wasn’t completely convinced either way.', audio: 'word-convinced', ru: 'убеждённый, уверенный' },
  { id: 'trial#test', word: 'trial', pos: 'noun', forms: ['trials'], meaning: 'a short time when you try something new to see if it works', example: 'We’ll suggest a trial.', audio: 'word-trial', ru: 'пробный период, испытание' },
  { id: 'heating#warm', word: 'heating', pos: 'noun', meaning: 'the system that keeps a building warm', example: 'The company would save a lot on heating and electricity.', audio: 'word-heating', ru: 'отопление' },
  { id: 'compromise#middle', word: 'compromise', pos: 'noun', forms: ['compromises'], meaning: 'an agreement in which each side gets part of what it wants', example: 'It’s a fair compromise.', audio: 'word-compromise', ru: 'компромисс' },
];

export const PARTICLES_M10: ParticleMeaning[] = [
  // The meanings come in another order than the verbs, so matching them needs the meaning, not the position (persona Kamila).
  { id: 'out-end', particle: 'out', meaning: 'out: right to the end, until nothing is left', motion: 'empty' },
  { id: 'up-hold', particle: 'up', meaning: 'up from below: something holds an idea up so that it does not fall', motion: 'hold' },
  { id: 'across-gap', particle: 'across', meaning: 'across: over the gap between you and the listener, into their head', motion: 'in' },
  { id: 'up-raise', particle: 'up', meaning: 'up into view: everyone can now see it and talk about it', motion: 'up' },
  { id: 'round-to', particle: 'round to', meaning: 'round to: you turn round and arrive at another view', motion: 'back' },
  { id: 'forward-front', particle: 'forward', meaning: 'forward: to the front of the group, for everyone to look at', motion: 'away' },
  { id: 'in-middle', particle: 'in', meaning: 'in: into the middle of something that is going on', motion: 'in' },
  { id: 'along-with', particle: 'along with', meaning: 'along with: you move the same way as someone else', motion: 'away' },
];

export const PHRASAL_M10: PhrasalVerb[] = [
  { verb: 'bring up', meaning: 'up-raise', gloss: 'to start talking about a subject or a problem', example: 'Priya brought up one more problem.' },
  { verb: 'put forward', meaning: 'forward-front', gloss: 'to offer an idea or a plan for other people to think about', example: 'Emma put forward the idea of a trial.' },
  { verb: 'back up', meaning: 'up-hold', gloss: 'to show that what you say is true, with facts or examples', example: 'Can you back that up with some numbers?' },
  { verb: 'go along with', meaning: 'along-with', gloss: 'to accept a plan or an idea, even if you are not sure about it', example: 'I wasn’t sure, but I went along with the plan.' },
  { verb: 'come round to', meaning: 'round-to', gloss: 'to change your opinion and start to agree with an idea', example: 'Tom came round to the idea of a trial.' },
  { verb: 'cut in', meaning: 'in-middle', gloss: 'to interrupt someone who is speaking', example: 'Sorry to cut in, but the client is here.' },
  { verb: 'hear out', meaning: 'out-end', gloss: 'to listen to everything someone wants to say before you answer', example: 'Please hear me out before you decide.' },
  { verb: 'get across', meaning: 'across-gap', gloss: 'to make people understand an idea', example: 'A good example helps you get your point across.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M10: LexItem[] = [
  { id: 'bring-up#subject', word: 'bring up', pos: 'phrasal verb', forms: ['brought up', 'bringing up', 'brings up'], meaning: 'to start talking about a subject or a problem', example: 'Priya brought up one more problem.', audio: 'word-bring-up', ru: 'поднять (вопрос), заговорить о чём-то' },
  { id: 'put-forward#idea', word: 'put forward', pos: 'phrasal verb', forms: ['putting forward', 'puts forward'], meaning: 'to offer an idea or a plan for other people to think about', example: 'Emma put forward the idea of a trial.', audio: 'word-put-forward', ru: 'выдвинуть, предложить (идею)' },
  { id: 'back-up#support', word: 'back up', pos: 'phrasal verb', forms: ['backed up', 'backing up', 'backs up'], meaning: 'to show that what you say is true, with facts or examples', example: 'Can you back that up with some numbers?', audio: 'word-back-up', ru: 'подкрепить, подтвердить' },
  { id: 'go-along-with#accept', word: 'go along with', pos: 'phrasal verb', forms: ['went along with', 'going along with', 'goes along with', 'gone along with'], meaning: 'to accept a plan or an idea, even if you are not sure about it', example: 'I wasn’t sure, but I went along with the plan.', audio: 'word-go-along-with', ru: 'согласиться, принять (план)' },
  { id: 'come-round-to#change-view', word: 'come round to', pos: 'phrasal verb', forms: ['came round to', 'coming round to', 'comes round to'], meaning: 'to change your opinion and start to agree with an idea', example: 'Tom came round to the idea of a trial.', audio: 'word-come-round-to', ru: 'изменить мнение, прийти к согласию' },
  { id: 'cut-in#interrupt', word: 'cut in', pos: 'phrasal verb', forms: ['cutting in', 'cuts in'], meaning: 'to interrupt someone who is speaking', example: 'Sorry to cut in, but the client is here.', audio: 'word-cut-in', ru: 'вмешаться, перебить' },
  { id: 'hear-out#listen', word: 'hear out', pos: 'phrasal verb', forms: ['heard out', 'hearing out', 'hears out', 'hear me out'], meaning: 'to listen to everything someone wants to say before you answer', example: 'Please hear me out before you decide.', audio: 'word-hear-out', ru: 'выслушать до конца' },
  { id: 'get-across#explain', word: 'get across', pos: 'phrasal verb', forms: ['got across', 'getting across', 'gets across'], meaning: 'to make people understand an idea', example: 'A good example helps you get your point across.', audio: 'word-get-across', ru: 'донести (мысль)' },
];

export const PHRASAL_SENTENCES_M10: { text: string; answers: string[] }[] = [
  { text: 'I didn’t want to ___ money at dinner, but someone had to.', answers: ['bring up'] },
  { text: 'At the meeting, Rita ___ a new plan for the website.', answers: ['put forward', 'brought up'] },
  { text: 'That’s an interesting idea. Can you ___ your opinion with some numbers?', answers: ['back up'] },
  { text: 'I wasn’t sure about the plan, but in the end I decided to ___ the others.', answers: ['go along with'] },
  { text: 'Dan didn’t like the idea at first, but he ___ it after a week.', answers: ['came round to', 'came around to'] },
  { text: 'Sorry to ___, but the client is waiting on the phone.', answers: ['cut in'] },
  { text: 'I know you don’t agree yet, but please ___ before you say no.', answers: ['hear me out', 'hear us out'] },
  { text: 'She explained her idea three times, but she still couldn’t ___: nobody understood what she meant.', answers: ['get it across', 'get her point across', 'get the idea across', 'get her idea across', 'get her message across', 'get the point across', 'get the message across'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (don't → do not, I'd → i had; I'm and it's
// stay as they are), as grade.ts replyText makes it.
const u = (ru: string, en: string, re: RegExp[], raw: RegExp[] = []) => ({ label: { ru, en }, re, raw });
/** An opinion: I think, I don't think, in my opinion, if you ask me, it seems to me. */
export const OPINION = /\b(i (really |honestly |personally |still |also )?(think|believe|feel|suppose|guess|would say|had say)|i do not (really )?think|in my (view|opinion)|if you ask me|as i see it|personally|it seems to me|from my point of view|to my mind|(i am|i'm) (sure|convinced|certain|not (so |really |completely )?(sure|convinced))|my (view|opinion) is)\b/;
/** A reason: because, since, the main reason is, that's why. */
export const REASON = /\b(because|since|the (main |only |real |other )?reason|that is why|that's why|so that|due to|as a result)\b/;
/** An example: for example, for instance, such as, take … for example. */
export const EXAMPLE = /\b(for example|for instance|such as|take [a-z' ]{1,40} for example|like when|e g)\b/;
/** Agreeing: I agree, exactly, that's true, good point, so do I. */
export const AGREE = /\b(i (completely |totally |fully |really |partly |also |do |still )?agree|(i am|i'm) with you|exactly|absolutely(?! not\b)|(that is|that's) (true|right|so true|a (good|fair|great) point)|good point|fair point|fair enough|(you are|you're) (right|absolutely right)|i could not agree more|so do i|neither do i|me too)\b/;
/**
 * Disagreeing or doubting itself: I don't think, I'm not sure, I'm afraid I
 * don't agree. A soft opener alone (I see what you mean, up to a point, I'm
 * afraid) is not here: it prepares a disagreement but does not say it.
 */
export const DISAGREE = /\b(i (do not|really do not) (really |quite |completely |fully )?agree|i disagree|i cannot (really )?agree|(i am|i'm) not (so |really |completely |quite |totally )?(sure|convinced)|(i am|i'm) afraid (i|that|it|this|we|not)|i do not (really )?think|i would not say|not (really |so )?sure about that|i am against|i do not like (the|this|that) idea)\b/;
/** A negative view said plainly, which also disagrees: I think it's a bad idea, that won't work. */
export const NEG_VIEW = /\b(i think (it is|it's|that is|that's|this is|it will be|it would be) (a )?(bad|terrible|wrong|not|too|mistake)|(it|that|this) (will|would) not work|(it|that|this) is not a good idea)\b/;
/** A polite opener before a disagreement: what you understand or accept comes first. */
export const SOFT_OPEN = /\b(i see what you mean|i see your point|i take your point|i know what you mean|i understand|(that is|that's) (a (good|fair) point|true)|good point|fair point|up to a point|(i am|i'm) not (so |really |completely )?sure|(i am|i'm) afraid)\b/;
/** A suggestion as a question or with a modal: wouldn't it be better, couldn't we, how about, we could. */
export const SUGGEST = /\b((would|could|should) not (it|we|that|you)|is not it (better|easier|a good idea)|(could|might|may) (we|it|that)|(how|what) about|why do not we|would it be|do not you think|it (might|would) be (better|easier|a good idea)|i (would|had) suggest|we (could|might))\b/;
/** Interrupting politely: sorry to interrupt, can I just add something. */
export const INTERRUPT = /\b(sorry (to interrupt|for interrupting|to cut in|to jump in)|(can|could|may) i (just )?(add|say|come in|interrupt|ask|cut in)|if i (could|can|may) (just )?(add|say|come in)|excuse me|sorry (but )?(can|could|may) i)\b/;
/** Summing up: so, to sum up; in short; overall; so the plan is. */
export const SUMUP = /\b(to sum (it |this |everything )?up|summing up|in short|overall|all in all|to summari[sz]e|in conclusion|so we agree|so what we are saying|so the plan is|let me sum up|to conclude|on balance)\b/;
/**
 * Politely accepting one point of the other side before you answer it: I see
 * what you mean, That's a good point, I can see why. A text that calls the
 * other person wrong or their idea nonsense does not count, whatever follows.
 */
const ACCEPT_POINT = String.raw`(i see what you mean|i see your point|i take your point|i know what you mean|i understand (why|what you mean|your point)|i can (see|understand) why|(that is|that's|it is|it's) (a )?(good|fair|valid) point|good point|fair point|you have a point|(that is|that's) true|(it is|it's) true that|you are right (that|about)|i agree (with you )?up to a point)`;
export const ACCEPT = new RegExp(String.raw`^(?!.*\b(you are (wrong|not right)|you're (wrong|not right)|(that is|that's|this is|it is|it's) (nonsense|rubbish|stupid|a stupid idea|a silly idea))\b).*\b${ACCEPT_POINT}\b`);

/** The other side of the question, in a written text: on the other hand, although, some people think. */
export const OTHER_SIDE = /\b(on the other hand|although|though|even though|some people (say|think|believe|feel)|other people (say|think)|others (say|think)|i (can )?see why|i understand why|(it is|it's) true that|of course|admittedly|however|while some)\b/;

/** The same for the replies a learner pastes without an AI: lower case, straight apostrophes. */
const OPINION_SELF = /\b(i think|i don't think|i do not think|in my opinion|in my view|if you ask me|as i see it|personally|it seems to me|i'm not sure|i am not sure|i agree|i don't agree|i disagree|i see what you mean|good point|that's true)\b/;
const REASON_SELF = /\b(because|since|the reason|that's why|for example|for instance)\b/;

export const DIALOGUE_M10: DialogueLine[] = [
  { clip: 'dlg-m10-01', speaker: 'marta', text: 'George, the owners want to stop printing the catalogue and only put it online. What do you think?' },
  { clip: 'dlg-m10-02', speaker: 'george', text: 'I see what you mean, but I don’t think it’s a good idea.', keys: ['see', 'mean', 'think', 'idea', 'sure', 'agree', 'catalogue', 'online', 'printing', 'point'], units: [
    u('мягкое начало несогласия: I see what you mean, That’s a good point, I’m not sure', 'a soft start before you disagree: I see what you mean, That’s a good point, I’m not sure', [SOFT_OPEN]),
    u('само несогласие: I don’t think, I’m not sure, I’m afraid I don’t agree', 'the disagreement itself: I don’t think, I’m not sure, I’m afraid I don’t agree', [DISAGREE, NEG_VIEW]),
  ] },
  { clip: 'dlg-m10-03', speaker: 'marta', text: 'Why not? Printing is very expensive.' },
  { clip: 'dlg-m10-04', speaker: 'george', text: 'Because a lot of our customers don’t use the website. For example, the lamp shop in town only orders from the paper catalogue.', keys: ['customers', 'website', 'example', 'shop', 'paper', 'catalogue', 'orders', 'online', 'clients', 'people'], units: [
    u('причина: because, since, the main reason is', 'a reason: because, since, the main reason is', [REASON]),
    u('пример: for example, for instance, such as', 'an example: for example, for instance, such as', [EXAMPLE]),
  ] },
  { clip: 'dlg-m10-05', speaker: 'marta', text: 'That’s a good point, but we could send them a link and—' },
  { clip: 'dlg-m10-06', speaker: 'george', text: 'Sorry to interrupt, but could I just add something?', keys: ['sorry', 'interrupt', 'excuse', 'just', 'something', 'moment', 'quick', 'point'], units: [
    u('вежливое вступление, когда перебиваете: Sorry to interrupt, Can I just add something?', 'a polite way to interrupt: Sorry to interrupt, Can I just add something?', [INTERRUPT]),
  ] },
  { clip: 'dlg-m10-07', speaker: 'marta', text: 'Of course. Go ahead.' },
  { clip: 'dlg-m10-08', speaker: 'george', text: 'Wouldn’t it be better to print fewer copies, only for our best customers?', keys: ['print', 'fewer', 'copies', 'customers', 'better', 'catalogue', 'small', 'shops'], units: [
    u('предложение в виде вопроса или с could: Wouldn’t it be better…? Couldn’t we…? We could…', 'a suggestion as a question or with could: Wouldn’t it be better…? Couldn’t we…? We could…', [SUGGEST]),
  ] },
  { clip: 'dlg-m10-09', speaker: 'marta', text: 'Hmm. That might work. Do you agree with the owners about anything?' },
  { clip: 'dlg-m10-10', speaker: 'george', text: 'Yes, I agree that the website needs to be better. It’s quite hard to find things on it.', keys: ['website', 'agree', 'better', 'find', 'online', 'owners', 'site', 'true'], units: [
    u('согласие: I agree, That’s true, You’re right', 'agreeing: I agree, That’s true, You’re right', [AGREE]),
  ] },
  { clip: 'dlg-m10-11', speaker: 'marta', text: 'Fair enough. So what shall I tell them?' },
  { clip: 'dlg-m10-12', speaker: 'george', text: 'So, to sum up: we print fewer copies, and we make the website better.', keys: ['sum', 'print', 'fewer', 'copies', 'website', 'plan', 'better', 'catalogue', 'short'], units: [
    u('итог: so, to sum up; in short; so the plan is', 'a summary: so, to sum up; in short; so the plan is', [SUMUP]),
  ] },
];

export const SPEAKERS_M10 = { marta: 'Marta', george: bi('Вы', 'You') };

export const MEETING_SCENARIO: Scenario = {
  id: 'en-b1.team-meeting',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Hannah', 'meeting', 'meetings', 'monday', 'chat', 'update', 'updates', 'written', 'write', 'team', 'talk', 'talking', 'time', 'questions', 'problems', 'people', 'week', 'idea', 'plan', 'trial', 'office', 'call', 'online', 'messages', 'colleagues', 'work', 'project', 'projects', 'agree', 'opinion', 'think', 'point', 'sum', 'because', 'example', 'sure', 'mean', 'better', 'hour', 'long', 'short', 'minutes', 'new', 'remote', 'read', 'quick', 'face', 'together', 'decide', 'suggest', 'month'],
  title: bi('Нужна ли еженедельная планёрка', 'Do we need the weekly meeting?'),
  task: bi('Руководитель вашей команды Ханна предлагает отменить планёрку по понедельникам и вместо неё писать короткие отчёты в чате команды. Она хочет услышать ваше мнение. Скажите, согласны вы или нет, объясните почему и приведите пример. Ханна будет говорить много, поэтому хотя бы раз вежливо вступите со своим замечанием, не дожидаясь её вопроса (Sorry to interrupt, but…), а в конце подведите итог тому, о чём вы договорились. Вам понадобятся I think или in my opinion, вежливое несогласие (I see what you mean, but…), because и for example, вежливое вмешательство (Sorry to interrupt, but…) и итог (So, to sum up…).', 'Your team leader, Hannah, wants to stop the Monday team meeting and ask everyone to write short updates in the team chat instead. She wants your opinion. Say whether you agree or not, explain why and give an example. Hannah talks a lot, so at least once come in politely with your own point without waiting for her question (Sorry to interrupt, but…), and at the end sum up what you have agreed. You will need I think or in my opinion, a polite way to disagree (I see what you mean, but…), because and for example, a polite interruption (Sorry to interrupt, but…) and a summary (So, to sum up…).'),
  character: 'Hannah, the learner’s team leader in her forties, energetic and a little talkative. She likes new ideas and is ready to change her mind if she hears good reasons.',
  goal: 'Discuss your idea of replacing the Monday team meeting with short written updates in the team chat. Ask for the learner’s opinion, so the learner gives it with I think, in my opinion or I don’t think. Give your own reasons (meetings take too long, people can read updates when they want), and disagree with one of the learner’s points politely, so the learner answers with a reason and an example. Once, speak for a long time, two or three sentences, and leave a natural place for the learner to interrupt politely (Sorry to interrupt, but…). Accept good reasons. At the end, ask the learner to sum up what you have agreed, so the learner says something like “So, to sum up, we keep a short meeting and write updates too.”',
  limits: 'Level B1: everyday office vocabulary, sentences of up to 15 words, no idioms beyond common ones. Model polite discussion language in your own turns (I see what you mean, but…; That’s a good point; Wouldn’t it be better to…?).',
  opening: 'Thanks for joining me. I have an idea: what if we stopped the Monday meeting and just wrote updates in the chat? What do you think?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'I see what you mean. But our meetings often take an hour, and half of it is not about my work. Why do you think we still need it?',
    'That’s a good point, but people can read the chat when they want. Wouldn’t that save time for everyone?',
    'Hmm, what about the new people on the team? How would they ask their questions?',
    'OK, I think I can see why you are worried. What would you suggest?',
    'Good. So could you sum up what we have agreed?',
    'Great, thanks. Let’s try it and talk again in a month.',
  ],
  watch: 'opinion',
  variations: [
    'Be in a hurry: ask for the learner’s opinion and one reason, then ask them to sum up.',
    'Say that another team already tried written updates and loved them, and ask whether the learner would like to try it for a month.',
    'Mention that some people never read the chat, and ask what the learner would do about that.',
  ],
  criteria: [
    { id: 'opinion', title: bi('Вы высказываете мнение и объясняете его', 'You give an opinion and explain it'), rubric: '0: no opinion, or be + agree (I am agree); 1: an opinion with no reason; 2: an opinion with a reason, one slip; 3: I think / in my opinion / I don’t think + a reason with because or since + an example (for example, for instance), no slips.' },
    { id: 'polite', title: bi('Вы соглашаетесь и возражаете вежливо', 'You agree and disagree politely'), rubric: '0: blunt disagreement (You are wrong; No.) or no reaction to Hannah’s points; 1: agrees or disagrees with one bare word; 2: one polite form (I see what you mean, but…; That’s a good point, but…); 3: polite agreement and disagreement, with softeners (I’m not sure; might; Wouldn’t it be better to…?).' },
    { id: 'turns', title: bi('Вы вступаете в разговор вежливо', 'You take your turn politely'), rubric: '0: no attempt to come in, or a rude one (Stop, listen to me); 3: interrupts politely (Sorry to interrupt, but…; Can I just add something?) or keeps the turn politely (Could I just finish?).' },
    { id: 'sumup', title: bi('Вы подводите итог', 'You sum up'), rubric: '0: no summary; 3: a short summary of the agreement (So, to sum up…; So we agree that…).' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('мнение, согласие или вежливое несогласие: I think, I don’t think, I agree, I see what you mean', 'an opinion, agreement or polite disagreement: I think, I don’t think, I agree, I see what you mean'), re: OPINION_SELF },
    { label: bi('причина или пример: because, since, for example', 'a reason or an example: because, since, for example'), re: REASON_SELF },
  ],
};

/** The same skill at home: a flatmate who wants a dog. */
export const DOG_SCENARIO: Scenario = {
  id: 'en-b1.flat-dog',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Sam', 'dog', 'dogs', 'puppy', 'pet', 'pets', 'cat', 'flat', 'landlord', 'walk', 'walks', 'walking', 'park', 'garden', 'work', 'time', 'money', 'food', 'vet', 'noise', 'barking', 'allergic', 'hair', 'clean', 'cleaning', 'holiday', 'holidays', 'idea', 'trial', 'agree', 'opinion', 'think', 'week', 'weekend', 'morning', 'evening', 'small', 'big', 'friend', 'neighbours', 'rules', 'plan', 'compromise', 'puppies', 'home', 'nobody', 'alone', 'office', 'lunch', 'lunchtime', 'cousin', 'ready', 'busy', 'ask', 'tomorrow', 'night', 'day', 'all day', 'tired', 'mess', 'sofa', 'because', 'example', 'sure', 'mean', 'better', 'yes', 'idea', 'first', 'look after', 'responsible', 'expensive', 'cost'],
  title: bi('Заводить ли собаку', 'Shall we get a dog?'),
  task: bi('Вы снимаете квартиру вместе с другом Сэмом, и Сэм очень хочет завести собаку. Вы не уверены, что это хорошая идея. Выслушайте Сэма, скажите, с чем вы согласны, а с чем нет, объясните почему и приведите пример. Возражайте мягко, а в конце договоритесь о решении, которое устроит обоих, и подведите итог. Вам понадобятся I think или I don’t think, I agree, вежливое несогласие (I see what you mean, but…; I’m not sure), because и for example, предложение в виде вопроса (Wouldn’t it be better to…?) и итог (So, to sum up…).', 'You share a flat with your friend Sam, and Sam really wants to get a dog. You are not sure it is a good idea. Listen to Sam, say what you agree with and what you don’t, explain why and give an example. Disagree gently, and at the end agree on a plan that works for you both, then sum it up. You will need I think or I don’t think, I agree, a polite way to disagree (I see what you mean, but…; I’m not sure), because and for example, a suggestion as a question (Wouldn’t it be better to…?) and a summary (So, to sum up…).'),
  character: 'Sam, the learner’s cheerful flatmate in their late twenties, who grew up with dogs and gets very excited about the idea. Sam listens to reasons but hates a flat “no”.',
  goal: 'Persuade the learner to get a dog together. Give your reasons one by one (a dog is great company, you would walk more, the park is near), and ask what the learner thinks, so the learner gives an opinion with a reason and an example. When the learner disagrees, do not give up at once: answer one of their points, so the learner has to disagree politely again (I see what you mean, but…; I’m not sure that…). Accept a compromise if the learner suggests one (looking after a friend’s dog for a weekend first, asking the landlord, a smaller dog). At the end ask “So what do we do?”, so the learner sums up the plan.',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Model discussion language in your own turns (In my opinion…; That’s a good point, but…; Don’t you think…?).',
  opening: 'Guess what! My cousin’s dog has had puppies, and she says we can have one. I think it’s a brilliant idea. What do you think?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Really? But a dog is great company, and we would both walk more. Why don’t you like the idea?',
    'I see what you mean, but the park is only five minutes away. Who do you think would walk it at lunchtime?',
    'That’s true, I suppose. But what about the landlord? Don’t you think he might say yes?',
    'OK, that sounds fair. What should we do first?',
    'So, can you sum up what we have decided?',
    'Deal! Let’s talk to the landlord first, and then I’ll call my cousin.',
  ],
  watch: 'opinion',
  variations: [
    'Say that you would do all the walks yourself, and ask whether that changes the learner’s mind.',
    'Admit that the landlord might say no, and ask the learner what you should do.',
  ],
  criteria: [
    { id: 'opinion', title: bi('Вы высказываете мнение и объясняете его', 'You give an opinion and explain it'), rubric: '0: no opinion, or be + agree (I am not agree); 3: I don’t think it’s a good idea, because we both work all day. For example, who would walk the dog at lunchtime?' },
    { id: 'polite', title: bi('Вы возражаете мягко', 'You disagree gently'), rubric: '0: a flat no or no reaction to Sam’s reasons; 3: I see what you mean, but…; That’s true, but…; I’m not sure we have enough time.' },
    { id: 'compromise', title: bi('Вы ищете решение, которое устроит обоих', 'You look for a plan you both accept'), rubric: '0: no suggestion; 3: Wouldn’t it be better to look after your cousin’s dog for a weekend first?; We could ask the landlord.' },
    { id: 'sumup', title: bi('Вы подводите итог', 'You sum up'), rubric: '0: no summary; 3: So, to sum up: we ask the landlord, and we try it for a weekend first.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
  minTurns: 3,
  selfNeeds: [
    { label: bi('мнение, согласие или вежливое несогласие: I think, I don’t think, I agree, I see what you mean', 'an opinion, agreement or polite disagreement: I think, I don’t think, I agree, I see what you mean'), re: OPINION_SELF },
    { label: bi('причина или пример: because, since, for example', 'a reason or an example: because, since, for example'), re: REASON_SELF },
  ],
};

// ── Writing tasks, checked by the learner's own AI with a rubric ──────────────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });

export const WRITE_OPINION: WriteTask = {
  id: 'en-b1.write.opinion',
  cefr: 'B1',
  title: bi('Своё мнение: за и против', 'Your opinion: for and against'),
  brief: bi(
    'Выберите одну из двух ситуаций и напишите по-английски текст от 90 до 150\u00a0слов. Первая ситуация рабочая: руководство вашей компании спрашивает сотрудников, стоит ли разрешить всем работать из дома два дня в неделю, и собирает ответы на внутреннем сайте. Вторая ситуация домашняя: на форуме вашего района жители обсуждают, не закрыть ли вашу улицу для машин по воскресеньям, чтобы там могли гулять и играть дети. В обеих ситуациях скажите, что вы думаете (I think, in my opinion), объясните почему (because, since, the main reason is), приведите пример (for example, for instance), покажите, что понимаете доводы тех, кто думает иначе (some people think…, on the other hand, although), и закончите выводом (so, to sum up; overall).',
    'Choose one of two situations and write a text in English, 90 to 150 words. Situation one is at work: your company’s management is asking staff whether everyone should be allowed to work from home two days a week, and they are collecting answers on the company’s internal website. Situation two is at home: on your neighbourhood forum, people are discussing whether to close your street to cars on Sundays so that children can walk and play there. In both, say what you think (I think, in my opinion), explain why (because, since, the main reason is), give an example (for example, for instance), show that you understand the other side (some people think…, on the other hand, although), and end with a conclusion (so, to sum up; overall).',
  ),
  what: 'a short opinion text by a B1 learner of English, with an opinion, a reason, an example, the other side of the question and a conclusion',
  minWords: 90,
  maxWords: 150,
  words: [...WORDS_M10, ...PHRASAL_WORDS_M10].map((w) => w.word),
  watch: 'opinion',
  needs: [
    u('мнение: I think, I don’t think, in my opinion, if you ask me', 'an opinion: I think, I don’t think, in my opinion, if you ask me', [OPINION]),
    u('причина: because, since, the main reason is', 'a reason: because, since, the main reason is', [REASON]),
    u('пример: for example, for instance, such as', 'an example: for example, for instance, such as', [EXAMPLE]),
    u('противоположное мнение: some people think, on the other hand, although, however', 'the other side: some people think, on the other hand, although, however', [OTHER_SIDE]),
    u('вывод: so, to sum up; overall; all in all; on balance', 'a conclusion: so, to sum up; overall; all in all; on balance', [SUMUP, /\b(for these reasons|all things considered|in the end)\b/]),
  ],
  rubric: {
    id: 'write-opinion',
    title: bi('Рубрика письменного задания', 'Writing rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Текст отвечает на вопрос и доказывает мнение', 'The text answers the question and argues a position', [['Мнения нет, или текст не о ситуации задания', 'No opinion, or the text is not about the task'], ['Мнение есть, но без причин и примеров', 'An opinion with no reasons or examples'], ['Мнение с причиной и примером, но противоположное мнение или вывод пропущены', 'An opinion with a reason and an example, but the other side or the conclusion is missing'], ['Мнение, причины, пример, противоположное мнение и вывод, который следует из сказанного', 'An opinion, reasons, an example, the other side and a conclusion that follows from them']]),
      crit('language', 'Язык обсуждения', 'The language of discussion', [['Ни одного оборота для мнения, причины или примера', 'No phrases for an opinion, a reason or an example'], ['Одни и те же два-три оборота или ошибки, которых платформа не ловит: agree on вместо agree with, So do I после отрицательной фразы', 'The same two or three phrases, or slips the platform does not catch: agree on for agree with, So do I after a negative sentence'], ['Разные обороты для мнения, причины и примера, одна-две ошибки', 'Different phrases for the opinion, the reason and the example, one or two slips'], ['Разные обороты для каждой части, противоположное мнение изложено вежливо (I can see why…, although), ошибок нет', 'Different phrases for each part, the other side shown politely (I can see why…, although), no slips']]),
      crit('range', 'Словарь и связность', 'Vocabulary and linking', [['Отдельные фразы без связи', 'Separate phrases, not linked'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Хотя бы три разные связки (because, however, so…) и два слова или фразовых глагола модуля', 'At least three different linking words (because, however, so…) and two words or phrasal verbs from the module'], ['Четыре и больше разных связок и три и больше слов модуля, все к месту', 'Four or more different linking words and three or more words from the module, all used correctly']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл непонятен больше чем в одном месте', 'The meaning is unclear in more than one place'], ['Ошибка почти в каждом предложении', 'A mistake in most sentences'], ['Ошибки в некоторых предложениях, но смысла ни одна не меняет', 'Mistakes in some sentences; none changes the meaning'], ['Не больше одной мелкой ошибки', 'At most one small mistake']]),
    ],
  },
};

/**
 * Passing on a discussion (mediation): the learner reads the notes of a
 * meeting they took part in and writes an English summary for a colleague who
 * missed it. In the Russian interface the notes are Russian, so the learner
 * carries the content from one language into the other; the English interface
 * never quotes Russian, so there the notes are English and the learner turns
 * them into a message of their own.
 */
const WHO = String.raw`(nina|leo|ana|kofi|she|he|they|everyone|nobody|most of us|we)`;
export const WRITE_RELAY: WriteTask = {
  id: 'en-b1.write.relay-m10',
  cefr: 'B1',
  title: bi('Перескажите обсуждение коллеге', 'Pass on a discussion'),
  brief: bi(
    'Ваш коллега Дэн был в отпуске и пропустил совещание, на котором команда решала, где провести летний праздник. Вот ваши записи. Нина за поездку на теплоходе, как в прошлом году: тогда всем понравилось. Лео против теплохода: это слишком дорого, в прошлом году на поездку ушла половина бюджета на праздники. Ана отчасти согласна с Лео и предлагает пикник в парке у офиса, потому что туда можно прийти с детьми. Кофи не уверен насчёт пикника, потому что может пойти дождь, но согласится, если будет навес. Решили так: пикник в парке 20 июня, Кофи бронирует навес, Нина рассылает приглашения. Напишите Дэну по-английски сообщение от 60 до 110\u00a0слов: кто что думал и почему и что в итоге решили. Пишите своими словами, а не переводите каждую фразу: Nina thought…, Leo wasn’t sure…, because…, In the end we decided… / So, to sum up…',
    'Your colleague Dan was on holiday and missed the meeting where the team decided where to have the summer party. Here are your notes. Nina: for a boat trip again, like last year, because everyone loved it. Leo: against the boat, because it is too expensive; last year it took half the party budget. Ana: partly agrees with Leo; suggests a picnic in the park next to the office, because people can bring their children. Kofi: not sure about a picnic, because it might rain, but happy if there is a shelter. Decision: a picnic in the park on 20 June; Kofi books a shelter, Nina sends the invitations. Write Dan a message in English, 60 to 110 words: who thought what and why, and what you decided in the end. Use full sentences of your own, not the notes: Nina thought…, Leo wasn’t sure…, because…, In the end we decided… / So, to sum up…',
  ),
  what: 'a short message by a B1 learner who passes on a team discussion to a colleague who missed it: who thought what, their reasons, and the decision',
  minWords: 60,
  maxWords: 110,
  words: [...WORDS_M10, ...PHRASAL_WORDS_M10].map((w) => w.word),
  watch: 'opinion',
  needs: [
    u('кто что думал: Nina thought…, Leo said…, Ana suggested…', 'who thought what: Nina thought…, Leo said…, Ana suggested…', [new RegExp(String.raw`\b${WHO} (really |also |still |first |only |partly )?(thinks|thought|said|says|felt|feels|believes|believed|suggested|suggests|wanted|wants|agreed|agrees|disagreed|disagrees|preferred|prefers|pointed out|argued|was (not |worried|against|for|happy|sure)|is (not |worried|against|for|happy|sure)|was not sure|did not (like|want|agree)|does not (like|want|agree)|liked|likes|put forward|brought up|came round to|went along with)\b`)]),
    u('причина: because, since, as', 'a reason: because, since, as', [REASON, /\b(as|so) (it|the|we|they|there|people|everyone|last year)\b/]),
    u('решение: In the end we decided…, So, to sum up…, We agreed…', 'the decision: In the end we decided…, So, to sum up…, We agreed…', [SUMUP, /\b(we|they|the team|everyone) (all )?(decided|agreed|chose|are going to|will)\b|\b(the decision|in the end|finally)\b/]),
  ],
  rubric: {
    id: 'write-relay-m10',
    title: bi('Рубрика пересказа', 'Summary rubric'),
    pass: 2,
    criteria: [
      crit('content', 'Всё важное передано', 'Everything important is passed on', [['Неясно, о чём было совещание и что решили', 'It is not clear what the meeting was about or what was decided'], ['Решение есть, но мнения участников пропущены', 'The decision is there, but the people’s views are missing'], ['Мнения и решение есть, но одна причина или одно поручение потеряны', 'The views and the decision are there, but one reason or one task is lost'], ['Мнения всех четырёх участников с причинами, решение и кто что делает', 'All four people’s views with their reasons, the decision and who does what']]),
      crit('reporting', 'Чужие мнения переданы своими словами', 'Other people’s views in your own words', [['Записи переписаны как есть, без связных предложений', 'The notes are copied as they are, not as sentences'], ['Предложения есть, но мнения переданы одним глаголом said', 'There are sentences, but every view is reported with said'], ['Разные глаголы (thought, suggested, wasn’t sure, agreed), одна-две ошибки', 'Different verbs (thought, suggested, wasn’t sure, agreed), one or two slips'], ['Разные глаголы и обороты мнения, частичное согласие передано точно (partly agreed, up to a point), ошибок нет', 'Different verbs and opinion phrases, partial agreement reported exactly (partly agreed, up to a point), no slips']]),
      crit('order', 'Сообщение легко читать', 'The message is easy to follow', [['Сведения перемешаны, их трудно связать', 'The points are mixed up and hard to connect'], ['Из связок только and и but', 'Only “and” and “but” link the ideas'], ['Мнения идут по порядку, а решение стоит в конце', 'The views come in order, and the decision is at the end'], ['Мнения по порядку, связки (because, but, so, in the end) и короткое приветствие и окончание для Дэна', 'The views in order, linking words (because, but, so, in the end), and a short greeting and ending for Dan']]),
      WRITE_OPINION.rubric.criteria[3],
    ],
  },
};

/** A short free answer for the module 10 check: a reply in the house chat about a bike shed, a situation the lessons do not use. */
export const WRITE_CHECK_M10: WriteTask = {
  id: 'en-b1.write.check-m10',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Сосед написал в общем чате дома: «I think we should stop keeping bikes in the hallway and build a bike shed in the yard. Every flat would pay a share». Ответьте ему по-английски, от 40 до 80\u00a0слов. Скажите, согласны вы или нет, объясните почему, приведите пример и вежливо признайте хотя бы один довод соседа (I see what you mean, but…; That’s a good point, but…), а не начинайте с того, что он неправ.',
    'A neighbour has written in your building’s group chat: “I think we should stop keeping bikes in the hallway and build a bike shed in the yard. Every flat would pay a share.” Reply in English, 40 to 80 words. Say whether you agree or not, explain why, give an example, and politely accept at least one of your neighbour’s points (I see what you mean, but…; That’s a good point, but…) instead of telling them they are wrong.',
  ),
  what: 'a short reply by a B1 learner in a building’s group chat, agreeing or disagreeing with a reason and an example and accepting one point of the other side politely',
  minWords: 40,
  maxWords: 80,
  watch: 'opinion',
  needs: [
    u('согласие, несогласие или мнение: I agree, I don’t think, in my opinion', 'agreeing, disagreeing or an opinion: I agree, I don’t think, in my opinion', [AGREE, DISAGREE, OPINION]),
    // A reason and an example are two lines, so the learner sees which of the two is missing (persona Denis, round of module 10).
    u('причина: because, since, the main reason is, that’s why', 'a reason: because, since, the main reason is, that’s why', [REASON]),
    u('пример: for example, for instance, such as', 'an example: for example, for instance, such as', [EXAMPLE]),
    u('вежливое признание довода соседа: I see what you mean, but; That’s a good point, but; без You are wrong', 'politely accepting your neighbour’s point: I see what you mean, but; That’s a good point, but; no You are wrong', [ACCEPT]),
  ],
  rubric: {
    id: 'write-check-m10',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      crit('language', 'Обороты спора построены верно', 'The discussion phrases are correct', [['Ни одного верного оборота для мнения, согласия или несогласия', 'No correct phrase for an opinion, agreeing or disagreeing'], ['Верные обороты есть, но несогласие звучит резко или с ошибками, которых платформа не ловит (agree on вместо agree with, неверное So do I)', 'There are correct phrases, but the disagreement sounds blunt or has slips the platform does not catch (agree on for agree with, a wrong So do I)'], ['Обороты верны и несогласие смягчено одним средством', 'The phrases are correct, and the disagreement is softened once'], ['Обороты верны и разнообразны, несогласие смягчено (I’m not sure, might, a question instead of an order)', 'The phrases are correct and varied, and the disagreement is softened (I’m not sure, might, a question instead of an order)']]),
      crit('task', 'Ответ соседу', 'The reply to the neighbour', [['Нет ни мнения, ни причины', 'No opinion and no reason'], ['Мнение без причины', 'An opinion with no reason'], ['Мнение с причиной, но без примера или без признания довода', 'An opinion with a reason, but no example or no accepted point'], ['Мнение, причина, пример и вежливо признанный довод соседа', 'An opinion, a reason, an example and one of the neighbour’s points accepted politely']]),
      WRITE_OPINION.rubric.criteria[3],
    ],
  },
};
