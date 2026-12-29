// Dictation, sentence by sentence (`lang.dictation`). The learner hears a
// sentence a limited number of times (the limit shrinks with the level),
// types it, and sees every difference classified: spelling, wrong form,
// another word, a missing or an extra word, punctuation.

import { h } from '../../core/dom';
import { fmt, t, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { mountPlayer, type Player } from '../audio/player';
import { loadDraft, saveDraft } from '../trainers/storage';
import { gradeDictation, normalise, type DictationOp } from './grade';
import { S } from './strings';
import { attachGloss, closeGloss, glossWords } from './gloss';
import './lang.css';

export interface DictationProps {
  course: string;
  /** Plays allowed per sentence (B1: 3). */
  plays: number;
  /** A sentence, and optionally why its hard part has the form it has, with a translation, shown once the text is open. */
  items: { clip: string; text: string; note?: Bi }[];
  /** A comma added or left out fails the sentence (relative clauses, where the comma changes the meaning). */
  commas?: boolean;
}

const LABEL: Record<Exclude<DictationOp['kind'], 'ok'>, typeof S.errForm> = {
  spelling: S.errSpelling, form: S.errForm, contraction: S.errContraction, wrong: S.errWrong, missing: S.errMissing, extra: S.errExtra, punctuation: S.errPunctuation, comma: S.errComma,
};

/**
 * The learner's line with the mistakes marked. Before the reference is shown
 * (`reveal` false) only the place of a mistake is marked, not the right word,
 * so a second try is still a try.
 */
export function renderOps(ops: DictationOp[], reveal = true): HTMLElement {
  return h('p.lang-diff', { lang: 'en' }, ...ops.flatMap((o) => {
    if (o.kind === 'ok') return [h('span.lang-ok', {}, o.word), ' '];
    // A missed contraction is named: "after it, ’d was not heard", not the list of every short form.
    const short = o.kind === 'contraction' ? /'(s|ve|d|ll|re|m)$/.exec(normalise(o.word).replace(/[^a-z']+$/, '')) : null;
    const label = short ? t(fmt(S.errContractionOne, { c: `’${short[1]}` })) : t(LABEL[o.kind]);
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
  // A full stop or a capital is marked in the lines but not listed: it does not count, and on a phone the list was longer than the mistakes.
  const diffs = ops.filter((o) => o.kind !== 'ok' && o.kind !== 'punctuation');
  return h('div.lang-review', {},
    h('p.lang-row', {}, h('span.lang-row-l.small.muted', {}, t(S.youWrote)), h('span', { lang: 'en' }, ...mine)),
    h('p.lang-row', {}, h('span.lang-row-l.small.muted', {}, t(S.inRecording)), h('span', { lang: 'en' }, ...ref)),
    diffs.length ? h('ul.lang-diffs.small', {}, ...diffs.slice(0, 8).map((o) => h('li', {},
      o.kind === 'missing' ? h('b', { lang: 'en' }, o.word) : o.kind === 'extra' ? h('s', { lang: 'en' }, o.typed) : [h('span', { lang: 'en' }, o.typed), ' → ', h('b', { lang: 'en' }, o.word)],
      ` — ${t(LABEL[o.kind])}`, noteOf(o) ? `. ${t(noteOf(o)!)}` : ''))) : null,
  );
}

/** A word of the reference without the punctuation around it, for lists inside a sentence. */
const clean = (w: string) => w.replace(/^[^\p{L}\p{N}’']+|[^\p{L}\p{N}’']+$/gu, '');

/** What to do about each kind of mistake, in one sentence under the review. */
const NOTE: Partial<Record<DictationOp['kind'], typeof S.errForm>> = {
  form: S.noteForm, missing: S.noteMissing, contraction: S.noteContraction, spelling: S.noteSpelling,
};

/** Words that are weak in fast speech; the note about short words fits only them, not a missed wish or think. */
const WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'for', 'at', 'in', 'on', 'and', 'but', 'or', 'as', 'if', 'than', 'that', 'some', 'can', 'could', 'would', 'should', 'will', 'shall', 'must', 'have', 'has', 'had', 'do', 'does', 'did', 'is', 'are', 'was', 'were', 'be', 'been', 'am', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'our', 'their']);

function noteOf(o: DictationOp): typeof S.errForm | undefined {
  if (o.kind === 'missing' && !WEAK.has(clean(o.word).toLowerCase())) return S.noteMissingWord;
  return NOTE[o.kind];
}

/** One kind of mistake over the whole dictation: in how many sentence tries it happened, and the words it happened on. */
export interface DictationTallyRow { kind: keyof typeof LABEL; tries: number; words: string[] }

/**
 * The summary of a dictation, rebuilt from every try the learner typed (`attempts`
 * by sentence index), so a return to the lesson keeps the mistakes made before it
 * and names the words, not only the kinds (persona Artem, round of module 7, 24.12.2026).
 * A kind counts once per sentence and try; the rows come most frequent first.
 */
export function dictationTally(items: readonly { text: string }[], attempts: Readonly<Record<number, readonly string[]>>, opts: { commas?: boolean } = {}): DictationTallyRow[] {
  const rows = new Map<keyof typeof LABEL, { tries: number; words: string[] }>();
  for (const [i, typed] of Object.entries(attempts)) {
    const item = items[Number(i)];
    if (!item) continue;
    for (const x of typed) {
      const ops = gradeDictation(item.text, x, opts).ops;
      for (const k of new Set(ops.map((o) => o.kind))) {
        if (k === 'ok' || k === 'punctuation') continue;
        const row = rows.get(k) ?? rows.set(k, { tries: 0, words: [] }).get(k)!;
        row.tries++;
        for (const o of ops.filter((o) => o.kind === k)) {
          const w = o.kind === 'extra' ? clean(o.typed) : o.kind === 'ok' ? '' : o.kind === 'missing' || o.kind === 'comma' || !('typed' in o) ? clean(o.word) : `${clean(o.typed)} → ${clean(o.word)}`;
          if (w && !row.words.includes(w)) row.words.push(w);
        }
      }
    }
  }
  return [...rows].map(([kind, r]) => ({ kind, ...r })).sort((a, b) => b.tries - a.tries);
}

/** The share of a sentence's words a try caught: right, or heard with a spelling slip, a capital or a stop off. */
export function heardShare(text: string, typed: string, opts: { commas?: boolean } = {}): number {
  const ops = gradeDictation(text, typed, opts).ops;
  const n = text.split(/\s+/).filter(Boolean).length;
  return n ? ops.filter((o) => o.kind === 'ok' || o.kind === 'punctuation' || o.kind === 'spelling' || o.kind === 'comma').length / n : 0;
}

/** A sentence counts towards the dictation when its best try caught at least half of its words. */
export const HEARD_ENOUGH = 0.5;

/**
 * The sentences that do not count yet: their best try caught less than half of
 * the words. Two tries of "x" open the reference of a sentence, but they are no
 * dictation, so the section is not done until those sentences are written again
 * (review round of module 8, 25.12.2026).
 */
export function unheardSentences(items: readonly { text: string }[], attempts: Readonly<Record<number, readonly string[]>>, opts: { commas?: boolean } = {}): number[] {
  return items.map((_, i) => i).filter((i) => Math.max(0, ...(attempts[i] ?? []).map((x) => heardShare(items[i].text, x, opts))) < HEARD_ENOUGH);
}

export function mountDictation(el: HTMLElement, p: DictationProps, ctx: WidgetCtx): Mounted {
  const key = `lang.dictation.${ctx.lessonId}.${ctx.sectionId}`;
  let index = Math.min(loadDraft(key, 0), p.items.length - 1);
  let player: Player | null = null;
  const body = h('div.lang-card');
  const root = h('section.lang-trainer', {}, body);
  el.append(root);
  const detachGloss = attachGloss(root, { course: p.course });
  /** The finished sentences, as typed on the last try: a return shows them checked, not as empty fields. */
  const finished: Record<number, { typed: string; tries: number }> = loadDraft(`${key}.done`, {});
  /** Every try of every sentence as typed, saved at each check: the summary is built from them, and a return shows an unfinished first try. */
  const attempts: Record<number, string[]> = loadDraft(`${key}.tries`, {});
  // Progress saved before the tries were kept: the last try of each finished sentence stands for it.
  for (const [i, f] of Object.entries(finished)) if (!attempts[Number(i)]) attempts[Number(i)] = [f.typed];
  /** The plays used of each sentence and try, so a reload does not give the plays of the limit back (persona Artem, round of module 9). */
  const plays: Record<string, number> = loadDraft(`${key}.plays`, {});
  /** The first sentence after `from` (then from the start) that is not finished, or -1. */
  const firstOpen = (from: number) => {
    for (let k = 1; k <= p.items.length; k++) { const i = (from + k) % p.items.length; if (!finished[i]) return i; }
    return -1;
  };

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
    // After a clean sentence the review line already is the recording, so it is not shown twice.
    let cleanTry = false;
    /** The review lines already show the recording, so the reference is not written out a second time under them. */
    let reviewShown = false;
    const finishItem = () => {
      again.hidden = true; show.hidden = true;
      if (!cleanTry && !reviewShown) result.append(h('p.small.muted', {}, `${t(S.reference)}: `, h('span', { lang: 'en' }, ...glossWords(item.text))));
      if (item.note) result.append(h('p.lang-note', {}, t(item.note)));
      // With the answer open, the play limit goes: listening while following the text is how the ear learns where a word hides.
      player?.dispose();
      playerHost.replaceChildren(h('p.small', {}, t(S.listenWithText)));
      player = mountPlayer(playerHost, { course: p.course, clip: item.clip, transcript: 'shown' });
      const open = firstOpen(index);
      if (open >= 0) { nextTo = open; next.hidden = false; }
      else {
        // The dictation trains the ear, so spelling slips give way to what was misheard.
        const tally = dictationTally(p.items, attempts, { commas: p.commas });
        const ear = tally.filter((r) => r.kind !== 'spelling');
        const top = (ear.length ? ear : tally).slice(0, 3);
        if (top.length) result.append(h('p.small.lang-tally', {}, t(fmt(S.dictationTally, { list: top.map((r) => `${t(LABEL[r.kind]).toLowerCase()}: ${r.words.slice(0, 4).join(', ')}`).join('; ') }))));
        const unheard = unheardSentences(p.items, attempts, { commas: p.commas });
        if (unheard.length) {
          // Sentences whose tries caught less than half of the words are written again; the section counts after that.
          const redo = h('button.btn.primary', { type: 'button' }, t(fmt(S.dictationRedo, { n: unheard[0] + 1 }))) as HTMLButtonElement;
          redo.addEventListener('click', () => {
            for (const i of unheard) { delete finished[i]; delete attempts[i]; for (const k of Object.keys(plays)) if (k.startsWith(`${i}.`)) delete plays[k]; }
            saveDraft(`${key}.done`, finished); saveDraft(`${key}.tries`, attempts); saveDraft(`${key}.plays`, plays);
            index = unheard[0]; saveDraft(key, index); draw();
          });
          result.append(h('p.lang-bad', {}, t(fmt(unheard.length === 1 ? S.dictationUnheardOne : S.dictationUnheard, { list: unheard.map((i) => i + 1).join(', ') }))), h('div.tr-actions', {}, redo));
        } else {
          result.append(h('p.lang-good', {}, t(S.dictationAll)));
          ctx.complete();
        }
      }
    };
    body.replaceChildren(h('p.small.muted', {}, `${index + 1} ${t(S.of)} ${p.items.length}`), playerHost, h('label.lang-label', {}, t(S.dictationField), field), h('div.tr-actions', {}, check, again, show, next), result);
    let nextTo = index + 1;
    const mountItemPlayer = () => {
      player?.dispose();
      const playKey = `${index}.${tries}`;
      player = mountPlayer(playerHost, { course: p.course, clip: item.clip, transcript: 'none', maxPlays: p.plays, usedPlays: plays[playKey] ?? 0, onCount: (n) => { plays[playKey] = n; saveDraft(`${key}.plays`, plays); }, compact: true });
    };
    mountItemPlayer();
    // The second try comes with fresh plays: the hint asks to listen again, so there must be something to listen with.
    // The second try keeps the marks of the first one in view, folded, so the learner fixes the marked places without relying on memory.
    again.addEventListener('click', () => {
      mountItemPlayer(); field.readOnly = false; check.disabled = false; again.hidden = true; show.hidden = true;
      const marks = [...result.children].filter((c) => !c.matches('p.small:last-child'));
      result.replaceChildren(h('details.lang-first', { open: true }, h('summary', {}, t(S.firstTry)), ...marks));
      field.focus();
    });
    show.addEventListener('click', () => { finished[index] = { typed: field.value, tries }; saveDraft(`${key}.done`, finished); finishItem(); });
    let first: { right: number; ops: DictationOp[] } | null = null;
    let restoring = false;
    check.addEventListener('click', () => {
      // An empty field is a slip of the finger on a phone, not a try: it does not use one up.
      if (!field.value.trim()) { field.focus(); return; }
      tries++;
      const r = gradeDictation(item.text, field.value, { commas: p.commas });
      const right = r.ops.filter((o) => o.kind === 'ok' || o.kind === 'punctuation').length;
      const total = item.text.split(/\s+/).length;
      // Spelling slips are marked but do not fail the sentence: the dictation trains the ear, not spelling.
      const heard = r.ops.every((o) => o.kind === 'ok' || o.kind === 'punctuation' || o.kind === 'spelling');
      const spelled = r.ops.filter((o) => o.kind === 'spelling').length;
      const done = r.passed || heard || tries >= 2;
      cleanTry = r.passed && !r.counts.punctuation;
      // An extra word (They let us to leave, an added the) is a mistake too, so it costs a point and the sentence never shows as all right.
      const score = Math.max(0, right + spelled - r.counts.extra);
      const extra = r.counts.extra;
      // The second try is reviewed against the first: what got better, and what is still to hear.
      const compare = tries === 2 && first ? h('p.small', {}, t(fmt(S.attempts, { a: first.right, b: score, total })),
        (() => {
          const fixed = first.ops.filter((o) => o.kind !== 'ok' && o.kind !== 'punctuation' && o.kind !== 'spelling' && o.kind !== 'extra')
.map((o) => clean(o.word)).filter((w) => r.ops.some((x) => (x.kind === 'ok' || x.kind === 'spelling' || x.kind === 'punctuation') && clean(x.word) === w));
          const still = r.ops.filter((o) => o.kind === 'missing' || o.kind === 'form' || o.kind === 'contraction' || o.kind === 'wrong').map((o) => clean(o.word));
          return [
            ...(fixed.length ? [' ', t(fmt(S.fixedWords, { list: [...new Set(fixed)].join(', ') }))] : []),
            ...(still.length ? [' ', t(fmt(S.stillMissed, { list: [...new Set(still)].join(', ') }))] : []),
          ];
        })()) : null;
      if (tries === 1) first = { right: score, ops: r.ops };
      // The summary counts every try: the first one shows best what the ear misses. Each try is saved at once, so leaving the lesson loses none.
      if (!restoring) { attempts[index] = [...(attempts[index] ?? []).slice(0, tries - 1), field.value]; saveDraft(`${key}.tries`, attempts); }
      result.replaceChildren(
        r.passed && !r.counts.punctuation ? h('p.lang-good', {}, t(S.dictationPerfect))
          : heard && spelled ? h('p.lang-good', {}, t(S.dictationHeard))
          // An extra word (an added the) is the mistake some modules teach, so a full count of right words does not hide it.
          : h('p', {}, t(fmt(S.dictationSummary, { right: score, total })), ...(extra ? [' ', t(fmt(S.dictationExtra, { n: extra }))] : [])),
        ...(compare ? [compare] : []),
        done && !r.passed ? renderReview(r.ops) : renderOps(r.ops, done),
      );
      reviewShown = done && !r.passed;
      check.disabled = true;
      field.readOnly = true;
      if (!restoring) ctx.record({ kind: 'x.lang.dictation', clip: item.clip, accuracy: r.accuracy, counts: r.counts, tries });
      if (done && !restoring) { finished[index] = { typed: field.value, tries }; saveDraft(`${key}.done`, finished); }
      // A second try before the answer is shown; after it, or after a clean first try, the reference opens.
      if (done) finishItem();
      else { again.hidden = false; show.hidden = true; result.append(h('p.small', {}, t(S.tryAgainHint))); }
    });
    next.addEventListener('click', () => { index = nextTo; saveDraft(key, index); draw(); });
    // A sentence finished on an earlier visit comes back checked, with its review and the reference open.
    const back = finished[index];
    const firstTry = attempts[index];
    if (back) {
      restoring = true;
      field.value = back.typed;
      tries = Math.max(0, back.tries - 1);
      check.click();
      if (!check.disabled || !again.hidden) finishItem();
      restoring = false;
    } else if (firstTry?.length === 1) {
      // A first try checked before leaving comes back checked, with the second try open: the learner goes on where they stopped.
      restoring = true;
      field.value = firstTry[0];
      check.click();
      restoring = false;
    }
  };
  draw();
  return { dispose: () => { detachGloss(); closeGloss(); player?.dispose(); root.remove(); }, describe: () => `Dictation ${index + 1}/${p.items.length}` };
}
