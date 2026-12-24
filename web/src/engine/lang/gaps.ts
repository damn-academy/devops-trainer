// Gaps (`lang.gaps`): a text with gaps marked as [answer] or
// [answer|variant]. With a clip it is a listening task on the words that
// carry the difficulty, usually weak forms (had, was, to, an); without a clip
// it is a production task: the learner builds the form, with the base verb
// given in brackets in the text, or completes an English sentence from a cue:
// a Russian sentence to translate in the Russian interface, a description of
// the meaning in the English one, which serves learners of any first
// language. After checking, every wrong gap says why.

import { h } from '../../core/dom';
import { fmt, lang, t, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { mountPlayer, type Player } from '../audio/player';
import { loadDraft, saveDraft } from '../trainers/storage';
import { checkGap, gapMiss, type GapMiss } from './grade';
import { S } from './strings';
import { attachGloss, closeGloss, glossWords } from './gloss';
import './lang.css';

export interface GapsProps {
  course?: string;
  /** The clip to listen to; without one the task is written, not heard. */
  clip?: string;
  /** The text with gaps: "the train [had] just left". Lines are separated by blank lines. A Bi
   * carries cues of its own per interface; the gaps must be the same in both halves. */
  text: string | Bi;
}

/** The note of a gap in the interface language: "English // Russian" gives the Russian interface its own text. */
function whyText(why: string): string {
  const [en, ru] = why.split(' // ');
  return lang() === 'ru' && ru ? ru : en;
}

/** A gap; `why`, written as a last variant starting with ?, says why another answer is wrong. */
export interface Gap { answer: string; variants: string[]; why?: string }

/** Split the authored text into plain parts and gaps. */
export function parseGaps(text: string): (string | Gap)[] {
  const out: (string | Gap)[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]/g)) {
    out.push(text.slice(last, m.index));
    const parts = m[1].split('|').map((x) => x.trim());
    const why = parts.find((x) => x.startsWith('?'))?.slice(1).trim();
    const [answer, ...variants] = parts.filter((x) => !x.startsWith('?'));
    out.push(why ? { answer, variants, why } : { answer, variants });
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return out.filter((x) => x !== '');
}

/** The note under a wrong gap: what the learner's own answer got wrong, then the gap's hint about the right one. */
export function gapNote(miss: GapMiss, why?: string): string {
  if (miss.kind === 'slip') return t(fmt(S[miss.slip.kind as keyof typeof S] as Bi, { phrase: miss.slip.phrase }));
  const head = t(S.gapMiss[miss.kind]);
  return why ? `${head} ${whyText(why)}` : head;
}

export function mountGaps(el: HTMLElement, p: GapsProps, ctx: WidgetCtx): Mounted {
  const inputs: { input: HTMLInputElement; gap: Gap }[] = [];
  let n = 0;
  const notes: HTMLElement[] = [];
  /** The words before each gap in its paragraph: a slip is read in its sentence ("someone who he speaks"), not in the gap alone. */
  const before: string[] = [];
  /** And the words after it, up to the end of its sentence: "must went home" needs the word after the gap. */
  const after: string[] = [];
  const para = h('div.lang-gaps', { lang: 'en' }, ...(typeof p.text === 'string' ? p.text : t(p.text)).split(/\n\s*\n/).map((block) => h('p', {}, ...parseGaps(block).flatMap((x, xi, all) => {
    if (typeof x === 'string') return p.course ? glossWords(x) : [x];
    const prev = all[xi - 1];
    before.push(typeof prev === 'string' ? prev.split(/[.!?»”]\s+/).pop()!.split(/\s+/).slice(-4).join(' ') : '');
    const next = all[xi + 1];
    after.push(typeof next === 'string' ? next.split(/(?<=[.!?])\s/)[0].trim().split(/\s+/).slice(0, 4).join(' ') : '');
    const input = h('input.lang-gap', { type: 'text', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', 'aria-label': t(fmt(S.gapLabel, { n: ++n })), size: Math.max(3, x.answer.length + 1), oninput: (e: Event) => { const i = e.target as HTMLInputElement; i.size = Math.max(3, x.answer.length + 1, i.value.length + 1); } }) as HTMLInputElement;
    const note = h('span.lang-gap-note.small', { 'aria-live': 'polite' });
    inputs.push({ input, gap: x });
    notes.push(note);
    return [h('span.lang-gap-wrap', {}, input, note)];
  }))));
  const playerHost = h('div');
  const result = h('p', { 'aria-live': 'polite' });
  const check = h('button.btn.primary', { type: 'button' }, t(S.check)) as HTMLButtonElement;
  const reveal = h('button.btn.ghost', { type: 'button' }, t(S.showAnswers)) as HTMLButtonElement;
  const root = h('section.lang-trainer', {}, playerHost, para, h('div.tr-actions', {}, check, reveal), result);
  el.append(root);
  const detachGloss = p.course ? attachGloss(para, { course: p.course }) : () => undefined;
  const player: Player | null = p.clip && p.course ? mountPlayer(playerHost, { course: p.course, clip: p.clip, transcript: 'none' }) : null;
  // What the learner typed survives a reload, as the page promises for every action.
  const key = `lang.gaps.${ctx.lessonId}.${ctx.sectionId}`;
  const typed = loadDraft<string[]>(key, []);
  inputs.forEach(({ input }, k) => {
    if (typed[k]) { input.value = typed[k]; input.size = Math.max(input.size, typed[k].length + 1); }
    input.addEventListener('input', () => saveDraft(key, inputs.map((x) => x.input.value)));
  });

  check.addEventListener('click', () => {
    let right = 0;
    inputs.forEach(({ input, gap }, k) => {
      const r = checkGap(input.value, gap.answer, gap.variants);
      input.classList.toggle('lang-gap-ok', r === 'ok');
      input.classList.toggle('lang-gap-typo', r === 'typo');
      input.classList.toggle('lang-gap-err', r === 'wrong');
      // The note names the learner's own mistake (a lost negation, a missing word, a known slip), then the gap's hint about the right answer.
      notes[k].textContent = r === 'typo' ? t(S.typo) : r === 'wrong' && input.value.trim() ? gapNote(gapMiss(input.value, gap.answer, gap.variants, before[k], after[k]), gap.why) : r === 'wrong' ? t(S.gapEmpty) : '';
      if (r === 'ok') right++;
    });
    ctx.record({ kind: 'x.lang.gaps', clip: p.clip ?? 'written', right, total: inputs.length });
    result.textContent = right === inputs.length ? t(S.gapsAll) : t(fmt(p.clip ? S.gapsLeft : S.formsLeft, { right, total: inputs.length }));
    if (right === inputs.length) ctx.complete();
  });
  reveal.addEventListener('click', () => {
    // The answers appear under the fields, written or heard alike, and the exercise counts once the learner has typed them in and checked: showing is not doing.
    inputs.forEach(({ gap }, k) => { notes[k].textContent = t(fmt(S.gapShown, { a: gap.answer })); });
    result.textContent = t(S.formsRevealed);
  });
  return { dispose: () => { detachGloss(); closeGloss(); player?.dispose(); root.remove(); }, describe: () => `${p.clip ? 'Listening gaps' : 'Written gaps'}: ${inputs.length}` };
}
