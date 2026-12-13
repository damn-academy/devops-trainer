// proof.layout: the layout trainer. A story is set in a narrow column over
// several pages with fixed line breaks. The learner taps a line that carries
// a layout defect and names the defect; the check scores found defects
// (right kind 1, wrong kind 0.5) and lines marked without a defect, and every
// defect and every tempting correct break explains itself.

import { h } from '../../core/dom';
import { t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { arrowKeys, disputeButton, disputesFooter, PASS_SCORE, pct, precisionText } from './common';
import { DEFECT_KINDS, layoutById, LAYOUTS, STORY_KINDS, type DefectKind, type LayoutLine } from './layouts';
import { L } from './strings';
import './proof.css';

export interface LayoutProps {
  page?: string;
}

export interface LayoutScore {
  /** Per defect line: found with the right kind, found with another kind, or missed. */
  defects: { line: number; status: 'found' | 'wrong' | 'missed'; marked?: number; kind?: DefectKind }[];
  /** Marked lines that carry no defect. */
  extra: number[];
  recall: number;
  precision: number;
  score: number;
}

/** Score the learner's marks (line index → defect kind) against the defects of the page. */
export function scoreLayout(lines: readonly LayoutLine[], marks: ReadonlyMap<number, DefectKind>): LayoutScore {
  const used = new Set<number>();
  const defects: LayoutScore['defects'] = [];
  lines.forEach((ln, i) => {
    if (!ln.defect) return;
    const candidates = [i, ...(ln.also ?? [])].filter((k) => marks.has(k) && !used.has(k) && !(k !== i && lines[k].defect));
    const exact = candidates.find((k) => marks.get(k) === ln.defect);
    const k = exact ?? candidates[0];
    if (k === undefined) {
      defects.push({ line: i, status: 'missed' });
      return;
    }
    used.add(k);
    defects.push({ line: i, status: marks.get(k) === ln.defect ? 'found' : 'wrong', marked: k, kind: marks.get(k) });
  });
  // A defect that spans several lines (a river, a split) may be marked on each of them: the other marks of the same kind are not extra.
  const absorbed = new Set<number>();
  for (const d of defects) {
    if (d.status === 'missed') continue;
    const ln = lines[d.line];
    for (const k of [d.line, ...(ln.also ?? [])]) if (!used.has(k) && marks.get(k) === ln.defect && !lines[k].defect) absorbed.add(k);
  }
  const extra = [...marks.keys()].filter((k) => !used.has(k) && !absorbed.has(k)).sort((a, b) => a - b);
  const got = defects.reduce((s, d) => s + (d.status === 'found' ? 1 : d.status === 'wrong' ? 0.5 : 0), 0);
  const recall = defects.length ? got / defects.length : 1;
  const judged = used.size + extra.length;
  const precision = judged ? got / judged : 1;
  return { defects, extra, recall, precision, score: Math.round(100 * recall * precision) };
}

export function mountLayout(root: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as LayoutProps;
  const layout = layoutById(props.page ?? '') ?? LAYOUTS[0];
  const lines = layout.pages.flat();
  const marks = new Map<number, DefectKind>();
  let active: number | null = null;
  let result: LayoutScore | null = null;

  const box = h('div.pf');
  const pagesEl = h('div.ly-pages');
  const palette = h('div.pf-tools');
  const out = h('div.pf-result', { 'aria-live': 'polite' });
  const checkBtn = h('button.btn', { type: 'button' }, t(L.check)) as HTMLButtonElement;
  const resetBtn = h('button.btn.ghost', { type: 'button' }, t(L.layoutReset)) as HTMLButtonElement;
  const footer = disputesFooter();
  box.append(h('p.pf-title', {}, t(layout.title)), h('p.pf-howto', {}, t(L.howtoLayout)), pagesEl, palette, h('div.pf-actions', {}, checkBtn, resetBtn), out, footer);
  root.append(box);

  const kindTitle = (k: DefectKind) => t(DEFECT_KINDS.find((d) => d.id === k)!.title);

  let back: number | null = null;
  const draw = () => {
    let n = 0;
    pagesEl.replaceChildren(...layout.pages.map((page, pi) => h('div.ly-page', {},
      // A page with its own printed folio needs no label of the proof sheet, which would read as a second number.
      page.some((ln) => ln.role === 'folio') ? null : h('p.ly-folio', {}, `${t(L.pageWord)} ${pi + 1}`),
      ...page.map((ln) => {
        const i = n++;
        const cls = ['ly-line'];
        if (ln.role) cls.push(`ly-r-${ln.role}`);
        if (ln.indent) cls.push('ly-indent');
        if (ln.end) cls.push('ly-end');
        if (active === i) cls.push('ly-active');
        if (marks.has(i)) cls.push('ly-marked');
        if (result) {
          const d = result.defects.find((x) => x.line === i || x.marked === i);
          if (d) cls.push(`ly-${d.status}`);
          else if (result.extra.includes(i)) cls.push('ly-extra');
        }
        const label = marks.has(i) ? h('span.ly-tag', {}, kindTitle(marks.get(i)!)) : null;
        const el = h(`button.${cls.join('.')}`, { type: 'button', 'aria-pressed': String(marks.has(i)), 'data-line': String(i) }, h('span.ly-text', {}, ln.t), label);
        el.onclick = () => {
          if (result) {
            active = active === i ? null : i;
            draw();
            return;
          }
          active = active === i ? null : i;
          draw();
          if (active !== null) (palette.querySelector('.ly-kinds button') as HTMLElement | null)?.focus({ preventScroll: true });
        };
        return el;
      }))));
    drawPalette();
    if (back !== null) { (pagesEl.querySelector(`[data-line="${back}"]`) as HTMLElement | null)?.focus({ preventScroll: true }); back = null; }
  };

  const drawPalette = () => {
    palette.replaceChildren();
    if (active === null) return;
    const i = active;
    const ln = lines[i];
    if (result) {
      // After the check a tap on a line explains it.
      const d = result.defects.find((x) => x.line === i || x.marked === i);
      const own = d ? lines[d.line] : ln;
      const text = own.why ? t(own.why) : t(L.lineOk);
      palette.append(h('p.pf-sel', {}, `«${ln.t}»`), h('p', {}, (own.defect ? `${kindTitle(own.defect)}. ` : '') + text));
      return;
    }
    palette.append(
      h('p.pf-sel', {}, `${t(L.lineSelected)}: «${ln.t}»`),
      arrowKeys(h('div.pf-quick.ly-kinds', {}, ...DEFECT_KINDS.filter((k) => (layout.kinds ?? STORY_KINDS).includes(k.id)).map((k) => h(`button.btn.small.pf-q${marks.get(i) === k.id ? '.on' : ''}`, { type: 'button', onclick: () => { marks.set(i, k.id); active = null; back = i; draw(); } }, t(k.title))))),
      h('div.pf-row', {},
        marks.has(i) ? h('button.btn.small.ghost', { type: 'button', onclick: () => { marks.delete(i); active = null; back = i; draw(); } }, t(L.unmark)) : null,
        h('button.btn.small.ghost', { type: 'button', onclick: () => { active = null; back = i; draw(); } }, t(L.close))),
    );
  };

  checkBtn.onclick = () => {
    result = scoreLayout(lines, marks);
    active = null;
    checkBtn.disabled = true;
    draw();
    const rows = [
      ...result.defects.map((d) => {
        const ln = lines[d.line];
        const label = d.status === 'found' ? L.layoutFound : d.status === 'wrong' ? L.layoutWrongKind : L.missed;
        return h(`li.pf-item.pf-${d.status}`, {},
          h('strong', {}, t(label)), `: «${ln.t}» · ${kindTitle(ln.defect!)}`,
          d.status === 'wrong' ? ` (${t(L.yours)}: ${kindTitle(d.kind!)})` : '',
          h('br'), h('span.small', {}, t(ln.why!)),
          d.status !== 'found' ? disputeButton({ exercise: `proof.layout:${layout.id}`, textId: layout.id, itemId: `line${d.line}`, shown: ln.t, learner: d.kind ?? '', expected: ln.defect! }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.()) : null);
      }),
      ...result.extra.map((i) => h('li.pf-item.pf-extra', {},
        h('strong', {}, t(L.layoutNoDefect)), `: «${lines[i].t}»`,
        h('br'), h('span.small', {}, lines[i].why ? t(lines[i].why!) : t(L.lineOk)),
        disputeButton({ exercise: `proof.layout:${layout.id}`, textId: layout.id, itemId: `line${i}`, shown: lines[i].t, learner: marks.get(i)!, expected: '' }, () => (footer as HTMLElement & { redraw?: () => void }).redraw?.()))),
    ];
    out.replaceChildren(
      h('p.pf-score', {}, h('strong', {}, `${t(L.score)}: ${result.score}`), ' · ', `${t(L.recall)}: ${String(Math.round(result.recall * result.defects.length * 10) / 10).replace('.', t(L.decimalSep))} / ${result.defects.length} (${pct(result.recall)})`, ' · ', `${t(L.precision)}: ${precisionText(result.precision, marks.size, t(L.noChanges))}`),
      h('ul.pf-items', {}, ...rows),
      h('p.small', {}, `${t(L.legendLayout)} ${t(L.halfPoint)}`),
      h('p.small.muted', {}, t(L.scoreHow)),
      h('p', {}, t(result.score >= PASS_SCORE ? L.passed : L.notPassedLayout)),
    );
    ctx.record({ kind: 'x.proof.layout', text: layout.id, score: result.score, recall: result.recall, precision: result.precision, extra: result.extra.length });
    if (result.score >= PASS_SCORE) ctx.complete();
  };
  resetBtn.onclick = () => { marks.clear(); active = null; result = null; out.replaceChildren(); checkBtn.disabled = false; draw(); };
  draw();

  return {
    dispose() {},
    describe: () => `${t(layout.title)}: ${marks.size} lines marked${result ? `, score ${result.score}` : ''}`,
  };
}
