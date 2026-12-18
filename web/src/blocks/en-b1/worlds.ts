// en-b1.x.worlds — two worlds, a living model of the second conditional and
// wish. On the left is the real world as it is now, with a fact card ("I
// don't speak Portuguese well"); on the right, with a dashed border, an
// imagined world that is also now. The learner chooses a situation and
// whether it is imagined or could really happen:
//   imagined → the fact card turns the other way round and crosses into the
//     imagined world; its verb steps one form back (speak → spoke, is →
//     were), because in English the past form marks distance from reality,
//     not past time; the result takes would ('d) and the base verb;
//   real → the card stays in the real world: if + present, the result with
//     will (the first conditional);
//   a wish → the wish stays with the speaker in the real world and points
//     at the imagined one, with the same step back: I wish I spoke.
// "Break it" plays a common mistake: would after if as well ("If I would
// speak…"), which many languages do when they mark both halves of an
// imagined sentence.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import '../deep/explainers/explainers.css';

export type WorldSituation = 'portuguese' | 'mum' | 'here' | 'time';
export type WorldLikely = 'imagined' | 'real';
export type WorldMode = 'if' | 'wish';

interface Sit {
  /** The fact as it is now. */
  fact: string;
  /** The verb now and its form one step back. */
  now: string;
  back: string;
  /** The if part before and after the step back (the first still wrong). */
  ifNow: string;
  ifBack: string;
  result: string;
  wishNow: string;
  wish: string;
  /** The real possibility, the first conditional. */
  realFact: string;
  realIf: string;
  realResult: string;
  /** Wrong forms of the real if part, for the question before it: the past form and will. */
  realIfPast: string;
  realIfWill: string;
  /** The wish with would, the wrong option of the question about wish. */
  wishWould: string;
  /** The fact the other way round: what is true in the imagined world (I speak Portuguese well). */
  flip: string;
  /** Hope for something that may really happen in this situation. */
  hope: string;
  /** The parts of the if clause, for the mistake with would: If <who> would <base><rest> */
  who: string;
  base: string;
  rest: string;
  /** Russian: the fact, the real possibility and the whole imagined sentence with «бы» in both halves. */
  ru: { fact: string; realFact: string; both: string };
}

export const SITUATIONS: Record<WorldSituation, Sit> = {
  portuguese: {
    fact: 'I don’t speak Portuguese well.', now: 'speak', back: 'spoke',
    ifNow: 'If I speak better Portuguese,', ifBack: 'If I spoke better Portuguese,', result: 'I’d feel at home here sooner.',
    wishNow: 'I wish I speak better Portuguese.', wish: 'I wish I spoke better Portuguese.',
    realFact: 'I may speak better Portuguese after my course.', realIf: 'If I speak better Portuguese by the summer,', realResult: 'I’ll feel at home here sooner.', realIfPast: 'If I spoke better Portuguese by the summer,', realIfWill: 'If I will speak better Portuguese by the summer,', wishWould: 'I wish I would speak better Portuguese.', flip: 'I speak Portuguese well.', hope: 'I hope I speak better Portuguese by the summer.',
    who: 'I', base: 'speak', rest: ' better Portuguese,',
    ru: { fact: 'вы плохо говорите по-португальски', realFact: 'после курсов вы, возможно, будете говорить по-португальски лучше', both: 'если бы я лучше говорил по-португальски, я бы скорее почувствовал себя здесь как дома' },
  },
  mum: {
    fact: 'My mum doesn’t live near me.', now: 'lives', back: 'lived',
    ifNow: 'If my mum lives closer,', ifBack: 'If my mum lived closer,', result: 'she’d visit me every weekend.',
    wishNow: 'I wish my mum lives closer.', wish: 'I wish my mum lived closer.',
    realFact: 'My mum may move nearer next year.', realIf: 'If my mum lives closer next year,', realResult: 'she’ll visit me every weekend.', realIfPast: 'If my mum lived closer next year,', realIfWill: 'If my mum will live closer next year,', wishWould: 'I wish my mum would live closer.', flip: 'My mum lives near me.', hope: 'I hope my mum moves nearer next year.',
    who: 'my mum', base: 'live', rest: ' closer,',
    ru: { fact: 'мама живёт далеко от вас', realFact: 'мама, возможно, переедет поближе в следующем году', both: 'если бы мама жила ближе, она бы приезжала ко мне каждые выходные' },
  },
  here: {
    fact: 'My mum isn’t here.', now: 'is', back: 'were',
    ifNow: 'If my mum is here,', ifBack: 'If my mum were here,', result: 'she’d love the light.',
    wishNow: 'I wish my mum is here.', wish: 'I wish my mum were here.',
    realFact: 'My mum may be here at Easter.', realIf: 'If my mum is here at Easter,', realResult: 'she’ll love the light.', realIfPast: 'If my mum were here at Easter,', realIfWill: 'If my mum will be here at Easter,', wishWould: 'I wish my mum would be here.', flip: 'My mum is here.', hope: 'I hope my mum comes at Easter.',
    who: 'my mum', base: 'be', rest: ' here,',
    ru: { fact: 'мамы сейчас здесь нет', realFact: 'мама, возможно, будет здесь на Пасху', both: 'если бы мама была здесь, ей бы понравился здешний свет' },
  },
  time: {
    fact: 'I don’t have much free time.', now: 'have', back: 'had',
    ifNow: 'If I have more free time,', ifBack: 'If I had more free time,', result: 'I’d learn to sail.',
    wishNow: 'I wish I have more free time.', wish: 'I wish I had more free time.',
    realFact: 'I may have more free time in the summer.', realIf: 'If I have more free time in the summer,', realResult: 'I’ll learn to sail.', realIfPast: 'If I had more free time in the summer,', realIfWill: 'If I will have more free time in the summer,', wishWould: 'I wish I would have more free time.', flip: 'I have a lot of free time.', hope: 'I hope I have more free time in the summer.',
    who: 'I', base: 'have', rest: ' more free time,',
    ru: { fact: 'у вас мало свободного времени', realFact: 'летом у вас, возможно, будет больше свободного времени', both: 'если бы у меня было больше свободного времени, я бы научился ходить под парусом' },
  },
};

/** The form the verb takes after if or wish: the heart of the model, tested on its own. */
export function worldForm(likely: WorldLikely, mode: WorldMode): 'past' | 'present' {
  return mode === 'wish' || likely === 'imagined' ? 'past' : 'present';
}

/** The whole sentence for the current choice. */
export function worldSentence(sit: WorldSituation, likely: WorldLikely, mode: WorldMode): string {
  const s = SITUATIONS[sit];
  if (mode === 'wish') return s.wish;
  return likely === 'real' ? `${s.realIf} ${s.realResult}` : `${s.ifBack} ${s.result}`;
}

/** The if part of the mistake: If I would speak better Portuguese, */
export function wouldIfPart(sit: WorldSituation): string {
  const s = SITUATIONS[sit];
  return `If ${s.who} would ${s.base}${s.rest}`;
}

/** The mistake sentence: would after if as well. */
export function wouldIf(sit: WorldSituation): string {
  return `${wouldIfPart(sit)} ${SITUATIONS[sit].result}`;
}

export interface WState { sit: WorldSituation; likely: WorldLikely; mode: WorldMode; stage: 'real' | 'cross' | 'back' | 'result' | 'done'; broken?: boolean }

export function runWorlds(p: Params, broken: Set<string>): Frame<WState>[] {
  const sit = String(p.situation ?? 'portuguese') as WorldSituation;
  const mode = String(p.mode ?? 'if') as WorldMode;
  const likely = mode === 'wish' ? 'imagined' : (String(p.likely ?? 'imagined') as WorldLikely);
  const s = SITUATIONS[sit];
  const st = (stage: WState['stage'], extra: Partial<WState> = {}): WState => ({ sit, likely, mode, stage, ...extra });
  if (likely === 'real') {
    return [
      { id: 'real', focus: 'real', caption: bi(`Перед вами настоящий мир. В нём есть то, что может произойти на самом деле: ${s.ru.realFact}. Такая ситуация реальна, поэтому карточка остаётся в настоящем мире.`, `This is the real world. Something in it could really happen: “${s.realFact}” It is a real possibility, so its card stays in this world.`), state: st('real') },
      { id: 'back', focus: 'if', caption: bi(`После if глагол остаётся в настоящем времени, хотя речь идёт о будущем: «${s.realIf.replace(/,$/, '')}…» Will после if в условном предложении не ставят.`, `After if the verb stays in the present, even though this is about the future: “${s.realIf}” In a conditional, English does not put will after if.`), state: st('back') },
      { id: 'result', focus: 'result', caption: bi(`О том, что тогда случится, говорят с will: ${s.realResult}`, `To say what will happen then, use will: “${s.realResult}”`), state: st('result') },
      { id: 'done', focus: 'stamp', caption: bi(`Получилось first conditional, условное предложение о реальной возможности: ${worldSentence(sit, likely, mode)}`, `This is the first conditional, for a real possibility: “${worldSentence(sit, likely, mode)}”`), state: st('done') },
    ];
  }
  const frames: Frame<WState>[] = [
    { id: 'real', focus: 'fact', caption: bi(`Это настоящий мир, такой, какой он сейчас: ${s.ru.fact}. Глагол на карточке с фактом стоит в настоящем времени, потому что это факт.`, `This is the real world as it is now: “${s.fact}” The verb is in the present, because this is a fact.`), state: st('real') },
    { id: 'cross', focus: mode === 'wish' ? 'wishcard' : 'if', caption: mode === 'wish'
      ? bi('Вам хочется, чтобы всё было иначе. Факт остаётся в настоящем мире, и желание остаётся там же, с вами, но говорит о воображаемом мире в пунктирной рамке, где всё наоборот. Этот мир тоже относится к «сейчас», а не к прошлому.', 'You want it to be different. The fact stays in the real world, and so does the wish, with you, but the wish is about the imagined world with the dashed border, where things are the other way round. That world is about now too, not the past.')
      : bi('Представим обратное. В настоящем мире всё остаётся как есть, а в воображаемом мире, обведённом пунктиром, появляется перевёрнутый факт. Этот мир тоже относится к «сейчас», а не к прошлому, но того, что в нём происходит, на самом деле нет.', 'Imagine it the other way round. The real world stays as it is, and the fact, turned over, appears in the imagined world with the dashed border. That world is about now too, not the past, but it is not real.'),
      state: st('cross') },
    { id: 'back', focus: 'verb', caption: bi(`В воображаемом мире глагол отступает на одну форму назад: ${s.now} → ${s.back}. Прошедшая форма здесь говорит не о прошлом, а о том, что на самом деле это не так.${s.back === 'were' ? (mode === 'wish' ? ' Be в этой роли обычно принимает форму were для всех лиц: I wish my mum were here, I wish I were taller.' : ' Be в этой роли обычно принимает форму were для всех лиц: if my mum were, if I were.') : ''}`, `In the imagined world the verb steps one form back: ${s.now} → ${s.back}. Here the past form does not mean the past: it means “not real”.${s.back === 'were' ? (mode === 'wish' ? ' Be usually takes were for every person here: I wish my mum were here, I wish I were taller.' : ' Be usually takes were for every person here: if my mum were, if I were.') : ''}`), state: st('back') },
  ];
  if (mode === 'wish') {
    frames.push({ id: 'done', focus: 'stamp', caption: bi(`После wish стоит та же прошедшая форма: ${s.wish} Так говорят о желании, которое сейчас не сбывается. О том, что может сбыться, говорят с hope: ${s.hope}`, `Wish takes the same past form: “${s.wish}” This is a wish about something that is not true now. For something that may really happen, use hope: “${s.hope}”`), state: st('done') });
    return frames;
  }
  if (broken.has('would-if')) {
    frames.push({ id: 'b-would', focus: 'if', caption: bi(`По-русски «бы» стоит в обеих частях: «${s.ru.both}». Поставим would и после if: «${wouldIfPart(sit).replace(/,$/, '')}…» Носитель языка поймёт фразу, но услышит ошибку: в английском would ставят только в ту часть, где сказано, что тогда было бы.`, `Many languages mark both halves of an imagined sentence. Let’s put would after if too: “${wouldIfPart(sit)}” Listeners understand, but they hear a mistake: English puts would only into the part that says what would happen.`), state: st('back', { broken: true }), stop: { tool: wouldIf(sit), note: bi(`После if стоит прошедшая форма, а would только в части с последствием: ${s.ifBack} ${s.result}`, `After if comes the past form, and would only in the result: ${s.ifBack} ${s.result}`) } });
    return frames;
  }
  frames.push(
    { id: 'result', focus: 'result', caption: bi(`О том, что было бы в воображаемом мире, говорят с would и начальной формой глагола: ${s.result} В речи would почти всегда сокращается до ’d.`, `To say what would happen in the imagined world, use would and the base verb: “${s.result}” In speech would is nearly always short: ’d.`), state: st('result') },
    { id: 'done', focus: 'stamp', caption: bi(`Получилось second conditional, условное предложение о воображаемой ситуации: ${worldSentence(sit, likely, mode)}`, `This is the second conditional, for an imagined situation: “${worldSentence(sit, likely, mode)}”`), state: st('done') },
  );
  return frames;
}

const knobs: Knob[] = [
  { id: 'situation', label: bi('Ситуация', 'Situation'), kind: 'choice', default: 'portuguese', options: [
    { id: 'portuguese', label: bi('португальский: speak', 'Portuguese: speak') },
    { id: 'mum', label: bi('мама и где она живёт: live', 'Mum and where she lives: live') },
    { id: 'here', label: bi('мамы здесь нет: be', 'Mum not here: be') },
    { id: 'time', label: bi('мало свободного времени: have', 'Little free time: have') },
  ] },
  // Wish comes after the if lessons, so they hide this switch (ifOnly) until the wish lesson.
  { id: 'mode', label: bi('Как сказать', 'How to say it'), kind: 'choice', default: 'if', when: (p) => !p.ifOnly, options: [
    { id: 'if', label: bi('с if: что было бы, если бы…', 'with if: what would happen if…') },
    { id: 'wish', label: bi('с wish: жаль, что всё не так', 'with wish: I wish it were different') },
  ] },
  { id: 'likely', label: bi('Насколько это реально', 'How real is it?'), kind: 'choice', default: 'imagined', when: (p) => (p.mode ?? 'if') === 'if', options: [
    { id: 'imagined', label: bi('воображаемое: сейчас не так или вряд ли будет', 'imagined: not true now, or unlikely') },
    { id: 'real', label: bi('реальное: может случиться', 'real: it could happen') },
  ] },
];

/** The question before the step back, with the forms of the chosen situation: If my mum is / were / would be here. */
const asks: Ask[] = (Object.keys(SITUATIONS) as WorldSituation[]).map((sit) => {
  const s = SITUATIONS[sit];
  const cut = (x: string) => x.replace(/,$/, '');
  return {
    id: `after-if-${sit}`,
    prompt: bi('Перевёрнутый факт появился в воображаемом мире. Какая форма глагола будет стоять после if?', 'The fact, turned over, has appeared in the imagined world. Which form of the verb goes after if?'),
    options: [
      { id: 'present', text: bi(`настоящее время: ${cut(s.ifNow)}`, `the present: ${cut(s.ifNow)}`) },
      { id: 'past', text: bi(`прошедшая форма: ${cut(s.ifBack)}`, `the past form: ${cut(s.ifBack)}`) },
      { id: 'would', text: bi(`would + глагол: ${cut(wouldIfPart(sit))}`, `would + verb: ${cut(wouldIfPart(sit))}`) },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'back' && String(p.situation ?? 'portuguese') === sit && (p.mode ?? 'if') === 'if' && (p.likely ?? 'imagined') === 'imagined',
    resolve: () => 'past',
    why: bi('В воображаемом мире глагол отступает на одну форму назад, в прошедшую форму, а would появляется только в части с последствием.', 'In the imagined world the verb steps back into the past form; would appears only in the result.'),
  };
});

/** The same question for a real possibility and for a wish: If she comes / came / will come; I wish I speak / spoke / would speak. */
const asksReal: Ask[] = (Object.keys(SITUATIONS) as WorldSituation[]).map((sit) => {
  const s = SITUATIONS[sit];
  const cut = (x: string) => x.replace(/,$/, '');
  return {
    id: `after-if-real-${sit}`,
    prompt: bi('Это реальная возможность, она может случиться. Какая форма глагола будет стоять после if?', 'This is a real possibility: it could happen. Which form of the verb goes after if?'),
    options: [
      { id: 'present', text: bi(`настоящее время: ${cut(s.realIf)}`, `the present: ${cut(s.realIf)}`) },
      { id: 'past', text: bi(`прошедшая форма: ${cut(s.realIfPast)}`, `the past form: ${cut(s.realIfPast)}`) },
      { id: 'will', text: bi(`will + глагол: ${cut(s.realIfWill)}`, `will + verb: ${cut(s.realIfWill)}`) },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'back' && String(p.situation ?? 'portuguese') === sit && (p.mode ?? 'if') === 'if' && p.likely === 'real',
    resolve: () => 'present',
    why: bi('Реальная возможность остаётся в настоящем мире, поэтому после if стоит настоящее время, даже когда речь идёт о будущем, а will появляется только в части с последствием.', 'A real possibility stays in the real world, so the verb after if is in the present, even about the future; will appears only in the result.'),
  };
});

const asksWish: Ask[] = (Object.keys(SITUATIONS) as WorldSituation[]).map((sit) => {
  const s = SITUATIONS[sit];
  return {
    id: `after-wish-${sit}`,
    prompt: bi('Желание говорит о том, чего сейчас нет. Какая форма глагола будет стоять после wish?', 'The wish is about something that is not true now. Which form of the verb goes after wish?'),
    options: [
      { id: 'present', text: bi(`настоящее время: ${s.wishNow}`, `the present: ${s.wishNow}`) },
      { id: 'past', text: bi(`прошедшая форма: ${s.wish}`, `the past form: ${s.wish}`) },
      { id: 'would', text: bi(`would + глагол: ${s.wishWould}`, `would + verb: ${s.wishWould}`) },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'back' && String(p.situation ?? 'portuguese') === sit && p.mode === 'wish',
    resolve: () => 'past',
    why: bi('После wish глагол отступает на одну форму назад, как после if в воображаемой ситуации: I wish I spoke, I wish she were here. Желание о том, как обстоят дела сейчас, would не берёт. Wish + would — другой оборот: так говорят, когда хотят, чтобы кто-то изменил то, что он делает, часто с досадой (I wish you would call more often), а о себе так обычно не говорят.', 'After wish the verb steps one form back, as after if in an imagined situation: I wish I spoke, I wish she were here. A wish about how things are now does not take would. Wish + would is a different pattern: it says you want someone to change what they do, often with some annoyance (I wish you would call more often), and it is not usually used about yourself.'),
  };
});

const cards: Scene<WState>['cards'] = {
  real: { title: bi('Настоящий мир', 'The real world'), what: bi('Настоящий мир показывает, как обстоят дела сейчас. О фактах и реальных возможностях говорят в настоящем времени.', 'The real world shows how things really are now. We use the present for facts and real possibilities.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Ситуацию выбирает переключатель «Ситуация».', 'The “Situation” switch sets it.') },
  dream: { title: bi('Воображаемый мир', 'The imagined world'), what: bi('Воображаемый мир тоже относится к «сейчас», но того, что в нём происходит, на самом деле нет. Глагол в нём стоит в прошедшей форме, а результат строят с would.', 'The imagined world is about now too, but it is not real. Its verbs take the past form, and its results take would.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('В него попадает то, что вы назвали воображаемым в переключателе «Насколько это реально».', 'It shows what you mark as imagined in “How real is it?”.') },
  fact: { title: bi('Факт', 'The fact'), what: bi('Факт показывает, как обстоят дела сейчас; глагол в нём стоит в настоящем времени.', 'The fact shows how things are now; its verb is in the present.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Его задаёт переключатель «Ситуация».', 'The “Situation” switch sets it.') },
  if: { title: bi('Условие: if', 'The condition: if'), what: bi('После if в воображаемой ситуации стоит прошедшая форма (if I spoke), а в реальной настоящее время (if I have time). Will и would после if в условном предложении не ставят.', 'After if, an imagined situation takes the past form (if I spoke) and a real one the present (if I have time). In a conditional, will and would do not go after if.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Форму задаёт переключатель «Насколько это реально».', 'The “How real is it?” switch sets the form.') },
  wishcard: { title: bi('I wish', 'I wish'), what: bi('Wish говорит о желании, которое сейчас не сбывается. После него стоит прошедшая форма: I wish I spoke, I wish she were here.', 'It is a wish about something that is not true now. Wish takes the past form: I wish I spoke, I wish she were here.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Его включает переключатель «Как сказать».', 'The “How to say it” switch turns it on.') },
  verb: { title: bi('Шаг назад', 'One step back'), what: bi('В воображаемом мире глагол отступает на одну форму назад: speak → spoke, have → had, is → were. Прошедшая форма здесь означает «на самом деле это не так», а не прошлое.', 'In the imagined world the verb steps one form back: speak → spoke, have → had, is → were. The past form means “not real” here, not the past.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Прошедшая форма в английском отодвигает событие от говорящего: во времени, когда речь о прошлом, и от реальности, когда речь о воображаемом. Тот же сдвиг делает просьбу вежливее: I wanted to ask you…', 'In English the past form moves an event away from the speaker: in time when it is about the past, and away from reality when it is imagined. The same shift makes a request more polite: I wanted to ask you…') },
  result: { title: bi('Последствие', 'The result'), what: bi('Последствие воображаемой ситуации строят с would (’d) и начальной формой глагола, а последствие реальной — с will (’ll).', 'The result of an imagined situation takes would (’d) and the base verb; the result of a real one takes will (’ll).'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Его форма зависит от того, реальна ли ситуация.', 'It depends on whether the situation is real.') },
  stamp: { title: bi('Тип предложения', 'The kind of sentence'), what: bi('First conditional говорит о реальной возможности, second conditional о воображаемой ситуации, а wish о желании, которое сейчас не сбывается.', 'The first conditional is about a real possibility, the second about an imagined situation, and I wish… about something you want that is not true now.'), whoLabel: bi('От чего это зависит', 'What sets it'), who: bi('Его выбирает говорящий, смотря по тому, насколько ситуация реальна.', 'The speaker chooses it by how real the situation is.') },
};

/** The fact card's text at each stage. */
function factLabel(st: WState): string {
  const s = SITUATIONS[st.sit];
  if (st.likely === 'real') return st.stage === 'real' ? s.realFact : s.realIf;
  if (st.mode === 'wish') return st.stage === 'real' ? s.fact : st.stage === 'cross' ? s.wishNow : s.wish;
  if (st.broken) return wouldIfPart(st.sit);
  return st.stage === 'real' ? s.fact : st.stage === 'cross' ? s.ifNow : s.ifBack;
}

export const worldsScene: Scene<WState> = {
  id: 'en-b1.x.worlds',
  title: bi('Настоящий мир и воображаемый', 'The real world and an imagined one'),
  summary: bi('Настоящий мир показывает факт о том, как обстоят дела сейчас, а воображаемый мир в пунктирной рамке тоже относится к «сейчас». Когда ситуация воображаемая, факт остаётся в настоящем мире, а в воображаемом появляется его перевёрнутая копия: глагол в ней отступает на одну форму назад, а последствие строится с would. Реальная возможность остаётся в настоящем мире и строится с настоящим временем и will. С wish глагол делает тот же шаг назад: желание остаётся в настоящем мире, а говорит о воображаемом. Жёлтая карточка показывает форму, которую ещё нужно исправить, а красная отмечает ошибку.', 'The real world shows a fact about how things are now, and an imagined world with a dashed border is about now too. When the situation is imagined, the fact stays in the real world and its opposite appears in the imagined one: there the verb steps one form back and the result takes would. A real possibility stays in the real world, with the present and will. After wish the verb takes the same step back: the wish stays in the real world but is about the imagined one. A yellow card shows a form still to be fixed, and a red one marks a mistake.'),
  knobs,
  breaks: [{ id: 'would-if', label: bi('Поставить would и после if, как «бы» в обеих частях', 'Put would after if as well'), when: (p) => (p.mode ?? 'if') === 'if' && (p.likely ?? 'imagined') === 'imagined' }],
  breakTitle: bi('Привычка, перенесённая из русского языка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks: [...asks, ...asksReal, ...asksWish],
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 450 } : { w: 800, h: 320 }),
  // On a phone the switches fold into one line above the drawing, so a change is seen where it happens.
  compactPhone: true,
  // A new situation or mode starts from its first step, so the learner sees the card cross and gets the question again.
  jump: (c) => (c.kind === 'param' ? 0 : undefined),
  run: runWorlds,
  objects(f, v) {
    const st = f.state;
    const s = SITUATIONS[st.sit];
    const out: Obj[] = [];
    const W = v.narrow ? 390 : 800;
    // Two worlds: side by side on a wide screen, one above the other on a phone.
    const real = v.narrow ? { x: 10, y: 52, w: 370, h: 172 } : { x: 20, y: 56, w: 370, h: 204 };
    const dream = v.narrow ? { x: 10, y: 236, w: 370, h: 172 } : { x: 410, y: 56, w: 370, h: 204 };
    const small = v.narrow ? undefined : 'small';
    out.push({ key: 'real', kind: 'box', ...real, label: t(bi('настоящий мир: сейчас', 'the real world: now')), card: 'real', props: { fam: 'store' } });
    out.push({ key: 'dream', kind: 'box', ...dream, label: t(bi('воображаемый мир: тоже сейчас', 'an imagined world: also about now')), card: 'dream', cls: 'sc-dream', state: st.likely === 'real' ? 'off' : undefined, props: { fam: 'flow' } });
    const inDream = st.likely === 'imagined' && st.stage !== 'real' && st.mode === 'if';
    const box = inDream ? dream : real;
    const warn = st.stage === 'cross' && st.likely === 'imagined';
    const wishing = st.mode === 'wish' && st.stage !== 'real';
    // The fact never leaves the real world: an imagined sentence is about a world where it is the other way round, and the fact stays true.
    if (inDream || wishing) out.push({ key: 'fact-stays', kind: 'chip', x: real.x + 14, y: real.y + 40, w: real.w - 28, h: 34, label: s.fact, card: 'fact', props: { fam: 'store' } });
    // With if, the card that crosses is the if part; with wish, the wish stays with the speaker in the real world, under the fact.
    const fy = wishing ? real.y + 86 : box.y + 40;
    out.push({ key: 'fact', kind: 'chip', x: box.x + 14, y: fy, w: box.w - 28, h: 34, label: factLabel(st), state: st.broken ? 'err' : warn ? 'warn' : undefined, card: st.stage === 'real' ? 'fact' : st.mode === 'wish' ? 'wishcard' : 'if', props: { fam: inDream ? 'flow' : 'store' }, from: inDream ? 'fact-stays' : undefined });
    if (wishing) {
      // The imagined world of a wish shows what the speaker wants: the fact the other way round.
      out.push({ key: 'flip', kind: 'chip', x: dream.x + 14, y: dream.y + 40, w: dream.w - 28, h: 34, label: s.flip, card: 'dream', props: { fam: 'flow' }, from: 'fact' });
      out.push({ key: 'wish-link', kind: 'line', state: 'dash', props: { pa: v.narrow ? [195, real.y + real.h] : [real.x + real.w, real.y + 103], pb: v.narrow ? [195, dream.y] : [dream.x, dream.y + 57] } });
      out.push({ key: 'wish-t', kind: 'text', x: dream.x + 14, y: dream.y + 150, w: dream.w - 28, label: t(bi('о чём желание: сейчас это не так', 'what the wish is about: not true now')), state: 'muted', card: 'wishcard', props: { size: small } });
    }
    // The step back: the verb now and its past form.
    if ((st.stage === 'back' || st.stage === 'result' || st.stage === 'done') && st.likely === 'imagined' && !st.broken) {
      // With wish the step back happens in the imagined world the wish is about, while the wish itself stays with the speaker.
      const vbox = st.mode === 'wish' ? dream : box;
      const vy = vbox.y + 86;
      out.push({ key: 'verb-now', kind: 'chip', x: vbox.x + 14, y: vy, w: 90, h: 28, label: s.now, state: 'off', card: 'verb', props: { fam: 'neutral' } });
      out.push({ key: 'verb-step', kind: 'text', x: vbox.x + 110, y: vy + 6, w: 24, label: '→', props: { size: 'small' } });
      out.push({ key: 'verb-back', kind: 'chip', x: vbox.x + 140, y: vy, w: 90, h: 28, label: s.back, card: 'verb', props: { fam: 'flow' }, from: 'verb-now' });
      out.push({ key: 'verb-t', kind: 'text', x: vbox.x + 238, y: vy + 2, w: vbox.w - 250, label: t(bi('шаг назад: на самом деле не так', 'one step back: not real')), state: 'muted', card: 'verb', props: { size: small, wrap: 18 } });
    }
    // The result belongs to its world: inside the dashed frame for an imagined situation, in the real world for a real one.
    if ((st.stage === 'result' || st.stage === 'done' || st.broken) && st.mode === 'if') {
      const res = st.likely === 'real' ? s.realResult : s.result;
      const ry = box.y + (st.likely === 'real' ? 86 : 122);
      out.push({ key: 'result', kind: 'chip', x: box.x + 14, y: ry, w: box.w - 28, h: 30, label: res, card: 'result', props: { fam: st.likely === 'real' ? 'store' : 'flow' } });
      out.push({ key: 'result-t', kind: 'text', x: box.x + 14, y: ry + 36, w: box.w - 28, label: st.likely === 'real' ? t(bi('’ll = will: так и будет', '’ll = will: it will happen')) : st.broken ? t(bi('’d = would: здесь оно на месте', '’d = would: this one is right')) : t(bi('’d = would: так было бы', '’d = would: it would happen')), state: 'muted', card: 'result', props: { size: small, mono: true } });
    }
    if (st.stage === 'done' || st.broken) {
      const name = st.broken ? t(bi('WOULD ДВАЖДЫ', 'WOULD TWICE')) : st.mode === 'wish' ? 'I WISH + PAST FORM' : st.likely === 'real' ? 'FIRST CONDITIONAL' : 'SECOND CONDITIONAL';
      out.push({ key: 'stamp', kind: 'stamp', x: 20, y: 8, w: v.narrow ? 250 : 300, h: 34, label: name, state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'fact' });
      if (!st.broken) out.push({ key: 'form', kind: 'text', card: 'stamp', x: 20, y: v.narrow ? 426 : 290, w: W - 40, label: st.mode === 'wish' ? 'wish + past form (spoke, had, were)' : st.likely === 'real' ? 'if + present, will + verb' : 'if + past form, would (’d) + verb', state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 52 : 100 } });
    }
    return out;
  },
};

export const worldsExplainer: ExplainerReg = {
  id: worldsScene.id,
  title: worldsScene.title,
  block: 'en-b1',
  summary: worldsScene.summary,
  mount: (el, ctx) => mountScene(worldsScene, el, ctx),
};

/** For tests: the captions of a run in one language. */
export const captions = (frames: Frame<WState>[], l: keyof Bi) => frames.map((f) => f.caption[l]);
