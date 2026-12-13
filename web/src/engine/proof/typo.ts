// proof.typo: the typography trainer. The clean text is turned into a
// typewriter version (straight quotes, hyphens, three dots, ordinary
// spaces); typograf with the house rules gives the reference. Every quote,
// hyphen, dot run and space is a slot: the learner taps it and picks a
// character; the check compares each slot with the reference.

import { clear, h, put } from '../../core/dom';
import { t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { scoreSlots, type SlotScore } from '../refcompare/gaps';
import { buildTypoExercise, degrade, SLOT_OPTIONS, slotAccept, slotRule, typografReference, type TypoExercise, type TypoPiece } from '../textkit/typography';
import { attemptKey, loadAttempt, rescore, restoredMarks, saveAttempt, settle, textHash } from './attempts';
import { arrowKeys, disputeButton, disputesFooter, PASS_SCORE, pct, pickTexts, precisionText, ruleTitle, textHeader, type TextProps } from './common';
import { L } from './strings';
import { ruleMatches } from '../textkit/rules';
import './proof.css';

export interface TypoProps extends TextProps {
  /** Use only the first N paragraphs of the text. */
  paragraphs?: number;
  /**
   * Only slots of these rules (codes or prefixes, as in `slotRule`) are
   * exercised; the others are shown already set, so that a lesson does not
   * test what a later lesson teaches.
   */
  rules?: string[];
}

const visible = (s: string, inv: boolean) => {
  if (s === ' ') return inv ? '⍽' : ' ';
  if (s === ' ') return inv ? '·' : ' ';
  return s;
};

const NAMES: Record<string, () => string> = { ' ': () => t(L.space), ' ': () => t(L.nbsp), '-': () => t(L.hyphenName), '–': () => t(L.enDashName), '—': () => t(L.emDashName), '−': () => t(L.minusName), '…': () => t(L.ellipsisName), '...': () => t(L.dotsName) };
const optionLabel = (s: string) => NAMES[s]?.() ?? s;
const optionButton = (s: string) => (NAMES[s] && s.trim() ? `${s} ${NAMES[s]()}` : optionLabel(s));

const LIST_MAX = 30;

/** Wrap a slot that is not a space together with the letters touching it, so a line never breaks inside a word. */
function keepWords(para: HTMLElement): void {
  const nodes = [...para.childNodes];
  const glued = (n: Node | undefined) => n instanceof HTMLElement && n.classList.contains('ty-slot') && !n.classList.contains('ty-space');
  for (let i = 0; i < nodes.length; i++) {
    if (!glued(nodes[i])) continue;
    let a = i;
    let b = i;
    while (glued(nodes[b + 1]) || (nodes[b + 1]?.nodeType === 3 && glued(nodes[b + 2]) && !/\s/.test(nodes[b + 1].textContent!))) b++;
    const word = h('span.ty-word');
    const prev = nodes[a - 1];
    const next = nodes[b + 1];
    para.insertBefore(word, nodes[a]);
    if (prev?.nodeType === 3) {
      const m = /\S+$/.exec(prev.textContent!);
      if (m) { prev.textContent = prev.textContent!.slice(0, m.index); word.append(m[0]); }
    }
    for (let k = a; k <= b; k++) word.append(nodes[k]);
    if (next?.nodeType === 3) {
      const m = /^\S+/.exec(next.textContent!);
      if (m) { next.textContent = next.textContent!.slice(m[0].length); word.append(m[0]); }
    }
    i = b;
  }
}

export function mountTypo(root: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as TypoProps;
  // A text without quotes, dashes or ellipses has nothing to typeset: it would score 100 untouched.
  // A text with its own typography is its own reference and always has something to set.
  const texts = pickTexts(props, (x) => x.typography === 'own' || /[«»„“—…’]/.test(x.text));
  const key = attemptKey(ctx, 'proof.typo');
  let saved = loadAttempt<Record<string, string>>(key);
  let current = texts.find((x) => x.id === saved?.textId) ?? texts[0];
  let ex: TypoExercise | null = null;
  let shown = '';
  let refocus: string | null = null;
  let answers: Record<string, string> = {};
  let active: string | null = null;
  let result: SlotScore | null = null;
  let inv = false;
  let gen = 0;

  const box = h('div.pf');
  const head = h('div');
  const toggle = h('input', { type: 'checkbox' }) as HTMLInputElement;
  const text = h('div.pf-text.ty');
  const palette = h('div.pf-tools');
  const out = h('div.pf-result', { 'aria-live': 'polite' });
  const notice = h('p.pf-notice', { role: 'status' });
  const checkBtn = h('button.btn', { type: 'button' }, t(L.check)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button' }, t(L.reset)) as HTMLButtonElement;
  const nextBtn = texts.length > 1 ? (h('button.btn.ghost', { type: 'button', onclick: () => { current = texts[(texts.indexOf(current) + 1) % texts.length]; void start(); } }, t(L.anotherText)) as HTMLButtonElement) : null;
  const footer = disputesFooter();
  const credit = h('p.small.muted.pf-credit');
  box.append(head, h('p.pf-howto', {}, props.rules?.length ? `${t(L.howtoTypoScoped)} ${t(L.typoScope)}` : t(L.howtoTypo)), h('label.pf-toggle', {}, toggle, ' ', t(L.invisibles)), notice, text, palette, h('div.pf-actions', {}, checkBtn, resetBtn, nextBtn), out, footer, credit);
  root.append(box);
  toggle.onchange = () => { inv = toggle.checked; draw(); };

  const start = async () => {
    const my = ++gen;
    answers = {};
    active = null;
    result = null;
    out.replaceChildren();
    checkBtn.disabled = true;
    head.replaceChildren(textHeader(texts, current, (id) => { current = texts.find((x) => x.id === id)!; void start(); }));
    text.replaceChildren(h('p.muted', {}, t(L.loading)));
    credit.textContent = t(current.typography === 'own' ? L.ownReference : L.typoCredit);
    const paras = current.text.split(/\n{2,}/);
    const clean = paras.slice(0, props.paragraphs ?? paras.length).join('\n\n');
    const rawText = degrade(clean);
    // A course text that teaches typography is set by hand and is the reference itself; other texts get typograf's.
    const reference = current.typography === 'own' ? clean : await typografReference(rawText);
    if (my !== gen) return;
    ex = buildTypoExercise(rawText, reference);
    shown = rawText;
    checkBtn.disabled = false;
    notice.replaceChildren();
    // The saved work on this text comes back once, after a reload.
    const back = restoredMarks(saved, current.id, 0, rawText);
    const before = saved?.checked ? saved.score : undefined;
    saved = undefined;
    if (back && Object.keys(back).length) {
      answers = { ...back };
      notice.textContent = t(L.restored);
    }
    draw();
    if (back && before !== undefined) check(before);
    else persist();
  };

  const persist = () => { if (ex) saveAttempt(key, { textId: current.id, attempt: 0, hash: textHash(shown), marks: answers, checked: !!result, score: result?.score }); };

  const slot = (p: Extract<TypoPiece, { t: 'slot' }>) => answers[p.id] ?? p.raw;

  /** The text right before and right after a slot (slots next to it count as their expected characters). */
  const around = (id: string): [string, string] => {
    const i = ex!.pieces.findIndex((p) => p.t === 'slot' && p.id === id);
    const piece = (p: TypoPiece) => (p.t === 'text' ? p.text : p.t === 'slot' ? ex!.expected[p.id] : '\n');
    return [ex!.pieces.slice(Math.max(0, i - 2), i).map(piece).join(''), ex!.pieces.slice(i + 1, i + 3).map(piece).join('')];
  };
  const ruleOf = (p: Extract<TypoPiece, { t: 'slot' }>) => slotRule(p.kind, ex!.expected[p.id], ...around(p.id));
  const inScope = (p: Extract<TypoPiece, { t: 'slot' }>) => !props.rules?.length || ruleMatches(ruleOf(p), props.rules);

  const draw = () => {
    if (!ex) return;
    const paras: HTMLElement[] = [h('p.tm-p')];
    for (const p of ex.pieces) {
      if (p.t === 'para') paras.push(h('p.tm-p'));
      else if (p.t === 'text') paras[paras.length - 1].append(p.text);
      else if (!inScope(p)) {
        // A character of another lesson is set already and is not a slot.
        const v = ex.expected[p.id];
        paras[paras.length - 1].append(inv && (v === ' ' || v === '\u00A0') ? h('span.ty-fixed', {}, visible(v, true)) : v);
      } else {
        const v = slot(p);
        const st = result?.slots.find((s) => s.id === p.id)?.status;
        const cls = ['ty-slot', `ty-${p.kind}`];
        if (v === ' ') cls.push('ty-nbsp');
        if (active === p.id) cls.push('gp-active');
        if (st && st !== 'empty') cls.push(`gp-${st}`);
        const el = h(`button.${cls.join('.')}`, { type: 'button', 'aria-label': optionLabel(v) }, visible(v, inv || (!!st && st !== 'empty' && (p.kind === 'space'))));
        if (st === 'missed' || st === 'wrong') el.title = `${t(L.expected)}: ${optionLabel(ex.expected[p.id])}`;
        el.dataset.slot = p.id;
        el.onclick = () => {
          if (result) {
            palette.replaceChildren(h('p.pf-sel', {}, `${t(L.expected)}: ${optionLabel(ex!.expected[p.id])} · ${t(L.yours)}: ${optionLabel(v)} · ${t(L.rule)}: ${ruleTitle(ruleOf(p))}`));
            return;
          }
          active = active === p.id ? null : p.id;
          draw();
          // The palette takes the focus, so the keyboard reaches the options at once.
          if (active) (palette.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
        };
        paras[paras.length - 1].append(el);
      }
    }
    for (const para of paras) keepWords(para);
    text.replaceChildren(...paras);
    if (refocus) { (text.querySelector(`[data-slot="${refocus}"]`) as HTMLElement | null)?.focus({ preventScroll: true }); refocus = null; }
    palette.replaceChildren();
    const piece = ex.pieces.find((p): p is Extract<TypoPiece, { t: 'slot' }> => p.t === 'slot' && p.id === active);
    if (piece && !result) {
      palette.append(
        h('p.pf-sel', {}, t(L.palette)),
        arrowKeys(h('div.pf-quick', {}, ...SLOT_OPTIONS[piece.kind].map((o) => h(`button.btn.small.pf-q${slot(piece) === o ? '.on' : ''}`, { type: 'button', onclick: () => { answers[piece.id] = o; refocus = piece.id; active = null; persist(); draw(); } }, optionButton(o))))),
        h('div.pf-row', {}, h('button.btn.small.ghost', { type: 'button', onclick: () => { active = null; draw(); } }, t(L.close))),
      );
    }
  };

  /** A few words around a slot, with the slot marked, for the result list. */
  const contextOf = (id: string) => {
    let before = '';
    let after = '';
    let found = false;
    for (const p of ex!.pieces) {
      const piece = p.t === 'para' ? ' ' : p.t === 'text' ? p.text : visible(slot(p), true);
      if (p.t === 'slot' && p.id === id) found = true;
      else if (found) after += piece;
      else before += piece;
      if (found && after.length > 16) break;
    }
    const v = ex!.pieces.find((p): p is Extract<TypoPiece, { t: 'slot' }> => p.t === 'slot' && p.id === id)!;
    return h('span.pf-ctx', {}, `…${before.slice(-16)}`, h('mark', {}, visible(v.raw, true)), `${after.slice(0, 16)}…`);
  };

  /** `before` is the score of a restored checked attempt: the check is then a re-score against today's reference. */
  const check = (before?: number) => {
    if (!ex) return;
    const slots = ex.pieces.filter((p): p is Extract<TypoPiece, { t: 'slot' }> => p.t === 'slot' && inScope(p));
    // The school way of nesting quotes («…«…»…») is one finding, not two: once the opening inner quote is
    // counted wrong for it, the matching closing guillemet of the same pair is not counted again.
    const school = new Set<string>();
    const open: string[] = [];
    for (const p of slots) {
      if (p.kind !== 'quote') continue;
      if (ex.expected[p.id] === '„') open.push(p.id);
      else if (ex.expected[p.id] === '“') {
        const o = open.pop();
        if (o && answers[o] === '«' && answers[p.id] === '»') school.add(p.id);
      }
    }
    result = scoreSlots(slots.map((p) => ({ id: p.id, expected: ex!.expected[p.id], accept: school.has(p.id) ? [ex!.expected[p.id], '»'] : slotAccept(ex!.expected[p.id], ...around(p.id)), original: p.raw })), answers);
    const schoolOpen = new Set(slots.filter((p) => p.kind === 'quote' && ex!.expected[p.id] === '„' && answers[p.id] === '«').map((p) => p.id));
    active = null;
    checkBtn.disabled = true;
    draw();
    persist();
    const re = rescore(before, result.score, `proof.typo:${current.id}`, undefined, new Set(result.slots.filter((x) => x.status === 'missed' || x.status === 'wrong' || x.status === 'extra').map((x) => `slot:${x.id}`)));
    if (re) {
      settle(re);
      notice.textContent = t(re.accepted.length ? L.disputeAccepted : L.rescored).replace('{before}', String(re.before)).replace('{after}', String(re.after));
    }
    const wrong = result.slots.filter((s) => s.status === 'missed' || s.status === 'wrong' || s.status === 'extra');
    const need = slots.filter((p) => ex!.expected[p.id] !== p.raw).length;
    const got = result.slots.filter((s) => s.status === 'correct' && ex!.expected[s.id] !== slots.find((p) => p.id === s.id)!.raw).length;
    clear(out);
    put(out,
      h('p.pf-score', {}, h('strong', {}, `${t(L.score)}: ${result.score}`), ' · ', `${t(L.correct)}: ${got} / ${need} (${pct(result.recall)})`, ' · ', `${t(L.precision)}: ${precisionText(result.precision, result.put, t(L.noChanges))}`),
      ex.disagreements.length ? h('p.small.muted', {}, `${t(L.houseStyle)}: ${ex.disagreements.length}`) : null,
      wrong.length
        ? h('ul.pf-items', {}, ...wrong.slice(0, LIST_MAX).map((s) => {
            const p = slots.find((x) => x.id === s.id)!;
            return h('li.pf-item', { 'data-status': s.status }, contextOf(s.id), ` ${t(L.expected)}: ${optionLabel(ex!.expected[s.id])} · ${t(L.yours)}: ${optionLabel(s.learner)} `,
              h('br'), h('span.small', {}, `${t(L.rule)}: ${ruleTitle(ruleOf(p))}`),
              schoolOpen.has(s.id) ? [h('br'), h('span.small', {}, t(L.schoolQuotes))] : null,
              disputeButton({ exercise: `proof.typo:${current.id}`, place: `slot:${s.id}`, textId: current.id, itemId: s.id, shown: p.raw, learner: s.learner, expected: ex!.expected[s.id] }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.()));
          }))
        : null,
      wrong.length > LIST_MAX ? h('p.small.muted', {}, t(L.moreErrors).replace('{n}', String(LIST_MAX))) : null,
      h('p.small', {}, t(L.legendTypo)),
      h('p.small.muted', {}, t(L.scoreHow)),
      h('p', {}, t(result.score >= PASS_SCORE ? L.passed : L.notPassed)),
    );
    if (before !== undefined && !re) return;
    ctx.record({ kind: 'x.proof.typo', text: current.id, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra });
    if (result.score >= PASS_SCORE) ctx.complete();
  };
  checkBtn.onclick = () => check();
  resetBtn.onclick = () => void start();
  void start();

  return {
    dispose() {
      gen++;
    },
    describe: () => `${current.title}: typography${result ? `, score ${result.score}` : ''}`,
  };
}
