// fold.print (contract §2): the model's diagram as a printable sheet and its
// crease pattern at the real size of the sheet, to print and precrease
// through, or to download as SVG. Printing goes through a hidden frame, so
// the page itself stays as it is.

import { h, downloadFile } from '../../../core/dom';
import { bi, lang, t } from '../../../core/i18n';
import type { WidgetReg } from '../../../core/types';
import { paperName } from '../notation/symbols';
import { renderCreasePattern, renderSheet, SHEET_CSS } from '../notation/render';
import type { Timeline } from '../types';
import { loadTimeline, mountAsync, paperOf, svgBox } from './selfcheck';

interface PrintProps {
  model: string;
  alternative?: string;
  /** What to offer: the diagram, the crease pattern, or both (default). */
  show?: 'both' | 'diagram' | 'cp';
}

const L = {
  diagram: bi('Распечатать схему', 'Print the diagram'),
  cp: bi('Распечатать развёртку', 'Print the crease pattern'),
  svg: bi('Скачать развёртку (SVG)', 'Download the crease pattern (SVG)'),
  cpCaption: bi('Развёртка в натуральную величину: пунктир — долина, штрих с точками — гора. Положите лист на распечатку и продавите линии.', 'The crease pattern at full size: dashes are valleys, a dash with dots is a mountain. Lay the sheet on the printout and score the lines.'),
  paper: (cm: string, front: string, back: string) => bi(`Бумага: ${cm} см, лицевая сторона ${front}, изнанка ${back}.`, `Paper: ${cm} cm, ${front} front, ${back} back.`),
};

function paperLine(tl: Timeline): string {
  const p = tl.model.paper;
  const cm = `${p.sizeCm[0]}×${p.sizeCm[1]}`;
  const l = lang();
  const b = L.paper(cm, paperName(p.front)[l], paperName(p.back)[l]);
  return b[l];
}

/** A printable HTML document of the diagram. */
export function diagramDocument(tl: Timeline): string {
  const l = lang();
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><title>${t(tl.model.title)}</title><style>${SHEET_CSS}
body{font:11pt/1.4 var(--font-ui,system-ui,sans-serif);margin:12mm;color:#111}
h1{font-size:16pt;margin:0 0 4mm}.meta{margin:0 0 6mm}
@page{size:A4;margin:10mm}</style></head><body><h1>${t(tl.model.title)}</h1><p class="meta">${paperLine(tl)}</p>${renderSheet(tl, { lang: l, resolve: true })}</body></html>`;
}

/** The final crease pattern at the real size of the sheet. */
export function creasePatternSvg(tl: Timeline): string {
  return renderCreasePattern(tl.final, { ...paperOf(tl), resolve: true, cm: tl.model.paper.sizeCm[0], title: t(tl.model.title) });
}

function creasePatternDocument(tl: Timeline): string {
  return `<!doctype html><html lang="${lang()}"><head><meta charset="utf-8"><title>${t(tl.model.title)}</title><style>body{margin:0;display:grid;place-items:center;min-height:100vh}@page{size:A4;margin:10mm}p{font:10pt system-ui,sans-serif;max-width:170mm}</style></head><body>${creasePatternSvg(tl)}<p>${t(L.cpCaption)}</p></body></html>`;
}

/** Prints an HTML document through a hidden frame. */
export function printHtml(html: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  frame.srcdoc = html;
  frame.addEventListener('load', () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  });
  document.body.append(frame);
}

export const printWidget: WidgetReg = {
  id: 'fold.print',
  mount(el, props) {
    const p = props as PrintProps;
    const show = p.show ?? 'both';
    return mountAsync(el, async (root) => {
      const tl = await loadTimeline(p.model, p.alternative);
      const row = h('div', { class: 'fold-row' });
      if (show !== 'cp') {
        const b = h('button', { type: 'button', class: 'btn' }, t(L.diagram));
        b.addEventListener('click', () => printHtml(diagramDocument(tl)));
        row.append(b);
      }
      root.replaceChildren(h('p', {}, paperLine(tl)));
      if (show !== 'diagram') {
        const b = h('button', { type: 'button', class: 'btn' }, t(L.cp));
        b.addEventListener('click', () => printHtml(creasePatternDocument(tl)));
        const d = h('button', { type: 'button', class: 'btn' }, t(L.svg));
        d.addEventListener('click', () => downloadFile(`${tl.model.id.split('.').pop()}-crease-pattern.svg`, creasePatternSvg(tl), 'image/svg+xml'));
        row.append(b, d);
        const preview = svgBox(renderCreasePattern(tl.final, { ...paperOf(tl), size: 240, title: t(tl.model.title) }), 'fold-fig');
        root.append(preview, h('p', { class: 'fold-note' }, t(L.cpCaption)));
      }
      root.append(row);
    });
  },
};
