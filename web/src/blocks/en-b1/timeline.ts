// en-b1.x.timeline — the tense timeline, a living model of narrative tenses.
// A story has its own "now": the moment the narrator is talking about, the
// reference point ("when we got back to the café"). The learner places an
// event on the line of time, as a point or as a stretch, before the
// reference point or at it, and the tense follows from the placement:
//   point at the reference        → past simple      (the owner opened the door)
//   stretch around the reference  → past continuous  (the owner was cleaning)
//   point before the reference    → past perfect     (the owner had locked the door)
//   stretch before the reference  → past perfect continuous (had been cleaning)
//   a habit that is over now      → used to          (we used to think…)
// "Break it" plays a common mistake, telling an earlier event in the past
// simple: the order of events, and the meaning, change. The Russian interface
// names where the habit comes from (Russian has one past tense); the English
// interface is for learners of any first language, so it does not quote one.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import '../deep/explainers/explainers.css';

export type Shape = 'point' | 'span' | 'habit';
export type Place = 'before' | 'at';
export type Tense = 'past simple' | 'past continuous' | 'past perfect' | 'past perfect continuous' | 'used to';

/** The tense a placement implies: the heart of the model, tested on its own. */
export function tenseFor(shape: Shape, place: Place): Tense {
  if (shape === 'habit') return 'used to';
  if (shape === 'point') return place === 'before' ? 'past perfect' : 'past simple';
  return place === 'before' ? 'past perfect continuous' : 'past continuous';
}

export const EXAMPLE: Record<Tense, { sentence: string; form: string }> = {
  'past simple': { sentence: 'When we got back to the café, the owner opened the door.', form: 'verb + -ed / second form: opened, went' },
  'past continuous': { sentence: 'When we got back to the café, the owner was cleaning the tables.', form: 'was / were + verb-ing' },
  'past perfect': { sentence: 'When we got back to the café, the owner had locked the door.', form: 'had + past participle' },
  'past perfect continuous': { sentence: 'When we got back to the café, the owner had been cleaning for an hour.', form: 'had been + verb-ing' },
  'used to': { sentence: 'We used to go to the seaside every summer.', form: 'used to + verb' },
};

const WHY: Record<Tense, Bi> = {
  'past simple': bi('Однократное событие стоит в самой точке отсчёта. Это следующий шаг истории, поэтому глагол стоит в past simple.', 'The event is a point at the reference point: it is the next step of the story, so the past simple.'),
  'past continuous': bi('Действие началось раньше точки отсчёта и продолжалось после неё. Это фон, на котором случилось событие, поэтому глагол стоит в past continuous.', 'The action started before the reference point and went on after it: it is the background the event happened in, so the past continuous.'),
  'past perfect': bi('Событие закончилось раньше точки отсчёта. Это прошлое внутри прошлого, поэтому глагол стоит в past perfect.', 'The event was over before the reference point: it is the past before the past, so the past perfect.'),
  'past perfect continuous': bi('Действие длилось вплоть до точки отсчёта, поэтому глагол стоит в past perfect continuous. Подробно эту форму разбирает уровень B2.', 'The action went on up to the reference point: the past perfect continuous. Level B2 covers this form in detail.'),
  'used to': bi('Привычка повторялась в прошлом, а сейчас её уже нет, поэтому нужна конструкция used to.', 'A habit repeated in the past and is over now: used to.'),
};

export interface TState { shape: Shape; place: Place; tense: Tense; stage: 'line' | 'ref' | 'event' | 'tense'; broken?: boolean }

export function run(p: Params, broken: Set<string>): Frame<TState>[] {
  const shape = String(p.shape) as Shape;
  const place = String(p.place) as Place;
  const tense = tenseFor(shape, place);
  const st = (stage: TState['stage'], extra: Partial<TState> = {}): TState => ({ shape, place, tense, stage, ...extra });
  const frames: Frame<TState>[] = [
    { id: 'line', focus: 'now', caption: bi('Перед вами линия времени. Справа отмечен момент «сейчас», а вся история лежит левее него, потому что всё в ней уже прошло.', 'This is the line of time. "Now" is on the right, and the whole story lies to the left of it: everything in it is past.'), state: st('line') },
    { id: 'ref', focus: 'ref', caption: bi('У рассказа есть своё «сейчас», то есть момент, о котором говорит рассказчик. Здесь это «когда мы вернулись в кафе», и мы будем называть его точкой отсчёта.', 'A story has its own "now": the moment the narrator is talking about, here "when we got back to the café". Call it the reference point.'), state: st('ref') },
  ];
  if (broken.has('no-perfect') && shape !== 'habit') {
    frames.push(
      { id: 'b-event', focus: 'event', caption: bi('Хозяйка заперла дверь раньше, чем мы вернулись. По-русски для этого хватает обычного прошедшего времени: «хозяйка заперла дверь».', 'The owner locked the door before we got back. Many languages use their only past tense here, so learners often reach for the past simple too.'), state: st('event', { place: 'before', shape: 'point', tense: 'past perfect' }) },
      { id: 'b-moved', focus: 'event', caption: bi('Скажем то же по-английски в past simple: When we got back, the owner locked the door. Past simple ставит событие в точку отсчёта, и теперь хозяйка запирает дверь у нас на глазах, то есть смысл стал другим.', 'Say it in English in the past simple: "When we got back, the owner locked the door." The past simple puts the event at the reference point, and the door is locked in front of us: the meaning has changed.'), state: st('tense', { place: 'at', shape: 'point', tense: 'past simple', broken: true }), stop: { tool: 'When we got back, the owner locked the door.', note: bi('Чтобы сказать, что дверь к нашему приходу уже была заперта, нужен past perfect: had locked.', 'To say the door was already locked, English needs the past perfect: had locked.') } },
    );
    return frames;
  }
  frames.push(
    { id: 'event', focus: 'event', caption: shape === 'habit'
      ? bi('Привычка складывается из многих похожих событий в прошлом. К моменту «сейчас» она прекратилась.', 'A habit is many similar events in the past. By "now" it has stopped.')
      : shape === 'point'
        ? (place === 'before' ? bi('Однократное событие стоит левее точки отсчёта, потому что оно закончилось раньше неё.', 'A point event stands to the left of the reference point: it was over earlier.') : bi('Событие-точка стоит в самой точке отсчёта, то есть происходит в тот момент, о котором идёт рассказ.', 'A point event stands at the reference point itself.'))
        : (place === 'before' ? bi('Длительное действие тянется вплоть до точки отсчёта.', 'An ongoing action stretches up to the reference point.') : bi('Длительное действие охватывает точку отсчёта, потому что оно шло и до неё, и после.', 'An ongoing action surrounds the reference point: it went on before and after it.')),
      state: st('event') },
    { id: 'tense', focus: 'stamp', caption: WHY[tense], state: st('tense') },
  );
  return frames;
}

const knobs: Knob[] = [
  { id: 'shape', label: bi('Какое это событие', 'The event is'), kind: 'choice', default: 'point', options: [
    { id: 'point', label: bi('точка (случилось один раз)', 'a single event (it happened once)') },
    { id: 'span', label: bi('отрезок (шло какое-то время)', 'a stretch (it went on for a while)') },
    { id: 'habit', label: bi('привычка (повторялось, а теперь нет)', 'a habit (it repeated, not any more)') },
  ] },
  { id: 'place', label: bi('Где событие стоит относительно точки отсчёта', 'Where is the event? Before the reference point or at it'), kind: 'choice', default: 'before', when: (p) => p.shape !== 'habit', options: [
    { id: 'before', label: bi('раньше неё', 'before it') },
    { id: 'at', label: bi('в ней или вокруг неё', 'at it or around it') },
  ] },
];

const asks: Ask[] = [{
  id: 'which-tense',
  prompt: bi('Событие закончилось раньше точки отсчёта. Какое время нужно английскому глаголу?', 'The event was over before the reference point. Which tense does English need?'),
  options: [
    { id: 'past simple', text: bi('past simple', 'past simple') },
    { id: 'past continuous', text: bi('past continuous', 'past continuous') },
    { id: 'past perfect', text: bi('past perfect', 'past perfect') },
  ],
  trigger: (c, p) => c.kind === 'frame' && c.id === 'tense' && p.shape === 'point' && p.place === 'before',
  resolve: (_f, p) => tenseFor(String(p.shape) as Shape, String(p.place) as Place),
  why: bi('Для прошлого внутри прошлого английский использует past perfect: had и третью форму глагола.', 'The past before the past is the past perfect: had + past participle.'),
}];

const cards: Scene<TState>['cards'] = {
  now: { title: bi('Сейчас', 'Now'), what: bi('Момент, когда рассказчик говорит. Всё, что стоит левее него, относится к прошлому.', 'The moment the narrator speaks. Everything to the left is the past.'), who: bi('Его задаёт сам рассказчик.', 'The narrator.') },
  ref: { title: bi('Точка отсчёта', 'The reference point'), what: bi('Момент в прошлом, о котором сейчас идёт рассказ. Время глагола показывает, где событие стоит относительно этого момента.', 'The moment in the past the story is about. The tense of a verb shows where an event stands relative to it.'), who: bi('Её задаёт придаточное предложение с when, by the time или while.', 'A clause with when, by the time or while sets it.') },
  event: { title: bi('Событие', 'The event'), what: bi('То, о чём сообщает глагол. Перетащите событие на линии или выберите его место переключателем.', 'What the verb tells about. Drag it, or choose its place with the switch.'), who: bi('Его ставите на линию вы.', 'You place it on the line.') },
  stamp: { title: bi('Время глагола', 'The tense'), what: bi('Время глагола следует из того, где событие стоит относительно точки отсчёта.', 'The tense follows from where the event stands relative to the reference point.'), who: bi('Его определяет грамматика английского языка.', 'The grammar of English.') },
};

export const timelineScene: Scene<TState> = {
  id: 'en-b1.x.timeline',
  title: bi('Линия времени рассказа', 'The tense timeline'),
  summary: bi('На линии времени отмечены момент «сейчас» и точка отсчёта рассказа. Событие можно поставить точкой или отрезком раньше точки отсчёта или в неё саму, и из его положения следует время глагола.', 'A line of time with "now" and the reference point of a story. An event is placed as a point or a stretch, before the reference point or at it, and the tense follows from its place.'),
  knobs,
  breaks: [{ id: 'no-perfect', label: bi('Рассказать о раннем событии в past simple', 'Describe the earlier event in the past simple') }],
  breakTitle: bi('Привычка, перенесённая из русского языка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 330 } : { w: 800, h: 300 }),
  run,
  drop: (key, target) => (key === 'event' && (target === 'before' || target === 'at') ? `knob:place=${target}` : null),
  objects(f, v) {
    const W = v.narrow ? 390 : 800;
    const k = W / 800;
    const X = (x: number) => Math.round(x * k);
    const y = v.narrow ? 150 : 140;
    const st = f.state;
    const out: Obj[] = [
      { key: 'axis', kind: 'line', state: 'axis', props: { pa: [X(30), y], pb: [X(770), y] } },
      { key: 'now', kind: 'marker', x: X(720), y: y - 90, h: 110, label: t(bi('сейчас', 'now')), card: 'now' },
      { key: 'past-t', kind: 'text', x: X(40), y: y + 14, w: 120, label: t(bi('прошлое', 'the past')), state: 'muted', props: { size: 'small' } },
    ];
    if (st.stage !== 'line') {
      out.push({ key: 'ref', kind: 'marker', x: X(430), y: y - 90, h: 110, label: 'when we got back', card: 'ref', props: { anchor: 'middle' } });
    }
    if (st.stage === 'event' || st.stage === 'tense') {
      const fam = st.broken ? 'neutral' : 'flow';
      const drag = st.shape === 'habit' || st.broken ? undefined : { alt: 'knob:place', axis: 'x' as const, targets: [{ id: 'before', x: X(250), y, label: 'before' }, { id: 'at', x: X(430), y, label: 'at' }] };
      if (st.shape === 'habit') {
        for (const [i, x] of [120, 230, 340, 450, 560].entries()) out.push({ key: `habit-${i}`, kind: 'chip', x: X(x) - 14, y: y - 34, w: 28, h: 24, label: '•', props: { fam }, card: 'event', seq: i });
        out.push({ key: 'habit-end', kind: 'text', x: X(600), y: y - 60, w: X(150), label: t(bi('больше нет', 'not any more')), state: 'err', props: { size: 'small' } });
      } else if (st.shape === 'point') {
        const x = st.place === 'before' ? 250 : 430;
        out.push({ key: 'event', kind: 'chip', x: X(x) - 50, y: y - 48, w: 100, h: 34, label: st.broken ? 'locked' : st.stage !== 'tense' ? (st.place === 'before' ? 'lock\nthe door' : 'open\nthe door') : st.place === 'before' ? 'had locked\nthe door' : 'opened\nthe door', state: st.broken ? 'err' : undefined, props: { fam }, card: 'event', drag });
      } else {
        const [a, b] = st.place === 'before' ? [110, 410] : [330, 560];
        out.push({ key: 'event', kind: 'chip', x: X(a), y: y - 48, w: X(b - a), h: 34, label: 'cleaning the tables', props: { fam }, card: 'event', drag });
      }
    }
    if (st.stage === 'tense') {
      const ex = EXAMPLE[st.tense];
      out.push({ key: 'stamp', kind: 'stamp', x: v.narrow ? W - 168 : X(560), y: 18, w: v.narrow ? 150 : 190, h: 34, label: st.tense.toUpperCase(), state: st.broken ? 'err' : 'ok', card: 'stamp', from: st.shape === 'habit' ? 'habit-0' : 'event' });
      out.push({ key: 'sentence', kind: 'text', x: X(40), y: y + 40, w: W - X(80), label: st.broken ? 'When we got back, the owner locked the door.' : ex.sentence, props: { wrap: v.narrow ? 52 : 100 } });
      out.push({ key: 'form', kind: 'text', x: X(40), y: y + (v.narrow ? 100 : 74), w: W - X(80), label: st.broken ? '' : `form: ${ex.form}`, state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 56 : 110 } });
    }
    return out;
  },
};

export const timelineExplainer: ExplainerReg = {
  id: timelineScene.id,
  title: timelineScene.title,
  block: 'en-b1',
  summary: timelineScene.summary,
  mount: (el, ctx) => mountScene(timelineScene, el, ctx),
};
