// en-b1.x.voice — who is in focus, a living model of the passive. A scene
// at the tile workshop: Ana (the doer) paints the tiles (the thing). Under
// the scene the sentence is laid out as word cards. The learner chooses what
// the sentence is about:
//   the doer → the active: Ana paints the tiles;
//   the thing → the passive: the tile card flies to the front of the
//     sentence, a card of be lands in the tense of the sentence, the verb
//     card turns into the past participle, and the doer either moves to the
//     end as "by Ana" or leaves the sentence when it does not matter.
// The tense knob changes only the be card (is, was, is being, has been, will
// be, can be): the past participle stays the same in every tense, which is
// the whole system of the passive in one move. The number knob shows that be
// agrees with the thing (is or are), not with the doer. "Break it" plays a
// common mistake, the passive without be ("The tiles painted by Ana"), which
// a reader takes as an active past: the tiles painted something themselves.

import { bi, t } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import '../deep/explainers/explainers.css';

export type VoiceFocus = 'doer' | 'thing';
export type VoiceTense = 'present' | 'past' | 'continuous' | 'pastcont' | 'perfect' | 'pastperf' | 'future' | 'modal';
export type VoiceNumber = 'one' | 'many';

/** The form of be in a passive sentence: the only part that carries the tense. */
export function beFor(tense: VoiceTense, n: VoiceNumber): string {
  const many = n === 'many';
  switch (tense) {
    case 'present': return many ? 'are' : 'is';
    case 'past': return many ? 'were' : 'was';
    case 'continuous': return many ? 'are being' : 'is being';
    case 'pastcont': return many ? 'were being' : 'was being';
    case 'perfect': return many ? 'have been' : 'has been';
    case 'pastperf': return 'had been';
    case 'future': return 'will be';
    case 'modal': return 'can be';
  }
}

/** The active verb with Ana (one person) as the subject. */
export function activeVerb(tense: VoiceTense): string {
  switch (tense) {
    case 'present': return 'paints';
    case 'past': return 'painted';
    case 'continuous': return 'is painting';
    case 'pastcont': return 'was painting';
    case 'perfect': return 'has painted';
    case 'pastperf': return 'had painted';
    case 'future': return 'will paint';
    case 'modal': return 'can paint';
  }
}

const thingWord = (n: VoiceNumber, start: boolean) => `${start ? 'The' : 'the'} ${n === 'many' ? 'tiles' : 'tile'}`;

/** The whole sentence for the current choice: tested on its own. */
export function voiceSentence(focus: VoiceFocus, tense: VoiceTense, n: VoiceNumber, byDoer: boolean): string {
  if (focus === 'doer') return `Ana ${activeVerb(tense)} ${thingWord(n, false)}.`;
  return `${thingWord(n, true)} ${beFor(tense, n)} painted${byDoer ? ' by Ana' : ''}.`;
}

/** How the last caption names the form: “This is the passive in the present simple”, “… after can”. */
const TENSE_PHRASE: Record<VoiceTense, { ru: string; en: string }> = {
  present: { ru: 'в present simple', en: 'in the present simple' },
  past: { ru: 'в past simple', en: 'in the past simple' },
  continuous: { ru: 'в present continuous', en: 'in the present continuous' },
  pastcont: { ru: 'в past continuous', en: 'in the past continuous' },
  perfect: { ru: 'в present perfect', en: 'in the present perfect' },
  pastperf: { ru: 'в past perfect', en: 'in the past perfect' },
  future: { ru: 'в будущем времени с will', en: 'in the future with will' },
  modal: { ru: 'после can', en: 'after can' },
};

/** Tenses where be changes with the number of the subject (is or are, was or were, has or have). */
const AGREES: VoiceTense[] = ['present', 'past', 'continuous', 'pastcont', 'perfect'];

export interface VState { focus: VoiceFocus; tense: VoiceTense; n: VoiceNumber; by: boolean; stage: 'scene' | 'front' | 'be' | 'doer' | 'done'; broken?: boolean }

export function runVoice(p: Params, broken: Set<string>): Frame<VState>[] {
  const focus = String(p.focus ?? 'thing') as VoiceFocus;
  const tense = String(p.tense ?? 'present') as VoiceTense;
  const n = String(p.number ?? 'many') as VoiceNumber;
  const by = String(p.doer ?? 'matters') === 'matters';
  const st = (stage: VState['stage'], extra: Partial<VState> = {}): VState => ({ focus, tense, n, by, stage, ...extra });
  const things = n === 'many' ? bi('плитки', 'the tiles') : bi('плитку', 'the tile');
  const frames: Frame<VState>[] = [
    { id: 'scene', focus: 'ana', caption: bi(`В мастерской Ана расписывает ${things.ru}. Действие совершает Ана, а происходит оно с ${n === 'many' ? 'плитками' : 'плиткой'}. Обычное, активное предложение начинается с того, кто действует: ${voiceSentence('doer', tense, n, true)}`, `In the workshop Ana paints ${things.en}. Ana is the doer, and the action happens to the tile${n === 'many' ? 's' : ''}. An ordinary, active sentence starts with the doer: ${voiceSentence('doer', tense, n, true)}`), state: st('scene', { focus: 'doer' }) },
  ];
  if (focus === 'doer') {
    frames.push({ id: 'done', focus: 'stamp', caption: bi('Предложение говорит об Ане и о том, что она делает, поэтому она стоит первой, а глагол стоит в активной форме. Пассив здесь не нужен.', 'The sentence is about Ana and what she does, so she comes first and the verb is active. No passive is needed.'), state: st('done') });
    return frames;
  }
  frames.push({ id: 'front', focus: 'w-thing', caption: bi('Теперь предложение говорит о плитке: как её делают, а не чем занята Ана. Поэтому плитка переходит в начало предложения и становится подлежащим. Глагол пока стоит в активной форме, и карточки читаются как «' + thingWord(n, true) + ' ' + activeVerb(tense).replace(/^(is |was |has |had |will |can )/, '') + ' Ana». Так сказать нельзя, и следующий шаг исправит глагол.', 'Now the sentence is about the tile: how it is made, not what Ana is doing. So the tile moves to the front and becomes the subject. The verb is still active, so the cards now read “' + thingWord(n, true) + ' ' + activeVerb(tense).replace(/^(is |was |has |had |will |can )/, '') + ' Ana”, which is wrong; the next step fixes the verb.'), state: st('front') });
  if (broken.has('no-be')) {
    frames.push({ id: 'b-nobe', focus: 'w-verb', caption: bi(`Поставим за плиткой одно слово painted, без be: The ${n === 'many' ? 'tiles' : 'tile'} painted. Читатель примет painted за обычное прошедшее время, и выйдет, что ${n === 'many' ? 'плитки сами что-то расписали' : 'плитка сама что-то расписала'}. Многие ученики пропускают be, потому что в их языке такая фраза обходится без него.`, `Put painted after the tile without be: “The ${n === 'many' ? 'tiles' : 'tile'} painted.” A reader takes painted as an ordinary past tense, and now the ${n === 'many' ? 'tiles seem' : 'tile seems'} to have painted something itself. Many learners leave out be, because in their language this kind of sentence works without it.`), state: st('done', { broken: true, by: false }), stop: { tool: `The ${n === 'many' ? 'tiles' : 'tile'} painted.`, note: bi(`В пассиве нужны обе части: be в нужном времени и третья форма глагола. ${voiceSentence('thing', tense, n, true)}`, `The passive needs both parts: be in the tense you need and the past participle. ${voiceSentence('thing', tense, n, true)}`) } });
    return frames;
  }
  frames.push(
    { id: 'be', focus: 'w-be', caption: bi(`Глагол распадается на две части. Время теперь показывает be (${beFor(tense, n)}), а painted остаётся третьей формой глагола и называет действие. Когда меняется время, меняется только be, а painted остаётся тем же. ${AGREES.includes(tense) ? `Be согласуется с плиткой, а не с Аной: ${n === 'many' ? 'плиток много, поэтому be стоит во множественном числе' : 'плитка одна, поэтому be стоит в единственном числе'}.` : `Форма ${beFor(tense, n)} одна и та же для одной плитки и для многих.`}`, `The verb splits into two parts. Be (${beFor(tense, n)}) now carries the tense, and painted, the past participle, names the action. When the tense changes, only be changes; painted stays the same. ${AGREES.includes(tense) ? `Be agrees with the tile${n === 'many' ? 's' : ''}, not with Ana: ${n === 'many' ? 'there are many, so it is plural' : 'there is one, so it is singular'}.` : `The form ${beFor(tense, n)} is the same for one tile and for many.`}`), state: st('be') },
    { id: 'doer', focus: 'w-by', caption: by
      ? bi('Ана не пропала из предложения: она ушла в конец, и перед ней стоит by. В конце английского предложения стоит новая информация, поэтому by Ana оставляют, когда новость в том, кто это сделал: The tiles are painted by Ana, not by a machine.', 'Ana has not gone: she moves to the end, after by. The end of an English sentence carries the news, so keep “by Ana” when who did it is the news: the tiles are painted by Ana, not by a machine.')
      : bi('Кто расписал плитку, здесь не важно или и так понятно, поэтому Ана уходит из предложения совсем. Так чаще всего и строят пассив: без by.', 'It does not matter who painted the tile, or it is obvious, so Ana leaves the sentence. This is how the passive is most often used: without by.'),
      state: st('doer') },
    { id: 'done', focus: 'stamp', caption: bi(`Получился пассив ${TENSE_PHRASE[tense].ru}: ${voiceSentence('thing', tense, n, by)}`, `This is the passive ${TENSE_PHRASE[tense].en}: ${voiceSentence('thing', tense, n, by)}`), state: st('done') },
  );
  return frames;
}

const knobs: Knob[] = [
  { id: 'focus', label: bi('О чём предложение', 'What is the sentence about?'), kind: 'choice', default: 'thing', options: [
    { id: 'doer', label: bi('о том, кто действует: об Ане', 'the doer: Ana') },
    { id: 'thing', label: bi('о том, с чем происходит действие: о плитке', 'what the action happens to: the tile') },
  ] },
  { id: 'tense', label: bi('Время или can', 'Tense, or can'), kind: 'choice', default: 'present', options: [
    { id: 'present', label: bi('present simple: как обычно', 'present simple: what usually happens') },
    { id: 'past', label: bi('past simple: в названный момент прошлого', 'past simple: at a finished time') },
    { id: 'continuous', label: bi('present continuous: прямо сейчас', 'present continuous: right now') },
    { id: 'pastcont', label: bi('past continuous: в тот момент в прошлом', 'past continuous: at that moment in the past') },
    { id: 'perfect', label: bi('present perfect: уже, к этому моменту', 'present perfect: already, up to now') },
    { id: 'pastperf', label: bi('past perfect: раньше другого события в прошлом', 'past perfect: before another past event') },
    { id: 'future', label: bi('will: в будущем', 'will: in the future') },
    { id: 'modal', label: bi('can: можно или возможно', 'can: possible') },
  ] },
  { id: 'number', label: bi('Сколько плиток', 'How many tiles?'), kind: 'choice', default: 'many', options: [
    { id: 'one', label: bi('одна: the tile', 'one: the tile') },
    { id: 'many', label: bi('много: the tiles', 'many: the tiles') },
  ] },
  { id: 'doer', label: bi('Важно ли, кто это сделал', 'Does it matter who did it?'), kind: 'choice', default: 'matters', when: (p) => (p.focus ?? 'thing') === 'thing', options: [
    { id: 'matters', label: bi('важно: оставить by Ana', 'yes: keep “by Ana”') },
    { id: 'no', label: bi('не важно или и так понятно', 'no, or it is obvious') },
  ] },
];

const asks: Ask[] = [{
  id: 'what-changes',
  prompt: bi('Плитка стала подлежащим, а глагол распался на be и painted. Какое слово изменится, если поменять время предложения?', 'The tile is now the subject, and the verb has split into be and painted. Which word changes when you change the tense?'),
  options: [
    { id: 'be', text: bi('be: например, are станет were, а is станет was', 'be: for example, are becomes were and is becomes was') },
    { id: 'painted', text: bi('painted: глагол примет другую форму', 'painted: the verb takes another form') },
    { id: 'tiles', text: bi('the tiles: подлежащее станет the tile', 'the tiles: the subject becomes the tile') },
  ],
  trigger: (c, p) => c.kind === 'frame' && c.id === 'doer' && (p.focus ?? 'thing') === 'thing',
  resolve: () => 'be',
  why: bi('Время пассива показывает be вместе со своими вспомогательными словами (are, were, are being, have been, will be). Третья форма painted остаётся той же во всех временах.', 'Only be, with its helping words, shows the tense of the passive (are, were, are being, have been, will be). The past participle painted is the same in every tense.'),
}];

const cards: Scene<VState>['cards'] = {
  ana: { title: bi('Тот, кто действует', 'The doer'), what: bi('Ана расписывает плитку. В активном предложении Ана стоит первой, а в пассиве уходит в конец после by или пропадает из предложения совсем.', 'Ana paints the tile. In an active sentence she comes first; in the passive she moves to the end after by, or leaves the sentence.'), who: bi('Место Аны в предложении задают переключатели «О чём предложение» и «Важно ли, кто это сделал».', 'The switches “What is the sentence about?” and “Does it matter who did it?”.') },
  tile: { title: bi('То, с чем происходит действие', 'What the action happens to'), what: bi('Плитку расписывает Ана. В пассиве плитка становится подлежащим и стоит в начале предложения.', 'The tile being painted. In the passive it becomes the subject and comes first.'), who: bi('Сколько плиток, задаёт переключатель «Сколько плиток».', 'The switch “How many tiles?”.') },
  'w-thing': { title: bi('Подлежащее', 'The subject'), what: bi('Подлежащее стоит в начале предложения и называет то, о чём предложение говорит.', 'The subject comes first and names what the sentence is about.'), who: bi('Подлежащее выбираете вы переключателем «О чём предложение».', 'You choose it with “What is the sentence about?”.') },
  'w-be': { title: 'be', what: bi('Be показывает время пассива и согласуется с подлежащим: is, are, was, were, is being, has been, will be, can be.', 'Be shows the tense of the passive and agrees with the subject: is, are, was, were, is being, has been, will be, can be.'), who: bi('Его форму задают переключатели «Время» и «Сколько плиток».', 'The switches “Tense” and “How many tiles?”.') },
  'w-verb': { title: bi('Глагол', 'The verb'), what: bi('В активе глагол сам показывает время (paints, painted). В пассиве стоит третья форма, past participle, и она не меняется: painted.', 'In the active the verb shows the tense itself (paints, painted). In the passive it is the past participle, which does not change: painted.'), who: bi('Его форма следует из того, о чём предложение.', 'Its form follows from what the sentence is about.') },
  'w-by': { title: 'by Ana', what: bi('By называет того, кто действует, если это важно. Чаще всего пассив обходится без by.', 'By names the doer when it matters. Most passive sentences do without it.'), who: bi('Оставить by Ana или убрать его, решает переключатель «Важно ли, кто это сделал».', 'The switch “Does it matter who did it?”.') },
  stamp: { title: bi('Залог', 'Active or passive'), what: bi('Актив говорит о том, кто действует; пассив говорит о том, с чем происходит действие.', 'The active is about the doer; the passive is about what the action happens to.'), who: bi('Залог выбирает говорящий, смотря по тому, о чём он хочет сказать.', 'The speaker chooses: what the sentence is about.') },
};

interface Word { key: string; label: string; fam: string; card?: string; state?: string }

/** Lays the word cards out left to right and wraps them onto a second row when the scene is narrow. */
function layout(words: Word[], W: number, y0: number): Obj[] {
  const out: Obj[] = [];
  let x = 20, y = y0;
  for (const w of words) {
    const width = Math.max(56, w.label.length * 9 + 22);
    if (x + width > W - 20) { x = 20; y += 46; }
    out.push({ key: w.key, kind: 'chip', x, y, w: width, h: 34, label: w.label, state: w.state, card: w.card, props: { fam: w.fam } });
    x += width + 10;
  }
  return out;
}

export const voiceScene: Scene<VState> = {
  id: 'en-b1.x.voice',
  title: bi('О ком или о чём предложение', 'Who or what the sentence is about'),
  summary: bi('На сцене Ана расписывает плитку в мастерской, а под сценой лежит предложение, собранное из карточек слов. Карточки Аны и плитки окрашены так же, как их фигуры на сцене, бледная карточка ещё ждёт своего места, жёлтая показывает форму, которую нужно исправить, а красная отмечает ошибку. Если предложение говорит о плитке, плитка переходит в начало, появляется be в нужном времени, глагол становится третьей формой, а Ана уходит в конец после by или пропадает совсем.', 'In the workshop Ana paints the tiles, and under the scene the sentence is laid out as word cards. The cards of Ana and the tiles have the colours of their figures in the scene; a pale card is waiting for its place, a yellow one shows a form still to be fixed, and a red one marks a mistake. When the sentence is about the tiles, they move to the front, be appears in the tense you need, the verb becomes the past participle, and Ana moves to the end after by, or leaves the sentence.'),
  knobs,
  // The slip is shown where it happens: in the simple tenses, where leaving out be leaves a bare participle.
  breaks: [{ id: 'no-be', label: bi('Построить пассив без be', 'Leave out be'), when: (p) => (p.focus ?? 'thing') === 'thing' && ['present', 'past'].includes(String(p.tense ?? 'present')) }],
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 340 } : { w: 800, h: 300 }),
  run: runVoice,
  objects(f, v) {
    const W = v.narrow ? 390 : 800;
    const st = f.state;
    const out: Obj[] = [];
    // The scene: Ana with a brush on the left, the tiles on the right, the action between them.
    const sy = v.narrow ? 70 : 64;
    const anaX = v.narrow ? 24 : 160, tileX = v.narrow ? 250 : 520;
    const anaOff = st.stage === 'doer' || st.stage === 'done' ? (st.focus === 'thing' && !st.by ? 'off' : undefined) : undefined;
    out.push({ key: 'ana', kind: 'chip', x: anaX, y: sy, w: 116, h: 40, label: t(bi('Ана\n(действует)', 'Ana\n(the doer)')), state: anaOff, card: 'ana', props: { fam: 'cp' } });
    out.push({ key: 'tile', kind: 'chip', x: tileX, y: sy, w: 116, h: 40, label: st.n === 'many' ? t(bi('плитки\n▦ ▦ ▦', 'the tiles\n▦ ▦ ▦')) : t(bi('плитка\n▦', 'the tile\n▦')), card: 'tile', props: { fam: 'store' } });
    out.push({ key: 'act', kind: 'line', state: 'dash', props: { pa: [anaX + 120, sy + 20], pb: [tileX - 6, sy + 20] } });
    out.push({ key: 'act-t', kind: 'text', x: anaX + 124, y: sy + 2, w: tileX - anaX - 132, label: 'paint →', state: 'muted', props: { size: 'small', anchor: 'middle' } });
    const y0 = v.narrow ? 150 : 150;
    const active = st.stage === 'scene' || st.focus === 'doer';
    let words: Word[];
    if (active) {
      words = [
        { key: 'w-ana', label: 'Ana', fam: 'cp', card: 'ana' },
        { key: 'w-verb', label: activeVerb(st.tense), fam: 'flow', card: 'w-verb' },
        { key: 'w-thing', label: thingWord(st.n, false), fam: 'store', card: 'w-thing' },
      ];
    } else {
      words = [{ key: 'w-thing', label: thingWord(st.n, true), fam: 'store', card: 'w-thing' }];
      if (st.broken) words.push({ key: 'w-verb', label: 'painted', fam: 'flow', card: 'w-verb', state: 'err' });
      else if (st.stage === 'front') words.push({ key: 'w-verb', label: activeVerb(st.tense).replace(/^(is |was |has |had |will |can )/, ''), fam: 'flow', card: 'w-verb', state: 'warn' });
      else words.push({ key: 'w-be', label: beFor(st.tense, st.n), fam: 'neutral', card: 'w-be' }, { key: 'w-verb', label: 'painted', fam: 'flow', card: 'w-verb' });
      // Until the doer frame Ana waits at the end of the sentence; then she stays after by or leaves.
      if (!st.broken && (st.stage === 'front' || st.stage === 'be' || st.by)) words.push({ key: 'w-ana', label: st.stage === 'front' || st.stage === 'be' ? 'Ana' : 'by Ana', fam: 'cp', card: st.stage === 'front' || st.stage === 'be' ? 'ana' : 'w-by', state: st.stage === 'front' || st.stage === 'be' ? 'off' : undefined });
    }
    out.push(...layout(words, W, y0));
    out.push({ key: 'sent-t', kind: 'text', x: 20, y: y0 - 22, w: W - 40, label: t(bi('предложение:', 'the sentence:')), state: 'muted', props: { size: 'small' } });
    if (st.stage === 'done') {
      const label = st.broken ? (st.n === 'many' ? t(bi('ПЛИТКИ САМИ РАСПИСАЛИ?', 'DID THE TILES PAINT SOMETHING?')) : t(bi('ПЛИТКА САМА РАСПИСАЛА?', 'DID THE TILE PAINT SOMETHING?'))) : st.focus === 'doer' ? 'ACTIVE' : 'PASSIVE';
      out.push({ key: 'stamp', kind: 'stamp', x: v.narrow ? 20 : 20, y: 12, w: v.narrow ? 250 : 280, h: 34, label, state: st.broken ? 'err' : 'ok', card: 'stamp', from: st.focus === 'doer' ? 'w-ana' : 'w-thing' });
      if (!st.broken && st.focus === 'thing') {
        const yy = v.narrow ? 290 : 240;
        out.push({ key: 'form', kind: 'text', x: 20, y: yy, w: W - 40, label: t(bi(`форма: ${beFor(st.tense, st.n)} + третья форма глагола (painted)`, `form: ${beFor(st.tense, st.n)} + past participle (painted)`)), state: 'muted', props: { size: 'small', mono: true, wrap: v.narrow ? 52 : 100 } });
      }
    }
    return out;
  },
};

export const voiceExplainer: ExplainerReg = {
  id: voiceScene.id,
  title: voiceScene.title,
  block: 'en-b1',
  summary: voiceScene.summary,
  mount: (el, ctx) => mountScene(voiceScene, el, ctx),
};
