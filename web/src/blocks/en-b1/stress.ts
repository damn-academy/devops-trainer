// en-b1.x.stress — where the stress goes in a long word, a living model of
// word stress. A word is a row of syllable cards; the stressed card is taller
// and carries a dot above it. The learner picks a word family (photograph,
// educate, economy, science) and an ending:
//   no ending → the stress of the base word (PHOtograph, EDucate);
//   an ending that pulls the stress (-tion, -ic, -ity, -graphy) → the
//     ending cards fly in and the stress dot jumps to the syllable just
//     before the ending (phoTOgraphy, eduCAtion, ecoNOmic);
//   an ending that leaves it (-er, -ing, -ist) → the ending cards fly in and
//     the dot stays where it was (SCIentist, EDucator). Every family is chosen so
//   that the pulled stress lands on another syllable than in the base word.
// "Break it" plays a common mistake: keeping the stress of the base word
// before an ending that pulls it (PHOtography), which makes the word hard to
// recognise, because listeners know a long word by its stress.

import { bi, t } from '../../core/i18n';
import type { ExplainerReg } from '../../core/types';
import { mountScene, type Ask, type Frame, type Knob, type Params, type Scene } from '../deep/explainers/kit';
import type { Obj } from '../../engine/scene';
import '../deep/explainers/explainers.css';

export type StressFamily = 'photograph' | 'educate' | 'economy' | 'science';
export type StressEnding = 'base' | 'pull' | 'keep';

export interface StressWord {
  word: string;
  /** Syllables as they are written in the model. */
  syl: string[];
  /** The index of the stressed syllable. */
  stress: number;
  /** How many syllables at the end belong to the ending. */
  ending: number;
  /** The ending as the rule names it (-tion, -ic). */
  suffix?: string;
}

export const FAMILIES: Record<StressFamily, Record<StressEnding, StressWord>> = {
  photograph: {
    base: { word: 'photograph', syl: ['pho', 'to', 'graph'], stress: 0, ending: 0 },
    pull: { word: 'photography', syl: ['pho', 'to', 'gra', 'phy'], stress: 1, ending: 2, suffix: '-graphy' },
    keep: { word: 'photographing', syl: ['pho', 'to', 'graph', 'ing'], stress: 0, ending: 1, suffix: '-ing' },
  },
  educate: {
    base: { word: 'educate', syl: ['ed', 'u', 'cate'], stress: 0, ending: 0 },
    pull: { word: 'education', syl: ['ed', 'u', 'ca', 'tion'], stress: 2, ending: 1, suffix: '-tion' },
    keep: { word: 'educator', syl: ['ed', 'u', 'ca', 'tor'], stress: 0, ending: 1, suffix: '-or' },
  },
  economy: {
    base: { word: 'economy', syl: ['e', 'co', 'no', 'my'], stress: 1, ending: 0 },
    pull: { word: 'economic', syl: ['e', 'co', 'no', 'mic'], stress: 2, ending: 1, suffix: '-ic' },
    keep: { word: 'economist', syl: ['e', 'co', 'no', 'mist'], stress: 1, ending: 1, suffix: '-ist' },
  },
  science: {
    base: { word: 'science', syl: ['sci', 'ence'], stress: 0, ending: 0 },
    pull: { word: 'scientific', syl: ['sci', 'en', 'ti', 'fic'], stress: 2, ending: 1, suffix: '-ic' },
    keep: { word: 'scientist', syl: ['sci', 'en', 'tist'], stress: 0, ending: 1, suffix: '-ist' },
  },
};

const PULLS = ['-tion', '-sion', '-ic', '-ical', '-ity', '-graphy', '-logy'];
const KEEPS = ['-er', '-or', '-ment', '-ing', '-ness', '-ful', '-ist'];
/** The other suffixes of the same group, without the one on the screen: "-tion, -ic and -ity". */
const others = (all: string[], shown: string | undefined, and: string): string => {
  const rest = all.filter((x) => x !== shown);
  return `${rest.slice(0, -1).join(', ')} ${and} ${rest[rest.length - 1]}`;
};

/** The word written with its stressed syllable in capitals: pho·TO·gra·phy. */
export const stressed = (w: StressWord, at = w.stress): string => w.syl.map((s, i) => (i === at ? s.toUpperCase() : s)).join('·');

/** Where the stress goes: the rule of the model, tested on its own. */
export function stressAfter(family: StressFamily, ending: StressEnding): number {
  const base = FAMILIES[family].base, w = FAMILIES[family][ending];
  if (ending === 'pull') return w.syl.length - w.ending - 1;
  if (ending === 'keep') return base.stress;
  return base.stress;
}

export interface SState { family: StressFamily; ending: StressEnding; stage: 'base' | 'ending' | 'stress'; at: number; broken?: boolean }

export function runStress(p: Params, broken: Set<string>): Frame<SState>[] {
  const family = String(p.family ?? 'photograph') as StressFamily;
  const ending = String(p.ending ?? 'pull') as StressEnding;
  const fam = FAMILIES[family];
  const base = fam.base, w = fam[ending];
  const st = (stage: SState['stage'], at: number, extra: Partial<SState> = {}): SState => ({ family, ending, stage, at, ...extra });
  const frames: Frame<SState>[] = [
    { id: 'base', focus: 'dot', caption: bi(`Слово ${base.word} делится на слоги, и один из них ударный: ${stressed(base)}. Ударный слог звучит громче, длиннее и выше остальных, а безударные слоги рядом с ним сжимаются.`, `The word ${base.word} has ${['no', 'one', 'two', 'three', 'four', 'five'][base.syl.length]} syllables, and one of them is stressed: ${stressed(base)}. The stressed syllable is louder, longer and higher, and the syllables around it shrink.`), state: st('base', base.stress) },
  ];
  if (ending === 'base') return frames;
  frames.push({ id: 'ending', focus: 'end', caption: bi(`Слово становится длиннее: из ${base.word} получается ${w.word}, и теперь оно оканчивается на ${w.suffix}. Посмотрите, куда теперь встанет ударение.`, `The word grows: ${base.word} becomes ${w.word}, and now it ends in ${w.suffix}. Watch where the stress goes now.`), state: st('ending', base.stress) });
  if (broken.has('keep-stress') && ending === 'pull') {
    frames.push({ id: 'b-keep', focus: 'dot', caption: bi(`Оставим ударение там, где оно было в ${base.word}: ${stressed(w, base.stress)}. Слушатель узнаёт длинное слово прежде всего по ударению, поэтому такое слово он узнает с трудом или не узнает вовсе. Многие ученики переносят ударение короткого слова на длинное.`, `Keep the stress where it was in ${base.word}: ${stressed(w, base.stress)}. Listeners recognise a long word mostly by its stress, so this word is hard to recognise, or not recognised at all. Many learners carry the stress of the short word over to the long one.`), state: st('stress', base.stress, { broken: true }), stop: { tool: stressed(w, base.stress), note: bi(`Суффикс ${w.suffix} переносит ударение на слог прямо перед собой: ${stressed(w)}.`, `The ending ${w.suffix} puts the stress on the syllable just before it: ${stressed(w)}.`) } });
    return frames;
  }
  frames.push({ id: 'stress', focus: 'dot', caption: ending === 'pull'
    ? bi(`Суффикс ${w.suffix} перетягивает ударение на слог прямо перед собой: ${stressed(w)}. Так же ведут себя ${others(PULLS, w.suffix, 'и')}.`, `The ending ${w.suffix} pulls the stress onto the syllable just before it: ${stressed(w)}. The endings ${others(PULLS, w.suffix, 'and')} work the same way.`)
    : bi(`Суффикс ${w.suffix} не трогает ударение, и ударение остаётся там же, где было в слове ${base.word}: ${stressed(w)}. Так же ведут себя ${others(KEEPS, w.suffix, 'и')}.`, `The ending ${w.suffix} keeps the stress in place: it stays where it was in ${base.word}: ${stressed(w)}. The endings ${others(KEEPS, w.suffix, 'and')} work the same way.`),
  state: st('stress', w.stress) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'family', label: bi('Слово', 'Word'), kind: 'choice', default: 'photograph', options: [
    { id: 'photograph', label: bi('photograph: фотография', 'photograph') },
    { id: 'educate', label: bi('educate: обучать', 'educate') },
    { id: 'economy', label: bi('economy: экономика', 'economy') },
    { id: 'science', label: bi('science: наука', 'science') },
  ] },
  { id: 'ending', label: bi('Суффикс', 'Ending'), kind: 'choice', default: 'pull', options: [
    { id: 'base', label: bi('без суффикса', 'no ending') },
    { id: 'pull', label: bi('суффикс, который тянет ударение: -tion, -ic, -ity, -graphy', 'an ending that pulls the stress: -tion, -ic, -ity, -graphy') },
    { id: 'keep', label: bi('суффикс, который ударение не трогает: -er, -ment, -ing, -ist', 'an ending that keeps the stress in place: -er, -ment, -ing, -ist') },
  ] },
];

const asks: Ask[] = [{
  id: 'where-stress',
  prompt: bi('К слову добавили суффикс, который тянет ударение. Куда встанет ударение?', 'An ending that pulls the stress has been added. Where will the stress go?'),
  options: [
    { id: 'same', text: bi('останется там же, где в коротком слове', 'it stays where it was in the short word') },
    { id: 'before', text: bi('на слог прямо перед суффиксом', 'onto the syllable just before the ending') },
    { id: 'ending', text: bi('на сам суффикс', 'onto the ending itself') },
  ],
  trigger: (c, p) => c.kind === 'frame' && c.id === 'stress' && (p.ending ?? 'pull') === 'pull',
  resolve: () => 'before',
  why: bi('Суффиксы -tion, -ic, -ity и -graphy ставят ударение на слог прямо перед собой.', 'The endings -tion, -ic, -ity and -graphy put the stress on the syllable just before them.'),
}];

const cards: Scene<SState>['cards'] = {
  dot: { title: bi('Ударение', 'The stress'), what: bi('Точка стоит над ударным слогом. Ударный слог звучит громче, длиннее и выше, а гласные безударных слогов часто сжимаются до короткого звука [ə].', 'The dot sits over the stressed syllable. It is louder, longer and higher; the vowels of the unstressed syllables often shrink to a short /ə/.'), who: bi('Место ударения следует из суффикса слова.', 'Its place follows from the ending.') },
  base: { title: bi('Основа', 'The base word'), what: bi('Основой здесь называется короткое слово, от которого образовано длинное.', 'The short word the long one is made from.'), who: bi('Основу выбирают переключателем «Слово».', 'The switch “Word”.') },
  end: { title: bi('Суффикс', 'The ending'), what: bi('Одни суффиксы (-tion, -ic, -ity, -graphy) переносят ударение на слог перед собой, другие (-er, -ment, -ing, -ist) его не трогают.', 'Some endings (-tion, -ic, -ity, -graphy) move the stress to the syllable before them; others (-er, -ment, -ing, -ist) keep it in place.'), who: bi('Суффикс выбирают переключателем «Суффикс».', 'The switch “Ending”.') },
  stamp: { title: bi('Как произносить', 'How to say it'), what: bi('Здесь слово записано так, что его ударный слог набран заглавными буквами.', 'The word with its stressed syllable in capitals.'), who: bi('Запись следует из правила, которое действует для этого суффикса.', 'The rule of the ending.') },
};

export const stressScene: Scene<SState> = {
  id: 'en-b1.x.stress',
  title: bi('Куда переходит ударение', 'Where the stress goes'),
  summary: bi('Слово разложено на карточки, по одной на каждый слог. Ударный слог стоит на высокой карточке, и над ним горит точка, а карточки, которые принёс суффикс, окрашены другим цветом. Когда к слову прибавляется суффикс, видно, остаётся ли ударение на месте или перепрыгивает на слог прямо перед суффиксом.', 'A word as a row of syllable cards, with a dot over the stressed one. When an ending is added, you see whether the stress stays or jumps to the syllable just before the ending.'),
  knobs,
  breaks: [{ id: 'keep-stress', label: bi('Оставить ударение короткого слова', 'Keep the stress of the short word'), when: (p) => (p.ending ?? 'pull') === 'pull' }],
  breakTitle: bi('Частая ошибка', 'A common mistake'),
  stopTitle: bi('Где здесь ошибка', 'What goes wrong'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 390, h: 300 } : { w: 800, h: 260 }),
  run: runStress,
  objects(f, v) {
    const W = v.narrow ? 390 : 800;
    const st = f.state;
    const fam = FAMILIES[st.family];
    const w = st.stage === 'base' ? fam.base : fam[st.ending];
    const n = w.syl.length;
    const cw = v.narrow ? 62 : 96, gap = v.narrow ? 6 : 10;
    const x0 = Math.round((W - (n * cw + (n - 1) * gap)) / 2);
    const y = v.narrow ? 120 : 110;
    const out: Obj[] = [];
    w.syl.forEach((s, i) => {
      const isEnd = st.stage !== 'base' && i >= n - w.ending;
      const on = i === st.at;
      out.push({ key: `syl-${i}`, kind: 'chip', x: x0 + i * (cw + gap), y: on ? y - 10 : y, w: cw, h: on ? 54 : 34, label: on ? s.toUpperCase() : s, state: st.broken && on ? 'err' : undefined, card: isEnd ? 'end' : 'base', props: { fam: isEnd ? 'store' : 'flow' }, from: isEnd && st.stage === 'ending' ? 'plus' : undefined });
    });
    out.push({ key: 'dot', kind: 'text', x: x0 + st.at * (cw + gap), y: y - 40, w: cw, label: '●', state: st.broken ? 'err' : undefined, card: 'dot', props: { anchor: 'middle', size: 'big' } });
    out.push({ key: 'plus', kind: 'text', x: W - (v.narrow ? 120 : 180), y: 20, w: v.narrow ? 100 : 160, label: st.stage === 'base' ? '' : w.suffix ?? '', state: 'muted', props: { size: 'small', mono: true, anchor: 'end' } });
    if (st.stage === 'stress') {
      out.push({ key: 'stamp', kind: 'stamp', x: 20, y: 12, w: v.narrow ? 230 : 300, h: 34, label: stressed(w, st.at), state: st.broken ? 'err' : 'ok', card: 'stamp', from: 'dot', props: { keepCase: true } });
      out.push({ key: 'rule', kind: 'text', x: 20, y: v.narrow ? 220 : 200, w: W - 40, label: st.broken ? t(bi('ударение осталось на месте, хотя суффикс его тянет', 'the stress stayed, although the ending pulls it')) : st.ending === 'pull' ? t(bi(`${w.suffix}: ударение на слоге прямо перед суффиксом`, `${w.suffix}: the stress goes on the syllable just before the ending`)) : t(bi(`${w.suffix}: ударение остаётся на месте`, `${w.suffix}: the stress stays where it was`)), state: st.broken ? 'err' : 'muted', props: { size: 'small', wrap: v.narrow ? 52 : 100 } });
    }
    return out;
  },
};

export const stressExplainer: ExplainerReg = {
  id: stressScene.id,
  title: stressScene.title,
  block: 'en-b1',
  summary: stressScene.summary,
  mount: (el, ctx) => mountScene(stressScene, el, ctx),
};
