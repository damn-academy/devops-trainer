// en-b1.x.nowline — the line of "now", a living model of the present perfect.
// The present perfect looks at the past from now. The learner chooses what
// kind of past it is, and the tense follows:
//   a stretch that started in the past and goes on now → present perfect
//     continuous for an activity (I've been learning Portuguese since March),
//     present perfect for a state (I've known Ana since March);
//   an event at some time before now, the time not said, whose result or
//     experience matters now → present perfect (I've found a flat);
//   an event at a named, finished time → past simple (I found a flat in May).
// For a stretch the learner moves its start (a knob or a drag): the pin at
// the start is "since <month>", the brace along it is "for <n> months", so
// since names a point and for names a length of the same stretch.
// "Break it" plays a common mistake, the present for something that started
// in the past: "I'm in Lisbon for eight months" is heard as a plan, eight
// months from now. The Russian interface names where the habit comes from
// ("Я в Лиссабоне восемь месяцев"); the English interface is for learners of
// any first language, so it explains the mistake without quoting one.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import '../deep/explainers/explainers.css';

export type NowShape = 'span' | 'point' | 'dated';
export type NowVerb = 'activity' | 'state';
export type NowTense = 'present perfect continuous' | 'present perfect' | 'past simple';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/**
 * "Now" in the model is November, the month of the whole module: Emma moved
 * to Lisbon in March and has lived there for eight months, George came in
 * September and has worked with Sofia for two months.
 */
const NOW = 10;
/** At twelve months the start is last November: the model names it so, not as this November. */
const monthRu = (ago: number): string => `${MONTHS_RU[(NOW - ago + 12) % 12]}${ago === 12 ? ' прошлого года' : ''}`;
const MONTHS_RU = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const NUM = ['', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** The month a stretch started, `ago` months before November. */
export const startMonth = (ago: number): string => MONTHS[(NOW - ago + 12) % 12];
/** The length of the stretch as English says it after for. */
export const forPhrase = (ago: number): string => (ago === 1 ? 'for a month' : ago === 12 ? 'for a year' : `for ${NUM[ago]} months`);
export const sincePhrase = (ago: number): string => (ago === 12 ? 'since last November' : `since ${startMonth(ago)}`);

const NUM_RU = ['', 'месяц', 'два месяца', 'три месяца', 'четыре месяца', 'пять месяцев', 'шесть месяцев', 'семь месяцев', 'восемь месяцев', 'девять месяцев', 'десять месяцев', 'одиннадцать месяцев', 'год'];
const NUM_RU_AGO = ['', 'месяц назад', 'два месяца назад', 'три месяца назад', 'четыре месяца назад', 'пять месяцев назад', 'шесть месяцев назад', 'семь месяцев назад', 'восемь месяцев назад', 'девять месяцев назад', 'десять месяцев назад', 'одиннадцать месяцев назад', 'год назад'];
const agoEn = (ago: number) => (ago === 1 ? 'a month ago' : ago === 12 ? 'a year ago' : `${NUM[ago]} months ago`);

/** The common mistake for the stretch on the screen: the present with for, read as a plan. */
export function brokenExample(verb: NowVerb, ago: number) {
  const len = forPhrase(ago);
  const state = verb === 'state';
  return {
    wrong: state ? `I’m in Lisbon ${len}.` : `I’m learning Portuguese ${len}.`,
    right: state ? `I’ve been in Lisbon ${len}.` : `I’ve been learning Portuguese ${len}.`,
    label: state ? 'be in Lisbon' : 'learning Portuguese',
    ru: {
      started: state ? `Вы приехали в Лиссабон в ${monthRu(ago)}` : `Вы начали учить португальский в ${monthRu(ago)}`,
      still: state ? 'живёте там до сих пор' : 'учите его до сих пор',
      present: state ? `я в Лиссабоне ${NUM_RU[ago]}` : `я учу португальский ${NUM_RU[ago]}`,
      length: NUM_RU[ago],
      ago: NUM_RU_AGO[ago],
    },
    en: {
      started: state ? `You came to Lisbon in ${ago === 12 ? 'November last year' : startMonth(ago)}` : `You began to learn Portuguese in ${ago === 12 ? 'November last year' : startMonth(ago)}`,
      still: state ? 'you are still there' : 'you are still learning it',
    },
  };
}

/** The tense the kind of past implies: the heart of the model, tested on its own. */
export function nowTenseFor(shape: NowShape, verb: NowVerb = 'activity'): NowTense {
  if (shape === 'dated') return 'past simple';
  if (shape === 'point') return 'present perfect';
  return verb === 'state' ? 'present perfect' : 'present perfect continuous';
}

export function nowSentence(shape: NowShape, verb: NowVerb, ago: number): { sentence: string; alt?: string; form: string } {
  if (shape === 'dated') return { sentence: 'I found a flat in May.', form: 'past simple: found, moved, went' };
  if (shape === 'point') return { sentence: 'I’ve found a flat near the river.', form: 'have / has + past participle' };
  if (verb === 'state') return { sentence: `I’ve known Ana ${sincePhrase(ago)}.`, alt: `I’ve known Ana ${forPhrase(ago)}.`, form: 'have / has + past participle (know is a state)' };
  return { sentence: `I’ve been learning Portuguese ${sincePhrase(ago)}.`, alt: `I’ve been learning Portuguese ${forPhrase(ago)}.`, form: 'have / has been + verb-ing' };
}

const WHY: Record<NowShape | 'state', Bi> = {
  span: bi('Действие началось в прошлом и идёт до сих пор. Поэтому английский глагол ставят в present perfect continuous: have been и форма на -ing.', 'The activity started in the past and is still going on. English looks at it from now, so it takes the present perfect continuous: have been + -ing.'),
  state: bi('Состояние началось в прошлом и длится до сих пор. Глаголы состояния, такие как know, be и have, обычно не ставят в форму на -ing, поэтому нужен present perfect: I’ve known.', 'The state started in the past and is still true. State verbs such as know, be and have do not usually take -ing, so English uses the present perfect: I’ve known.'),
  point: bi('Когда именно это случилось, не сказано, зато важен результат: квартира у вас есть сейчас. Такое прошлое связано с настоящим, поэтому в английском нужен present perfect.', 'We don’t say when it happened; what matters is the result: you have a flat now. This past is linked with the present, so English uses the present perfect.'),
  dated: bi('Время события названо (in May), и это время уже прошло. О событии, у которого названо прошедшее время, в английском рассказывают в past simple, даже если результат виден и сейчас.', 'The time is named (in May), and it is over. For a finished time in the past English uses the past simple, even if the result is still there.'),
};

export interface NState { shape: NowShape; verb: NowVerb; ago: number; tense: NowTense; stage: 'line' | 'start' | 'span' | 'tense'; broken?: boolean; lisbon?: boolean }

export function runNow(p: Params, broken: Set<string>): Frame<NState>[] {
  const shape = String(p.shape ?? 'span') as NowShape;
  const verb = String(p.verb ?? 'activity') as NowVerb;
  const ago = Math.max(1, Math.min(12, Number(p.ago ?? 6)));
  const tense = nowTenseFor(shape, verb);
  const st = (stage: NState['stage'], extra: Partial<NState> = {}): NState => ({ shape, verb, ago, tense, stage, ...extra });
  const frames: Frame<NState>[] = [
    { id: 'line', focus: 'now', caption: bi('Перед вами линия времени. На ней отмечен момент «сейчас»: в этой модели сейчас ноябрь. Левее лежит прошлое, правее будущее.', 'This is a timeline with “now” marked on it: it is November. The past is to the left, the future to the right.'), state: st('line') },
  ];
  if (broken.has('present-for') && shape === 'span') {
    // The mistake follows the controls: the start and the length come from the slider, and the
    // example is the activity or the state the learner chose (be in Lisbon is a state, like know).
    const b = brokenExample(verb, ago);
    frames.push(
      { id: 'b-start', focus: 'span', caption: bi(`${b.ru.started} и ${b.ru.still}. По-русски хватает настоящего времени: «${b.ru.present}».`, `${b.en.started}, and ${b.en.still}. Many languages say this in the present tense, and learners often carry the habit into English.`), state: st('span', { lisbon: verb === 'state' }) },
      { id: 'b-moved', focus: 'span', caption: bi(`Скажем это по-английски в настоящем времени: ${b.wrong} Носитель языка поймёт такую фразу как план: он решит, что всё это продлится ${b.ru.length} и всё это время ещё впереди. Поэтому отрезок на схеме сдвигается в будущее.`, `Say it in English in the present: “${b.wrong}” A native speaker hears the length of the whole thing, as if it were planned: ${forPhrase(ago).replace(/^for /, '')}, still ahead of you. The stretch moves into the future.`), state: st('tense', { broken: true, lisbon: verb === 'state' }), stop: { tool: b.wrong, note: bi(`Чтобы сказать, что это началось ${b.ru.ago} и продолжается сейчас, нужен ${verb === 'state' ? 'present perfect' : 'present perfect continuous'}: ${b.right}`, `To say that it started ${agoEn(ago)} and is still going on, English needs the ${verb === 'state' ? 'present perfect' : 'present perfect continuous'}: ${b.right}`) } },
    );
    return frames;
  }
  if (shape === 'span') {
    frames.push(
      { id: 'start', focus: 'since', caption: bi(`В ${monthRu(ago)} вы ${verb === 'state' ? 'познакомились с Аной' : 'начали учить португальский'}. Этот момент называет since: ${sincePhrase(ago)}.`, `In ${ago === 12 ? 'November last year' : startMonth(ago)} you ${verb === 'state' ? 'met Ana' : 'began to learn Portuguese'}. “Since” names this point: ${sincePhrase(ago)}.`), state: st('start') },
      { id: 'span', focus: 'for', caption: bi(`Отрезок тянется до самого «сейчас», потому что ${verb === 'state' ? 'вы знакомы с Аной' : 'вы учите португальский'} до сих пор. Его длину называет for: ${forPhrase(ago)}. Since и for описывают один и тот же отрезок: since называет его начало, for называет его длину.`, `The stretch goes all the way to now, because it is still going on. “For” names its length: ${forPhrase(ago)}. “Since” and “for” describe the same stretch: since names its start, and for names its length.`), state: st('span') },
      { id: 'tense', focus: 'stamp', caption: verb === 'state' ? WHY.state : WHY.span, state: st('tense') },
    );
  } else if (shape === 'point') {
    frames.push(
      { id: 'start', focus: 'event', caption: bi('Когда-то до сегодняшнего дня вы нашли квартиру. Когда именно, не сказано: событие стоит где-то в прошлом без даты.', 'At some time before today you found a flat. We don’t say exactly when: the event sits somewhere in the past, without a date.'), state: st('start') },
      { id: 'span', focus: 'result', caption: bi('Важно другое: результат есть сейчас, ведь квартира у вас есть. Из-за этой связи с «сейчас» глагол ставят в present perfect.', 'What matters is that the result is here now: you have a flat. This link with now is what the present perfect expresses.'), state: st('span') },
      { id: 'tense', focus: 'stamp', caption: WHY.point, state: st('tense') },
    );
  } else {
    frames.push(
      { id: 'start', focus: 'event', caption: bi('Вы нашли квартиру в мае. У события есть дата, и этот месяц уже прошёл.', 'You found a flat in May. The event has a date, and that moment of the past is over.'), state: st('start') },
      { id: 'span', focus: 'date', caption: bi('Слова in May относят событие к маю, который уже прошёл. Даже если вы и сейчас живёте в этой квартире, фраза рассказывает о мае, а не о «сейчас».', 'The date “in May” puts the event in the finished past. Even if you still live in that flat, the sentence is about May, not about now.'), state: st('span') },
      { id: 'tense', focus: 'stamp', caption: WHY.dated, state: st('tense') },
    );
  }
  return frames;
}

const knobs: Knob[] = [
  { id: 'shape', label: bi('Какое это прошлое', 'What kind of past is it?'), kind: 'choice', default: 'span', options: [
    { id: 'span', label: bi('началось в прошлом и продолжается сейчас', 'it started in the past and is still going on') },
    { id: 'point', label: bi('случилось когда-то в прошлом, но когда, не сказано', 'it happened before now, but we don’t say when') },
    { id: 'dated', label: bi('случилось в названный момент прошлого', 'it happened at a named time in the past') },
  ] },
  { id: 'verb', label: bi('Что продолжается', 'What is still going on?'), kind: 'choice', default: 'activity', when: (p) => p.shape === 'span', options: [
    { id: 'activity', label: bi('действие: learn, work, wait', 'an activity: learn, work, wait') },
    { id: 'state', label: bi('состояние: know, be, have', 'a state: know, be, have') },
  ] },
  { id: 'ago', label: bi('Сколько месяцев назад это началось', 'How many months ago did it start?'), kind: 'range', default: 6, min: 1, max: 12, step: 1, when: (p) => p.shape === 'span' },
];

const asks: Ask[] = [{
  id: 'which-form',
  prompt: bi('Вы начали учить португальский несколько месяцев назад и учите до сих пор. Какая форма нужна английскому глаголу?', 'You started learning Portuguese a few months ago and are still learning it. Which form does English need?'),
  options: [
    { id: 'present simple', text: bi('present simple: I learn', 'present simple: I learn') },
    { id: 'past simple', text: bi('past simple: I learnt', 'past simple: I learnt') },
    { id: 'present perfect continuous', text: bi('present perfect continuous: I’ve been learning', 'present perfect continuous: I’ve been learning') },
  ],
  trigger: (c, p) => c.kind === 'frame' && c.id === 'tense' && p.shape === 'span' && p.verb !== 'state',
  resolve: (_f, p) => nowTenseFor(String(p.shape) as NowShape, String(p.verb) as NowVerb),
  why: bi('Действие началось в прошлом и продолжается сейчас, поэтому английский глагол ставят в present perfect continuous.', 'The activity started in the past and goes on now: English looks at it from now and uses the present perfect continuous.'),
}];

const cards: Scene<NState>['cards'] = {
  now: { title: bi('Сейчас', 'Now'), what: bi('«Сейчас» отмечает момент, когда вы говорите. Present perfect смотрит на прошлое отсюда.', 'The moment you are speaking. The present perfect looks at the past from here.'), who: bi('Его задаёт сам говорящий.', 'The speaker.') },
  since: { title: 'since', what: bi('Since называет начало отрезка, то есть момент, когда действие или состояние началось: since March, since 2019, since I moved here.', 'The start of the stretch, the moment it began: since March, since 2019, since I moved here.'), who: bi('Вы двигаете начало отрезка ползунком «Сколько месяцев назад это началось» или перетаскиваете метку since мышью.', 'You move it with the slider or by dragging.') },
  for: { title: 'for', what: bi('For называет длину отрезка: for six months, for two years, for ages.', 'The length of the stretch: for six months, for two years, for ages.'), who: bi('Она следует из начала отрезка и момента «сейчас».', 'It follows from the start of the stretch and now.') },
  span: { title: bi('Отрезок', 'The stretch'), what: bi('Отрезок показывает действие или состояние, которое началось в прошлом и продолжается до сих пор.', 'What started in the past and is still going on.'), who: bi('Его форму задаёт переключатель «Какое это прошлое».', 'The switch “What kind of past is it?”') },
  event: { title: bi('Событие', 'The event'), what: bi('Событие показывает то, что случилось один раз.', 'Something that happened once.'), who: bi('Его вид задаёт переключатель «Какое это прошлое».', 'The switch “What kind of past is it?”') },
  result: { title: bi('Результат сейчас', 'The result now'), what: bi('Событие оставило след в настоящем: квартира у вас есть. Из-за этого следа и нужен present perfect.', 'What the event left in the present: you have a flat. This is why English uses the present perfect.'), who: bi('Его показывает сама схема.', 'The model.') },
  date: { title: bi('Дата', 'The date'), what: bi('Дата называет момент прошлого: in May, last year, two weeks ago. С датой нужен past simple.', 'A named time in the past: in May, last year, two weeks ago. It takes the past simple.'), who: bi('Её называет говорящий.', 'The speaker.') },
  stamp: { title: bi('Время глагола', 'The tense'), what: bi('Время глагола следует из того, какое это прошлое и связано ли оно с «сейчас».', 'The tense follows from the kind of past and whether it is linked to now.'), who: bi('Его определяет грамматика английского языка.', 'The grammar of English.') },
};

export const nowlineScene: Scene<NState> = {
  id: 'en-b1.x.nowline',
  title: bi('Линия времени до «сейчас»', 'A timeline up to now'),
  summary: bi('На линии времени отмечен момент «сейчас». Прошлое на ней может быть отрезком, который тянется до «сейчас», событием без даты или событием с датой, и от этого зависит время глагола. У отрезка видно, что называет since и что называет for.', 'A timeline with “now” marked on it. The past can be a stretch that reaches now, an event without a date or an event with a date, and the tense follows from that choice. For a stretch you can see what “since” names and what “for” names.'),
  knobs,
  // The mistake is about a stretch up to now, so it is offered only for a stretch.
  breaks: [{ id: 'present-for', label: bi('Сказать по-английски в настоящем времени, как по-русски', 'Say it in the present tense'), when: (p) => (p.shape ?? 'span') === 'span' }],
  breakTitle: bi('Привычка, перенесённая из русского языка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 340 } : { w: 800, h: 300 }),
  run: runNow,
  drop: (key, target) => (key === 'since' && /^m\d+$/.test(target) ? `knob:ago=${target.slice(1)}` : null),
  objects(f, v) {
    const W = v.narrow ? 390 : 800;
    const k = W / 800;
    const X = (x: number) => Math.round(x * k);
    const y = v.narrow ? 150 : 140;
    const st = f.state;
    // Months are 38 units apart; now (November) stands at 600, a year ago at 144.
    const NOWX = 600, STEP = 38;
    const at = (ago: number) => NOWX - ago * STEP;
    const out: Obj[] = [
      { key: 'axis', kind: 'line', state: 'axis', props: { pa: [X(30), y], pb: [X(770), y] } },
      { key: 'now', kind: 'marker', x: X(NOWX), y: y - 90, h: 110, label: t(bi('сейчас (ноябрь)', 'now (November)')), card: 'now', props: { anchor: 'start' } },
      { key: 'past-t', kind: 'text', x: X(40), y: y + 14, w: 120, label: t(bi('прошлое', 'the past')), state: 'muted', props: { size: 'small' } },
      { key: 'future-t', kind: 'text', x: X(650), y: y + 14, w: 120, label: t(bi('будущее', 'the future')), state: 'muted', props: { size: 'small' } },
    ];
    if (st.stage === 'line') return out;
    if (st.broken) {
      const b = brokenExample(st.verb, st.ago);
      // The heard plan lasts as long as the slider says, so its stretch in the future grows with the months
      // (the future side holds 170 units: a year fills it, a month is a short stub).
      const len = Math.max(16, Math.round((170 * st.ago) / 12));
      const planLabel = `${b.label.replace(/^be /, '')} →`;
      const fits = len >= 120;
      out.push({ key: 'span', kind: 'chip', x: X(NOWX), y: y - 48, w: X(len), h: 34, label: fits ? planLabel : '', state: 'err', props: { fam: 'neutral' }, card: 'span' });
      if (!fits) out.push({ key: 'span-t', kind: 'text', x: X(NOWX), y: y - 56, w: X(200), label: planLabel, state: 'err', props: { size: 'small' } });
      out.push({ key: 'sentence', kind: 'text', x: X(40), y: y + 40, w: W - X(80), label: b.wrong, props: { wrap: v.narrow ? 52 : 100 } });
      out.push({ key: 'stamp', kind: 'stamp', x: v.narrow ? 20 : X(60), y: 18, w: v.narrow ? 170 : 200, h: 34, label: t(bi('ПЛАН НА БУДУЩЕЕ', 'A FUTURE PLAN')), state: 'err', card: 'stamp', from: 'span' });
      return out;
    }
    if (st.shape === 'span') {
      const x0 = at(st.ago);
      const targets = Array.from({ length: 12 }, (_, i) => ({ id: `m${i + 1}`, x: X(at(i + 1)), y }));
      out.push({ key: 'since', kind: 'marker', x: X(x0), y: y - 70, h: 90, label: sincePhrase(st.ago), card: 'since', props: { anchor: st.ago <= 6 ? 'end' : 'middle' }, drag: { alt: 'knob:ago', axis: 'x', targets } });
      if (st.stage !== 'start') {
        // A state verb is not put in the -ing form, so its stretch is labelled with the bare verb.
        const what = st.lisbon ? 'be in Lisbon' : st.verb === 'state' ? 'know Ana' : 'learning Portuguese';
        const roomy = NOWX - x0 >= 170;
        out.push({ key: 'span', kind: 'chip', x: X(x0), y: y - 48, w: X(NOWX - x0), h: 34, label: roomy ? what : '', props: { fam: 'flow' }, card: 'span' });
        // A short stretch cannot hold its label: it goes above, ending at now.
        if (!roomy) out.push({ key: 'span-t', kind: 'text', x: X(NOWX - 200), y: y - 76, w: X(200), label: what, props: { size: 'small', anchor: 'end' } });
        out.push({ key: 'for-brace', kind: 'line', state: 'axis', props: { pa: [X(x0), y + 46], pb: [X(NOWX), y + 46] } });
        out.push({ key: 'for', kind: 'text', x: X(x0), y: y + 52, w: X(NOWX - x0), label: forPhrase(st.ago), card: 'for', props: { size: 'small', mono: true } });
      }
    } else {
      const x = st.shape === 'point' ? 330 : 380;
      out.push({ key: 'event', kind: 'chip', x: X(x) - 50, y: y - 48, w: 100, h: 34, label: 'found\na flat', props: { fam: 'flow' }, card: 'event' });
      if (st.stage !== 'start' && st.shape === 'point') {
        out.push({ key: 'link', kind: 'line', state: 'dash', props: { pa: [X(x + 50), y - 31], pb: [X(NOWX), y - 31] } });
        out.push({ key: 'result', kind: 'chip', x: X(NOWX) - 46, y: y - 84, w: 92, h: 30, label: t(bi('есть квартира', 'a flat now')), props: { fam: 'flow' }, card: 'result' });
      }
      if (st.stage !== 'start' && st.shape === 'dated') {
        out.push({ key: 'date', kind: 'chip', x: X(x) - 40, y: y + 8, w: 80, h: 26, label: 'in May', props: { fam: 'neutral' }, card: 'date' });
      }
    }
    if (st.stage === 'tense') {
      const ex = nowSentence(st.shape, st.verb, st.ago);
      out.push({ key: 'stamp', kind: 'stamp', x: v.narrow ? 20 : X(60), y: 18, w: v.narrow ? 230 : 280, h: 34, label: st.tense.toUpperCase(), state: 'ok', card: 'stamp', from: st.shape === 'span' ? 'span' : 'event' });
      // Below the labels of since and now (y + 34) and the for brace (y + 52).
      const yy = y + (st.shape === 'span' ? 78 : 50);
      out.push({ key: 'sentence', kind: 'text', x: X(40), y: yy, w: W - X(80), label: ex.alt ? `${ex.sentence}  ${ex.alt}` : ex.sentence, props: { wrap: v.narrow ? 52 : 100 } });
      out.push({ key: 'form', kind: 'text', x: X(40), y: yy + (v.narrow ? 40 : 26), w: W - X(80), label: `form: ${ex.form}`, state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 56 : 110 } });
    }
    return out;
  },
};

export const nowlineExplainer: ExplainerReg = {
  id: nowlineScene.id,
  title: nowlineScene.title,
  block: 'en-b1',
  summary: nowlineScene.summary,
  mount: (el, ctx) => mountScene(nowlineScene, el, ctx),
};
