// @vitest-environment jsdom
// Every structural diagram: unique ids, a label and a card on every element,
// edges between existing nodes, everything inside the figure, labels that fit
// their boxes, both languages filled in, and a mount that draws every part.
import { describe, expect, it } from 'vitest';
import type { Bi } from '../../../core/i18n';
import { cardFor, mountDiagram, nodeText } from './engine/render';
import { isEdge, type NodeItem } from './engine/types';
import { diagrams, specs } from './index';

const both = (b: Bi | string | undefined) => (typeof b === 'string' ? b.trim().length > 0 : !!b && b.ru.trim().length > 0 && b.en.trim().length > 0);
const str = (b: Bi | string | undefined, l: 'ru' | 'en') => (typeof b === 'string' ? b : b?.[l] ?? '');

describe('structural diagrams', () => {
  it('have unique ids across the course', () => {
    const ids = specs.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^deep\.d\.[a-z0-9-]+$/);
    expect(diagrams.map((d) => d.id)).toEqual(ids);
  });

  for (const spec of specs) {
    describe(spec.id, () => {
      const nodes = new Map(spec.items.filter((i) => !isEdge(i)).map((i) => [i.id, i as NodeItem]));

      it('has a title, a summary and unique element ids', () => {
        expect(both(spec.title) && both(spec.summary)).toBe(true);
        const ids = spec.items.map((i) => i.id);
        expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
      });

      it('gives every element a label and a card, and has no orphan texts', () => {
        const problems: string[] = [];
        for (const it of spec.items) {
          const tx = spec.text[it.id];
          if (!tx) { problems.push(`${it.id}: no text`); continue; }
          if (!both(tx.label)) problems.push(`${it.id}: empty label`);
          if (tx.sub !== undefined && !both(tx.sub)) problems.push(`${it.id}: empty sub`);
          if (tx.cardOf) {
            const owner = spec.text[tx.cardOf];
            if (!owner || owner.cardOf) problems.push(`${it.id}: cardOf ${tx.cardOf} is not a card`);
            if (tx.what || tx.who || tx.see) problems.push(`${it.id}: both own card and cardOf`);
          }
          const c = cardFor(spec, it.id);
          if (!c || !both(c.what)) problems.push(`${it.id}: card has no “what”`);
          if (c && !both(c.who)) problems.push(`${it.id}: card has no “who”`);
          if (!c?.see?.length || c.see.some((x) => !x.trim())) problems.push(`${it.id}: card has no command or file`);
        }
        const used = new Set(spec.items.map((i) => i.id));
        for (const key of Object.keys(spec.text)) {
          const referenced = Object.values(spec.text).some((t) => t.cardOf === key);
          if (!used.has(key) && !referenced) problems.push(`${key}: text without element`);
        }
        expect(problems).toEqual([]);
      });

      it('joins edges to existing nodes and uses declared layers', () => {
        const layers = new Set((spec.layers ?? []).map((l) => l.id));
        const problems: string[] = [];
        for (const it of spec.items) {
          if (isEdge(it)) {
            if (!nodes.has(it.from)) problems.push(`${it.id}: from ${it.from}`);
            if (!nodes.has(it.to)) problems.push(`${it.id}: to ${it.to}`);
          }
          if (it.layer && !layers.has(it.layer)) problems.push(`${it.id}: layer ${it.layer}`);
          if (it.notLayer && !layers.has(it.notLayer)) problems.push(`${it.id}: notLayer ${it.notLayer}`);
        }
        for (const l of spec.layers ?? []) if (!both(l.label)) problems.push(`layer ${l.id}: label`);
        expect(problems).toEqual([]);
      });

      it('keeps every node inside the figure and every label inside its node', () => {
        const problems: string[] = [];
        for (const n of nodes.values()) {
          if (n.x < 0 || n.y < 0 || n.x + n.w > spec.width || n.y + n.h > spec.height) problems.push(`${n.id}: outside the viewBox`);
          const tx = spec.text[n.id];
          if (!tx) continue;
          const kind = n.kind ?? 'box';
          for (const l of ['ru', 'en'] as const) {
            const { maxL, maxS, lLines, sLines, blockH } = nodeText(n, str(tx.label, l), str(tx.sub, l));
            const long = [...lLines.filter((x) => x.length > maxL), ...sLines.filter((x) => x.length > maxS)];
            if (long.length) problems.push(`${n.id} [${l}]: too wide: ${long.join(' | ')}`);
            const height = blockH + (kind === 'group' ? 0 : 6);
            if (kind !== 'group' && height > n.h) problems.push(`${n.id} [${l}]: too tall (${Math.round(height)} > ${n.h})`);
          }
        }
        expect(problems).toEqual([]);
      });

      it('mounts: every element is drawn, focusable and opens its card', () => {
        const host = document.createElement('div');
        document.body.append(host);
        const m = mountDiagram(host, spec);
        // turn every layer on once, so layered parts are checked too
        for (const b of host.querySelectorAll<HTMLButtonElement>('.dg-layer')) if (b.getAttribute('aria-pressed') !== 'true') b.click();
        for (const it of spec.items) {
          const els = host.querySelectorAll(`[data-id="${it.id}"]`);
          expect(els.length, it.id).toBeGreaterThan(0);
          const focusable = [...els].find((e) => e.getAttribute('tabindex') === '0');
          expect(focusable, `${it.id} focusable`).toBeTruthy();
        }
        const first = host.querySelector('.dg-item[tabindex="0"]')!;
        first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const card = host.querySelector('.dg-card') as HTMLElement;
        expect(card.hidden).toBe(false);
        expect(card.querySelector('code')).toBeTruthy();
        expect(m.describe?.()).toContain(str(spec.title, 'ru').slice(0, 10));
        m.dispose();
        host.remove();
      });
    });
  }
});
