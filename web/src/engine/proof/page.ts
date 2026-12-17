// proof.page: proofreading on screen. The learner gets a variant of a clean
// text with planted errors (textkit/inject, seeded by the learner and the
// attempt), marks corrections (textmark), and the check scores them against
// the key (refcompare). With `timed` the page has a countdown and is checked
// when the time runs out.

import { h } from '../../core/dom';
import { t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { scoreMarks, type MarkScore } from '../refcompare/score';
import { exerciseSeed, inject } from '../textkit/inject';
import { loadMorph } from '../textkit/morph';
import { tokenize } from '../textkit/tokenize';
import type { FaultGroup, Variant } from '../textkit/types';
import { putMark, toggleCase, type Mark } from '../textmark/model';
import { renderMarker, showSpaces, widen, type Decoration, type Selection } from '../textmark/view';
import { disputeButton, disputesFooter, learnerId, PASS_SCORE, pct, pickTexts, precisionText, ruleTitle, textHeader, type TextProps } from './common';
import { L } from './strings';
import './proof.css';

export interface PageProps extends TextProps {
  /** Seconds for the timed mode. */
  timed?: number;
  count?: number;
  density?: number;
  mix?: Partial<Record<FaultGroup, number>>;
  rules?: string[];
}

const QUICK = [',', '—', ':', ';', '«', '»', '.'];

/** A fragment of the text in the quotation marks of the interface language. */
const q = (s: string): string => t({ ru: `«${s}»`, en: `“${s}”` });

export function mountProofPage(root: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as PageProps;
  const texts = pickTexts(props);
  if (!texts.length) {
    root.append(h('p.err', {}, 'proof.page: no text'));
    return { dispose() {} };
  }
  let current = texts[0];
  let attempt = 0;
  let variant: Variant;
  let marks: Mark[] = [];
  let sel: Selection | null = null;
  let result: MarkScore | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let startedAt = 0;
  let nextId = 1;
  /** The timed page has been started by the learner. */
  let running = false;
  /** Seeds of variants whose key the learner has seen: a new attempt on them trains but does not pass the lesson. */
  const revealed = new Set<number>();
  /** Errors only in punctuation: the page says so, and the dictionary line does not apply. */
  const punctOnly = !!props.mix && Object.keys(props.mix).every((k) => k.startsWith('punct'));

  const box = h('div.pf');
  const head = h('div');
  const howto = h('div', {}, h('p.pf-howto', {}, t(L.howtoPage)), punctOnly ? h('p.pf-howto', {}, t(L.onlyPunct)) : null);
  const clock = h('p.pf-clock', { 'aria-live': 'polite' });
  const text = h('div.pf-text');
  const tools = h('div.pf-tools');
  const out = h('div.pf-result', { 'aria-live': 'polite' });
  const checkBtn = h('button.btn', { type: 'button' }, t(L.check)) as HTMLButtonElement;
  const againBtn = h('button.btn.ghost', { type: 'button' }, t(L.again)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button' }, t(L.reset)) as HTMLButtonElement;
  const footer = disputesFooter();
  // On the timed page the clock stays in view while the learner scrolls the text.
  if (props.timed) clock.classList.add('pf-clock-sticky');
  // The timed page has no reset: starting the same variant again would run it without the clock.
  // The button is left out of the page, not hidden: the button style would override the hidden attribute.
  box.append(head, howto, clock, text, tools, h('div.pf-actions', {}, checkBtn, props.timed ? null : resetBtn, againBtn), out, footer);
  if (!punctOnly) box.append(h('p.small.muted.pf-credit', {}, t(L.morphCredit)));
  root.append(box);

  const start = () => {
    // The timed page gets its own seed: on one page the two exercises never show the same variant.
    const seed = exerciseSeed(learnerId(), `proof.page:${ctx.lessonId ?? 'lab'}:${props.timed ? 'timed:' : ''}${current.id}`, attempt);
    variant = inject(current, { seed, count: props.count, density: props.density, mix: props.mix, rules: props.rules, spread: (props.rules?.length ?? 0) > 1 });
    marks = [];
    sel = null;
    result = null;
    out.replaceChildren();
    head.replaceChildren(textHeader(texts, current, (id) => { current = texts.find((x) => x.id === id)!; start(); }));
    checkBtn.disabled = false;
    if (timer) clearInterval(timer);
    timer = null;
    startedAt = Date.now();
    if (props.timed && !running) {
      // The countdown starts on the learner's command, not when the lesson opens: the page may sit below other exercises.
      clock.textContent = t(L.timedReady).replace('{m}', String(Math.round(props.timed / 60)));
      text.replaceChildren(h('button.btn', { type: 'button', onclick: () => { running = true; start(); } }, t(L.timedStart)));
      tools.replaceChildren();
      checkBtn.disabled = true;
      return;
    }
    if (props.timed) {
      const tick = () => {
        const left = Math.max(0, props.timed! - Math.floor((Date.now() - startedAt) / 1000));
        clock.textContent = `${t(L.timeLeft)}: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        if (!left && !result) {
          check();
          clock.textContent = t(L.timeUp);
        }
      };
      tick();
      timer = setInterval(tick, 1000);
    }
    draw();
  };

  const decorations = (): Decoration[] => {
    if (!result) return [];
    const ds: Decoration[] = [];
    for (const r of result.items) ds.push({ start: r.item.span[0], end: r.item.span[1], cls: `pf-${r.status}`, title: ruleTitle(r.item.rule) });
    for (const x of result.extra) ds.push({ start: x.window[0], end: x.window[1], cls: 'pf-extra', title: t(x.trap ? L.trap : L.extra) });
    return ds;
  };

  const draw = () => {
    renderMarker(text, { text: variant.text, marks, selection: sel, decorations: decorations(), readOnly: !!result, onSelect: (s) => { sel = s; draw(); } });
    drawTools();
  };

  const apply = (m: Omit<Mark, 'id'>) => {
    marks = putMark(marks, { ...m, id: `m${nextId++}` });
    sel = null;
    draw();
  };

  const drawTools = () => {
    tools.replaceChildren();
    if (!sel || result) return;
    const s = sel;
    if (s.kind === 'gap') {
      const input = h('input.pf-input', { type: 'text', 'aria-label': t(L.insert), autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
      const insert = (txt: string) => txt && apply({ kind: 'insert', start: s.at, end: s.at, text: txt });
      const existing = marks.find((m) => m.start === s.at && m.end === s.at);
      tools.append(
        h('p.pf-sel', {}, t(L.gap)),
        h('div.pf-quick', {}, ...QUICK.map((q) => h('button.btn.small.pf-q', { type: 'button', onclick: () => insert(q) }, q))),
        h('form.pf-form', { onsubmit: (e: Event) => { e.preventDefault(); insert(input.value); } }, input, h('button.btn.small', { type: 'submit' }, t(L.insert))),
        h('div.pf-row', {},
          existing ? h('button.btn.small.ghost', { type: 'button', onclick: () => { marks = marks.filter((m) => m !== existing); sel = null; draw(); } }, t(L.unmark)) : null,
          h('button.btn.small.ghost', { type: 'button', onclick: () => { sel = null; draw(); } }, t(L.close))),
      );
      input.focus({ preventScroll: true });
      return;
    }
    const original = variant.text.slice(s.start, s.end);
    const existing = marks.filter((m) => m.start < s.end && s.start < m.end);
    const input = h('input.pf-input', { type: 'text', value: existing.length === 1 && existing[0].start === s.start && existing[0].end === s.end ? existing[0].text : original, 'aria-label': t(L.replace), autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
    tools.append(
      h('p.pf-sel', {}, `${t(L.selected)}: ${q(original)}`),
      h('form.pf-form', { onsubmit: (e: Event) => { e.preventDefault(); if (input.value !== original) apply({ kind: input.value ? 'replace' : 'delete', start: s.start, end: s.end, text: input.value }); } }, input, h('button.btn.small', { type: 'submit' }, t(L.replace))),
      h('div.pf-row', {},
        h('button.btn.small.ghost', { type: 'button', 'aria-label': t(L.widenLeft), title: t(L.widenLeft), onclick: () => { sel = widen(variant.text, s, -1); draw(); } }, '←+'),
        h('button.btn.small.ghost', { type: 'button', 'aria-label': t(L.widenRight), title: t(L.widenRight), onclick: () => { sel = widen(variant.text, s, 1); draw(); } }, '+→'),
        h('button.btn.small.ghost', { type: 'button', onclick: () => apply({ kind: 'delete', start: s.start, end: s.end, text: '' }) }, t(L.del)),
        h('button.btn.small.ghost', { type: 'button', onclick: () => apply({ kind: 'case', start: s.start, end: s.end, text: toggleCase(original) }) }, t(L.caseMark)),
        existing.length ? h('button.btn.small.ghost', { type: 'button', onclick: () => { marks = marks.filter((m) => !existing.includes(m)); sel = null; draw(); } }, t(L.unmark)) : null,
        h('button.btn.small.ghost', { type: 'button', onclick: () => { sel = null; draw(); } }, t(L.close))),
    );
    // With a keyboard or a mouse the field takes the focus at once; on a touch screen it waits for a tap, so the keyboard does not cover the text.
    if (window.matchMedia?.('(pointer: fine)').matches) { input.focus({ preventScroll: true }); input.select(); }
  };

  const context = (span: [number, number]) => variant.text.slice(Math.max(0, span[0] - 30), Math.min(variant.text.length, span[1] + 30));

  const check = () => {
    if (timer) clearInterval(timer);
    timer = null;
    const seen = revealed.has(variant.seed);
    result = scoreMarks(variant.text, variant.key, marks);
    sel = null;
    checkBtn.disabled = true;
    draw();
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    const errors = result.items;
    const rows: HTMLElement[] = [];
    for (const r of errors) {
      const label = r.status === 'found' ? L.found : r.status === 'wrong' ? L.foundWrong : L.missed;
      const learner = r.learner ?? r.item.shown;
      const around = r.item.shown.trim().length <= 2 ? context(r.item.span).replace(/\s+/g, ' ').trim() : '';
      rows.push(h(`li.pf-item.pf-${r.status}`, {},
        h('strong', {}, t(label)), ': ',
        around ? h('span.pf-ctx', {}, `…${around}… `) : null,
        h('span.pf-shown', {}, q(showSpaces(r.item.shown, true) || '⁁')), ' → ', h('span.pf-accept', {}, r.item.accept[0] ? q(showSpaces(r.item.accept[0], true)) : t(L.nothing)),
        r.status === 'wrong' && r.learner !== undefined ? [' · ', `${t(L.yours)}: ${q(showSpaces(r.learner, true))}`] : null,
        h('br'), h('span.small', {}, `${t(L.rule)}: ${ruleTitle(r.item.rule)}`),
        r.status !== 'found' ? disputeButton({ exercise: `proof.page:${current.id}`, textId: current.id, seed: variant.seed, itemId: r.item.id, rule: r.item.rule, shown: context(r.item.span), learner, expected: r.item.accept.join(' / ') }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.()) : null));
    }
    const dictNotes = new Map<number, HTMLElement>();
    result.extra.forEach((x, i) => {
      const note = h('span.small.pf-dict');
      dictNotes.set(i, note);
      rows.push(h('li.pf-item.pf-extra', {},
        h('strong', {}, t(x.trap ? L.trap : L.extra)), ': ',
        x.original.trim().length <= 2 ? h('span.pf-ctx', {}, `…${context(x.window).replace(/\s+/g, ' ').trim()}… `) : null,
        h('span.pf-shown', {}, q(showSpaces(x.original, true) || '⁁')), ' → ', h('span', {}, x.learner ? q(showSpaces(x.learner, true)) : t(L.nothing)), ' ', note,
        disputeButton({ exercise: `proof.page:${current.id}`, textId: current.id, seed: variant.seed, itemId: x.trap?.id, rule: x.trap?.rule, shown: context(x.window), learner: x.learner }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.())));
    });
    const found = errors.filter((r) => r.status === 'found').length;
    out.replaceChildren(
      h('p.pf-score', {},
        h('strong', {}, `${t(L.score)}: ${result.score}`), ' · ',
        `${t(L.recall)}: ${found} / ${errors.length} (${pct(result.recall)})`, ' · ',
        `${t(L.precision)}: ${precisionText(result.precision, marks.length, t(L.noChanges))}`,
        props.timed ? ` · ${t(L.timeUsed)}: ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : ''),
      h('ul.pf-items', {}, ...rows),
      h('p.small', {}, t(L.legendPage)),
      h('p.small.muted', {}, t(L.scoreHow)),
      h('p', {}, t(result.score < PASS_SCORE ? L.notPassed : seen ? L.seenVariant : L.passed)),
    );
    ctx.record({ kind: 'x.proof.check', text: current.id, seed: variant.seed, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra.length, seconds, timed: !!props.timed, retry: seen });
    revealed.add(variant.seed);
    // A variant whose key the learner has already seen trains but does not pass the lesson.
    if (result.score >= PASS_SCORE && !seen) ctx.complete();
    if (result.extra.length) adjudicate(result, dictNotes);
  };

  // Adjudication, step 2: a changed word that is not in the dictionary is a new spelling error.
  const adjudicate = (res: MarkScore, notes: Map<number, HTMLElement>) => {
    for (const n of notes.values()) n.textContent = t(L.checkingDict);
    loadMorph().then(
      (morph) => res.extra.forEach((x, i) => {
        const unknown = tokenize(x.learner).filter((tk) => tk.kind === 'word' && !morph.isKnown(tk.text)).map((tk) => tk.text);
        notes.get(i)!.textContent = unknown.length ? `(${unknown.map(q).join(', ')}: ${t(L.notInDict)})` : '';
      }),
      () => { for (const n of notes.values()) n.textContent = t(L.dictFailed); },
    );
  };

  checkBtn.onclick = check;
  resetBtn.onclick = () => { if (props.timed) return; marks = []; sel = null; result = null; out.replaceChildren(); checkBtn.disabled = false; draw(); };
  // With several texts another variant is also another text, so the learner does not see the same sentences again.
  againBtn.onclick = () => { attempt++; if (texts.length > 1) current = texts[(texts.indexOf(current) + 1) % texts.length]; start(); };
  start();

  return {
    dispose() {
      if (timer) clearInterval(timer);
    },
    describe: () => `${current.title}: ${marks.length} corrections${result ? `, score ${result.score}` : ''}`,
  };
}
