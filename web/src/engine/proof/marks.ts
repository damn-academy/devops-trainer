// proof.marks: proofreading marks. The learner gets a variant of a clean text
// with planted faults (textkit/inject, including the typesetting faults of the
// `proc` group), selects a place, chooses the proofreading mark that fixes it
// and writes on the margin what is needed. The mark is drawn on the text and
// repeated in the margin column next to its paragraph, as on a paper proof.
// The check scores the result of the marks against the key (refcompare) and
// then the marks themselves: the right correction with the right mark is
// found, the right correction with another mark counts as half.

import { h } from '../../core/dom';
import { t, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { scoreMarks, WEIGHT, type ItemResult, type MarkScore } from '../refcompare/score';
import { exerciseSeed, inject } from '../textkit/inject';
import { tokenize } from '../textkit/tokenize';
import type { FaultGroup, KeyItem, Variant } from '../textkit/types';
import { putMark, toggleCase, type Mark } from '../textmark/model';
import { renderMarker, showSpaces, widen, type Decoration, type Selection } from '../textmark/view';
import { hash32 } from '../flowlab/rng';
import { disputeButton, disputesFooter, learnerId, PASS_SCORE, pct, pickTexts, precisionText, ruleTitle, textHeader, type TextProps } from './common';
import { attemptKey, loadAttempt, rescore, restoredMarks, saveAttempt, settle, textHash } from './attempts';
import { L } from './strings';
import { M } from './marks-strings';
import './proof.css';

/** The proofreading marks of the palette. */
export type Sign = 'replace' | 'insert' | 'delete' | 'transpose' | 'space' | 'join' | 'para' | 'runon' | 'case';

export const SIGNS: Sign[] = ['replace', 'insert', 'delete', 'transpose', 'space', 'join', 'para', 'runon', 'case'];

/** A learner's correction together with the mark that carries it. */
export type SignedMark = Mark & { sign: Sign };

export interface MarksProps extends TextProps {
  count?: number;
  mix?: Partial<Record<FaultGroup, number>>;
  rules?: string[];
  /** Seconds for a timed page. */
  timed?: number;
  /** The marks of the palette, for a lesson that has taught only some of them; all by default. */
  signs?: Sign[];
  /** The revise: the margin of the previous proof is shown, and some of its corrections were not made in this one. */
  revise?: boolean;
}

// ── Pure part: which mark a fault needs and how the marks are scored ───────

/** Paragraph breaks become a visible character of the same length, so that the comparison does not fold them into a space. */
const PARA = ' ¶';
const paraVisible = (s: string) => s.replace(/\n\n/g, PARA);

const letters = (s: string) => s.replace(/[\s ]/g, '');

/**
 * The marks that fix a key item, the first one being the standard choice.
 * The mark follows from the shape of the change between what is shown and
 * what must stand there.
 */
export function signsFor(shown: string, right: string): Sign[] {
  if (/\n\n/.test(right) && !/\n\n/.test(shown)) return ['para'];
  if (/\n\n/.test(shown) && !/\n\n/.test(right)) return ['runon'];
  if (!shown) return ['insert'];
  if (!right) return ['delete'];
  // The case of a letter: the replacement mark with the case lines; the plain replacement with the right letter is understood too.
  if (shown !== right && shown.toLowerCase() === right.toLowerCase()) return ['case', 'replace'];
  if (letters(shown) === letters(right) && shown !== right) return right.length > shown.length ? ['space'] : ['join'];
  // A word set twice: the second copy goes.
  if (shown === `${right} ${right}`) return ['delete'];
  if (shown.length === right.length) {
    const diff = [...shown].map((c, i) => (c === right[i] ? -1 : i)).filter((i) => i >= 0);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && shown[diff[0]] === right[diff[1]] && shown[diff[1]] === right[diff[0]]) return ['transpose'];
    return ['replace'];
  }
  // One letter missing inside a word: GOST 7.62 strikes through the neighbouring letter with the replacement mark and writes the missing letter in the margin; the insertion mark is also understood.
  if (right.length === shown.length + 1 && [...right].some((_, i) => right.slice(0, i) + right.slice(i + 1) === shown)) return ['replace', 'insert'];
  // One letter too many: the deletion mark, or the replacement of the letters around it.
  if (shown.length === right.length + 1 && [...shown].some((_, i) => shown.slice(0, i) + shown.slice(i + 1) === right)) return ['delete', 'replace'];
  return ['replace'];
}

/** A correction of the previous proof for the revise: where it stands and what the margin asked for. */
export interface PrevCorrection {
  /** Offset in the shown text. */
  at: number;
  /** What the margin of the previous proof asked to put there. */
  want: string;
  /** False when the typesetter did not make it: the error is still in the text. */
  made: boolean;
}

/**
 * The margin of the previous proof for the revise. Every other planted error
 * of letters and words is a correction the typesetter did not make; as many
 * correct words elsewhere are corrections that were made. The rest of the
 * planted errors are new ones, made while correcting.
 */
export function previousCorrections(text: string, key: readonly KeyItem[]): PrevCorrection[] {
  // A doubled word reads badly as «write X in the margin»: its correction is a deletion, so it stays a new error.
  const errs = key.filter((k) => k.kind === 'error' && k.accept[0] && k.shown !== `${k.accept[0]} ${k.accept[0]}` && !/\n/.test(k.shown + k.accept[0]) && /[а-яё]/i.test(k.accept[0]));
  const notMade = errs.filter((_, i) => i % 2 === 0);
  const free = [...text.matchAll(/[а-яё]{6,}/giu)].filter((m) => !key.some((k) => k.kind === 'error' && k.span[0] < m.index! + m[0].length + 25 && m.index! < k.span[1] + 25));
  const step = free.length / (notMade.length + 1);
  const made = notMade.map((_, i) => free[Math.floor(step * (i + 1))]).filter(Boolean);
  return [
    ...notMade.map((k) => ({ at: k.span[0], want: k.accept[0], made: false })),
    ...made.map((m) => ({ at: m.index!, want: m[0], made: true })),
  ].sort((a, b) => a.at - b.at);
}

export type SignStatus = 'found' | 'sign' | 'wrong' | 'missed';

export interface SignItem {
  item: KeyItem;
  status: SignStatus;
  learner?: string;
  /** The mark the learner put, for a found or half-found item. */
  sign?: Sign;
  /** The marks that fix the item; the first is the standard one. */
  want: Sign[];
}

export interface SignScore {
  items: SignItem[];
  extra: MarkScore['extra'];
  recall: number;
  precision: number;
  score: number;
}

/** Score signed marks: first the corrections (refcompare), then the marks that carry them. */
export function scoreSigns(text: string, key: readonly KeyItem[], marks: readonly SignedMark[]): SignScore {
  const vKey = key.map((k) => ({ ...k, shown: paraVisible(k.shown), accept: k.accept.map(paraVisible) }));
  const vMarks = marks.map((m) => ({ ...m, text: paraVisible(m.text) }));
  const base = scoreMarks(paraVisible(text), vKey, vMarks);
  const inWindow = (r: ItemResult) => marks.filter((m) => r.window && m.start <= r.window[1] && r.window[0] <= m.end);
  const items: SignItem[] = base.items.map((r) => {
    const orig = key.find((k) => k.id === r.item.id)!;
    const want = signsFor(orig.shown, orig.accept[0]);
    const learner = r.learner?.replace(/ ¶/g, '¶');
    if (r.status !== 'found') return { item: orig, status: r.status, learner, want };
    const used = inWindow(r).map((m) => m.sign);
    const ok = used.find((s) => want.includes(s));
    return ok ? { item: orig, status: 'found', learner, sign: ok, want } : { item: orig, status: 'sign', learner, sign: used[0], want };
  });
  const errors = key.filter((k) => k.kind === 'error');
  const total = errors.reduce((s, k) => s + WEIGHT[k.severity], 0);
  const credit = (s: SignStatus) => (s === 'found' ? 1 : s === 'sign' || s === 'wrong' ? 0.5 : 0);
  const got = items.reduce((s, r) => s + credit(r.status) * WEIGHT[r.item.severity], 0);
  const recall = total ? got / total : 1;
  const touched = items.filter((r) => r.status !== 'missed');
  const judged = touched.length + base.extra.length;
  const precision = judged ? touched.reduce((s, r) => s + credit(r.status), 0) / judged : 1;
  return { items, extra: base.extra, recall, precision, score: Math.round(100 * recall * precision) };
}

// ── The glyphs ─────────────────────────────────────────────────────────────

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Simplified drawings of the marks: a stroke with a hook, a corner, a loop, arcs, two short lines. */
const PATHS: Record<Sign, string> = {
  replace: 'M4 17 L11 2 M11 2 L15 5',
  insert: 'M3 16 L9 4 L15 16',
  delete: 'M3 17 L10 2 M10 2 C16 2 16 9 10 9 C6 9 7 4 11 5',
  transpose: 'M2 10 C4 2 8 2 9 10 C10 18 14 18 16 10',
  space: 'M9 2 L9 16 M4 16 L14 16',
  join: 'M3 7 C6 2 12 2 15 7 M3 11 C6 16 12 16 15 11',
  para: 'M5 17 L5 4 L14 4',
  runon: 'M2 4 C10 4 14 7 9 10 C4 13 8 16 16 16',
  case: 'M3 13 L15 13 M3 16 L15 16',
};

export function signGlyph(sign: Sign, cls = 'mk-glyph'): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 18 18');
  svg.setAttribute('class', `${cls} mk-${sign}`);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', PATHS[sign]);
  svg.append(path);
  return svg;
}

const signName = (s: Sign): Bi => M.names[s];

// ── The widget ─────────────────────────────────────────────────────────────

export function mountMarks(root: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as MarksProps;
  const texts = pickTexts(props);
  if (!texts.length) {
    root.append(h('p.err', {}, 'proof.marks: no text'));
    return { dispose() {} };
  }
  const exam = !!ctx.exam;
  const seeded = ctx.seed !== undefined;
  const key = attemptKey(ctx, 'proof.marks');
  let saved = loadAttempt<SignedMark[]>(key);
  let current = seeded ? texts[hash32(ctx.seed!) % texts.length] : texts.find((x) => x.id === saved?.textId) ?? texts[0];
  let attempt = saved && current.id === saved.textId ? saved.attempt : 0;
  let variant: Variant;
  let marks: SignedMark[] = [];
  let sel: Selection | null = null;
  let pending: Sign | null = null;
  let result: SignScore | null = null;
  let nextId = 1;
  let timer: ReturnType<typeof setInterval> | null = null;
  let startedAt = 0;
  let running = false;

  const box = h('div.pf.mk');
  const head = h('div');
  const howto = h('p.pf-howto', {}, t(M.howto), seeded ? [' ', t(L.examHowto)] : null);
  const notice = h('p.pf-notice', { role: 'status' });
  const palette = props.signs?.length ? SIGNS.filter((s) => props.signs!.includes(s)) : SIGNS;
  const revise = h('div.mk-revise');
  const legend = h('details.mk-legend', {}, h('summary', {}, t(M.legendTitle)), h('ul', {}, ...palette.map((s) => h('li', {}, signGlyph(s), h('span', {}, h('strong', {}, t(signName(s))), ' — ', t(M.explain[s]))))));
  const clock = h('p.pf-clock', { 'aria-live': 'polite' });
  const text = h('div.pf-text.mk-text');
  const tools = h('div.pf-tools');
  const out = h('div.pf-result', { 'aria-live': 'polite' });
  const checkBtn = h('button.btn', { type: 'button' }, t(L.check)) as HTMLButtonElement;
  const againBtn = h('button.btn.ghost', { type: 'button' }, t(L.again)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button' }, t(M.reset)) as HTMLButtonElement;
  const footer = disputesFooter();
  box.append(head, howto, notice, legend, revise, clock, text, tools, h('div.pf-actions', {}, checkBtn, resetBtn, seeded ? null : againBtn), out, ...(seeded ? [] : [footer]));
  root.append(box);

  const start = () => {
    const seed = seeded ? hash32(`${ctx.seed}|${current.id}`) : exerciseSeed(learnerId(), `proof.marks:${ctx.lessonId ?? 'lab'}:${props.timed ? 'timed:' : ''}${current.id}`, attempt);
    variant = inject(current, { seed, count: props.count ?? 7, mix: props.mix ?? { proc: 3, orth: 1, 'punct-remove': 1 }, rules: props.rules, traps: 0 });
    marks = [];
    sel = null;
    pending = null;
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
    drawRevise();
    head.replaceChildren(textHeader(seeded ? [current] : texts, current, (id) => { current = texts.find((x) => x.id === id)!; start(); }));
    checkBtn.disabled = false;
    resetBtn.disabled = false;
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
        if (!left && !result) check();
      };
      tick();
      timer = setInterval(tick, 1000);
    }
    draw();
  };

  /** The margin of the previous proof, for the revise. */
  const drawRevise = () => {
    if (!props.revise) return revise.replaceChildren();
    const prev = previousCorrections(variant.text, variant.key);
    const line = (at: number) => variant.text.slice(Math.max(0, at - 25), Math.min(variant.text.length, at + 25)).replace(/\s+/g, ' ').trim();
    revise.replaceChildren(
      h('p', {}, h('strong', {}, t(M.reviseTitle))),
      h('p.small', {}, t(M.reviseHowto)),
      h('ol.small', {}, ...prev.map((c) => h('li', {}, `…${line(c.at)}… — ${t(M.reviseWant)} «${c.want}»`))),
    );
  };

  const persist = () => saveAttempt(key, { textId: current.id, attempt, hash: textHash(variant.text), marks, checked: !!result, score: result?.score });

  const decorations = (): Decoration[] => {
    if (!result || exam) return [];
    const ds: Decoration[] = [];
    for (const r of result.items) ds.push({ start: r.item.span[0], end: r.item.span[1], cls: `pf-${r.status === 'sign' ? 'wrong' : r.status}`, title: ruleTitle(r.item.rule) });
    for (const x of result.extra) ds.push({ start: x.window[0], end: x.window[1], cls: 'pf-extra', title: t(L.extra) });
    return ds;
  };

  /** The margin note of a mark: the glyph and what is written next to it. */
  const marginNote = (m: SignedMark) => {
    const what = m.sign === 'delete' || m.sign === 'para' || m.sign === 'join' || m.sign === 'space' ? '' : showSpaces(m.text, false);
    return h('span.mk-note', { 'data-mark': m.id }, signGlyph(m.sign), what ? h('span.mk-what', {}, what) : null);
  };

  const draw = () => {
    // Paragraph marks are drawn by this widget, not as struck text.
    const plain = marks.filter((m) => m.sign !== 'para' && m.sign !== 'runon');
    renderMarker(text, { text: variant.text, marks: plain, selection: sel, decorations: decorations(), readOnly: !!result, onSelect: (s) => { sel = s; pending = null; draw(); } });
    // The glyph in the line: on the first token of the place (the token after it for a paragraph mark).
    for (const m of marks) {
      const at = m.sign === 'para' || m.sign === 'runon' ? m.end : m.start;
      const el = text.querySelector<HTMLElement>(`[data-s="${at}"]`);
      el?.classList.add('mk-at');
      el?.prepend(h('span.mk-inline', {}, signGlyph(m.sign)));
    }
    // The margin: every paragraph gets a column with the marks of its lines, in their order.
    for (const p of [...text.querySelectorAll<HTMLElement>(':scope > p.tm-p')]) {
      const toks = [...p.querySelectorAll<HTMLElement>('[data-s]')];
      if (!toks.length) continue;
      const from = Number(toks[0].dataset.s);
      const to = Number(toks[toks.length - 1].dataset.e);
      const own = marks.filter((m) => m.sign !== 'runon' && (m.sign === 'para' ? m.end : m.start) >= from && (m.sign === 'para' ? m.end : m.start) <= to);
      const row = h('div.mk-row');
      p.replaceWith(row);
      row.append(p, h('div.mk-margin', { 'aria-label': t(M.margin) }, ...own.map(marginNote)));
    }
    drawTools();
  };

  const apply = (sign: Sign, start: number, end: number, value: string) => {
    const kind = sign === 'delete' ? 'delete' : sign === 'insert' ? 'insert' : sign === 'case' ? 'case' : 'replace';
    const placed: SignedMark = { kind, start, end, text: value, id: `m${nextId++}`, sign };
    marks = putMark(marks, placed) as SignedMark[];
    sel = null;
    pending = null;
    persist();
    draw();
  };

  /** The run of spaces before a word, or the gap itself. */
  const spaceBefore = (s: Selection): [number, number] | null => {
    const toks = tokenize(variant.text);
    if (s.kind === 'gap') {
      const tk = toks.find((x) => x.start === s.at && x.kind === 'space');
      return tk ? [tk.start, tk.end] : null;
    }
    const i = toks.findIndex((x) => x.start === s.start);
    const prev = toks[i - 1];
    return prev?.kind === 'space' ? [prev.start, prev.end] : null;
  };

  const note = (msg: Bi) => tools.append(h('p.small.mk-hint', { role: 'status' }, t(msg)));

  const choose = (sign: Sign) => {
    const s = sel!;
    if (sign === 'para' || sign === 'runon') {
      const sp = spaceBefore(s);
      const blank = sp ? variant.text.slice(sp[0], sp[1]) : '';
      if (!sp) return note(M.paraWhere);
      if (sign === 'para' && blank.includes('\n')) return note(M.paraAlready);
      if (sign === 'runon' && !blank.includes('\n')) return note(M.runonWhere);
      return apply(sign, sp[0], sp[1], sign === 'para' ? '\n\n' : ' ');
    }
    if (s.kind === 'gap') return sign === 'insert' ? ((pending = sign), drawTools()) : note(M.gapOnly);
    const original = variant.text.slice(s.start, s.end);
    if (sign === 'insert') return note(M.insertWhere);
    if (sign === 'delete') return apply(sign, s.start, s.end, '');
    if (sign === 'case') return apply(sign, s.start, s.end, toggleCase(original));
    if (sign === 'join') {
      if (!/\s/.test(original)) return note(M.joinWhere);
      return apply(sign, s.start, s.end, original.replace(/\s+/g, ''));
    }
    pending = sign;
    drawTools();
  };

  const drawTools = () => {
    tools.replaceChildren();
    if (!sel || result) return;
    const s = sel;
    const original = s.kind === 'span' ? variant.text.slice(s.start, s.end) : '';
    const existing = marks.filter((m) => (s.kind === 'span' ? m.start < s.end && s.start < m.end : m.start === s.at && m.end === s.at) || ((m.sign === 'para' || m.sign === 'runon') && s.kind === 'span' && m.end === s.start));
    tools.append(h('p.pf-sel', {}, s.kind === 'gap' ? t(L.gap) : `${t(L.selected)}: «${original.replace(/\n+/g, ' ')}»`));
    if (pending) {
      const input = h('input.pf-input', { type: 'text', value: pending === 'insert' ? '' : original, 'aria-label': t(M.marginField), autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
      const sign = pending;
      tools.append(
        h('p.small', {}, signGlyph(sign), ' ', t(signName(sign)), ': ', t(M.prompt[sign] ?? M.promptAny)),
        h('form.pf-form', { onsubmit: (e: Event) => {
          e.preventDefault();
          const v = input.value;
          if (s.kind === 'gap') { if (v) apply(sign, s.at, s.at, v); return; }
          if (v === original) return note(M.same);
          if (sign === 'space' && v.replace(/\s+/g, '') !== original.replace(/\s+/g, '')) return note(M.spaceOnly);
          apply(sign, s.start, s.end, v);
        } }, input, h('button.btn.small', { type: 'submit' }, t(M.put))),
        h('div.pf-row', {}, h('button.btn.small.ghost', { type: 'button', onclick: () => { pending = null; drawTools(); } }, t(M.otherMark))),
      );
      if (window.matchMedia?.('(pointer: fine)').matches) { input.focus({ preventScroll: true }); input.select(); }
      return;
    }
    const offered = s.kind === 'gap' ? (['insert', 'para', 'runon'] as Sign[]).filter((x) => palette.includes(x)) : palette.filter((x) => x !== 'insert');
    tools.append(
      h('p.small', {}, t(M.choose)),
      h('div.pf-quick.mk-palette', {}, ...offered.map((sign) => h('button.btn.small.mk-sign', { type: 'button', title: t(M.explain[sign]), onclick: () => choose(sign) }, signGlyph(sign), h('span', {}, t(signName(sign)))))),
      h('div.pf-row', {},
        s.kind === 'span' ? h('button.btn.small.ghost', { type: 'button', 'aria-label': t(L.widenLeft), title: t(L.widenLeft), onclick: () => { sel = widen(variant.text, s, -1); draw(); } }, '←+') : null,
        s.kind === 'span' ? h('button.btn.small.ghost', { type: 'button', 'aria-label': t(L.widenRight), title: t(L.widenRight), onclick: () => { sel = widen(variant.text, s, 1); draw(); } }, '+→') : null,
        existing.length ? h('button.btn.small.ghost', { type: 'button', onclick: () => { marks = marks.filter((m) => !existing.includes(m)); sel = null; persist(); draw(); } }, t(M.unmark)) : null,
        h('button.btn.small.ghost', { type: 'button', onclick: () => { sel = null; draw(); } }, t(L.close))),
    );
  };

  const context = (span: [number, number]) => variant.text.slice(Math.max(0, span[0] - 30), Math.min(variant.text.length, span[1] + 30)).replace(/\s+/g, ' ').trim();
  const shownText = (s: string) => (s.includes('\n') ? t(M.paraBreak) : `«${showSpaces(s, true) || '⁁'}»`);

  /** `before` is the score a restored attempt had when it was checked: the check then is a re-score. */
  const check = (before?: number) => {
    if (timer) clearInterval(timer);
    timer = null;
    result = scoreSigns(variant.text, variant.key, marks);
    sel = null;
    pending = null;
    checkBtn.disabled = true;
    draw();
    persist();
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    ctx.reportScore?.(result.score / 100);
    if (exam) {
      // In an exam the work is locked and the result comes with the result of the whole check.
      ctx.record({ kind: 'x.proof.marks', text: current.id, seed: variant.seed, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra.length, seconds, timed: !!props.timed });
      out.replaceChildren(h('p', { role: 'status' }, t(M.examSaved)));
      resetBtn.disabled = true;
      return;
    }
    const exercise = `proof.marks:${current.id}`;
    const failing = new Set([...result.items.filter((r) => r.status !== 'found').map((r) => `item:${r.item.id}`), ...result.extra.map((x) => `extra:${x.window[0]}`)]);
    const re = rescore(before, result.score, exercise, variant.seed, failing);
    if (re) {
      settle(re);
      notice.textContent = t(re.accepted.length ? L.disputeAccepted : L.rescored).replace('{before}', String(re.before)).replace('{after}', String(re.after));
    }
    const rows: HTMLElement[] = result.items.map((r) => {
      const label = r.status === 'found' ? M.found : r.status === 'sign' ? M.signWrong : r.status === 'wrong' ? L.foundWrong : L.missed;
      return h(`li.pf-item.pf-${r.status === 'sign' ? 'wrong' : r.status}`, {},
        h('strong', {}, t(label)), ': ',
        h('span.pf-ctx', {}, `…${context(r.item.span)}… `),
        h('span.pf-shown', {}, shownText(r.item.shown)), ' → ', h('span.pf-accept', {}, r.item.accept[0] ? shownText(r.item.accept[0]) : t(L.nothing)),
        h('br'),
        h('span.small', {}, `${t(M.wantMark)}: `, signGlyph(r.want[0]), ` ${t(signName(r.want[0]))}`, r.want.length > 1 ? ` (${t(M.alsoMark)}: ${r.want.slice(1).map((x) => t(signName(x))).join(', ')})` : '', r.sign && r.status === 'sign' ? ` · ${t(M.yourMark)}: ${t(signName(r.sign))}` : ''),
        h('br'), h('span.small', {}, `${t(L.rule)}: ${ruleTitle(r.item.rule)}`),
        r.status !== 'found' && !seeded ? disputeButton({ exercise, place: `item:${r.item.id}`, textId: current.id, seed: variant.seed, itemId: r.item.id, rule: r.item.rule, shown: context(r.item.span), learner: `${r.learner ?? r.item.shown}${r.sign ? ` [${r.sign}]` : ''}`, expected: `${r.item.accept.join(' / ')} [${r.want.join(' / ')}]` }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.()) : null);
    });
    for (const x of result.extra) rows.push(h('li.pf-item.pf-extra', {},
      h('strong', {}, t(L.extra)), ': ', h('span.pf-ctx', {}, `…${context(x.window)}… `),
      h('span.pf-shown', {}, shownText(x.original)), ' → ', h('span', {}, x.learner ? shownText(x.learner.replace(/ ¶/g, '\n\n')) : t(L.nothing)),
      seeded ? null : disputeButton({ exercise, place: `extra:${x.window[0]}`, textId: current.id, seed: variant.seed, shown: context(x.window), learner: x.learner }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.())));
    const found = result.items.filter((r) => r.status === 'found').length;
    out.replaceChildren(
      h('p.pf-score', {},
        h('strong', {}, `${t(L.score)}: ${result.score}`), ' · ',
        `${t(M.recall)}: ${found} / ${result.items.length} (${pct(result.recall)})`, ' · ',
        `${t(L.precision)}: ${precisionText(result.precision, marks.length, t(L.noChanges))}`,
        props.timed ? ` · ${t(L.timeUsed)}: ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : ''),
      h('ul.pf-items', {}, ...rows),
      h('p.small', {}, t(M.legendResult)),
      h('p.small.muted', {}, t(L.scoreHow)),
      h('p', {}, t(result.score >= PASS_SCORE ? L.passed : M.notPassed)),
    );
    // A restored attempt whose score did not change is not a new check.
    if (before === undefined || re) {
      ctx.record({ kind: 'x.proof.marks', text: current.id, seed: variant.seed, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra.length, seconds, timed: !!props.timed });
      if (result.score >= PASS_SCORE && !seeded) ctx.complete();
    }
  };

  checkBtn.onclick = () => check();
  resetBtn.onclick = () => { marks = []; sel = null; pending = null; result = null; out.replaceChildren(); notice.replaceChildren(); checkBtn.disabled = false; persist(); draw(); };
  againBtn.onclick = () => { attempt++; if (texts.length > 1) current = texts[(texts.indexOf(current) + 1) % texts.length]; start(); };
  start();

  return {
    dispose() {
      if (timer) clearInterval(timer);
    },
    describe: () => `${current.title}: ${marks.length} marks${result ? `, score ${result.score}` : ''}`,
  };
}
