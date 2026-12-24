// en-b1.x.clues — the certainty scale, a living model of the modals of
// deduction. On the left is a picture of a situation (Omar's empty desk, the
// neighbours' house, a woman at a station) with a guess about it; inside the
// picture are the clues, faded until you notice them. On the right is a scale
// of certainty from "impossible" to "almost certain". Each clue you notice
// flies onto the scale and moves the needle, and the sentence under the scale
// changes its verb:
//   one clue → might / may / could: one possibility among others;
//   a second clue the same way → probably;
//   a third clue, nothing against → must: you are almost sure;
//   a clue that rules the idea out → can't.
// "When" switches between now (must be, might be) and the past (must have
// been, might have come), where the modal stays and have + the past
// participle carries the past. The last step shows the tune of the sentence:
// a fall when you are sure, a fall-rise when you are not. "Break it" plays
// three common mistakes: mustn't for "impossible", can for a guess about now,
// and a past form straight after must.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import { wrapText } from '../../engine/scene/library';
import '../deep/explainers/explainers.css';

export type ClueSituation = 'desk' | 'house' | 'station';
export type ClueEvidence = 'weak' | 'strong' | 'against';
export type ClueTime = 'now' | 'past';
/** How sure the speaker is after a clue: the word the sentence takes. */
export type Certainty = 'might' | 'probably' | 'must' | 'cant';

interface Clue { en: string; ru: string }
interface Guess {
  /** The question the picture raises. */
  question: Bi;
  /** The guess in each degree of certainty. */
  says: Record<Certainty, string>;
  /** The three clues that point the same way, and the one that rules the guess out. */
  clues: [Clue, Clue, Clue];
  against: Clue;
  /** The mistakes: mustn't for impossible, can for a guess about one case, and a wrong form after must (to before the verb now, a past form for the past). */
  mustnt: string;
  can: string;
  noHave: string;
}
interface Sit {
  /** What the picture shows, as its title. */
  title: Bi;
  now: Guess;
  past: Guess;
}

export const CLUES: Record<ClueSituation, Sit> = {
  desk: {
    title: bi('Стол Омара в десять утра', 'Omar’s desk at ten in the morning'),
    now: {
      question: bi('Омара нет за столом. Он сейчас в здании?', 'Omar is not at his desk. Is he in the building?'),
      says: { might: 'Omar might be in the building.', probably: 'Omar is probably in the building.', must: 'Omar must be in the building.', cant: 'Omar can’t be in the building.' },
      clues: [
        { en: 'His laptop is open on the desk.', ru: 'На столе стоит его открытый ноутбук.' },
        { en: 'His coat is on the back of his chair.', ru: 'На спинке стула висит его пальто.' },
        { en: 'His coffee is still hot.', ru: 'Его кофе ещё горячий.' },
      ],
      against: { en: 'Reception says his pass hasn’t been used today.', ru: 'На входе говорят, что его пропуском сегодня не пользовались.' },
      mustnt: 'Omar mustn’t be in the building.',
      can: 'Omar can be in the building.',
      noHave: 'Omar must to be in the building.',
    },
    past: {
      question: bi('Омар пришёл сегодня раньше всех?', 'Did Omar come in early today?'),
      says: { might: 'Omar might have come in early.', probably: 'Omar probably came in early.', must: 'Omar must have come in early.', cant: 'Omar can’t have come in early.' },
      clues: [
        { en: 'The lights in his corner were on at eight.', ru: 'В восемь утра в его углу уже горел свет.' },
        { en: 'His mug is already washed and on the shelf.', ru: 'Его кружка уже вымыта и стоит на полке.' },
        { en: 'He sent an email from his office computer at 7.15.', ru: 'В 7:15 он отправил письмо со своего рабочего компьютера.' },
      ],
      against: { en: 'His train didn’t arrive until half past nine.', ru: 'Его поезд пришёл только в половине десятого.' },
      mustnt: 'Omar mustn’t have come in early.',
      can: 'Omar can have come in early.',
      noHave: 'Omar must came in early.',
    },
  },
  house: {
    title: bi('Дом соседей в субботу днём', 'The neighbours’ house on Saturday afternoon'),
    now: {
      question: bi('Соседи уехали?', 'Are the neighbours away?'),
      says: { might: 'The neighbours might be away.', probably: 'The neighbours are probably away.', must: 'The neighbours must be away.', cant: 'The neighbours can’t be away.' },
      clues: [
        { en: 'The curtains are closed in the middle of the day.', ru: 'Шторы задёрнуты среди бела дня.' },
        { en: 'Their car isn’t outside.', ru: 'Их машины у дома нет.' },
        { en: 'Post is piling up behind the door.', ru: 'За дверью копится почта.' },
      ],
      against: { en: 'You can hear music and smell cooking.', ru: 'Из дома слышна музыка и пахнет едой.' },
      mustnt: 'The neighbours mustn’t be away.',
      can: 'The neighbours can be away.',
      noHave: 'The neighbours must to be away.',
    },
    past: {
      question: bi('Соседи вчера вечером устраивали вечеринку?', 'Did the neighbours have a party last night?'),
      says: { might: 'The neighbours might have had a party.', probably: 'The neighbours probably had a party.', must: 'The neighbours must have had a party.', cant: 'The neighbours can’t have had a party.' },
      clues: [
        { en: 'Their recycling bin is full of empty bottles.', ru: 'Их бак для вторсырья полон пустых бутылок.' },
        { en: 'Lots of cars were parked in the street at midnight.', ru: 'В полночь на улице стояло много машин.' },
        { en: 'Balloons are still tied to their gate.', ru: 'К их калитке до сих пор привязаны шарики.' },
      ],
      against: { en: 'They were at your flat until two in the morning, and their house was dark all night.', ru: 'Они сидели у вас до двух ночи, а их дом всю ночь стоял тёмным.' },
      mustnt: 'The neighbours mustn’t have had a party.',
      can: 'The neighbours can have had a party.',
      noHave: 'The neighbours must had a party.',
    },
  },
  station: {
    title: bi('Фотография женщины на вокзале', 'A photo of a woman at a station'),
    now: {
      question: bi('Она кого-то ждёт?', 'Is she waiting for someone?'),
      says: { might: 'She might be waiting for someone.', probably: 'She is probably waiting for someone.', must: 'She must be waiting for someone.', cant: 'She can’t be waiting for someone.' },
      clues: [
        { en: 'She keeps looking at her phone.', ru: 'Она то и дело смотрит в телефон.' },
        { en: 'She is holding a bunch of flowers.', ru: 'В руках у неё букет цветов.' },
        { en: 'She is watching the people who get off the train.', ru: 'Она разглядывает людей, которые выходят из поезда.' },
      ],
      against: { en: 'She is getting on the train with her suitcase.', ru: 'Она садится в поезд со своим чемоданом.' },
      mustnt: 'She mustn’t be waiting for someone.',
      can: 'She can be waiting for someone.',
      noHave: 'She must to be waiting for someone.',
    },
    past: {
      question: bi('Она приехала издалека?', 'Has she been on a long journey?'),
      says: { might: 'She might have been on a long journey.', probably: 'She has probably been on a long journey.', must: 'She must have been on a long journey.', cant: 'She can’t have been on a long journey.' },
      clues: [
        { en: 'She has a big suitcase.', ru: 'У неё большой чемодан.' },
        { en: 'She looks very tired.', ru: 'Она выглядит очень усталой.' },
        { en: 'Her suitcase has an airport tag from another country.', ru: 'На чемодане бирка аэропорта другой страны.' },
      ],
      against: { en: 'Her ticket shows she got on two stops ago.', ru: 'По билету видно, что она села в поезд две остановки назад.' },
      mustnt: 'She mustn’t have been on a long journey.',
      can: 'She can have been on a long journey.',
      noHave: 'She must was on a long journey.',
    },
  },
};

/** Where the needle stands for each degree of certainty: 0 is impossible, 1 is a fact you know. */
export const LEVEL: Record<Certainty, number> = { cant: 0.05, might: 0.45, probably: 0.7, must: 0.93 };

/** The degree of certainty after each clue of the chosen evidence. */
export function certaintySteps(evidence: ClueEvidence): Certainty[] {
  return evidence === 'weak' ? ['might'] : evidence === 'strong' ? ['might', 'probably', 'must'] : ['might', 'cant'];
}

/** The final sentence for a choice: the guess at the last degree of certainty. */
export function cluesSentence(sit: ClueSituation, evidence: ClueEvidence, time: ClueTime): string {
  const steps = certaintySteps(evidence);
  return CLUES[sit][time].says[steps[steps.length - 1]];
}

export interface CState { sit: ClueSituation; evidence: ClueEvidence; time: ClueTime; stage: 'question' | 'clue' | 'tone' | 'done'; seen: Clue[]; level: number; certainty?: Certainty; text: string; broken?: boolean }

const q = (s: string) => `«${s}»`;

/** The word of the sentence that shows how sure the speaker is. */
function keyWord(c: Certainty, time: ClueTime): string {
  if (c === 'probably') return 'probably';
  const m = c === 'cant' ? 'can’t' : c;
  return time === 'now' ? `${m} be` : `${m} have`;
}

function clueCaption(c: Certainty, clue: Clue, i: number, g: Guess, time: ClueTime): Bi {
  const s = g.says[c];
  const pp = time === 'past' ? bi(' О прошлом модальный глагол не меняется: прошлое показывают have и третья форма глагола.', ' About the past the modal does not change: have and the past participle carry the past.') : bi('', '');
  switch (c) {
    case 'might': return bi(`Вы заметили первую улику: ${q(clue.en)} Это одно из возможных объяснений, но есть и другие, поэтому стрелка встаёт посередине шкалы, а догадка звучит с might: ${q(s)} Вместо might здесь подойдут may или could.${pp.ru}`, `You notice the first clue: “${clue.en}” It is one possible explanation among others, so the needle stops in the middle of the scale and the guess takes might: “${s}” May or could work here too.${pp.en}`);
    case 'probably': return bi(`${i === 1 ? 'Вторая' : 'Ещё одна'} улика указывает туда же: ${q(clue.en)} Догадка стала вероятнее, но уверенности ещё нет, и стрелка сдвигается вправо. Такую догадку высказывают с probably: ${q(s)} Probably — не модальный глагол, а наречие «вероятно»${time === 'past' ? ', поэтому с ним говорят обычным прошедшим временем, без have' : ''}.`, `A second clue points the same way: “${clue.en}” The guess is more likely now, but you are not sure yet, so the needle moves right. You say it with probably: “${s}” Probably is an adverb, not a modal${time === 'past' ? ', so it goes with the ordinary past, without have' : ''}.`);
    case 'must': return bi(`Вы заметили третью улику: ${q(clue.en)} Все улики указывают в одну сторону, и ни одна не говорит против, поэтому вы почти уверены. Стрелка доходит до must: ${q(s)} Must здесь означает не «должен», а вывод: «наверняка, другого объяснения нет».${pp.ru}`, `The third clue: “${clue.en}” Every clue points the same way and none points against, so you are almost sure. The needle reaches must: “${s}” Must here is not a duty but a conclusion: there is no other explanation.${pp.en}`);
    case 'cant': return bi(`Новая улика всё меняет: ${q(clue.en)} Она исключает догадку, и стрелка падает к левому краю. Невозможное называют с can’t: ${q(s)} Здесь can’t — противоположность must: «не может быть, исключено».${pp.ru}`, `A new clue changes everything: “${clue.en}” It rules the guess out, so the needle drops to the left end. You say that something is impossible with can’t: “${s}” Here can’t is the opposite of must.${pp.en}`);
  }
}

function toneCaption(c: Certainty, s: string): Bi {
  return c === 'might'
    ? bi(`Теперь послушайте, как звучит догадка, в которой вы не уверены. Голос опускается и снова поднимается на последнем ударном слове, и этот тон говорит слушателю «может быть, но не знаю наверняка»: ${q(s)} Сам might обычно произносится без сильного ударения.`, `Now listen to how a guess you are not sure of sounds. The voice falls and rises again on the last stressed word, and this tune tells the listener “maybe, but I don’t know”: “${s}” Might itself usually has no strong stress.`)
    : bi(`Теперь послушайте, как звучит уверенная догадка. ${c === 'probably' ? 'Probably' : c === 'must' ? 'Must' : 'Can’t'} произносится с ударением, а голос твёрдо опускается на последнем ударном слове. Этот падающий тон говорит слушателю «я в этом почти уверен»: ${q(s)}`, `Now listen to how a confident guess sounds. ${c === 'probably' ? 'Probably' : c === 'must' ? 'Must' : 'Can’t'} is stressed, and the voice falls firmly on the last stressed word. This falling tune tells the listener “I am almost sure”: “${s}”`);
}

export function runClues(p: Params, broken: Set<string>): Frame<CState>[] {
  const sit = String(p.situation ?? 'desk') as ClueSituation;
  const evidence = String(p.evidence ?? 'strong') as ClueEvidence;
  const time = (p.nowOnly ? 'now' : String(p.time ?? 'now')) as ClueTime;
  const g = CLUES[sit][time];
  const steps = certaintySteps(evidence);
  const st = (stage: CState['stage'], seen: Clue[], level: number, text: string, extra: Partial<CState> = {}): CState => ({ sit, evidence, time, stage, seen, level, text, ...extra });
  const frames: Frame<CState>[] = [
    { id: 'question', focus: 'picture', caption: bi(`На картинке ${CLUES[sit].title.ru.replace(/^./, (c) => c.toLowerCase())}, и рядом с ней написан вопрос: ${q(g.question.en)} Ответа вы не знаете, у вас есть только улики, и пока вы не заметили ни одной. Поэтому стрелка на шкале уверенности не сдвинулась, а на месте догадки пока стоит вопросительный знак.`, `The picture shows ${CLUES[sit].title.en.replace(/^(The|A)\b/, (c) => c.toLowerCase())}, and it raises a question: “${g.question.en}” You do not know the answer; you only have clues, and you have not noticed any yet. So the needle on the scale of certainty has not moved, and there is a question mark instead of a guess.`), state: st('question', [], 0, '?') },
  ];
  const clueAt = (i: number): Clue => (evidence === 'against' && i === 1 ? g.against : g.clues[i]);
  steps.forEach((c, i) => {
    const seen = steps.slice(0, i + 1).map((_, k) => clueAt(k));
    frames.push({ id: `clue-${i}`, focus: `clue-${i}`, caption: clueCaption(c, clueAt(i), i, g, time), state: st('clue', seen, LEVEL[c], g.says[c], { certainty: c }) });
  });
  const last = steps[steps.length - 1];
  const seenAll = steps.map((_, k) => clueAt(k));
  const wrong = (id: string, text: string, caption: Bi, right: string): void => {
    frames.push({ id, focus: 'sentence', caption, state: st('done', seenAll, LEVEL[last], text, { certainty: last, broken: true }), stop: { tool: text, note: bi(`Верно: ${q(right)}`, `Right: “${right}”`) } });
  };
  if (broken.has('mustnt') && evidence === 'against') {
    wrong('b-mustnt', g.mustnt, bi(`По-русски говорят «не может быть», и рука сама пишет mustn’t: ${q(g.mustnt)} В британском английском mustn’t означает запрет, «нельзя», и слушатель услышит, что быть там кому-то запрещено. Невозможное называют с can’t.`, `Many learners make the negative of must with mustn’t: “${g.mustnt}” In British English mustn’t means that something is not allowed, so the listener hears a rule, not a conclusion. For something impossible, use can’t.`), g.says.cant);
    return frames;
  }
  if (broken.has('can') && evidence === 'weak') {
    wrong('b-can', g.can, bi(`По-русски говорят «может быть», и хочется перевести это словом can: ${q(g.can)} Но can в утвердительной догадке о конкретном случае звучит как «вообще бывает»: так говорят о том, что случается иногда, а не о том, что происходит сейчас. Для догадки нужны might, may или could.`, `It is tempting to make a guess with can: “${g.can}” But can in a positive guess about one case sounds like “it is sometimes possible”, a general fact, not a guess about now or about one event. For a guess, use might, may or could.`), g.says.might);
    return frames;
  }
  if (broken.has('to') && time === 'now') {
    wrong('b-to', g.noHave, bi(`Must похоже на have to, и хочется поставить после него to: ${q(g.noHave)} После must, might, may, could и can’t to не ставят никогда: глагол идёт сразу, в начальной форме.`, `It is tempting to put to after must, as after have to: “${g.noHave}” Must, might, may, could and can’t never take to: the base verb follows straight away.`), g.says[last]);
    return frames;
  }
  if (broken.has('no-have') && time === 'past') {
    wrong('b-no-have', g.noHave, bi(`Хочется показать прошлое формой самого глагола: ${q(g.noHave)} После must, might, may, could и can’t глагол всегда стоит в начальной форме, а не в прошедшей форме вроде was или came. О прошлом говорят must have и третья форма глагола: прошлое передаёт have.`, `It is tempting to show the past with the verb’s own form: “${g.noHave}” After must, might, may, could and can’t the verb is always in its base form. About the past, say must have + the past participle: have carries the past.`), g.says[last]);
    return frames;
  }
  frames.push({ id: 'tone', focus: 'tone', caption: toneCaption(last, g.says[last]), state: st('tone', seenAll, LEVEL[last], g.says[last], { certainty: last }) });
  const form = keyWord(last, time);
  frames.push({ id: 'done', focus: 'stamp', caption: bi(`Догадка готова: ${q(g.says[last])} Насколько вы уверены, решают улики, а слушателю это ${form.includes(' ') ? 'передают слова' : 'передаёт слово'} ${form}.`, `The guess is ready: “${g.says[last]}” The clues set how sure you are, and ${form.includes(' ') ? 'the words' : 'the word'} “${form}” ${form.includes(' ') ? 'tell' : 'tells'} the listener.`), state: st('done', seenAll, LEVEL[last], g.says[last], { certainty: last }) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'situation', label: bi('Что на картинке', 'The picture'), kind: 'choice', default: 'desk', options: [
    { id: 'desk', label: bi('пустой стол коллеги на работе', 'a colleague’s empty desk at work') },
    { id: 'house', label: bi('дом соседей', 'the neighbours’ house') },
    { id: 'station', label: bi('фотография на вокзале', 'a photo at a station') },
  ] },
  { id: 'evidence', label: bi('Какие улики вы заметили', 'The clues you notice'), kind: 'choice', default: 'strong', options: [
    { id: 'weak', label: bi('одну улику', 'one clue') },
    { id: 'strong', label: bi('три улики, которые указывают в одну сторону', 'three clues that point the same way') },
    { id: 'against', label: bi('улику, которая исключает догадку', 'a clue that rules it out') },
  ] },
  { id: 'time', label: bi('О каком времени догадка', 'The guess is about'), kind: 'choice', default: 'now', when: (p) => !p.nowOnly, options: [
    { id: 'now', label: bi('о настоящем: must be', 'now: must be') },
    { id: 'past', label: bi('о прошлом: must have been', 'the past: must have been') },
  ] },
];

const asks: Ask[] = [
  {
    id: 'must',
    prompt: bi('Две улики уже указывают в одну сторону. Сейчас вы заметите третью, и ни одна улика не говорит против догадки. Какое слово тогда подойдёт к догадке?', 'Two clues already point the same way. You are about to notice a third, and no clue points against the guess. Which word fits the guess then?'),
    options: [
      { id: 'must', text: bi('must: вы почти уверены', 'must: you are almost sure') },
      { id: 'might', text: bi('might: это одна из возможностей', 'might: it is one possibility') },
      { id: 'is', text: bi('is: вы знаете это точно, как факт', 'is: you know it for a fact') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'clue-2' && (p.evidence ?? 'strong') === 'strong' && (p.nowOnly === true || (p.time ?? 'now') === 'now'),
    resolve: () => 'must',
    why: bi('Когда все улики указывают в одну сторону и ни одна не говорит против, вы делаете вывод и говорите must. Is говорят о факте, который знают, а не выводят: никто не видел, что происходит, поэтому это всё ещё догадка.', 'When every clue points the same way and none points against, you draw a conclusion and say must. Is is for a fact you know, not one you work out: nobody saw what happened, so it is still a guess.'),
  },
  {
    id: 'must-have',
    prompt: bi('Две улики уже указывают в одну сторону, а догадка касается прошлого. Как будет построена уверенная догадка после третьей улики?', 'Two clues already point the same way, and the guess is about the past. How is the confident guess built after the third clue?'),
    options: [
      { id: 'must-have', text: bi('must have + третья форма: «must have come», «must have had»', 'must have + past participle: “must have come”, “must have had”') },
      { id: 'must-past', text: bi('must + прошедшая форма: «must came», «must had»', 'must + past form: “must came”, “must had”') },
      { id: 'must-be', text: bi('must be + третья форма: «must be come»', 'must be + past participle: “must be come”') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'clue-2' && (p.evidence ?? 'strong') === 'strong' && !p.nowOnly && p.time === 'past',
    resolve: () => 'must-have',
    why: bi('О прошлом говорят must have и третья форма глагола: must have come, must have had. Сам must не меняется, а прошлое передаёт have.', 'About the past, say must have + the past participle: must have come, must have had. Must itself does not change; have carries the past.'),
  },
  {
    id: 'cant',
    prompt: bi('Новая улика исключает догадку. Как сказать, что это невозможно?', 'The new clue rules the guess out. How do you say that it is impossible?'),
    options: [
      { id: 'cant', text: bi('can’t: «не может быть»', 'can’t: it is impossible') },
      { id: 'mustnt', text: bi('mustn’t, отрицание от must', 'mustn’t, the negative of must') },
      { id: 'mightnot', text: bi('might not: «может быть, и нет»', 'might not: perhaps not') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'clue-1' && p.evidence === 'against',
    resolve: () => 'cant',
    why: bi('Невозможное называют с can’t. Mustn’t в британском английском означает запрет, а might not оставляет догадке шанс, хотя улика её исключила.', 'Can’t says that something is impossible. Mustn’t means that something is not allowed, and might not still leaves the guess a chance, though the clue has ruled it out.'),
  },
];

const cards: Scene<CState>['cards'] = {
  picture: { title: bi('Картинка', 'The picture'), what: bi('Картинка показывает ситуацию и вопрос, на который нет готового ответа. Ответ приходится выводить из того, что видно, то есть из улик.', 'The picture shows a situation and a question with no ready answer. You have to work the answer out from what you can see: the clues.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Ситуацию выбирает переключатель «Что на картинке», а время догадки — переключатель «О каком времени догадка».', 'The “The picture” and “The guess is about” switches.') },
  clue: { title: bi('Улика', 'A clue'), what: bi('Улика — то, что вы видите или знаете. Сама по себе она ничего не доказывает, но каждая улика делает догадку вероятнее или исключает её.', 'A clue is something you see or know. On its own it proves nothing, but each clue makes a guess more likely or rules it out.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Улики выбирает переключатель «Какие улики вы заметили».', 'The “The clues you notice” switch.') },
  scale: { title: bi('Шкала уверенности', 'The scale of certainty'), what: bi('Шкала показывает, насколько вы уверены. У левого края шкалы стоит «не может быть» (can’t), посередине — «может быть» (might, may, could), правее — «вероятно» (probably), а у правого края — «наверняка» (must). Факт, который вы знаете, догадкой не считается, и о нём говорят с is.', 'The scale shows how sure you are. On the left, impossible (can’t); in the middle, possible (might, may, could); further right, likely (probably); on the right, almost certain (must). A fact you know is not a guess: you say it with is.'), whoLabel: bi('Что её двигает', 'What moves it'), who: bi('Улики: каждая сдвигает стрелку вправо или, если исключает догадку, роняет её к левому краю.', 'The clues: each moves the needle right, or drops it to the left end if it rules the guess out.') },
  sentence: { title: bi('Догадка', 'The guess'), what: bi('Это предложение и есть ваша догадка. Модальный глагол в нём передаёт слушателю, насколько вы уверены, а остальные слова не меняются.', 'This sentence is your guess. Its modal tells the listener how sure you are; the other words stay the same.'), whoLabel: bi('Как она построена', 'How it is built'), who: bi('О настоящем: must, might, can’t + be или глагол в начальной форме. О прошлом: must, might, can’t + have + третья форма глагола.', 'About now: must, might, can’t + be or the base verb. About the past: must, might, can’t + have + past participle.') },
  tone: { title: bi('Тон', 'The tune'), what: bi('Уверенную догадку произносят с падающим тоном: голос твёрдо опускается на последнем ударном слове (↘). Неуверенную — с понижением и подъёмом (↘↗): голос опускается и снова поднимается, будто договаривает «но я не уверен».', 'A confident guess has a falling tune: the voice falls firmly on the last stressed word (↘). A guess you are not sure of has a fall-rise (↘↗): the voice falls and rises again, as if adding “but I’m not sure”.'), whoLabel: bi('Где это слышно', 'Where to hear it'), who: bi('В уроке «Скажите это вслух»: там вы повторяете такие фразы за диктором.', 'In the lesson “Say it aloud”, where you repeat such sentences after the speaker.') },
  stamp: { title: bi('Вывод', 'The conclusion'), what: bi('Печать подводит итог: она называет, насколько вы уверены, а слово в предложении передаёт эту уверенность слушателю.', 'The stamp sums up how sure you are; the word in the sentence carries it to the listener.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Его задают число улик и то, в какую сторону они указывают.', 'How many clues you have and which way they point.') },
};

/** Labels under the scale: where each word stands. */
const MARKS: [number, string][] = [[LEVEL.cant, 'can’t'], [LEVEL.might, 'might · may · could'], [LEVEL.probably, 'probably'], [LEVEL.must, 'must']];

export const cluesScene: Scene<CState> = {
  id: 'en-b1.x.clues',
  title: bi('Шкала уверенности: как улики превращаются в догадку', 'The scale of certainty: from clues to a guess'),
  summary: bi('Слева картинка с вопросом и уликами: бледные улики вы ещё не заметили, яркие уже заметили. Справа шкала уверенности от «не может быть» до «наверняка». Каждая замеченная улика сдвигает стрелку шкалы, а предложение под шкалой меняет модальный глагол: might, probably, must или can’t. Предпоследний шаг показывает тон фразы, последний ставит печать с выводом, а красная карточка отмечает ошибку.', 'On the left is a picture with a question and clues: faded clues you have not noticed yet, bright ones you have. On the right is a scale of certainty from impossible to almost certain. Each clue you notice moves the needle, and the sentence under the scale changes its modal: might, probably, must or can’t. The step before last shows the tune of the sentence, the last one stamps the conclusion, and a red card marks a mistake.'),
  knobs,
  breaks: [
    { id: 'mustnt', label: bi('Сказать mustn’t вместо can’t, как «не может быть»', 'Say mustn’t for “impossible”'), when: (p) => p.evidence === 'against' },
    { id: 'can', label: bi('Сказать can вместо might, как «может быть»', 'Say can for a guess about one case'), when: (p) => p.evidence === 'weak' },
    { id: 'to', label: bi('Поставить to после must, как после have to', 'Put to after must, as after have to'), when: (p) => p.nowOnly === true || (p.time ?? 'now') === 'now' },
    { id: 'no-have', label: bi('Поставить после must прошедшую форму вместо have и третьей формы', 'Put a past form straight after must, without have'), when: (p) => !p.nowOnly && p.time === 'past' },
  ],
  exclusiveBreaks: bi('без ошибки', 'no mistake'),
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  compactPhone: true,
  size: (narrow) => (narrow ? { w: 390, h: 640 } : { w: 800, h: 380 }),
  run: runClues,
  objects(f, v) {
    const st = f.state;
    const g = CLUES[st.sit][st.time];
    const out: Obj[] = [];
    const W = v.narrow ? 390 : 800;
    const pic = v.narrow ? { x: 10, y: 50, w: 370, h: 250 } : { x: 20, y: 50, w: 360, h: 300 };
    const right = v.narrow ? { x: 10, y: 312 } : { x: 400, y: 50 };
    const rw = v.narrow ? 370 : 380;
    out.push({ key: 'picture', kind: 'box', ...pic, label: t(CLUES[st.sit].title), card: 'picture', props: { fam: 'store' } });
    out.push({ key: 'question', kind: 'text', x: pic.x + 14, y: pic.y + 44, w: pic.w - 28, label: g.question.en, card: 'picture', props: { wrap: v.narrow ? 46 : 44 } });
    // Every clue of the situation sits in the picture; the ones not noticed yet are faded.
    const all: Clue[] = st.evidence === 'against' ? [g.clues[0], g.against] : st.evidence === 'weak' ? [g.clues[0]] : g.clues;
    all.forEach((c, i) => {
      const seen = st.seen.includes(c);
      const ruler = c === g.against;
      out.push({ key: `clue-${i}`, kind: 'chip', x: pic.x + 14, y: pic.y + (v.narrow ? 92 : 100) + i * (v.narrow ? 50 : 58), w: pic.w - 28, h: v.narrow ? 42 : 48, label: wrapText(c.en, v.narrow ? 46 : 44).join('\n'), state: seen ? (ruler ? 'err' : undefined) : 'off', card: 'clue', props: { fam: seen ? (ruler ? 'neutral' : 'flow') : 'neutral' }, cls: seen ? undefined : 'sc-off' });
    });
    // The scale: a tape filled up to the needle, the needle itself and the words under it.
    const tapeY = right.y + 40;
    out.push({ key: 'scale', kind: 'tape', x: right.x, y: tapeY, w: rw, h: 26, card: 'scale', state: st.certainty === 'cant' ? 'err' : st.certainty === 'must' ? 'ok' : 'warn', props: { a: 0, b: Math.max(0.002, st.level), ticks: 4 } });
    out.push({ key: 'needle', kind: 'marker', x: right.x + rw * st.level - 1, y: tapeY - 12, h: 50, card: 'scale', label: st.certainty ? (st.certainty === 'cant' ? 'can’t' : st.certainty) : '?', props: { anchor: st.level < 0.2 ? 'start' : st.level > 0.85 ? 'end' : 'middle' } });
    MARKS.forEach(([x, w], i) => out.push({ key: `mark-${i}`, kind: 'text', x: Math.min(right.x + rw - (i === 1 ? 140 : 70), Math.max(right.x, right.x + rw * x - (i === 1 ? 50 : i === 3 ? 30 : 10))), y: tapeY + 64 + (i % 2) * 14, w: i === 1 ? 140 : 70, label: w, card: 'scale', state: 'muted', props: { size: 'small', mono: true } }));
    // The guess under the scale.
    const sy = tapeY + (v.narrow ? 110 : 112);
    out.push({ key: 'sentence', kind: 'chip', x: right.x, y: sy, w: rw, h: 54, label: wrapText(st.text, v.narrow ? 44 : 46).join('\n'), state: st.broken ? 'err' : st.stage === 'question' ? 'warn' : undefined, card: 'sentence', props: { fam: 'flow' }, from: st.seen.length ? `clue-${st.seen.length - 1}` : undefined });
    if (st.stage === 'tone' || (st.stage === 'done' && !st.broken)) {
      const sure = st.certainty !== 'might';
      out.push({ key: 'tone', kind: 'chip', x: right.x, y: sy + 64, w: rw, h: 30, label: sure ? t(bi('↘  падающий тон: вы уверены', '↘  falling tune: you sound sure')) : t(bi('↘↗  понижение и подъём: вы не уверены', '↘↗  fall-rise: you are not sure')), card: 'tone', props: { fam: sure ? 'store' : 'neutral' } });
    }
    if (st.stage === 'done') {
      const name = st.broken ? t(bi('ОШИБКА В ДОГАДКЕ', 'A MISTAKE')) : t(st.certainty === 'must' ? bi('ПОЧТИ НАВЕРНЯКА', 'ALMOST CERTAIN') : st.certainty === 'cant' ? bi('НЕ МОЖЕТ БЫТЬ', 'IMPOSSIBLE') : st.certainty === 'probably' ? bi('ВЕРОЯТНО', 'LIKELY') : bi('ВОЗМОЖНО', 'POSSIBLE'));
      out.push({ key: 'stamp', kind: 'stamp', x: 20, y: 8, w: v.narrow ? 260 : 300, h: 34, label: name, state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'sentence' });
      if (!st.broken) out.push({ key: 'form', kind: 'text', card: 'sentence', x: right.x, y: sy + 108, w: W - right.x - 20, label: st.time === 'now' ? 'must / might / can’t + be or the base verb' : 'must / might / can’t + have + past participle', state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 52 : 56 } });
    }
    return out;
  },
};

export const cluesExplainer: ExplainerReg = {
  id: cluesScene.id,
  title: cluesScene.title,
  block: 'en-b1',
  summary: cluesScene.summary,
  mount: (el, ctx) => mountScene(cluesScene, el, ctx),
};
