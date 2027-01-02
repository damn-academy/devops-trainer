// The things of the living models of module 10 that the shared library does
// not have: a memory cell that shows its word both as a number and as an
// instruction, the 32 bits of an instruction coloured by field (each bit can
// be tapped), a code listing with the line that runs next, and a column of
// stack words with the frames of the calls. Each kind draws itself from its
// state; the engine moves it between frames (engine/scene).

import { defineKind, lines, rect, txt, type Placed } from '../../../engine/scene';
import type { BitField } from './fields';
import './m10.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);

/** A memory cell: its address above, the word in hex, and what it means as an instruction and as a number. */
defineKind('m10-cell', {
  size: [100, 70],
  draw(o) {
    const kind = P<string>(o, 'kind', 'data');
    const st = o.state ?? '';
    const cls = `m10-cell m10-cell-${kind}${st === 'hot' ? ' m10-cell-hot' : st === 'write' ? ' m10-cell-write' : ''}`;
    const max = Math.max(8, Math.floor((o.w - 8) / 5.6));
    return [
      txt(2, 10, P(o, 'addr', ''), 'sc-t sc-t-tiny sc-t-muted sc-t-mono'),
      rect(0, 14, o.w, o.h - 14, cls, 5),
      txt(6, 29, P(o, 'hex', ''), 'sc-t sc-t-small sc-t-mono sc-t-strong'),
      lines(6, 43, P(o, 'insn', ''), max, 'sc-t sc-t-tiny sc-t-mono', 11),
      txt(6, o.h - 5, P(o, 'num', ''), 'sc-t sc-t-tiny sc-t-muted sc-t-mono'),
    ];
  },
});

export type { BitField } from './fields';

/** The 32 bits of a word, bit 31 on the left, in coloured fields named under them; each bit carries `data-tap="bit-N"`. */
defineKind('m10-bits', {
  size: [620, 64],
  draw(o) {
    const w = P<number>(o, 'word', 0) >>> 0;
    const fields = P<BitField[]>(o, 'fields', []);
    const hot = P<string>(o, 'hot', '');
    const cw = o.w / 32;
    const out: SVGElement[] = [];
    for (const f of fields) {
      const x = (31 - f.hi) * cw;
      const fw = (f.hi - f.lo + 1) * cw;
      out.push(rect(x + 1, 12, fw - 2, 26, `m10-f-${f.cls}${hot === f.name ? ' m10-f-hot' : ''}`, 3));
      out.push(lines(x + fw / 2, 50, f.name, Math.max(3, Math.floor(fw / 5.4)), 'sc-t sc-t-tiny', 11, 'middle'));
    }
    for (let b = 31; b >= 0; b--) {
      const x = (31 - b) * cw;
      const v = (w >>> b) & 1;
      const g = rect(x + 2, 14, cw - 4, 22, 'm10-bit', 2);
      g.setAttribute('data-tap', `bit-${b}`);
      out.push(g);
      const tx = txt(x + cw / 2, 30, String(v), `sc-t sc-t-small sc-t-mono${v ? ' m10-bit-1' : ''}`, 'middle');
      tx.setAttribute('data-tap', `bit-${b}`);
      out.push(tx);
      if (b === 31 || b === 0 || b % 8 === 7 || b % 8 === 0) out.push(txt(x + cw / 2, 9, String(b), 'sc-t sc-t-tiny sc-t-muted', 'middle'));
    }
    return out;
  },
});

/** A code listing: one line per row, the line that runs next highlighted (or marked as wrong). */
defineKind('m10-code', {
  size: [290, 240],
  draw(o) {
    const rows = P<string[]>(o, 'lines', []);
    const cur = P<number>(o, 'cur', -1);
    const bad = P<boolean>(o, 'bad', false);
    const lh = P<number>(o, 'lh', 16);
    const out: SVGElement[] = [rect(0, 0, o.w, o.h, 'm10-word', 6)];
    rows.forEach((r, i) => {
      if (i === cur) out.push(rect(2, 4 + i * lh, o.w - 4, lh, bad ? 'm10-line-bad' : 'm10-line-cur', 3));
      out.push(txt(6, 4 + i * lh + lh - 4, r, 'sc-t sc-t-tiny sc-t-mono'));
    });
    return out;
  },
});

export interface StackRow {
  addr: string;
  val: string;
  note?: string;
  fresh?: boolean;
}

/** A column of stack words, the highest address on top; sp points at its word; frames bracket the words of one call. */
defineKind('m10-stack', {
  size: [300, 240],
  draw(o) {
    const rows = P<StackRow[]>(o, 'rows', []);
    const sp = P<number>(o, 'sp', -1);
    const frames = P<{ from: number; to: number; label: string }[]>(o, 'frames', []);
    const lh = 18;
    const out: SVGElement[] = [];
    rows.forEach((r, i) => {
      const y = i * lh;
      out.push(txt(0, y + 13, r.addr, 'sc-t sc-t-tiny sc-t-muted sc-t-mono'));
      out.push(rect(74, y + 1, 96, lh - 2, r.fresh ? 'm10-word m10-word-new' : 'm10-word', 2));
      out.push(txt(78, y + 13, r.val, 'sc-t sc-t-tiny sc-t-mono'));
      if (r.note) out.push(txt(176, y + 13, r.note, 'sc-t sc-t-tiny'));
      if (i === sp) out.push(txt(o.w - 2, y + 13, '← sp', 'sc-t sc-t-small sc-t-strong', 'end'));
    });
    frames.forEach((f, k) => {
      const y1 = f.from * lh + 1, y2 = (f.to + 1) * lh - 1;
      out.push(rect(70, y1, 104, y2 - y1, `m10-frame-${k % 4}`, 3));
    });
    return out;
  },
});
