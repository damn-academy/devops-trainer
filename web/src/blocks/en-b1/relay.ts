// en-b1.x.relay — passing it on, a living model of reported speech. On one
// side is the moment the words were said ("then": who said them, where and
// when), on the other the moment you pass them on ("now": you tell someone
// else). The words travel across in a speech bubble, and on the way each
// part that belongs to "then" is moved to "now", one change per step:
//   the person (I → he, your → our), because the speaker is no longer the
//     one talking;
//   the verb one step back (can't → couldn't, will → would, is → was,
//     have arrived → had arrived), because the words were said in the past;
//   the time words (tomorrow → the next day, today → that day), because
//     their day is not today any more;
//   the question order (is the address → the address was; when do you get
//     → when I got), because a reported question is no longer a question;
//   a request becomes asked/told + someone + to + verb.
// "When you pass it on" switches between later (said: the steps above) and
// at once, while the speaker is still on the line (says: the verb and the
// time words stay). "Break it" plays two common mistakes: said + a person
// without to (said me) and the question order kept after asked.

import { bi, t, type Bi } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import { wrapText } from '../../engine/scene/library';
import '../deep/explainers/explainers.css';

export type RelaySituation = 'supplier' | 'neighbour' | 'client' | 'doctor';
export type RelayKind = 'statement' | 'question' | 'request';
export type RelayWhen = 'later' | 'now';
export type StepId = 'person' | 'back' | 'time' | 'order' | 'request' | 'stay';

/** One change on the way from "then" to "now": the bubble's text after it, and what changed. */
export interface Step { id: StepId; text: string; from: string; to: string }
interface Said {
  direct: string;
  /** Passed on later, with said, asked or told. */
  later: Step[];
  /** Passed on at once, with says or asks: only the person, the order and the request change. */
  now: Step[];
  /** The common mistake for this kind of sentence. */
  wrong: string;
}
interface Sit {
  who: string;
  /** Who you pass the words on to, and when, in English and Russian. */
  then: Bi;
  now: Bi;
  /** Where you are when you pass the words on at once. */
  nowAt: Bi;
  ru: string;
  said: Record<RelayKind, Said>;
}

export const RELAY: Record<RelaySituation, Sit> = {
  supplier: {
    who: 'Paolo',
    then: bi('Паоло, поставщик, звонит во вторник', 'Paolo, the supplier, calls on Tuesday'),
    now: bi('вы рассказываете Марте в четверг', 'you tell Marta on Thursday'),
    nowAt: bi('Паоло ещё на линии, вы говорите Марте', 'Paolo is still on the line; you tell Marta'),
    ru: 'Паоло, поставщик, позвонил во вторник, а вы пересказываете его слова начальнице Марте в четверг',
    said: {
      statement: {
        direct: 'I can’t deliver your order until tomorrow.',
        later: [
          { id: 'person', text: 'Paolo said he can’t deliver our order until tomorrow.', from: 'I, your', to: 'he, our' },
          { id: 'back', text: 'Paolo said he couldn’t deliver our order until tomorrow.', from: 'can’t', to: 'couldn’t' },
          { id: 'time', text: 'Paolo said he couldn’t deliver our order until the next day.', from: 'tomorrow', to: 'the next day' },
        ],
        now: [
          { id: 'person', text: 'Paolo says he can’t deliver our order until tomorrow.', from: 'I, your', to: 'he, our' },
          { id: 'stay', text: 'Paolo says he can’t deliver our order until tomorrow.', from: 'can’t', to: 'can’t' },
        ],
        wrong: 'Paolo said me he couldn’t deliver our order until the next day.',
      },
      question: {
        direct: 'Is the address still the same?',
        later: [
          { id: 'order', text: 'Paolo asked if the address is still the same.', from: 'is the address', to: 'if the address is' },
          { id: 'back', text: 'Paolo asked if the address was still the same.', from: 'is', to: 'was' },
        ],
        now: [
          { id: 'order', text: 'Paolo is asking if the address is still the same.', from: 'is the address', to: 'if the address is' },
        ],
        wrong: 'Paolo asked is the address still the same.',
      },
      request: {
        direct: 'Please call me back today.',
        later: [
          { id: 'request', text: 'Paolo asked us to call me back today.', from: 'please call', to: 'asked us to call' },
          { id: 'person', text: 'Paolo asked us to call him back today.', from: 'me', to: 'him' },
          { id: 'time', text: 'Paolo asked us to call him back that day.', from: 'today', to: 'that day' },
        ],
        now: [
          { id: 'request', text: 'Paolo is asking us to call me back today.', from: 'please call', to: 'is asking us to call' },
          { id: 'person', text: 'Paolo is asking us to call him back today.', from: 'me', to: 'him' },
        ],
        wrong: 'Paolo asked us call him back that day.',
      },
    },
  },
  neighbour: {
    who: 'Ana',
    then: bi('соседка Ана заходит в субботу', 'your neighbour Ana drops in on Saturday'),
    now: bi('вы рассказываете брату в среду', 'you tell your brother on Wednesday'),
    nowAt: bi('Ана ещё у двери, вы говорите брату', 'Ana is still at the door; you tell your brother'),
    ru: 'соседка Ана заходила в субботу, а вы пересказываете её слова брату в среду',
    said: {
      statement: {
        direct: 'I’ll be away next week.',
        later: [
          { id: 'person', text: 'Ana said she’ll be away next week.', from: 'I', to: 'she' },
          { id: 'back', text: 'Ana said she’d be away next week.', from: '’ll (will)', to: '’d (would)' },
          { id: 'time', text: 'Ana said she’d be away this week.', from: 'next week', to: 'this week' },
        ],
        now: [
          { id: 'person', text: 'Ana says she’ll be away next week.', from: 'I', to: 'she' },
          { id: 'stay', text: 'Ana says she’ll be away next week.', from: '’ll', to: '’ll' },
        ],
        wrong: 'Ana said me she’d be away this week.',
      },
      question: {
        direct: 'When do you get home from work?',
        later: [
          { id: 'order', text: 'Ana asked when I get home from work.', from: 'when do you get', to: 'when I get' },
          { id: 'back', text: 'Ana asked when I got home from work.', from: 'get', to: 'got' },
        ],
        now: [
          { id: 'order', text: 'Ana is asking when I get home from work.', from: 'when do you get', to: 'when I get' },
        ],
        wrong: 'Ana asked when do I get home from work.',
      },
      request: {
        direct: 'Please feed my cat on Saturday.',
        later: [
          { id: 'request', text: 'Ana asked me to feed my cat on Saturday.', from: 'please feed', to: 'asked me to feed' },
          { id: 'person', text: 'Ana asked me to feed her cat on Saturday.', from: 'my', to: 'her' },
        ],
        now: [
          { id: 'request', text: 'Ana is asking me to feed my cat on Saturday.', from: 'please feed', to: 'is asking me to feed' },
          { id: 'person', text: 'Ana is asking me to feed her cat on Saturday.', from: 'my', to: 'her' },
        ],
        wrong: 'Ana asked me feed her cat on Saturday.',
      },
    },
  },
  client: {
    who: 'Nina',
    then: bi('клиентка Нина пишет в понедельник', 'Nina, a client, writes on Monday'),
    now: bi('вы рассказываете коллеге в пятницу', 'you tell a colleague on Friday'),
    nowAt: bi('письмо только что пришло, вы говорите коллеге', 'the email has just arrived; you tell a colleague'),
    ru: 'клиентка Нина написала в понедельник, а вы пересказываете её письмо коллеге в пятницу',
    said: {
      statement: {
        direct: 'Two of the lamps have arrived broken.',
        later: [
          { id: 'back', text: 'Nina said two of the lamps had arrived broken.', from: 'have arrived', to: 'had arrived' },
        ],
        now: [
          { id: 'stay', text: 'Nina says two of the lamps have arrived broken.', from: 'have arrived', to: 'have arrived' },
        ],
        wrong: 'Nina said me two of the lamps had arrived broken.',
      },
      question: {
        direct: 'When will the new lamps arrive?',
        later: [
          { id: 'order', text: 'Nina asked when the new lamps will arrive.', from: 'when will the new lamps', to: 'when the new lamps will' },
          { id: 'back', text: 'Nina asked when the new lamps would arrive.', from: 'will', to: 'would' },
        ],
        now: [
          { id: 'order', text: 'Nina is asking when the new lamps will arrive.', from: 'when will the new lamps', to: 'when the new lamps will' },
        ],
        wrong: 'Nina asked when will the new lamps arrive.',
      },
      request: {
        direct: 'Don’t send the invoice yet.',
        later: [
          { id: 'request', text: 'Nina told us not to send the invoice yet.', from: 'don’t send', to: 'told us not to send' },
        ],
        now: [
          { id: 'request', text: 'Nina is telling us not to send the invoice yet.', from: 'don’t send', to: 'is telling us not to send' },
        ],
        wrong: 'Nina told us don’t send the invoice yet.',
      },
    },
  },
  doctor: {
    who: 'The receptionist',
    then: bi('регистратор поликлиники звонит утром', 'the receptionist at the doctor’s calls in the morning'),
    now: bi('вы рассказываете жене на следующий день', 'you tell your wife the next day'),
    nowAt: bi('регистратор ещё на линии, вы говорите жене', 'the receptionist is still on the line; you tell your wife'),
    ru: 'регистратор поликлиники позвонил утром, а вы пересказываете его слова жене на следующий день',
    said: {
      statement: {
        direct: 'The doctor is ill today.',
        later: [
          { id: 'back', text: 'The receptionist said the doctor was ill today.', from: 'is', to: 'was' },
          { id: 'time', text: 'The receptionist said the doctor was ill that day.', from: 'today', to: 'that day' },
        ],
        now: [
          { id: 'stay', text: 'The receptionist says the doctor is ill today.', from: 'is', to: 'is' },
        ],
        wrong: 'The receptionist said me the doctor was ill that day.',
      },
      question: {
        direct: 'Can you come on Monday instead?',
        later: [
          { id: 'order', text: 'The receptionist asked if I can come on Monday instead.', from: 'can you', to: 'if I can' },
          { id: 'back', text: 'The receptionist asked if I could come on Monday instead.', from: 'can', to: 'could' },
        ],
        now: [
          { id: 'order', text: 'The receptionist is asking if I can come on Monday instead.', from: 'can you', to: 'if I can' },
        ],
        wrong: 'The receptionist asked can I come on Monday instead.',
      },
      request: {
        direct: 'Please bring your old test results.',
        later: [
          { id: 'request', text: 'The receptionist asked me to bring your old test results.', from: 'please bring', to: 'asked me to bring' },
          { id: 'person', text: 'The receptionist asked me to bring my old test results.', from: 'your', to: 'my' },
        ],
        now: [
          { id: 'request', text: 'The receptionist is asking me to bring your old test results.', from: 'please bring', to: 'is asking me to bring' },
          { id: 'person', text: 'The receptionist is asking me to bring my old test results.', from: 'your', to: 'my' },
        ],
        wrong: 'The receptionist asked me bring my old test results.',
      },
    },
  },
};

/** The reported sentence for the current choice: the text of the last step. */
export function relaySentence(sit: RelaySituation, kind: RelayKind, when: RelayWhen): string {
  const steps = RELAY[sit].said[kind][when];
  return steps[steps.length - 1].text;
}

export interface RState { sit: RelaySituation; kind: RelayKind; when: RelayWhen; stage: 'then' | 'cross' | StepId | 'done'; text: string; done: Step[]; broken?: boolean }

const q = (s: string) => `«${s}»`;
/** Why each change happens, in both languages. */
function stepCaption(s: Step, sit: Sit, when: RelayWhen): Bi {
  switch (s.id) {
    case 'person': return bi(`Говорите теперь вы, а не ${sit.who === 'The receptionist' ? 'регистратор' : sit.who === 'Paolo' ? 'Паоло' : sit.who === 'Ana' ? 'Ана' : 'Нина'}, поэтому слова о людях меняются: ${s.from} → ${s.to}. Слова о людях теперь звучат с вашей точки зрения, и слушатель понимает, кто есть кто.`, `You are speaking now, not ${sit.who === 'The receptionist' ? 'the receptionist' : sit.who}, so the words for people change: ${s.from} → ${s.to}. The listener has to know who is who from where you stand.`);
    case 'back': return bi(`Слова прозвучали в прошлом, поэтому глагол отступает на одну форму назад: ${s.from} → ${s.to}. Так слушатель понимает, что вы передаёте сказанное тогда, а не говорите о сегодняшнем дне.`, `The words were said in the past, so the verb steps one form back: ${s.from} → ${s.to}. The listener hears that you are passing on what was said then.`);
    case 'time': return bi(`Время, о котором шла речь, для вас и слушателя уже не то, что для говорящего: его «завтра» или «следующая неделя» уже наступили или прошли, поэтому слово о времени меняется: ${s.from} → ${s.to}.`, `The time the speaker meant looks different from where you and your listener are: their tomorrow or next week has come or gone, so the time word changes: ${s.from} → ${s.to}.`);
    case 'order': return bi(`Пересказанный вопрос уже не вопрос, поэтому слова стоят в обычном порядке, как в утвердительном предложении, без do, does, did и без вопросительного знака: ${s.from} → ${s.to}.${/\bif\b/.test(s.to) ? ' Если в вопросе нет вопросительного слова, пересказ начинают с if или whether.' : ''}`, `A reported question is no longer a question: the words take the order of a statement, with no do, does or did and no question mark: ${s.from} → ${s.to}.${/\bif\b/.test(s.to) ? ' A question without a question word takes if or whether.' : ''}`);
    case 'request': return bi(`Просьбу и указание пересказывают глаголом ask или tell, после которого стоит, кого просят, и to с начальной формой глагола: ${s.from} → ${s.to}.${s.to.includes('not to') ? ' Отрицание встаёт перед to: told us not to send.' : ''}${when === 'later' ? ' Форма глагола здесь не меняется: у to с начальной формой глагола нет прошедшего времени.' : ''}`, `A request or an instruction is passed on with ask or tell, then the person, then to and the base verb: ${s.from} → ${s.to}.${s.to.includes('not to') ? ' Not goes before to: told us not to send.' : ''}${when === 'later' ? ' The verb does not step back here: to + verb has no past form.' : ''}`);
    case 'stay': return bi(`Вы передаёте слова сразу, пока они верны, и говорите says, в настоящем времени. Поэтому глагол остаётся прежним (${s.from}) и слова о времени тоже не меняются.`, `You pass the words on at once, while they are still true, with says in the present. So the verb stays as it was (${s.from}), and so do the time words.`);
  }
}

export function runRelay(p: Params, broken: Set<string>): Frame<RState>[] {
  const sit = String(p.situation ?? 'supplier') as RelaySituation;
  const kind = String(p.kind ?? 'statement') as RelayKind;
  const when = String(p.when ?? 'later') as RelayWhen;
  const S = RELAY[sit];
  const said = S.said[kind];
  const st = (stage: RState['stage'], text: string, done: Step[], extra: Partial<RState> = {}): RState => ({ sit, kind, when, stage, text, done, ...extra });
  const verb = when === 'now' ? (kind === 'statement' ? 'says' : kind === 'question' ? 'is asking' : said.now[0].to.split(' ').slice(0, 2).join(' ')) : kind === 'statement' ? 'said' : said.later[0].to.split(' ')[0] === 'if' ? 'asked' : kind === 'question' ? 'asked' : said.later[0].to.split(' ')[0];
  const frames: Frame<RState>[] = [
    { id: 'then', focus: 'bubble', caption: bi(`Рамка «тогда» показывает, как всё было: ${S.ru}. Сначала слова звучат так, как их произнесли: ${q(said.direct)}`, `This is the moment the words were said: ${t(S.then)}. First, the words as they were spoken: “${said.direct}”`), state: st('then', said.direct, []) },
    { id: 'cross', focus: 'bubble', caption: when === 'later'
      ? bi(`Теперь слова переходят туда, где их пересказываете вы. Это происходит позже, поэтому пересказ начинается с прошедшего времени: ${S.who === 'The receptionist' ? 'the receptionist' : S.who} ${verb}. Дальше всё, что относится к «тогда», нужно перенести в «сейчас».`, `Now the words cross to where you pass them on. This is later, so the report starts in the past: ${S.who} ${verb}… Everything that belongs to “then” now has to move to “now”.`)
      : bi(`Вы передаёте слова сразу, пока они ещё свежие, поэтому пересказ начинается с настоящего времени: ${verb}. Посмотрим, что при этом всё-таки меняется.`, `You pass the words on at once, while they are still new, so the report starts in the present: ${verb}. Let’s see what still changes.`),
      state: st('cross', said.direct, []) },
  ];
  if (broken.has('said-me') && kind === 'statement' && when === 'later') {
    frames.push({ id: 'b-said-me', focus: 'bubble', caption: bi(`По-русски говорят «он сказал мне», и рука сама пишет said me: ${q(said.wrong)} После say человек без to не ставится: нужно told me или said to me, а чаще всего человека не называют вовсе.`, `Many learners write said me, as their language puts the person straight after the verb: “${said.wrong}” Say does not take a person without to: use told me, said to me, or leave the person out.`), state: st('done', said.wrong, [], { broken: true }), stop: { tool: said.wrong, note: bi(`Верно: ${q(relaySentence(sit, kind, when).replace(' said ', ' told me '))} или ${q(relaySentence(sit, kind, when))}`, `Right: “${relaySentence(sit, kind, when).replace(' said ', ' told me ')}” or “${relaySentence(sit, kind, when)}”`) } });
    return frames;
  }
  if (broken.has('q-order') && kind === 'question' && when === 'later') {
    frames.push({ id: 'b-q-order', focus: 'bubble', caption: bi(`Оставим вопросительный порядок слов после asked: ${q(said.wrong)} Носитель языка поймёт фразу, но услышит ошибку: пересказанный вопрос уже не вопрос, и слова в нём стоят как в утвердительном предложении.`, `Let’s keep the question order after asked: “${said.wrong}” Listeners understand, but they hear a mistake: a reported question is not a question any more, and its words take the order of a statement.`), state: st('done', said.wrong, [], { broken: true }), stop: { tool: said.wrong, note: bi(`Верно: ${relaySentence(sit, kind, when)}`, `Right: ${relaySentence(sit, kind, when)}`) } });
    return frames;
  }
  const steps = said[when];
  steps.forEach((s, i) => frames.push({ id: s.id, focus: s.id === 'stay' ? 'bubble' : `ch-${i}`, caption: stepCaption(s, S, when), state: st(s.id, s.text, steps.slice(0, i + 1)) }));
  const final = relaySentence(sit, kind, when);
  const name = kind === 'statement' ? bi('пересказ утверждения', 'a reported statement') : kind === 'question' ? bi('пересказ вопроса', 'a reported question') : bi('пересказ просьбы', 'a reported request');
  frames.push({ id: 'done', focus: 'stamp', caption: bi(`Получился ${name.ru}: ${final}`, `This is ${name.en}: “${final}”`), state: st('done', final, steps) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'situation', label: bi('Кто и что сказал', 'Who said it'), kind: 'choice', default: 'supplier', options: [
    { id: 'supplier', label: bi('поставщик по телефону (работа)', 'a supplier on the phone (work)') },
    { id: 'client', label: bi('клиентка в письме (работа)', 'a client in an email (work)') },
    { id: 'neighbour', label: bi('соседка у двери', 'a neighbour at the door') },
    { id: 'doctor', label: bi('регистратор поликлиники', 'the receptionist at the doctor’s') },
  ] },
  { id: 'kind', label: bi('Что сказали', 'What was said'), kind: 'choice', default: 'statement', options: [
    { id: 'statement', label: bi('утверждение', 'a statement') },
    { id: 'question', label: bi('вопрос', 'a question') },
    { id: 'request', label: bi('просьбу или указание', 'a request') },
  ] },
  { id: 'when', label: bi('Когда вы передаёте слова', 'When you pass them on'), kind: 'choice', default: 'later', options: [
    { id: 'later', label: bi('позже: said, asked, told', 'later: said, asked, told') },
    { id: 'now', label: bi('сразу: says, is asking', 'at once: says, is asking') },
  ] },
];

/** The question before the verb steps back, with the forms of the chosen statement. */
const asks: Ask[] = (Object.keys(RELAY) as RelaySituation[]).flatMap((sit) => {
  const said = RELAY[sit].said.statement;
  const back = said.later.find((s) => s.id === 'back');
  if (!back) return [];
  const before = said.later[said.later.indexOf(back) - 1]?.text ?? said.direct;
  return [{
    id: `back-${sit}`,
    prompt: bi(`Слова прозвучали несколько дней назад, а вы пересказываете их сейчас, начиная с said. Как будет выглядеть глагол ${back.from}?`, `The words were said a few days ago, and you are passing them on now, starting with said. What happens to the verb ${back.from}?`),
    options: [
      { id: 'same', text: bi(`останется прежним: ${before}`, `it stays: ${before}`) },
      { id: 'back', text: bi(`отступит на одну форму назад: ${back.text}`, `it steps one form back: ${back.text}`) },
      { id: 'would', text: bi('получит would перед собой, как в условном предложении', 'it takes would in front of it, as in a conditional') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'back' && String(p.situation ?? 'supplier') === sit && (p.kind ?? 'statement') === 'statement' && (p.when ?? 'later') === 'later',
    resolve: () => 'back',
    why: bi('Слова прозвучали в прошлом, а пересказ начинается с said, поэтому глагол отступает на одну форму назад. Would появляется в пересказе вместо will или остаётся, если говорящий сам сказал would.', 'The words were said in the past and the report starts with said, so the verb steps one form back. Would appears in a report in place of will, or stays if the speaker said would.'),
  }];
});

const cards: Scene<RState>['cards'] = {
  then: { title: bi('Тогда', 'Then'), what: bi('Здесь слова прозвучали: кто их сказал, кому, когда и где. Всё, что в них сказано о людях, времени и месте, относится к тому моменту.', 'This is where the words were said: who said them, to whom, when and where. Every word about people, time and place in them belongs to that moment.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Переключатель «Кто и что сказал».', 'The “Who said it” switch.') },
  now: { title: bi('Сейчас', 'Now'), what: bi('Здесь вы передаёте слова другому человеку. Говорите теперь вы, и всё, что относилось к «тогда», нужно перенести сюда.', 'This is where you pass the words on to someone else. You are the speaker now, and everything that belonged to “then” has to move here.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Переключатель «Когда вы передаёте слова».', 'The “When you pass them on” switch.') },
  bubble: { title: bi('Слова', 'The words'), what: bi('Облачко несёт слова из «тогда» в «сейчас». На каждом шаге меняется одна их часть, и подсвеченная плашка под облачком показывает, что именно изменилось.', 'The bubble carries the words from then to now. At each step one part of them changes, and the highlighted tag below the bubble shows what changed.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Переключатель «Что сказали».', 'The “What was said” switch.') },
  person: { title: bi('Люди', 'People'), what: bi('Слова о людях (I, you, my, your) меняются, потому что говорит уже другой человек: I → he, your → our.', 'Words for people (I, you, my, your) change because someone else is speaking now: I → he, your → our.'), whoLabel: bi('Почему', 'Why'), who: bi('Слушатель должен понять, кто есть кто, с точки зрения того, кто говорит сейчас.', 'The listener has to know who is who from the point of view of the person speaking now.') },
  back: { title: bi('Шаг назад', 'One step back'), what: bi('Глагол отступает на одну форму назад: is → was, can → could, will → would, have done → had done, get → got.', 'The verb steps one form back: is → was, can → could, will → would, have done → had done, get → got.'), whoLabel: bi('Когда', 'When'), who: bi('Когда пересказ начинается с said, asked или told, то есть слова прозвучали в прошлом. После says глагол не меняется.', 'When the report starts with said, asked or told, because the words were said in the past. After says the verb does not change.') },
  time: { title: bi('Время', 'Time'), what: bi('Слова о времени и месте меняются, если их день или место уже другие: today → that day, tomorrow → the next day, next week → the following week, here → there.', 'Words for time and place change when their day or place is different now: today → that day, tomorrow → the next day, next week → the following week, here → there.'), whoLabel: bi('Когда', 'When'), who: bi('Когда вы пересказываете позже или в другом месте. Если вы пересказываете в тот же день, today остаётся today.', 'When you pass the words on later or somewhere else. On the same day, today stays today.') },
  order: { title: bi('Порядок слов вопроса', 'Question order'), what: bi('Пересказанный вопрос строится как утверждение: сначала подлежащее, потом глагол, без do, does, did. Вопрос без вопросительного слова пересказывают с if или whether.', 'A reported question is built like a statement: subject first, then the verb, with no do, does or did. A question without a question word takes if or whether.'), whoLabel: bi('Пример', 'Example'), who: bi('Where is the office? → She asked where the office was.', 'Where is the office? → She asked where the office was.') },
  request: { title: bi('Просьба', 'A request'), what: bi('Просьбу пересказывают так: ask или tell, потом кого просят, потом to и начальная форма глагола. Отрицание ставят перед to: told us not to send.', 'A request is passed on like this: ask or tell, then the person, then to and the base verb. Not goes before to: told us not to send.'), whoLabel: bi('Ask или tell', 'Ask or tell'), who: bi('Ask звучит как просьба, tell как указание или совет.', 'Ask sounds like a request, tell like an instruction.') },
  stay: { title: bi('Без изменений', 'No change'), what: bi('После says, в настоящем времени, глагол и слова о времени не меняются: слова передают, пока они верны.', 'After says, in the present, the verb and the time words do not change: the words are passed on while they are still true.'), whoLabel: bi('Когда так говорят', 'When'), who: bi('Когда вы передаёте слова сразу: «Паоло на линии, он говорит, что…»', 'When you pass the words on at once: “Paolo’s on the phone, he says…”') },
  stamp: { title: bi('Тип пересказа', 'The kind of report'), what: bi('Утверждение пересказывают с said или told, вопрос с asked, просьбу с asked или told и to.', 'A statement is reported with said or told, a question with asked, a request with asked or told and to.'), whoLabel: bi('Что это задаёт', 'What sets it'), who: bi('Переключатель «Что сказали».', 'The “What was said” switch.') },
};

export const relayScene: Scene<RState> = {
  id: 'en-b1.x.relay',
  title: bi('Как слова переходят из «тогда» в «сейчас»', 'Passing the words on: from then to now'),
  summary: bi('Одна рамка показывает момент, когда слова прозвучали, другая — момент, когда вы передаёте их другому человеку. Облачко несёт слова из первой рамки во вторую, и на каждом шаге в них меняется одна часть: слова о людях, форма глагола, слова о времени, порядок слов вопроса. Подсвеченная плашка показывает, что изменилось на этом шаге, а красная карточка отмечает ошибку.', 'One frame shows the moment the words were said, the other the moment you pass them on to someone else. The bubble carries the words from the first frame to the second, and at each step one part of them changes: the words for people, the verb form, the time words, the question order. The highlighted tag shows what changed at that step, and a red card marks a mistake.'),
  knobs,
  breaks: [
    { id: 'said-me', label: bi('Написать said me, как «он сказал мне»', 'Write said me (said + a person without to)'), when: (p) => (p.kind ?? 'statement') === 'statement' && (p.when ?? 'later') === 'later' },
    { id: 'q-order', label: bi('Оставить порядок слов вопроса после asked', 'Keep the question order after asked'), when: (p) => p.kind === 'question' && (p.when ?? 'later') === 'later' },
  ],
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 520 } : { w: 800, h: 330 }),
  run: runRelay,
  objects(f, v) {
    const st = f.state;
    const S = RELAY[st.sit];
    const out: Obj[] = [];
    const W = v.narrow ? 390 : 800;
    const thenBox = v.narrow ? { x: 10, y: 52, w: 370, h: 120 } : { x: 20, y: 56, w: 370, h: 230 };
    const nowBox = v.narrow ? { x: 10, y: 186, w: 370, h: 280 } : { x: 410, y: 56, w: 370, h: 230 };
    const small = 'small';
    const crossed = st.stage !== 'then';
    out.push({ key: 'then', kind: 'box', ...thenBox, label: t(bi('тогда: ', 'then: ')) + t(S.then), card: 'then', props: { fam: 'store' } });
    out.push({ key: 'now', kind: 'box', ...nowBox, label: t(bi('сейчас: ', 'now: ')) + t(st.when === 'now' ? S.nowAt : S.now), card: 'now', state: crossed ? undefined : 'off', props: { fam: 'flow' } });
    // The words as they were spoken stay where they were said, faded once they have crossed.
    out.push({ key: 'direct', kind: 'text', x: thenBox.x + 14, y: thenBox.y + 52, w: thenBox.w - 28, label: `“${RELAY[st.sit].said[st.kind].direct}”`, state: crossed ? 'muted' : undefined, card: 'then', props: { wrap: 40 } });
    if (crossed) {
      out.push({ key: 'bubble', kind: 'chip', x: nowBox.x + 14, y: nowBox.y + 40, w: nowBox.w - 28, h: v.narrow ? 58 : 64, label: wrapText(st.text, v.narrow ? 42 : 46).join('\n'), state: st.broken ? 'err' : st.stage === 'cross' ? 'warn' : undefined, card: 'bubble', props: { fam: 'flow' } });
      // One tag for each change made so far; the newest is the one in focus.
      st.done.forEach((s, i) => {
        const y = nowBox.y + (v.narrow ? 112 : 118) + i * 34;
        out.push({ key: `ch-${i}`, kind: 'chip', x: nowBox.x + 14, y, w: nowBox.w - 28, h: 28, label: `${s.from} → ${s.to}`, card: s.id, props: { fam: s.id === 'stay' ? 'neutral' : 'store' } });
      });
    } else {
      out.push({ key: 'bubble', kind: 'chip', x: thenBox.x + 14, y: thenBox.y + (v.narrow ? 80 : 100), w: thenBox.w - 28, h: 30, label: t(bi('эти слова нужно передать', 'these words have to be passed on')), card: 'bubble', props: { fam: 'store' } });
    }
    if (st.stage === 'done') {
      const name = st.broken ? t(bi('ОШИБКА В ПЕРЕСКАЗЕ', 'A MISTAKE')) : st.kind === 'statement' ? 'REPORTED STATEMENT' : st.kind === 'question' ? 'REPORTED QUESTION' : 'REPORTED REQUEST';
      out.push({ key: 'stamp', kind: 'stamp', x: 20, y: 8, w: v.narrow ? 260 : 300, h: 34, label: name, state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'bubble' });
      if (!st.broken) out.push({ key: 'form', kind: 'text', card: 'stamp', x: 20, y: v.narrow ? 486 : 306, w: W - 40, label: st.kind === 'statement' ? (st.when === 'later' ? 'said (that) + one step back' : 'says (that) + no change') : st.kind === 'question' ? 'asked + if / question word + statement order' : 'asked / told + person + (not) to + verb', state: 'muted', props: { size: small, mono: true, wrap: v.narrow ? 52 : 100 } });
    }
    return out;
  },
};

export const relayExplainer: ExplainerReg = {
  id: relayScene.id,
  title: relayScene.title,
  block: 'en-b1',
  summary: relayScene.summary,
  mount: (el, ctx) => mountScene(relayScene, el, ctx),
};
