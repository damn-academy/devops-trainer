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
import { attemptKey, loadAttempt, rescore, restoredMarks, saveAttempt, settle, textHash } from './attempts';
import { normalize } from '../refcompare/normalize';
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

export function mountProofPage(root: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as PageProps;
  // In a module check (the exam page passes a seed) the page holds one variant per attempt: no other text, no other variant, no disputes.
  const inCheck = ctx.seed !== undefined;
  const all = pickTexts(props);
  const key = attemptKey(ctx, 'proof.page');
  let saved = loadAttempt<Mark[]>(key);
  const texts = inCheck ? all.slice(0, 1) : all;
  if (!texts.length) {
    root.append(h('p.err', {}, 'proof.page: no text'));
    return { dispose() {} };
  }
  let current = texts.find((x) => x.id === saved?.textId) ?? texts[0];
  let attempt = saved && current.id === saved.textId ? saved.attempt : 0;
  let variant: Variant;
  let marks: Mark[] = [];
  let sel: Selection | null = null;
  let result: MarkScore | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let startedAt = 0;
  let nextId = 1;
  /** The timed page has been started by the learner. */
  let running = false;

  const box = h('div.pf');
  const head = h('div');
  const howto = h('p.pf-howto', {}, t(L.howtoPage), inCheck ? [' ', t(L.examHowto)] : null);
  const notice = h('p.pf-notice', { role: 'status' });
  const clock = h('p.pf-clock', { 'aria-live': 'polite' });
  const text = h('div.pf-text');
  const tools = h('div.pf-tools');
  const out = h('div.pf-result', { 'aria-live': 'polite' });
  const checkBtn = h('button.btn', { type: 'button' }, t(L.check)) as HTMLButtonElement;
  const againBtn = h('button.btn.ghost', { type: 'button' }, t(L.again)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button' }, t(L.reset)) as HTMLButtonElement;
  const footer = disputesFooter();
  box.append(head, howto, notice, clock, text, tools, h('div.pf-actions', {}, checkBtn, resetBtn, inCheck ? null : againBtn), out, ...(inCheck ? [] : [footer]), h('p.small.muted.pf-credit', {}, t(L.morphCredit)));
  root.append(box);

  const start = () => {
    // The timed page gets its own seed: on one page the two exercises never show the same variant.
    const seed = inCheck ? exerciseSeed(ctx.seed!, `proof.page:check:${current.id}`, 0) : exerciseSeed(learnerId(), `proof.page:${ctx.lessonId ?? 'lab'}:${props.timed ? 'timed:' : ''}${current.id}`, attempt);
    variant = inject(current, { seed, count: props.count, density: props.density, mix: props.mix, rules: props.rules, spread: (props.rules?.length ?? 0) > 1 });
    marks = [];
    sel = null;
    result = null;
    out.replaceChildren();
    notice.replaceChildren();
    // The saved work of this very variant comes back once, on the first start after a reload.
    const back = restoredMarks(saved, current.id, attempt, variant.text);
    const before = saved?.checked ? saved.score : undefined;
    saved = undefined;
    if (back?.length) {
      marks = back;
      nextId = 1 + Math.max(0, ...marks.map((m) => Number(m.id.slice(1)) || 0));
      notice.textContent = t(L.restored);
    }
    head.replaceChildren(textHeader(texts, current, (id) => { current = texts.find((x) => x.id === id)!; start(); }));
    checkBtn.disabled = false;
    if (timer) clearInterval(timer);
    timer = null;
    startedAt = Date.now();
    if (back && before !== undefined) {
      draw();
      check(before);
      return;
    }
    persist();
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

  const persist = () => saveAttempt(key, { textId: current.id, attempt, hash: textHash(variant.text), marks, checked: !!result, score: result?.score });

  const decorations = (): Decoration[] => {
    // In exam mode the colours would give the answers away before the check is finished.
    if (!result || ctx.exam) return [];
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
    persist();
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
          existing ? h('button.btn.small.ghost', { type: 'button', onclick: () => { marks = marks.filter((m) => m !== existing); sel = null; persist(); draw(); } }, t(L.unmark)) : null,
          h('button.btn.small.ghost', { type: 'button', onclick: () => { sel = null; draw(); } }, t(L.close))),
      );
      input.focus({ preventScroll: true });
      return;
    }
    const original = variant.text.slice(s.start, s.end);
    const existing = marks.filter((m) => m.start < s.end && s.start < m.end);
    const input = h('input.pf-input', { type: 'text', value: existing.length === 1 && existing[0].start === s.start && existing[0].end === s.end ? existing[0].text : original, 'aria-label': t(L.replace), autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
    tools.append(
      h('p.pf-sel', {}, `${t(L.selected)}: «${original}»`),
      h('form.pf-form', { onsubmit: (e: Event) => { e.preventDefault(); if (input.value !== original) apply({ kind: input.value ? 'replace' : 'delete', start: s.start, end: s.end, text: input.value }); } }, input, h('button.btn.small', { type: 'submit' }, t(L.replace))),
      h('div.pf-row', {},
        h('button.btn.small.ghost', { type: 'button', 'aria-label': t(L.widenLeft), title: t(L.widenLeft), onclick: () => { sel = widen(variant.text, s, -1); draw(); } }, '←+'),
        h('button.btn.small.ghost', { type: 'button', 'aria-label': t(L.widenRight), title: t(L.widenRight), onclick: () => { sel = widen(variant.text, s, 1); draw(); } }, '+→'),
        h('button.btn.small.ghost', { type: 'button', onclick: () => apply({ kind: 'delete', start: s.start, end: s.end, text: '' }) }, t(L.del)),
        h('button.btn.small.ghost', { type: 'button', onclick: () => apply({ kind: 'case', start: s.start, end: s.end, text: toggleCase(original) }) }, t(L.caseMark)),
        existing.length ? h('button.btn.small.ghost', { type: 'button', onclick: () => { marks = marks.filter((m) => !existing.includes(m)); sel = null; persist(); draw(); } }, t(L.unmark)) : null,
        h('button.btn.small.ghost', { type: 'button', onclick: () => { sel = null; draw(); } }, t(L.close))),
    );
    // With a keyboard or a mouse the field takes the focus at once; on a touch screen it waits for a tap, so the keyboard does not cover the text.
    if (window.matchMedia?.('(pointer: fine)').matches) { input.focus({ preventScroll: true }); input.select(); }
  };

  const context = (span: [number, number]) => variant.text.slice(Math.max(0, span[0] - 30), Math.min(variant.text.length, span[1] + 30));

  /** The key's text in the window of a found item, to tell the learner's own accepted variant from the key's. */
  const keyText = (r: { item: { span: [number, number]; accept: string[] }; window?: [number, number] }) => {
    const w = r.window ?? r.item.span;
    return variant.text.slice(w[0], r.item.span[0]) + (r.item.accept[0] ?? '') + variant.text.slice(r.item.span[1], w[1]);
  };

  /** `before` is the score a restored attempt had when it was checked: the check then is a re-score. */
  const check = (before?: number) => {
    if (timer) clearInterval(timer);
    timer = null;
    result = scoreMarks(variant.text, variant.key, marks);
    sel = null;
    checkBtn.disabled = true;
    draw();
    persist();
    ctx.reportScore?.(result.score / 100);
    if (ctx.exam) {
      // A check in exam mode shows nothing until it is finished: the exam page gives the result.
      out.replaceChildren(h('p', {}, t(L.examLocked)));
      resetBtn.disabled = true;
      return;
    }
    const exercise = `proof.page:${current.id}`;
    const failing = new Set([...result.items.filter((r) => r.status !== 'found').map((r) => `item:${r.item.id}`), ...result.extra.map((x) => `extra:${x.window[0]}`)]);
    const re = rescore(before, result.score, exercise, variant.seed, failing);
    if (re) {
      settle(re);
      notice.textContent = t(re.accepted.length ? L.disputeAccepted : L.rescored).replace('{before}', String(re.before)).replace('{after}', String(re.after));
    }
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
        h('span.pf-shown', {}, `«${showSpaces(r.item.shown, true) || '⁁'}»`), ' → ', h('span.pf-accept', {}, r.item.accept[0] ? `«${showSpaces(r.item.accept[0], true)}»` : t(L.nothing)),
        r.status === 'wrong' && r.learner !== undefined ? [' · ', `${t(L.yours)}: «${showSpaces(r.learner, true)}»`] : null,
        r.status === 'found' && r.learner !== undefined && normalize(r.learner) !== normalize(keyText(r))
          ? [h('br'), h('span.small.pf-yours', {}, t(L.acceptedYours).replace('{yours}', showSpaces(r.learner, true)).replace('{key}', showSpaces(keyText(r), true)))]
          : null,
        h('br'), h('span.small', {}, `${t(L.rule)}: ${ruleTitle(r.item.rule)}`),
        r.status !== 'found' && !inCheck ? disputeButton({ exercise, place: `item:${r.item.id}`, textId: current.id, seed: variant.seed, itemId: r.item.id, rule: r.item.rule, shown: context(r.item.span), learner, expected: r.item.accept.join(' / ') }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.()) : null));
    }
    const dictNotes = new Map<number, HTMLElement>();
    result.extra.forEach((x, i) => {
      const note = h('span.small.pf-dict');
      dictNotes.set(i, note);
      rows.push(h('li.pf-item.pf-extra', {},
        h('strong', {}, t(x.trap ? L.trap : L.extra)), ': ',
        x.original.trim().length <= 2 ? h('span.pf-ctx', {}, `…${context(x.window).replace(/\s+/g, ' ').trim()}… `) : null,
        h('span.pf-shown', {}, `«${showSpaces(x.original, true) || '⁁'}»`), ' → ', h('span', {}, x.learner ? `«${showSpaces(x.learner, true)}»` : t(L.nothing)), ' ', note,
        inCheck ? null : disputeButton({ exercise, place: `extra:${x.window[0]}`, textId: current.id, seed: variant.seed, itemId: x.trap?.id, rule: x.trap?.rule, shown: context(x.window), learner: x.learner }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.())));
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
      h('p', {}, t(result.score >= PASS_SCORE ? L.passed : L.notPassed)),
    );
    // A restored attempt whose score did not change is not a new check.
    if (before === undefined || re) {
      ctx.record({ kind: 'x.proof.check', text: current.id, seed: variant.seed, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra.length, seconds, timed: !!props.timed });
      if (result.score >= PASS_SCORE && !inCheck) ctx.complete();
    }
    if (result.extra.length) adjudicate(result, dictNotes);
  };

  // Adjudication, step 2: a changed word that is not in the dictionary is a new spelling error.
  const adjudicate = (res: MarkScore, notes: Map<number, HTMLElement>) => {
    for (const n of notes.values()) n.textContent = t(L.checkingDict);
    loadMorph().then(
      (morph) => res.extra.forEach((x, i) => {
        const unknown = tokenize(x.learner).filter((tk) => tk.kind === 'word' && !morph.isKnown(tk.text)).map((tk) => tk.text);
        notes.get(i)!.textContent = unknown.length ? `(${unknown.map((w) => `«${w}»`).join(', ')}: ${t(L.notInDict)})` : '';
      }),
      () => { for (const n of notes.values()) n.textContent = t(L.dictFailed); },
    );
  };

  checkBtn.onclick = () => check();
  resetBtn.onclick = () => { marks = []; sel = null; result = null; out.replaceChildren(); notice.replaceChildren(); checkBtn.disabled = false; persist(); draw(); };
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
