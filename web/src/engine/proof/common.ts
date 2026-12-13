// Pieces shared by the three trainers: the learner's seed, the text picker,
// the header with the source, the dispute form and the log footer.

import { downloadFile, h } from '../../core/dom';
import { t } from '../../core/i18n';
import { addDispute, exportDisputes, listDisputes, type Dispute } from '../refcompare/disputes';
import { ruleByCode } from '../textkit/rules';
import { SAMPLE_TEXTS, textById } from '../textkit/samples';
import type { AnnotatedText } from '../textkit/types';
import { L } from './strings';

const LEARNER_KEY = 'dt.learner.v1';

/** A random id kept in this browser: the learner's variants stay the same between visits. */
export function learnerId(): string {
  try {
    let id = localStorage.getItem(LEARNER_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12);
      localStorage.setItem(LEARNER_KEY, id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}

export interface TextProps {
  /** One text id. */
  text?: string;
  /** Several text ids; the learner picks one. */
  texts?: string[];
}

export function pickTexts(p: TextProps, accept: (t: AnnotatedText) => boolean = () => true): AnnotatedText[] {
  const ids = p.text ? [p.text] : p.texts;
  const list = ids ? ids.map((id) => textById(id)).filter((x): x is AnnotatedText => !!x) : SAMPLE_TEXTS;
  return list.filter(accept);
}

export function ruleTitle(code: string): string {
  const r = ruleByCode(code);
  return r ? t(r.title) : code;
}

/** The short name of a rule for a mark inside the text; falls back to the full title. */
export function ruleShort(code: string): string {
  const r = ruleByCode(code);
  return r ? t(r.short ?? r.title) : code;
}

/** The title, the source and, for several texts, a picker. */
export function textHeader(texts: AnnotatedText[], current: AnnotatedText, onPick: (id: string) => void): HTMLElement {
  const picker =
    texts.length > 1
      ? h(
          'label.pf-pick',
          {},
          t(L.chooseText),
          ' ',
          h(
            'select',
            { onchange: (e: Event) => onPick((e.target as HTMLSelectElement).value) },
            ...texts.map((x) => h('option', { value: x.id, selected: x.id === current.id }, x.title)),
          ),
        )
      : null;
  return h(
    'div.pf-head',
    {},
    picker,
    h('p.pf-title', {}, current.title),
    current.sample ? h('p.pf-sample.small.muted', {}, t(L.sample), current.source.url ? ' · ' : '', current.source.url ? h('a', { href: current.source.url, target: '_blank', rel: 'noopener' }, 'Wikisource') : null) : null,
  );
}

/**
 * "Dispute" button. It opens a small form; saving keeps the entry in the
 * local log and opens the site's feedback form with the dispute written out,
 * so the learner sends it to the authors the usual way and reads the reply
 * under "My messages". An empty argument shows a hint instead of saving.
 */
export function disputeButton(entry: Omit<Dispute, 'id' | 'at' | 'comment'>, onSaved?: (d: Dispute) => void): HTMLElement {
  const box = h('div.pf-dispute');
  const open = h('button.btn.small.ghost', { type: 'button' }, t(L.dispute)) as HTMLButtonElement;
  open.onclick = () => {
    const area = h('textarea', { rows: 2, placeholder: t(L.disputePlaceholder) }) as HTMLTextAreaElement;
    const hint = h('p.small.pf-dispute-hint', { role: 'status' });
    const save = h('button.btn.small', { type: 'button' }, t(L.disputeSave)) as HTMLButtonElement;
    save.onclick = () => {
      if (!area.value.trim()) {
        hint.textContent = t(L.disputeEmpty);
        return area.focus();
      }
      const saved = addDispute({ ...entry, comment: area.value.trim() });
      box.replaceChildren(h('p.small.muted', {}, t(L.disputeSaved)));
      const message = t(L.disputeMessage)
        .replace('{ex}', entry.exercise)
        .replace('{shown}', entry.shown.replace(/\s+/g, ' ').trim())
        .replace('{learner}', entry.learner || t(L.nothing))
        .replace('{expected}', entry.expected || t(L.nothing))
        .replace('{comment}', saved.comment);
      window.dispatchEvent(new CustomEvent('feedback-report', { detail: { message, category: 'text', target: box } }));
      onSaved?.(saved);
    };
    box.replaceChildren(area, hint, save);
    area.focus();
  };
  box.append(open);
  return box;
}

/** The number of entries in the log and the download button. */
export function disputesFooter(): HTMLElement {
  const el = h('p.pf-log.small');
  const draw = () => {
    const n = listDisputes().length;
    el.replaceChildren(
      `${t(L.disputes)}: ${n}`,
      n ? ' · ' : '',
      n ? h('button.linklike', { type: 'button', onclick: () => downloadFile('disputes.json', exportDisputes()) }, t(L.disputesExport)) : '',
    );
  };
  draw();
  (el as HTMLElement & { redraw?: () => void }).redraw = draw;
  return el;
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;

/** The pass line of a lesson trainer: below it the lesson is not marked done. */
export const PASS_SCORE = 70;

/** Precision means nothing when the learner changed nothing. */
export const precisionText = (precision: number, put: number, none: string) => (put ? pct(precision) : none);

const MARKS = [',', '—', ':', ';', '«»', '()', '.', '…', '?', '!'];

/** A mark or a run of marks by name: «запятая», «запятая и тире». */
export function markName(marks: string, names: string[], nothing: string): string {
  if (!marks) return nothing;
  const out: string[] = [];
  for (const c of marks) {
    const i = MARKS.findIndex((m) => m.includes(c));
    out.push(i >= 0 ? names[i] : c);
  }
  return out.join(' + ');
}

/** Let the arrow keys move the focus between the buttons of an option row, as in a menu. */
export function arrowKeys(row: HTMLElement): HTMLElement {
  row.addEventListener('keydown', (ev) => {
    const buttons = [...row.querySelectorAll<HTMLButtonElement>('button')];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const step = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    ev.preventDefault();
    buttons[(at + step + buttons.length) % buttons.length].focus();
  });
  return row;
}
