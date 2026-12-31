// Drawing helpers shared by the living models of csintro module 2.
import { bi, fmt, type Bi } from '../../../../core/i18n';

import { s } from '../../../../core/dom';

export function circle(cx: number, cy: number, r: number, cls = ''): SVGElement {
  return s('circle', { cx, cy, r, class: cls });
}

/** A lamp: a bulb that glows when the bit is 1. */
export function lamp(cx: number, cy: number, on: boolean, r = 14): SVGElement[] {
  return on ? [circle(cx, cy, r + 6, 'cs-glow'), circle(cx, cy, r, 'cs-lamp-on')] : [circle(cx, cy, r, 'cs-lamp-off')];
}

/** The bits of `v`, `n` of them, most significant first. */
export const bitsOf = (v: number, n: number): number[] => Array.from({ length: n }, (_, k) => (v >> (n - 1 - k)) & 1);

/** `fmt` for templates whose values are themselves in both languages. */
export function fb(tpl: Bi, vars: Record<string, string | number | Bi>): Bi {
  const pick = (l: 'ru' | 'en') => Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v[l] : v]));
  return { ru: fmt(bi(tpl.ru, tpl.ru), pick('ru')).ru, en: fmt(bi(tpl.en, tpl.en), pick('en')).en };
}
