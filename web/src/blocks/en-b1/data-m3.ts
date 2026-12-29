// Learning material of module 3 (processes): words, phrasal verbs of making
// things, the dialogue drill and the role-play scenario. The English text is
// the target language; it is never translated by the interface switch. The
// clips are in the same audio manifest as modules 1 and 2 (audio.json).
//
// The story time of the course: module 1 is set in November (Emma moved to
// Lisbon in March, George in September); module 3 follows in the same
// November. Emma visits a tile workshop in the old town, and George, who
// works at Lumen, a small company that designs and makes lamps, shows her
// round his workshop.

import { bi, type Bi } from '../../core/i18n';
import type { DialogueLine } from '../../engine/lang/dialogue';
import type { LexItem } from '../../engine/lang/lexicon';
import type { ParticleMeaning, PhrasalVerb } from '../../engine/lang/phrasal';
import type { Scenario } from '../../engine/trainers/scenario';
import type { WriteTask } from '../../engine/lang/write';

export const WORDS_M3: LexItem[] = [
  { id: 'workshop#room', word: 'workshop', pos: 'noun', forms: ['workshops'], meaning: 'a room or building where things are made or repaired by hand or with tools', example: 'Last Saturday I visited a small tile workshop.', audio: 'word-workshop', ru: 'мастерская' },
  { id: 'clay#earth', word: 'clay', pos: 'noun, uncountable', meaning: 'heavy, soft earth that becomes hard when it is heated; tiles and pots are made from it', example: 'The clay is pressed into a wooden mould.', audio: 'word-clay', ru: 'глина' },
  { id: 'mould#shape', word: 'mould', pos: 'noun', forms: ['moulds', 'mold', 'molds'], meaning: 'a hollow container that gives a soft material its shape when it becomes hard', example: 'Each tile is shaped in a wooden mould.', audio: 'word-mould', ru: 'форма (для глины, теста или отливки)' },
  { id: 'kiln#oven', word: 'kiln', pos: 'noun', forms: ['kilns'], meaning: 'a very hot oven in which clay is baked until it becomes hard', example: 'The tiles are fired in a kiln.', audio: 'word-kiln', ru: 'печь для обжига' },
  { id: 'pattern#design', word: 'pattern', pos: 'noun', forms: ['patterns'], meaning: 'a design of lines, shapes or colours that is repeated', example: 'The patterns are copied from old designs.', audio: 'word-pattern', ru: 'узор' },
  { id: 'by-hand#not-machine', word: 'by hand', pos: 'phrase', meaning: 'by a person, not by a machine', example: 'The tiles are still made by hand.', audio: 'word-by-hand', ru: 'вручную' },
  { id: 'process#steps', word: 'process', pos: 'noun', forms: ['processes'], meaning: 'a series of steps that you follow to make or do something', example: 'The whole process takes about a month.', audio: 'word-process', ru: 'процесс' },
  { id: 'produce#make', word: 'produce', pos: 'verb', forms: ['produced', 'producing', 'produces'], meaning: 'to make something, usually in large numbers', example: 'Thousands of tiles have been produced here.', audio: 'word-produce', ru: 'производить, выпускать' },
  { id: 'customer#buyer', word: 'customer', pos: 'noun', forms: ['customers'], meaning: 'a person or a company that buys things from a shop or a business', example: 'The tiles are sent to customers all over the world.', audio: 'word-customer', ru: 'покупатель, клиент' },
  { id: 'deliver#take', word: 'deliver', pos: 'verb', forms: ['delivered', 'delivering', 'delivers'], meaning: 'to take things to the person or the place they were sent to', example: 'Your order will be delivered on Friday.', audio: 'word-deliver', ru: 'доставлять' },
];

export const PARTICLES_M3: ParticleMeaning[] = [
  { id: 'in-add', particle: 'in', meaning: 'into a container or a mixture: something is added', motion: 'in' },
  { id: 'out-remove', particle: 'out', meaning: 'out of a container or a place: something is removed', motion: 'out' },
  { id: 'up-more', particle: 'up', meaning: 'up a scale: the temperature or the level rises', motion: 'up' },
  { id: 'up-ready', particle: 'up', meaning: 'up and ready: something is made ready to work', motion: 'up' },
  { id: 'down-less', particle: 'down', meaning: 'down a scale: the temperature or the speed falls', motion: 'down' },
  { id: 'away-gone', particle: 'away', meaning: 'away from you: you get rid of it', motion: 'away' },
  { id: 'back-return', particle: 'back', meaning: 'back to where it came from', motion: 'back' },
];

export const PHRASAL_M3: PhrasalVerb[] = [
  { verb: 'pour in', meaning: 'in-add', gloss: 'to add a liquid to a container or a mixture', example: 'The water is poured in slowly.' },
  { verb: 'mix in', meaning: 'in-add', gloss: 'to add something to a mixture and stir it', example: 'A little sand is mixed in to make the clay stronger.' },
  { verb: 'take out', meaning: 'out-remove', gloss: 'to remove something from a container or a place', example: 'The tiles are taken out of the kiln the next morning.' },
  { verb: 'heat up', meaning: 'up-more', gloss: 'to become hot, or to make something hot', example: 'The kiln takes six hours to heat up.' },
  { verb: 'set up', meaning: 'up-ready', gloss: 'to prepare a machine or equipment so that it is ready to work', example: 'The new machine was set up last week.' },
  { verb: 'cool down', meaning: 'down-less', gloss: 'to become cooler, or to make something cooler', example: 'The tiles are left to cool down overnight.' },
  { verb: 'throw away', meaning: 'away-gone', gloss: 'to get rid of something that you do not want or cannot use', example: 'Broken tiles are thrown away.' },
  { verb: 'send back', meaning: 'back-return', gloss: 'to return something to the place or the person it came from', example: 'Faulty lamps are sent back to the workshop.' },
];

/** The phrasal verbs as word cards, so they come back in reviews like the words of the story. */
export const PHRASAL_WORDS_M3: LexItem[] = [
  { id: 'pour-in#phrasal', word: 'pour in', pos: 'phrasal verb', forms: ['poured in', 'pouring in', 'pours in'], meaning: 'to add a liquid to a container or a mixture', example: 'The water is poured in slowly.', audio: 'word-pour-in', ru: 'влить, подлить' },
  { id: 'mix-in#phrasal', word: 'mix in', pos: 'phrasal verb', forms: ['mixed in', 'mixing in', 'mixes in'], meaning: 'to add something to a mixture and stir it', example: 'A little sand is mixed in to make the clay stronger.', audio: 'word-mix-in', ru: 'подмешать, добавить в смесь' },
  { id: 'take-out#phrasal', word: 'take out', pos: 'phrasal verb', forms: ['took out', 'taken out', 'taking out', 'takes out'], meaning: 'to remove something from a container or a place', example: 'The tiles are taken out of the kiln the next morning.', audio: 'word-take-out', ru: 'вынуть, достать' },
  { id: 'heat-up#phrasal', word: 'heat up', pos: 'phrasal verb', forms: ['heated up', 'heating up', 'heats up'], meaning: 'to become hot, or to make something hot', example: 'The kiln takes six hours to heat up.', audio: 'word-heat-up', ru: 'нагреться, разогреть' },
  { id: 'set-up#phrasal', word: 'set up', pos: 'phrasal verb', forms: ['setting up', 'sets up'], meaning: 'to prepare a machine or equipment so that it is ready to work', example: 'The new machine was set up last week.', audio: 'word-set-up', ru: 'наладить, установить' },
  { id: 'cool-down#phrasal', word: 'cool down', pos: 'phrasal verb', forms: ['cooled down', 'cooling down', 'cools down'], meaning: 'to become cooler, or to make something cooler', example: 'The tiles are left to cool down overnight.', audio: 'word-cool-down', ru: 'остыть, охладить' },
  { id: 'throw-away#phrasal', word: 'throw away', pos: 'phrasal verb', forms: ['threw away', 'thrown away', 'throwing away', 'throws away'], meaning: 'to get rid of something that you do not want or cannot use', example: 'Broken tiles are thrown away.', audio: 'word-throw-away', ru: 'выбросить' },
  { id: 'send-back#phrasal', word: 'send back', pos: 'phrasal verb', forms: ['sent back', 'sending back', 'sends back'], meaning: 'to return something to the place or the person it came from', example: 'Faulty lamps are sent back to the workshop.', audio: 'word-send-back', ru: 'отправить обратно, вернуть' },
];

export const PHRASAL_SENTENCES_M3: { text: string; answers: string[] }[] = [
  { text: 'The flour is put in a bowl, and then the water is ___ slowly.', answers: ['poured in'] },
  { text: 'A little sand is ___ to make the clay stronger.', answers: ['mixed in'] },
  { text: 'The tiles are ___ of the kiln the next morning.', answers: ['taken out'] },
  { text: 'Turn on the oven and let it ___ for ten minutes.', answers: ['heat up'] },
  { text: 'The new printer was ___ yesterday, so we can use it now.', answers: ['set up'] },
  { text: 'Leave the tiles to ___ before you touch them.', answers: ['cool down'] },
  { text: 'Tiles with cracks can’t be sold, so they are ___.', answers: ['thrown away'] },
  { text: 'Two of the lamps didn’t work, so they were ___ to the workshop.', answers: ['sent back'] },
];

// Meaning units of the learner's replies: grammar patterns over the reply
// with contractions written out (they're → they are, it'll → it will; 's
// stays as it is, because it can be is or has).
const u = (ru: string, en: string, ...re: RegExp[]) => ({ label: { ru, en }, re });
/** Past participles a description of making things needs; regular ones end in -ed. */
const PP = String.raw`((?!red\b|bed\b|need\b|feed\b)\w+ed|blown|sewn|cast|spun|stuck|hung|laid|woven|ground|held|fed|shut|made|done|built|cut|put|sent|sold|bent|shown|given|taken|brought|bought|kept|left|found|thrown|known|seen|written|drawn|chosen|set|paid|told|broken|fixed)`;
/** A present passive: is / are (or it's) + past participle, with a short adverb between. */
const PRESENT_PASSIVE = new RegExp(String.raw`\b(is|are|\w+'s)\s+(\w+\s+)?${PP}\b`);

export const DIALOGUE_M3: DialogueLine[] = [
  { clip: 'dlg-m3-01', speaker: 'emma', text: 'Hi, George! So this is where you work. What exactly is made here?' },
  { clip: 'dlg-m3-02', speaker: 'george', text: 'Lamps. Everything is designed here in Lisbon, and most of the parts are made in our workshop.', keys: ['lamps', 'designed', 'here', 'parts', 'made', 'workshop'], units: [
    u('что здесь делают: lamps', 'what is made here: lamps', /\blamps?\b/),
    u('пассив в present simple: everything is designed here', 'the passive in the present simple: everything is designed here', PRESENT_PASSIVE),
  ] },
  { clip: 'dlg-m3-03', speaker: 'emma', text: 'Really? I thought lamps were made in big factories.' },
  { clip: 'dlg-m3-04', speaker: 'george', text: 'Most of them are. But ours are made by hand, in small numbers, and each lamp is checked before it’s sent to a customer.', keys: ['ours', 'made by hand', 'small numbers', 'checked', 'sent', 'customer'], units: [
    u('как их делают: by hand', 'how they are made: by hand', /\bby hand\b/, /\bin small (numbers|batches)\b/),
    u('пассив: each lamp is checked', 'the passive: each lamp is checked', PRESENT_PASSIVE),
  ] },
  { clip: 'dlg-m3-05', speaker: 'emma', text: 'So how is a lamp made? Where do you start?' },
  { clip: 'dlg-m3-06', speaker: 'george', text: 'First, the shade is cut from a sheet of metal. Then it’s bent into shape and painted.', keys: ['first', 'shade', 'cut', 'metal', 'then', 'bent', 'painted'], units: [
    u('порядок шагов: first, then', 'the order of the steps: first, then', /\b(first|firstly|first of all|to start with|then|next|after that)\b/),
    u('пассив: the shade is cut', 'the passive: the shade is cut', PRESENT_PASSIVE),
  ] },
  { clip: 'dlg-m3-07', speaker: 'emma', text: 'And what happens after that?' },
  { clip: 'dlg-m3-08', speaker: 'george', text: 'After that, the wires are put in, and the lamp is tested for an hour.', keys: ['after that', 'wires', 'put in', 'tested', 'an hour'], units: [
    u('следующий шаг: after that или then', 'the next step: after that or then', /\b(after that|afterwards|then|next|finally|after)\b/),
    u('пассив: the lamp is tested', 'the passive: the lamp is tested', PRESENT_PASSIVE),
  ] },
  { clip: 'dlg-m3-09', speaker: 'emma', text: 'What’s in that box over there?' },
  { clip: 'dlg-m3-10', speaker: 'george', text: 'Those lamps were sent back by a customer last week. They were damaged on the way, so new ones are being made right now.', keys: ['were sent back', 'last week', 'were damaged', 'new ones', 'are being made'], units: [
    u('что случилось, в пассиве прошедшего времени: they were sent back', 'what happened, in the past passive: they were sent back', new RegExp(String.raw`\b((?<!\b(they|we|you|lamps|ones)\s)was|were)\s+(\w+\s+)?${PP}\b`)),
    u('что делается сейчас: new ones are being made', 'what is being done now: new ones are being made', /\b(is|are|it's)\s+being\s+\w+/),
  ] },
  { clip: 'dlg-m3-11', speaker: 'emma', text: 'What a shame. Can I buy one?' },
  { clip: 'dlg-m3-12', speaker: 'george', text: 'Of course. It’ll be delivered to your flat on Friday.', keys: ['of course', 'will be delivered', 'flat', 'Friday'], units: [
    u('согласие: of course', 'saying yes: of course', /\b(of course|sure|yes|yeah|definitely|absolutely|no problem|certainly)\b/),
    u('будущее в пассиве: it’ll be delivered', 'the future passive: it’ll be delivered', new RegExp(String.raw`\b(will|can|could|is going to|are going to|it's going to|that's going to|they're going to|should)\s+be\s+${PP}\b`)),
  ] },
];

export const SPEAKERS_M3 = { emma: 'Emma', george: bi('Вы', 'You') };

export const TOUR_SCENARIO: Scenario = {
  id: 'en-b1.workshop-tour',
  // Without an AI, pasted replies count only when they are about this situation (scenario.ts onScenarioTopic).
  topic: ['Daniel', 'lamp', 'lamps', 'made', 'make', 'workshop', 'factory', 'company', 'order', 'orders', 'customer', 'customers', 'shop', 'shops', 'product', 'products', 'metal', 'shade', 'shades', 'painted', 'checked', 'tested', 'packed', 'sent', 'delivered', 'ready', 'steps', 'parts', 'designed'],
  title: bi('Гость на вашей работе', 'A visitor at your workplace'),
  task: bi('К вам на работу пришёл Дэниел, закупщик из британской сети магазинов. Покажите ему, как делают то, что выпускает ваша компания или мастерская: лампы, как у Джорджа, или что-то из вашей собственной работы. Расскажите по шагам, как это делается и что проверяют, что случилось с последним заказом и когда будет готов следующий. Вам понадобятся пассив в разных временах и слова, которые связывают шаги: first, then, after that, finally.', 'Daniel, a buyer from a British chain of shops, is visiting your workplace. Show him how your company or workshop makes what it makes: lamps, like George’s, or something from your own work. Explain step by step how it is made and what is checked, what happened to the last order and when the next one will be ready. You need the passive in different tenses and words that link the steps: first, then, after that, finally.'),
  character: 'Daniel, a polite British buyer in his forties from a chain of shops. He is curious and practical, takes notes and asks how things are made, who checks them and when they can be delivered.',
  goal: 'Find out how the product is made, step by step, how its quality is checked, what happened to one recent order, and when a new order can be delivered. Ask "How is it made?" or "How are they checked?", so the learner needs the present passive; ask what happened to a recent order, so the learner needs the past passive; ask when something will be ready, so the learner needs the future passive.',
  limits: 'Level B1: everyday vocabulary, sentences of up to 15 words, no idioms beyond common ones. Use the passive naturally in your own turns (Is it made here? When was it sent?).',
  opening: 'Thanks for showing me round. So what exactly is made here?',
  // Without an AI the character answers with these lines (scenario.ts scriptedAnswer); the last one closes the conversation.
  script: [
    'Interesting. How is it made, step by step?',
    'And how is the quality checked? Who checks it?',
    'What happened to your last big order? Was it delivered on time?',
    'If I order today, when will it be ready?',
    'Great, that’s very clear. Thank you for the tour, I’ll be in touch.',
  ],
  watch: 'passive',
  variations: [
    'Say that a product you bought from a similar company broke after a week, and ask how the learner’s products are tested.',
    'Ask whether anything is made by machines or whether it is all done by hand.',
    'Ask what is being made in the workshop right now.',
    'Say that you need two hundred pieces by next month and ask whether that can be done.',
    'Be in a hurry: you have another meeting in ten minutes. Interrupt long answers politely (“Sorry, just the short version: how long does it take?”) and push for exact dates and numbers.',
  ],
  criteria: [
    { id: 'passive', title: bi('Вы строите пассив из be и третьей формы глагола', 'You build the passive with be and the past participle'), rubric: '0: no passive, or the passive without be (it made by hand); 3: the passive with the right form of be and the past participle in several sentences (it is made, they were sent, it will be delivered).' },
    { id: 'tenses', title: bi('Вы используете пассив в разных временах', 'You use the passive in different tenses'), rubric: '0: one tense for everything; 3: the passive in at least three tenses used correctly, for example the present simple for steps, the past simple for a finished event, the present continuous or the future for now and later.' },
    { id: 'sequence', title: bi('Шаги процесса связаны по порядку', 'The steps are told in order'), rubric: '0: steps without order or linking words; 3: a clear order with first, then, after that, once, finally.' },
    { id: 'interaction', title: bi('Вы поддерживаете разговор', 'Keeping the conversation going'), rubric: '0: one-word answers; 3: answers the questions, adds details and keeps the conversation going.' },
  ],
  debriefLanguage: 'en+ru',
  maxTurns: 8,
};

// ── Writing: describe a process you know, graded by the learner's own AI ──────

const crit = (id: string, ru: string, en: string, anchors: [string, string][]) => ({ id, title: bi(ru, en), anchors: anchors.map(([r, e]) => bi(r, e)) as [Bi, Bi, Bi, Bi] });
/** Any passive: a form of be (or 's) + past participle. */
const ANY_PASSIVE = new RegExp(String.raw`\b(is|are|was|were|be|been|being|\w+'s)\s+(\w+\s+)?${PP}\b`);

export const WRITE_PROCESS: WriteTask = {
  id: 'en-b1.write.process',
  cefr: 'B1',
  title: bi('Процесс, который вы хорошо знаете', 'A process you know well'),
  brief: bi(
    'Опишите по-английски, от 70 до 130 слов, процесс, который вы хорошо знаете: как делают что-то на вашей работе, как готовят ваше любимое блюдо, как у вас на работе обрабатывают заказ или заявку или как разбирают и собирают вещь, которую вы чините сами. Расскажите о шагах по порядку и свяжите их словами first, then, after that, once и finally. Там, где важно само действие, а не тот, кто его выполняет, пишите в пассиве: The dough is left for an hour.',
    'Describe in English, 70 to 130 words, a process you know well: how something is made at your work, how your favourite dish is cooked, how an order or a request is handled at your work, or how something you repair yourself is put together. Give the steps in order and link them with first, then, after that, once and finally. When the action matters more than the person who does it, use the passive: The dough is left for an hour.',
  ),
  what: 'a short description by a B1 learner of English of a process they know well (at work, at home or in a hobby), step by step, with the passive and linking words',
  minWords: 70,
  maxWords: 130,
  watch: 'passive',
  needs: [
    { label: bi('пассив: be + третья форма (is made, are mixed, was built)', 'the passive: be + past participle (is made, are mixed, was built)'), re: [ANY_PASSIVE] },
    { label: bi('порядок шагов: first, then, after that, once или finally (хотя бы два таких слова)', 'the order of the steps: first, then, after that, once or finally (at least two of them)'), re: [/\b(first|firstly|then|next|after that|afterwards|once|when|finally)\b[\s\S]*\b(then|next|after that|afterwards|once|finally|at the end)\b/] },
  ],
  rubric: {
    id: 'write-process',
    title: bi('Рубрика описания процесса', 'Process description rubric'),
    pass: 2,
    criteria: [
      crit('task', 'Процесс описан по шагам', 'The process is described step by step', [['Это не описание процесса', 'This is not a description of a process'], ['Шаги есть, но порядок трудно понять', 'There are steps, but their order is hard to follow'], ['Шаги идут по порядку, но читателю пришлось бы задать вопрос, чтобы повторить процесс', 'The steps are in order, but a reader would need to ask one question to repeat the process'], ['Читатель смог бы повторить процесс по одному тексту', 'A reader could repeat the process from the text alone']]),
      crit('passive', 'Пассив построен верно и к месту', 'The passive is correct and fits', [['Пассива нет, или в нём пропущен be', 'No passive, or the passive has no be'], ['Одна форма пассива верна, в остальных ошибки', 'One passive is right; the others have mistakes'], ['Несколько верных форм, одна-две ошибки', 'Several correct forms, one or two slips'], ['Пассив верен и стоит там, где важно действие, а не исполнитель', 'The passive is right and is used where the action matters more than the doer']]),
      crit('linking', 'Шаги связаны', 'The steps are linked', [['Связок нет', 'No linking words'], ['Всё время повторяется одна и та же связка', 'The same linking word again and again'], ['Есть first, then, after that или finally', 'The text uses first, then, after that or finally'], ['Связки разнообразны, а перед шагом, который нужно закончить, прежде чем начнётся следующий, стоит once или when', 'Varied linking words, with once or when before a step that must finish first']]),
      crit('accuracy', 'Понятность и точность', 'Clarity and accuracy', [['Смысл трудно понять', 'The meaning is hard to follow'], ['Смысл понятен, но ошибок много', 'Clear, but with many mistakes'], ['Смысл понятен, ошибки не мешают', 'Clear; mistakes do not get in the way'], ['Ошибок почти нет', 'Almost no mistakes']]),
    ],
  },
};

/** A short free answer for the module 3 check: how a dish, a drink or a simple job is done. */
export const WRITE_CHECK_M3: WriteTask = {
  id: 'en-b1.write.check-m3',
  cefr: 'B1',
  title: bi('Свободный ответ', 'Free answer'),
  brief: bi(
    'Друг спрашивает, как готовят ваше любимое блюдо или напиток или как у вас на работе делают одно простое дело. Ответьте ему по-английски, от 25 до 60\u00a0слов: назовите шаги по порядку, а там, где важно действие, а не тот, кто его выполняет, пишите в пассиве.',
    'A friend asks how your favourite dish or drink is made, or how one simple job is done at your work. Answer in English, 25 to 60 words: give the steps in order, and use the passive where the action matters more than the person who does it.',
  ),
  what: 'a short description by a B1 learner of how a dish, a drink or a simple job at work is done, step by step, with the passive and linking words',
  minWords: 25,
  maxWords: 60,
  watch: 'passive',
  needs: WRITE_PROCESS.needs,
  rubric: {
    id: 'write-check-m3',
    title: bi('Рубрика свободного ответа', 'Free answer rubric'),
    pass: 2,
    criteria: [
      WRITE_PROCESS.rubric.criteria[1],
      crit('task', 'Шаги по порядку', 'The steps in order', [['Это не описание процесса', 'This is not a description of a process'], ['Шаги есть, но порядок трудно понять', 'There are steps, but their order is hard to follow'], ['Шаги по порядку, но связаны одной и той же связкой', 'The steps are in order, but linked by the same word each time'], ['Шаги по порядку и связаны разными связками (first, then, once, finally)', 'The steps are in order, linked by different words (first, then, once, finally)']]),
      WRITE_PROCESS.rubric.criteria[3],
    ],
  },
};
