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

/** The full title of a rule with its paragraph in the academic reference, if the course has one. */
export function ruleTitle(code: string): string {
  const r = ruleByCode(code);
  if (!r) return code;
  return r.ref ? `${t(r.title)} (${t({ ru: r.ref, en: r.ref.replace('Лопатин', 'Lopatin') })})` : t(r.title);
}

/** The short name of a rule for a mark inside the text; falls back to the full title. */
export function ruleShort(code: string): string {
  const r = ruleByCode(code);
  return r ? t(r.short ?? r.title) : code;
}

// English titles of the module 4 texts; the Russian title lives in the text itself.
const TITLE_EN: Record<string, string> = {
  'own-homogeneous-1': 'Homogeneous parts: twelve sentences',
  'own-homogeneous-2': 'Homogeneous parts: product cards',
  'own-detached-1': 'Detached constructions: a user guide',
  'own-intro-1': 'Introductory words and forms of address: fifteen sentences',
  'own-intro-2': 'Introductory words and forms of address: a magazine newsletter',
  'own-complex-1': 'Multi-clause sentences: a help-desk article',
  'own-complex-2': 'Multi-clause sentences: a help page on account recovery',
  'own-speech-1': 'Direct speech and quotations: an interview on a company blog',
  'own-speech-2': 'Direct speech and quotations: a newsroom meeting',
  'own-dash-colon-1': 'The dash and the colon: fourteen sentences',
  'own-dash-colon-2': 'The dash and the colon: release notes for a program',
  'own-optional-1': 'Optional and author’s marks: twelve sentences',
  'own-optional-2': 'Optional and author’s marks: a day at the printing house',
  'own-practice-1': 'All the marks of the module: a day at a city newspaper',
  'own-practice-2': 'All the marks of the module: the support desk of a bookshop',
  'chekhov-fat-thin-1': 'Anton Chekhov, “The Fat and the Thin” (opening)',
  'chekhov-lady-1': 'Anton Chekhov, “The Lady with the Dog”, chapter I (opening)',
  'tolstoy-anna-1': 'Leo Tolstoy, Anna Karenina, part one, chapter I (opening)',
};

/** The title of a text in the interface language. */
export const textTitle = (x: AnnotatedText): string => t({ ru: x.title, en: TITLE_EN[x.id] ?? x.title });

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
            ...texts.map((x) => h('option', { value: x.id, selected: x.id === current.id }, textTitle(x))),
          ),
        )
      : null;
  return h(
    'div.pf-head',
    {},
    picker,
    h('p.pf-title', {}, textTitle(current)),
    current.sample ? h('p.pf-sample.small.muted', {}, t(L.sample), current.source.url ? ' · ' : '', current.source.url ? h('a', { href: current.source.url, target: '_blank', rel: 'noopener' }, 'Wikisource') : null) : null,
  );
}

/** "Dispute" button that opens a small form and saves an entry to the log. */
export function disputeButton(entry: Omit<Dispute, 'id' | 'at' | 'comment'>, onSaved?: () => void): HTMLElement {
  const box = h('div.pf-dispute');
  const open = h('button.btn.small.ghost', { type: 'button' }, t(L.dispute)) as HTMLButtonElement;
  open.onclick = () => {
    const area = h('textarea', { rows: 2, placeholder: t(L.disputePlaceholder) }) as HTMLTextAreaElement;
    const save = h('button.btn.small', { type: 'button' }, t(L.disputeSave)) as HTMLButtonElement;
    save.onclick = () => {
      if (!area.value.trim()) return area.focus();
      addDispute({ ...entry, comment: area.value.trim() });
      box.replaceChildren(h('p.small.muted', {}, t(L.disputeSaved)));
      onSaved?.();
    };
    box.replaceChildren(area, save);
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
