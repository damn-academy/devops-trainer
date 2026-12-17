// proof.punct: punctuation placement. The marks of the chosen rules are taken
// out of the text (textkit/gaps); the learner taps a gap and puts marks from
// the palette or the keyboard; the check compares every gap with the key
// (refcompare/gaps) and shows the rule of every mark that stood there.

import { clear, h, put } from '../../core/dom';
import { t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { scoreSlots, type SlotScore } from '../refcompare/gaps';
import { buildGapExercise, normalizeMarks } from '../textkit/gaps';
import type { GapExercise } from '../textkit/types';
import { disputeButton, disputesFooter, learnerId, markName, PASS_SCORE, pct, pickTexts, precisionText, ruleShort, ruleTitle, textHeader, type TextProps } from './common';
import { L } from './strings';
import './proof.css';

export interface PunctProps extends TextProps {
  /** Remove only marks of these rule codes (prefixes end with a dot). */
  rules?: string[];
  /** What the lesson says about places that take no mark, shown under an extra mark after the check. */
  extraHint?: { ru: string; en: string };
  /** Keep sentence ends (default true). */
  keepEnds?: boolean;
}

/** A stable index from a string: the same learner sees the same first text after a reload. */
const startIndex = (key: string, n: number) => [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % n;

/**
 * Where the key accepts several marks, each mark has its own rule: show the one the learner chose.
 * Between clauses joined without a conjunction and before an apposition the rule follows the mark.
 */
const ASYNDETIC: Record<string, string> = { ',': 'punct.asyndetic-comma', ';': 'punct.asyndetic-semicolon', ':': 'punct.asyndetic-colon', '—': 'punct.asyndetic-dash' };
const APPOSITION: Record<string, string> = { ',': 'punct.apposition', ':': 'punct.apposition-colon', '—': 'punct.apposition-dash' };
const ruleOfMark = (rules: string[], mark: string): string | undefined =>
  rules.some((r) => r.startsWith('punct.asyndetic-')) ? ASYNDETIC[mark]
  : rules.some((r) => r === 'punct.apposition' || r === 'punct.apposition-dash') ? APPOSITION[mark]
  : undefined;

const PALETTE = [',', '—', ':', ';', '«', '»', '(', ')', '.', '!', '?', '…'];

export function mountPunct(root: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as PunctProps;
  const texts = pickTexts(props, (x) => buildGapExercise(x, props).gaps.some((g) => g.expected));
  if (!texts.length) {
    root.append(h('p.err', {}, 'proof.punct: no text has marks of these rules'));
    return { dispose() {} };
  }
  // Each learner starts at a text of their own, so two learners do not open the same sentences first.
  let current = texts[startIndex(`${learnerId()}:${ctx.lessonId ?? ''}`, texts.length)];
  let ex: GapExercise;
  let answers: Record<string, string> = {};
  let active: string | null = null;
  let result: SlotScore | null = null;
  let detail: string | null = null;
  /** The learner reached a gap with the keyboard: redraws give the focus back to it. */
  let keyboardFocus = false;
  /** Texts whose key the learner has already seen after a check: a new attempt on them trains but does not pass the lesson. */
  const revealed = new Set<string>();
  /** The key of the current text was shown before this attempt started. */
  let seenBefore = false;

  const box = h('div.pf');
  const head = h('div');
  const text = h('div.pf-text.gp');
  const palette = h('div.pf-tools');
  const info = h('div.pf-detail', { 'aria-live': 'polite' });
  const out = h('div.pf-result', { 'aria-live': 'polite' });
  const checkBtn = h('button.btn', { type: 'button' }, t(L.check)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button' }, t(L.reset)) as HTMLButtonElement;
  // With several texts the learner can move on to a text with other sentences.
  const nextBtn = texts.length > 1 ? (h('button.btn.ghost', { type: 'button', onclick: () => { current = texts[(texts.indexOf(current) + 1) % texts.length]; start(); box.scrollIntoView?.({ block: 'start', behavior: 'smooth' }); } }, t(L.anotherText)) as HTMLButtonElement) : null;
  const footer = disputesFooter();
  box.append(head, h('p.pf-howto', {}, t(L.howtoPunct)), text, palette, info, h('div.pf-actions', {}, checkBtn, resetBtn, nextBtn), out, footer);
  root.append(box);

  const start = () => {
    ex = buildGapExercise(current, props);
    // With a single text there is nothing else to move to, so a retry on it still counts.
    seenBefore = texts.length > 1 && revealed.has(current.id);
    answers = {};
    active = null;
    result = null;
    detail = null;
    out.replaceChildren();
    info.replaceChildren();
    checkBtn.disabled = false;
    head.replaceChildren(textHeader(texts, current, (id) => { current = texts.find((x) => x.id === id)!; start(); }));
    draw();
  };

  const gapById = (id: string) => ex.gaps.find((g) => g.id === id)!;

  /** The learner's accepted mark differs from the one in the text. */
  const altChosen = (g: GapExercise['gaps'][number]) => {
    const m = normalizeMarks(answers[g.id] ?? '');
    return !!result && !!m && m !== normalizeMarks(g.expected) && g.accept.map(normalizeMarks).includes(m);
  };
  /** The rules to show at a gap: for an accepted variant between asyndetic clauses, the rule of the learner's mark. */
  const rulesAt = (g: GapExercise['gaps'][number]) => {
    // The mark whose rule is shown: the learner's accepted variant, otherwise the mark of the text.
    const m = altChosen(g) ? normalizeMarks(answers[g.id] ?? '') : normalizeMarks(g.expected);
    const own = ruleOfMark(g.rules, m);
    return own ? [own] : g.rules;
  };


  const draw = () => {
    const paras: HTMLElement[] = [h('p.tm-p')];
    for (const p of ex.pieces) {
      if (p.t === 'para') paras.push(h('p.tm-p'));
      else if (p.t === 'text') paras[paras.length - 1].append(p.text);
      else {
        const g = gapById(p.id);
        const value = answers[g.id] ?? '';
        const st = result?.slots.find((s) => s.id === g.id)?.status;
        const cls = ['gp-gap', value ? 'gp-filled' : 'gp-empty'];
        if (active === g.id) cls.push('gp-active');
        if (st) cls.push(`gp-${st}`);
        if (result && g.optional) cls.push('gp-optional');
        // One tab stop for the whole text: the arrows move between gaps, so Tab does not walk through every space.
        const tabStop = active ? active === g.id : g.id === ex.gaps[0]?.id;
        const btn = h(`button.${cls.join('.')}`, { type: 'button', 'data-gap': g.id, tabindex: tabStop ? '0' : '-1', 'aria-label': value || t(L.gap) },
          value || (result && (st === 'missed') ? '' : ' '),
          result && st === 'missed' ? h('span.gp-expect', {}, g.expected) : null,
          result && st === 'wrong' ? h('span.gp-expect.gp-expect-wrong', { title: t(L.expected) }, `→${g.expected}`) : null);
        btn.onfocus = () => { keyboardFocus = true; };
        btn.onclick = () => {
          if (result) {
            detail = g.id;
            showDetail();
            return;
          }
          active = active === g.id ? null : g.id;
          draw();
        };
        paras[paras.length - 1].append(btn);
        // After the check every gap where a mark stood shows its rule under the text.
        if (result && g.expected) paras[paras.length - 1].append(h('sub.gp-rule', {}, rulesAt(g).map(ruleShort).join('; ')));
      }
    }
    text.replaceChildren(...paras);
    // Redrawing replaces the buttons: keep the keyboard on the active gap.
    if (active && !result && keyboardFocus) (text.querySelector(`[data-gap="${active}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
    queueMicrotask(keepActiveVisible);
    palette.replaceChildren();
    if (active && !result) {
      const id = active;
      const set = (v: string) => { answers[id] = v; draw(); };
      palette.append(
        h('p.pf-sel', {}, t(L.palette)),
        h('div.pf-quick', {}, ...PALETTE.map((m) => h('button.btn.small.pf-q', { type: 'button', onclick: () => set((answers[id] ?? '') + m) }, m))),
        h('div.pf-row', {},
          h('button.btn.small.ghost', { type: 'button', onclick: () => set((answers[id] ?? '').slice(0, -1)) }, t(L.backspace)),
          h('button.btn.small.ghost', { type: 'button', onclick: () => set('') }, t(L.clearGap)),
          h('button.btn.small.ghost', { type: 'button', onclick: () => { active = null; draw(); } }, t(L.close))),
      );
    }
  };

  /** The palette sticks to the bottom of the window: scroll so that it never covers the line being edited. */
  const keepActiveVisible = () => {
    if (!active || result || typeof window === 'undefined') return;
    const el = text.querySelector(`[data-gap="${active}"]`) as HTMLElement | null;
    if (!el?.getBoundingClientRect) return;
    const covered = el.getBoundingClientRect().bottom - (window.innerHeight - palette.getBoundingClientRect().height - 12);
    if (covered > 0) window.scrollBy?.({ top: covered, behavior: 'smooth' });
  };

  const showDetail = () => {
    if (!detail || !result) return;
    const g = gapById(detail);
    const st = result.slots.find((s) => s.id === g.id)!;
    const status = st.status === 'correct' || st.status === 'empty' ? L.correct : st.status === 'missed' ? L.missedMark : st.status === 'extra' ? L.extraMark : L.wrong;
    clear(info);
    put(info,
      h('p', {}, h('strong', {}, `${t(status)}.`), g.optional ? ` ${t(L.optionalMark)}` : ''),
      h('p.small', {}, `${t(L.place)}: ${neighbourhood(g.id).trim()}`),
      h('p', {}, `${t(L.expected)}: ${named(g.accept.filter(Boolean).join(' / ') ? g.accept : [''])} · ${t(L.yours)}: ${named([st.learner])}`),
      altChosen(g) && rulesAt(g) === g.rules ? h('p.small', {}, t(L.altMark)) : null,
      g.rules.length ? h('p.small', {}, `${t(L.rule)}: ${rulesAt(g).map(ruleTitle).join('; ')}`) : st.status === 'extra' ? h('p.small', {}, t(L.noRuleHere), props.extraHint ? ` ${t(props.extraHint)}` : '') : null,
      // Any place can be disputed, a right mark too: the learner may object to the rule it is shown with.
      st.status !== 'empty' || g.expected
        ? disputeButton({ exercise: `proof.punct:${current.id}`, textId: current.id, itemId: g.id, rule: g.rules[0], shown: neighbourhood(g.id), learner: st.learner, expected: g.accept.join(' / ') }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.())
        : null,
    );
    // On a phone the explanation sits below the text: bring it into view, or the tap looks as if it did nothing.
    info.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  };

  const named = (list: string[]) => [...new Set(list)].map((m) => markName(m, t(L.markNames).split('|'), t(L.nothing))).join(' / ');

  /** The words around a gap, for the dispute log. */
  const neighbourhood = (id: string) => {
    const i = ex.pieces.findIndex((p) => p.t === 'gap' && p.id === id);
    const piece = (k: number) => {
      const p = ex.pieces[k];
      return !p ? '' : p.t === 'text' ? p.text : p.t === 'gap' ? (p.id === id ? '‸' : ' ') : ' ';
    };
    return `${piece(i - 1).slice(-30)}${piece(i)}${piece(i + 1).slice(0, 30)}`;
  };

  /** An unclosed «…» before the gap: the keyboard quote closes it, otherwise it opens a new one. */
  const insideQuote = (id: string) => {
    let depth = 0;
    const count = (str: string) => { for (const c of str) { if (c === '«') depth++; else if (c === '»') depth = Math.max(0, depth - 1); } };
    for (const p of ex.pieces) {
      if (p.t === 'para') depth = 0;
      else if (p.t === 'text') count(p.text);
      else if (p.id === id) { count(answers[id] ?? ''); break; }
      else count(answers[p.id] ?? '');
    }
    return depth > 0;
  };

  const onKey = (e: KeyboardEvent) => {
    if (result || e.metaKey || e.ctrlKey || e.altKey) return;
    // A gap reached with Tab takes marks and arrows at once; Enter and Space still open it as a click.
    if (!active && e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Tab') {
      const focused = (e.target as HTMLElement | null)?.closest?.('[data-gap]') as HTMLElement | null;
      if (focused && box.contains(focused)) { active = focused.dataset.gap!; keyboardFocus = true; }
    }
    if (!active) return;
    // Only keys typed into this trainer: a comment form or another exercise on the page keeps its own input.
    const target = e.target as HTMLElement | null;
    if (target instanceof HTMLElement && target !== document.body && target !== document.documentElement && !box.contains(target)) return;
    if (target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    const id = active;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      // Arrows move between gaps, so the keyboard reaches every gap without Tab.
      const i = ex.gaps.findIndex((g) => g.id === id) + (e.key === 'ArrowRight' ? 1 : -1);
      if (i < 0 || i >= ex.gaps.length) return;
      active = ex.gaps[i].id;
      keyboardFocus = true;
      e.preventDefault();
      draw();
      return;
    }
    if (e.key === 'Backspace') answers[id] = (answers[id] ?? '').slice(0, -1);
    else if (e.key === 'Escape') {
      // The focus stays on the gap the learner left, not at the top of the page.
      active = null;
      draw();
      (text.querySelector(`[data-gap="${id}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
      e.preventDefault();
      return;
    }
    else if (e.key === '-' || e.key === '—') answers[id] = (answers[id] ?? '') + '—';
    else if (PALETTE.includes(e.key) || e.key === '"') answers[id] = (answers[id] ?? '') + (e.key === '"' ? (insideQuote(id) ? '»' : '«') : e.key);
    else return;
    e.preventDefault();
    draw();
  };
  document.addEventListener('keydown', onKey);

  checkBtn.onclick = () => {
    active = null;
    result = scoreSlots(ex.gaps.map((g) => ({ id: g.id, expected: g.expected, accept: g.accept, original: '', pair: g.pair, variants: g.variants })), answers, normalizeMarks);
    checkBtn.disabled = true;
    draw();
    const need = ex.gaps.filter((g) => g.expected && !g.accept.includes('')).length;
    const got = result.slots.filter((s) => s.status === 'correct' && gapById(s.id).expected && !gapById(s.id).accept.includes('')).length;
    out.replaceChildren(h('p.pf-score', {},
      h('strong', {}, `${t(L.score)}: ${result.score}`), ' · ',
      `${t(L.correct)}: ${got} / ${need} (${pct(result.recall)})`, ' · ',
      `${t(L.precision)}: ${precisionText(result.precision, result.put, t(L.noChanges))}`),
      h('p.small', {}, t(L.legend)),
      h('p.small.muted', {}, t(L.scoreHowPunct)),
      h('p', {}, t(result.score < PASS_SCORE ? (texts.length > 1 ? L.notPassedPunct : L.notPassedPunctOne) : seenBefore ? L.seenKey : L.passed)));
    ctx.record({ kind: 'x.proof.punct', text: current.id, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra, retry: seenBefore });
    revealed.add(current.id);
    // A lesson counts only from the pass line: an empty check is not a passed lesson,
    // and a text whose key the learner has already seen trains but does not pass it.
    if (result.score >= PASS_SCORE && !seenBefore) ctx.complete();
  };
  resetBtn.onclick = start;
  start();

  return {
    dispose() {
      document.removeEventListener('keydown', onKey);
    },
    describe: () => `${current.title}: ${Object.values(answers).filter(Boolean).length} gaps filled${result ? `, score ${result.score}` : ''}`,
  };
}
