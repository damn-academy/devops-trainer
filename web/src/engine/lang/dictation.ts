// Dictation, sentence by sentence (`lang.dictation`). The learner hears a
// sentence a limited number of times (the limit shrinks with the level),
// types it, and sees every difference classified: spelling, wrong form,
// another word, a missing or an extra word, punctuation.

import { h } from '../../core/dom';
import { fmt, t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { mountPlayer, type Player } from '../audio/player';
import { loadDraft, saveDraft } from '../trainers/storage';
import { gradeDictation, type DictationOp } from './grade';
import { S } from './strings';
import { attachGloss, closeGloss, glossWords } from './gloss';
import './lang.css';

export interface DictationProps {
  course: string;
  /** Plays allowed per sentence (B1: 3). */
  plays: number;
  items: { clip: string; text: string }[];
}

const LABEL: Record<Exclude<DictationOp['kind'], 'ok'>, typeof S.errForm> = {
  spelling: S.errSpelling, form: S.errForm, contraction: S.errContraction, wrong: S.errWrong, missing: S.errMissing, extra: S.errExtra, punctuation: S.errPunctuation,
};

/**
 * The learner's line with the mistakes marked. Before the reference is shown
 * (`reveal` false) only the place of a mistake is marked, not the right word,
 * so a second try is still a try.
 */
export function renderOps(ops: DictationOp[], reveal = true): HTMLElement {
  return h('p.lang-diff', { lang: 'en' }, ...ops.flatMap((o) => {
    if (o.kind === 'ok') return [h('span.lang-ok', {}, o.word), ' '];
    const label = t(LABEL[o.kind]);
    if (!reveal && o.kind !== 'punctuation' && o.kind !== 'extra') return [h(`span.lang-err.lang-${o.kind}`, { title: label }, o.kind === 'missing' ? '…' : h('del', {}, o.typed), h('span.small.muted', {}, ` (${label})`)), ' '];
    if (o.kind === 'missing') return [h('ins.lang-err', { title: label }, o.word), ' '];
    if (o.kind === 'extra') return [h('del.lang-err', { title: label }, o.typed), ' '];
    // Punctuation or a capital: the word is shown once, and only the marks or the letter that differ are marked.
    if (o.kind === 'punctuation') return [h('span.lang-punct', { title: label }, ...[...o.word].map((ch, i) => (/[\p{L}\p{N}'’]/u.test(ch) && !(i === 0 && ch !== (o.typed[0] ?? '')) ? ch : h('ins.lang-err', {}, ch)))), ' '];
    return [h(`span.lang-err.lang-${o.kind}`, { title: label }, h('del', {}, o.typed), ' ', h('ins', {}, o.word)), ' '];
  }));
}

/**
 * The review once the reference is open: the learner's line and the line of
 * the recording one under the other, each word in its own place, and under
 * them every difference named in words. Mixing both lines into one (a
 * crossed-out word next to the right one) is unreadable when most words
 * differ, which is exactly when the learner needs the review most.
 */
export function renderReview(ops: DictationOp[]): HTMLElement {
  const mine = ops.flatMap((o) => {
    if (o.kind === 'missing') return [h('span.lang-gap-mark', { title: t(LABEL.missing) }, '…'), ' '];
    if (o.kind === 'ok') return [h('span.lang-ok', {}, o.word), ' '];
    const cls = o.kind === 'spelling' || o.kind === 'punctuation' ? 'lang-warn' : 'lang-bad';
    return [h(`span.${cls}`, { title: t(LABEL[o.kind]) }, o.typed), ' '];
  });
  const ref = ops.flatMap((o) => {
    if (o.kind === 'extra') return [];
    if (o.kind === 'ok') return [h('span.lang-ok', {}, o.word), ' '];
    return [h(`span.${o.kind === 'spelling' || o.kind === 'punctuation' ? 'lang-warn' : 'lang-fix'}`, {}, o.word), ' '];
  });
  const diffs = ops.filter((o) => o.kind !== 'ok');
  return h('div.lang-review', {},
    h('p.lang-row', {}, h('span.lang-row-l.small.muted', {}, t(S.youWrote)), h('span', { lang: 'en' }, ...mine)),
    h('p.lang-row', {}, h('span.lang-row-l.small.muted', {}, t(S.inRecording)), h('span', { lang: 'en' }, ...ref)),
    diffs.length ? h('ul.lang-diffs.small', {}, ...diffs.slice(0, 8).map((o) => h('li', {},
      o.kind === 'missing' ? h('b', { lang: 'en' }, o.word) : o.kind === 'extra' ? h('s', { lang: 'en' }, o.typed) : [h('span', { lang: 'en' }, o.typed), ' → ', h('b', { lang: 'en' }, o.word)],
      ` — ${t(LABEL[o.kind])}`, NOTE[o.kind] ? `. ${t(NOTE[o.kind]!)}` : ''))) : null,
  );
}

/** What to do about each kind of mistake, in one sentence under the review. */
const NOTE: Partial<Record<DictationOp['kind'], typeof S.errForm>> = {
  form: S.noteForm, missing: S.noteMissing, contraction: S.noteContraction, spelling: S.noteSpelling,
};

export function mountDictation(el: HTMLElement, p: DictationProps, ctx: WidgetCtx): Mounted {
  const key = `lang.dictation.${ctx.lessonId}.${ctx.sectionId}`;
  let index = Math.min(loadDraft(key, 0), p.items.length - 1);
  let player: Player | null = null;
  const body = h('div.lang-card');
  const root = h('section.lang-trainer', {}, body);
  el.append(root);
  const detachGloss = attachGloss(root, { course: p.course });

  const draw = () => {
    player?.dispose();
    const item = p.items[index];
    const field = h('textarea.lang-input', { rows: 2, lang: 'en', spellcheck: 'false', autocomplete: 'off', 'aria-label': t(S.dictationField) }) as HTMLTextAreaElement;
    const result = h('div.lang-result', { 'aria-live': 'polite' });
    const check = h('button.btn.primary', { type: 'button' }, t(S.check)) as HTMLButtonElement;
    const next = h('button.btn', { type: 'button', hidden: true }, t(S.next)) as HTMLButtonElement;
    const playerHost = h('div');
    let tries = 0;
    const again = h('button.btn', { type: 'button', hidden: true }, t(S.again)) as HTMLButtonElement;
    const show = h('button.btn.ghost', { type: 'button', hidden: true }, t(S.showReference)) as HTMLButtonElement;
    const finishItem = () => {
      again.hidden = true; show.hidden = true;
      result.append(h('p.small.muted', {}, `${t(S.reference)}: `, h('span', { lang: 'en' }, ...glossWords(item.text))));
      if (index < p.items.length - 1) next.hidden = false;
      else {
        result.append(h('p.lang-good', {}, t(S.dictationAll)));
        ctx.complete();
      }
    };
    body.replaceChildren(h('p.small.muted', {}, `${index + 1} ${t(S.of)} ${p.items.length}`), playerHost, h('label.lang-label', {}, t(S.dictationField), field), h('div.tr-actions', {}, check, again, show, next), result);
    const mountItemPlayer = () => { player?.dispose(); player = mountPlayer(playerHost, { course: p.course, clip: item.clip, transcript: 'none', maxPlays: p.plays, compact: true }); };
    mountItemPlayer();
    // The second try comes with fresh plays: the hint asks to listen again, so there must be something to listen with.
    again.addEventListener('click', () => { mountItemPlayer(); field.readOnly = false; check.disabled = false; again.hidden = true; show.hidden = true; result.replaceChildren(); field.focus(); });
    show.addEventListener('click', finishItem);
    let first: { right: number; ops: DictationOp[] } | null = null;
    check.addEventListener('click', () => {
      tries++;
      const r = gradeDictation(item.text, field.value);
      const right = r.ops.filter((o) => o.kind === 'ok' || o.kind === 'punctuation').length;
      const total = item.text.split(/\s+/).length;
      // Spelling slips are marked but do not fail the sentence: the dictation trains the ear, not spelling.
      const heard = r.ops.every((o) => o.kind === 'ok' || o.kind === 'punctuation' || o.kind === 'spelling');
      const spelled = r.ops.filter((o) => o.kind === 'spelling').length;
      const done = r.passed || heard || tries >= 2;
      const score = right + spelled;
      // The second try is reviewed against the first: what got better, and what is still to hear.
      const compare = tries === 2 && first ? h('p.small', {}, t(fmt(S.attempts, { a: first.right, b: score, total })),
        (() => {
          const fixed = first.ops.filter((o) => o.kind !== 'ok' && o.kind !== 'punctuation' && o.kind !== 'spelling' && o.kind !== 'extra')
            .map((o) => o.word).filter((w) => r.ops.some((x) => (x.kind === 'ok' || x.kind === 'spelling' || x.kind === 'punctuation') && x.word === w));
          return fixed.length ? [' ', t(fmt(S.fixedWords, { list: [...new Set(fixed)].join(', ') }))] : [];
        })()) : null;
      if (tries === 1) first = { right: score, ops: r.ops };
      result.replaceChildren(
        r.passed && !r.counts.punctuation ? h('p.lang-good', {}, t(S.dictationPerfect))
          : heard && spelled ? h('p.lang-good', {}, t(S.dictationHeard))
          : h('p', {}, t(fmt(S.dictationSummary, { right: score, total }))),
        ...(compare ? [compare] : []),
        done && !r.passed ? renderReview(r.ops) : renderOps(r.ops, done),
      );
      check.disabled = true;
      field.readOnly = true;
      ctx.record({ kind: 'x.lang.dictation', clip: item.clip, accuracy: r.accuracy, counts: r.counts, tries });
      // A second try before the answer is shown; after it, or after a clean first try, the reference opens.
      if (done) finishItem();
      else { again.hidden = false; show.hidden = true; result.append(h('p.small', {}, t(S.tryAgainHint))); }
    });
    next.addEventListener('click', () => { index++; saveDraft(key, index); draw(); });
  };
  draw();
  return { dispose: () => { detachGloss(); closeGloss(); player?.dispose(); root.remove(); }, describe: () => `Dictation ${index + 1}/${p.items.length}` };
}
