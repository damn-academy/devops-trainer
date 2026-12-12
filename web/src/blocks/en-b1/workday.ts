// en-b1.x.workday — result or activity, a living model of the two forms of
// the present perfect. A working day runs from nine to now (one o'clock):
// the learner has been answering calls since nine, and every answered call
// drops onto the line as a chip, so the stretch and the pile of calls grow
// together. What the speaker wants to say picks the form:
//   how many are done → the pile is counted at now → present perfect simple
//     (I've answered forty calls);
//   what you have been doing and how long → the stretch is measured →
//     present perfect continuous (I've been answering calls since nine).
// The learner moves the start of the day (a knob or a drag) and sees the
// count and "for <n> hours" change together. "Break it" plays the mix of the
// two: a number of things done with the continuous form ("I've been
// answering forty calls"), which English does not say.

import { bi, t } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import '../deep/explainers/explainers.css';

export type WorkFocus = 'count' | 'activity';
export type WorkForm = 'present perfect simple' | 'present perfect continuous';

/** Now is one o'clock; the day starts `hours` hours earlier. */
const NOW_H = 13;
const CALLS_PER_HOUR = 10;
const NUM = ['', 'an hour', 'two hours', 'three hours', 'four hours', 'five hours', 'six hours'];
const WORDS = ['', 'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty'];
const CLOCK = (h: number) => (h === 12 ? 'twelve' : h > 12 ? ['one', 'two', 'three'][h - 13] : ['', '', '', '', '', '', '', 'seven', 'eight', 'nine', 'ten', 'eleven'][h]);

/** The form the speaker's focus implies: the heart of the model, tested on its own. */
export const workFormFor = (focus: WorkFocus): WorkForm => (focus === 'count' ? 'present perfect simple' : 'present perfect continuous');
export const startHour = (hours: number): number => NOW_H - hours;
export const callsBy = (hours: number): number => hours * CALLS_PER_HOUR;

export function workSentence(focus: WorkFocus, hours: number): { sentence: string; form: string } {
  return focus === 'count'
    ? { sentence: `I’ve answered ${WORDS[hours]} calls.`, form: 'have / has + past participle: how many are done' }
    : { sentence: `I’ve been answering calls since ${CLOCK(startHour(hours))} o’clock, for ${NUM[hours]}.`, form: 'have / has been + verb-ing: what you have been doing and how long' };
}

/** The mix that English does not say, for the chosen morning. */
export const mixSentence = (hours: number): string => `I’ve been answering ${WORDS[hours]} calls.`;

export interface WState { focus: WorkFocus; hours: number; form: WorkForm; stage: 'day' | 'start' | 'calls' | 'form'; broken?: boolean }

export function runWork(p: Params, broken: Set<string>): Frame<WState>[] {
  const focus = String(p.focus ?? 'count') as WorkFocus;
  const hours = Math.max(1, Math.min(6, Number(p.hours ?? 4)));
  const form = workFormFor(focus);
  const st = (stage: WState['stage'], extra: Partial<WState> = {}): WState => ({ focus, hours, form, stage, ...extra });
  const frames: Frame<WState>[] = [
    { id: 'day', focus: 'now', caption: bi('Перед вами рабочий день. Сейчас час дня, и вы всё ещё на работе: левее лежит утро, правее остаток дня.', 'This is a working day. It is one o’clock now, and you are still at work: the morning is to the left, the rest of the day to the right.'), state: st('day') },
    { id: 'start', focus: 'start', caption: bi(`В ${startHour(hours)}:00 вы начали отвечать на звонки и отвечаете до сих пор.`, `At ${startHour(hours)}:00 you started answering calls, and you are still answering them.`), state: st('start') },
    { id: 'calls', focus: 'pile', caption: bi(`Отрезок дня тянется до «сейчас», и на нём копятся отвеченные звонки: к часу дня их уже ${callsBy(hours)}. У одного и того же утра есть две стороны: занятие, которое длится, и результат, который можно посчитать.`, `The stretch of the day reaches now, and answered calls pile up along it: by one o’clock there are ${callsBy(hours)}. The same morning has two sides: an activity that goes on, and a result you can count.`), state: st('calls') },
  ];
  if (broken.has('count-continuous')) {
    const n = WORDS[hours], since = CLOCK(startHour(hours));
    frames.push({ id: 'b-mix', focus: 'pile', caption: bi(`Назовём число звонков в длительной форме: I’ve been answering ${n} calls. Длительная форма говорит о занятии, а число говорит о результате, поэтому носитель так не скажет.`, `Say the number of calls in the continuous form: “I’ve been answering ${n} calls.” The continuous form is about the activity, but a number is about the result, so a native speaker does not say this.`), state: st('form', { broken: true }), stop: { tool: mixSentence(hours), note: bi(`С числом сделанного нужна простая форма: I’ve answered ${n} calls. Длительная остаётся для занятия и его длины: I’ve been answering calls since ${since}.`, `With a number of things done, English needs the simple form: I’ve answered ${n} calls. The continuous form is for the activity and how long: I’ve been answering calls since ${since}.`) } });
    return frames;
  }
  frames.push({
    id: 'form', focus: focus === 'count' ? 'pile' : 'stretch',
    caption: focus === 'count'
      ? bi('Вам важно, сколько сделано. Вы считаете звонки в точке «сейчас», и для такого результата нужна простая форма: present perfect simple.', 'What matters is how many are done. You count the calls at now, and a result like this takes the simple form: the present perfect simple.')
      : bi('Вам важно, чем вы заняты и как долго. Вы меряете отрезок, а не считаете звонки, и для занятия, которое длится до «сейчас», нужна длительная форма: present perfect continuous.', 'What matters is what you have been doing and for how long. You measure the stretch instead of counting the calls, and an activity that goes on up to now takes the continuous form: the present perfect continuous.'),
    state: st('form'),
  });
  return frames;
}

const knobs: Knob[] = [
  { id: 'focus', label: bi('Что вам важно сказать', 'What do you want to say?'), kind: 'choice', default: 'count', options: [
    { id: 'count', label: bi('сколько сделано', 'how many are done') },
    { id: 'activity', label: bi('чем вы заняты и как долго', 'what you have been doing and for how long') },
  ] },
  { id: 'hours', label: bi('Сколько часов назад вы начали', 'How many hours ago did you start?'), kind: 'range', default: 4, min: 1, max: 6, step: 1 },
];

const asks: Ask[] = [{
  id: 'which-form',
  prompt: bi('Коллега спрашивает: «Why do you look so tired?» Вы хотите сказать, чем были заняты всё утро. Какая форма нужна?', 'A colleague asks: “Why do you look so tired?” You want to say what you have been doing all morning. Which form do you need?'),
  options: [
    { id: 'present perfect simple', text: bi('present perfect simple: I’ve answered calls', 'present perfect simple: I’ve answered calls') },
    { id: 'present perfect continuous', text: bi('present perfect continuous: I’ve been answering calls', 'present perfect continuous: I’ve been answering calls') },
  ],
  trigger: (c, p) => c.kind === 'frame' && c.id === 'form' && p.focus === 'activity',
  resolve: () => 'present perfect continuous',
  why: bi('Усталость показывает занятие, а не результат: вы всё утро отвечали на звонки, поэтому нужна длительная форма.', 'Being tired shows the activity, not the result: you have been answering calls all morning, so the continuous form fits.'),
}];

const cards: Scene<WState>['cards'] = {
  now: { title: bi('Сейчас', 'Now'), what: bi('«Сейчас» отмечает час дня, момент, когда вы говорите. Обе формы present perfect смотрят на утро отсюда.', '“Now” marks one o’clock, the moment you are speaking. Both forms of the present perfect look at the morning from here.'), who: bi('Его задаёт сам говорящий.', 'The speaker.') },
  start: { title: bi('Начало', 'The start'), what: bi('Начало отмечает, когда вы взялись за звонки: since nine.', 'The start marks when you began the calls: since nine.'), who: bi('Вы двигаете его ползунком «Сколько часов назад вы начали» или перетаскиваете мышью.', 'You move it with the slider “How many hours ago did you start?” or drag it.') },
  stretch: { title: bi('Занятие', 'The activity'), what: bi('Отрезок показывает занятие, которое началось утром и длится до сих пор. О нём говорит длительная форма: I’ve been answering calls.', 'The stretch shows the activity that started in the morning and is still going on. The continuous form talks about it: I’ve been answering calls.'), who: bi('Его длина следует из начала и момента «сейчас».', 'Its length follows from the start and now.') },
  pile: { title: bi('Результат', 'The result'), what: bi('Счётчик показывает, сколько звонков уже отвечено. О таком результате говорит простая форма: I’ve answered forty calls.', 'The counter shows how many calls are answered. The simple form talks about a result like this: I’ve answered forty calls.'), who: bi('По десять звонков в час, это видно на отрезке.', 'Ten calls an hour, as you can see along the stretch.') },
  stamp: { title: bi('Форма глагола', 'The form'), what: bi('Форма следует из того, что вам важно сказать: сколько сделано или чем вы заняты.', 'The form follows from what you want to say: how many are done, or what you have been doing.'), who: bi('Её выбирает говорящий.', 'The speaker.') },
};

export const workdayScene: Scene<WState> = {
  id: 'en-b1.x.workday',
  title: bi('Результат или занятие', 'Result or activity'),
  summary: bi('Рабочий день до «сейчас»: с утра вы отвечаете на звонки, и отвеченные звонки копятся на отрезке. Если вам важно, сколько сделано, вы считаете звонки и берёте простую форму; если важно, чем вы заняты, вы меряете отрезок и берёте длительную.', 'A working day up to now: you have been answering calls since the morning, and answered calls pile up along the stretch. If what matters is how many are done, you count the calls and use the simple form; if it is what you have been doing, you measure the stretch and use the continuous form.'),
  knobs,
  breaks: [{ id: 'count-continuous', label: bi('Назвать число сделанного в длительной форме', 'Say a number of things done in the continuous form') }],
  breakTitle: bi('Смешать результат и занятие', 'Mixing up result and activity'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 340 } : { w: 800, h: 300 }),
  run: runWork,
  drop: (key, target) => (key === 'start' && /^h\d+$/.test(target) ? `knob:hours=${target.slice(1)}` : null),
  objects(f, v) {
    const W = v.narrow ? 390 : 800;
    const k = W / 800;
    const X = (x: number) => Math.round(x * k);
    const y = v.narrow ? 150 : 140;
    const st = f.state;
    // Hours are 70 units apart; now (one o'clock) stands at 600.
    const NOWX = 600, STEP = 70;
    const at = (ago: number) => NOWX - ago * STEP;
    const out: Obj[] = [
      { key: 'axis', kind: 'line', state: 'axis', props: { pa: [X(30), y], pb: [X(770), y] } },
      { key: 'now', kind: 'marker', x: X(NOWX), y: y - 90, h: 110, label: t(bi('сейчас (13:00)', 'now (1 pm)')), card: 'now' },
    ];
    if (st.stage === 'day') return out;
    const x0 = at(st.hours);
    const targets = Array.from({ length: 6 }, (_, i) => ({ id: `h${i + 1}`, x: X(at(i + 1)), y }));
    out.push({ key: 'start', kind: 'marker', x: X(x0), y: y - 70, h: 90, label: `since ${startHour(st.hours)}:00`, card: 'start', props: { anchor: 'middle' }, drag: { alt: 'knob:hours', axis: 'x', targets } });
    if (st.stage === 'start') return out;
    const stretchOn = st.stage !== 'form' || st.focus === 'activity';
    out.push({ key: 'stretch', kind: 'chip', x: X(x0), y: y - 48, w: X(NOWX - x0), h: 34, label: 'answering calls', state: stretchOn ? undefined : 'off', props: { fam: 'flow' }, card: 'stretch' });
    // One small mark per ten calls along the stretch: the pile grows with the day.
    for (let i = 1; i <= st.hours; i++) out.push({ key: `call-${i}`, kind: 'text', x: X(at(st.hours - i + 1)) + 4, y: y + 6, w: X(STEP) - 8, label: '☎×10', state: 'muted', props: { size: 'small' } });
    const pileOn = st.stage !== 'form' || st.focus === 'count' || st.broken;
    out.push({ key: 'pile', kind: 'chip', x: X(NOWX) - X(130), y: y - 88, w: X(126), h: 30, label: `${callsBy(st.hours)} calls`, state: st.broken ? 'err' : pileOn ? undefined : 'off', props: { fam: 'store' }, card: 'pile' });
    if (st.focus === 'activity' && st.stage === 'form' && !st.broken) {
      out.push({ key: 'for-brace', kind: 'line', state: 'axis', props: { pa: [X(x0), y + 46], pb: [X(NOWX), y + 46] } });
      out.push({ key: 'for', kind: 'text', x: X(x0), y: y + 52, w: X(NOWX - x0), label: `for ${NUM[st.hours]}`, props: { size: 'small', mono: true } });
    }
    if (st.stage === 'form') {
      if (st.broken) {
        out.push({ key: 'stamp', kind: 'stamp', x: v.narrow ? 20 : X(60), y: 18, w: v.narrow ? 230 : 300, h: 34, label: t(bi('ТАК НЕ ГОВОРЯТ', 'NOT SAID THIS WAY')), state: 'err', card: 'stamp', from: 'pile' });
        out.push({ key: 'sentence', kind: 'text', x: X(40), y: y + 78, w: W - X(80), label: mixSentence(st.hours), props: { wrap: v.narrow ? 52 : 100 } });
        return out;
      }
      const ex = workSentence(st.focus, st.hours);
      out.push({ key: 'stamp', kind: 'stamp', x: v.narrow ? 20 : X(60), y: 18, w: v.narrow ? 260 : 330, h: 34, label: st.form.toUpperCase(), state: 'ok', card: 'stamp', from: st.focus === 'count' ? 'pile' : 'stretch' });
      out.push({ key: 'sentence', kind: 'text', x: X(40), y: y + 78, w: W - X(80), label: ex.sentence, props: { wrap: v.narrow ? 52 : 100 } });
      out.push({ key: 'form', kind: 'text', x: X(40), y: y + 78 + (v.narrow ? 40 : 26), w: W - X(80), label: `form: ${ex.form}`, state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 56 : 110 } });
    }
    return out;
  },
};

export const workdayExplainer: ExplainerReg = {
  id: workdayScene.id,
  title: workdayScene.title,
  block: 'en-b1',
  summary: workdayScene.summary,
  mount: (el, ctx) => mountScene(workdayScene, el, ctx),
};
