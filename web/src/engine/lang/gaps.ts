// Listening gaps (`lang.gaps`): a transcript with gaps on the words that
// carry the difficulty, usually weak forms (had, was, to, an) that are almost
// swallowed in natural speech. The gaps are marked in the text as [answer] or
// [answer|variant]. After checking, the full transcript with timings opens.

import { h } from '../../core/dom';
import { fmt, t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { mountPlayer, type Player } from '../audio/player';
import { checkGap } from './grade';
import { S } from './strings';
import './lang.css';

export interface GapsProps {
  course: string;
  clip: string;
  /** The transcript with gaps: "the train [had] just left". */
  text: string;
}

export interface Gap { answer: string; variants: string[] }

/** Split the authored text into plain parts and gaps. */
export function parseGaps(text: string): (string | Gap)[] {
  const out: (string | Gap)[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]/g)) {
    out.push(text.slice(last, m.index));
    const [answer, ...variants] = m[1].split('|').map((x) => x.trim());
    out.push({ answer, variants });
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return out.filter((x) => x !== '');
}

export function mountGaps(el: HTMLElement, p: GapsProps, ctx: WidgetCtx): Mounted {
  const parts = parseGaps(p.text);
  const inputs: { input: HTMLInputElement; gap: Gap }[] = [];
  let n = 0;
  const para = h('p.lang-gaps', { lang: 'en' }, ...parts.map((x) => {
    if (typeof x === 'string') return x;
    const input = h('input.lang-gap', { type: 'text', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', 'aria-label': t(fmt(S.gapLabel, { n: ++n })), size: Math.max(3, x.answer.length + 1) }) as HTMLInputElement;
    inputs.push({ input, gap: x });
    return input;
  }));
  const playerHost = h('div');
  const result = h('p', { 'aria-live': 'polite' });
  const check = h('button.btn.primary', { type: 'button' }, t(S.check)) as HTMLButtonElement;
  const reveal = h('button.btn.ghost', { type: 'button' }, t(S.showAnswers)) as HTMLButtonElement;
  const root = h('section.lang-trainer', {}, playerHost, para, h('div.tr-actions', {}, check, reveal), result);
  el.append(root);
  const player: Player = mountPlayer(playerHost, { course: p.course, clip: p.clip, transcript: 'hidden' });

  check.addEventListener('click', () => {
    let right = 0;
    for (const { input, gap } of inputs) {
      const r = checkGap(input.value, gap.answer, gap.variants);
      input.classList.toggle('lang-gap-ok', r === 'ok');
      input.classList.toggle('lang-gap-typo', r === 'typo');
      input.classList.toggle('lang-gap-err', r === 'wrong');
      input.title = r === 'typo' ? t(S.typo) : '';
      if (r === 'ok') right++;
    }
    ctx.record({ kind: 'x.lang.gaps', clip: p.clip, right, total: inputs.length });
    result.textContent = right === inputs.length ? t(S.gapsAll) : t(fmt(S.gapsLeft, { right, total: inputs.length }));
    if (right === inputs.length) ctx.complete();
  });
  reveal.addEventListener('click', () => {
    for (const { input, gap } of inputs) { input.value = gap.answer; input.classList.remove('lang-gap-err', 'lang-gap-typo'); input.classList.add('lang-gap-shown'); }
    ctx.complete();
  });
  return { dispose: () => { player.dispose(); root.remove(); }, describe: () => `Listening gaps: ${inputs.length}` };
}
