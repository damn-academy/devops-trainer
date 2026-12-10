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
import './lang.css';

export interface DictationProps {
  course: string;
  /** Plays allowed per sentence (B1: 3). */
  plays: number;
  items: { clip: string; text: string }[];
}

const LABEL: Record<Exclude<DictationOp['kind'], 'ok'>, typeof S.errForm> = {
  spelling: S.errSpelling, form: S.errForm, wrong: S.errWrong, missing: S.errMissing, extra: S.errExtra, punctuation: S.errPunctuation,
};

export function renderOps(ops: DictationOp[]): HTMLElement {
  return h('p.lang-diff', { lang: 'en' }, ...ops.flatMap((o) => {
    if (o.kind === 'ok') return [h('span.lang-ok', {}, o.word), ' '];
    const label = t(LABEL[o.kind]);
    if (o.kind === 'missing') return [h('ins.lang-err', { title: label }, o.word), ' '];
    if (o.kind === 'extra') return [h('del.lang-err', { title: label }, o.typed), ' '];
    // Punctuation or a capital: the word is shown once, and only the marks or the letter that differ are marked.
    if (o.kind === 'punctuation') return [h('span.lang-punct', { title: label }, ...[...o.word].map((ch, i) => (/[\p{L}\p{N}'’]/u.test(ch) && !(i === 0 && ch !== (o.typed[0] ?? '')) ? ch : h('ins.lang-err', {}, ch)))), ' '];
    return [h(`span.lang-err.lang-${o.kind}`, { title: label }, h('del', {}, o.typed), ' ', h('ins', {}, o.word)), ' '];
  }));
}

export function mountDictation(el: HTMLElement, p: DictationProps, ctx: WidgetCtx): Mounted {
  const key = `lang.dictation.${ctx.lessonId}.${ctx.sectionId}`;
  let index = Math.min(loadDraft(key, 0), p.items.length - 1);
  let player: Player | null = null;
  const body = h('div.lang-card');
  const root = h('section.lang-trainer', {}, body);
  el.append(root);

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
      result.append(h('p.small.muted', {}, `${t(S.reference)}: `, h('span', { lang: 'en' }, item.text)));
      if (index < p.items.length - 1) next.hidden = false;
      else {
        result.append(h('p.lang-good', {}, t(S.dictationAll)));
        ctx.complete();
      }
    };
    body.replaceChildren(h('p.small.muted', {}, `${index + 1} ${t(S.of)} ${p.items.length}`), playerHost, h('label.lang-label', {}, t(S.dictationField), field), h('div.tr-actions', {}, check, again, show, next), result);
    player = mountPlayer(playerHost, { course: p.course, clip: item.clip, transcript: 'none', maxPlays: p.plays, compact: true });
    again.addEventListener('click', () => { field.readOnly = false; check.disabled = false; again.hidden = true; show.hidden = true; result.replaceChildren(); field.focus(); });
    show.addEventListener('click', finishItem);
    check.addEventListener('click', () => {
      tries++;
      const r = gradeDictation(item.text, field.value);
      const right = r.ops.filter((o) => o.kind === 'ok' || o.kind === 'punctuation').length;
      const total = item.text.split(/\s+/).length;
      result.replaceChildren(
        r.passed && !r.counts.punctuation ? h('p.lang-good', {}, t(S.dictationPerfect)) : h('p', {}, t(fmt(S.dictationSummary, { right, total }))),
        renderOps(r.ops),
      );
      check.disabled = true;
      field.readOnly = true;
      ctx.record({ kind: 'x.lang.dictation', clip: item.clip, accuracy: r.accuracy, counts: r.counts, tries });
      // A second try before the answer is shown; after it, or after a clean first try, the reference opens.
      if (r.passed || tries >= 2) finishItem();
      else { again.hidden = false; show.hidden = false; result.append(h('p.small', {}, t(S.tryAgainHint))); }
    });
    next.addEventListener('click', () => { index++; saveDraft(key, index); draw(); });
  };
  draw();
  return { dispose: () => { player?.dispose(); root.remove(); }, describe: () => `Dictation ${index + 1}/${p.items.length}` };
}
