// Numbers of the module 3 models in both languages: a decimal comma in
// Russian, powers of ten with superscripts, Russian plural forms.

import { bi, type Bi } from '../../../../core/i18n';

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');

/** A number with `d` decimals: 1,5 in Russian, 1.5 in English; thousands apart with a thin space. */
export function num(x: number, d = 0, lg: 'ru' | 'en' = 'ru'): string {
  const s = x.toLocaleString(lg === 'ru' ? 'ru-RU' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  return lg === 'ru' ? s.replace(/\s/g, ' ') : s;
}

export const numBi = (x: number, d = 0): Bi => bi(num(x, d, 'ru'), num(x, d, 'en'));

/** 1,0·10¹⁰ and 1.0 × 10¹⁰. */
export function sci(x: number, lg: 'ru' | 'en', d = 1): string {
  if (x === 0) return '0';
  const sign = x < 0 ? '−' : '';
  const a = Math.abs(x);
  let e = Math.floor(Math.log10(a));
  let m = a / 10 ** e;
  if (Number(m.toFixed(d)) >= 10) { m /= 10; e += 1; }
  return `${sign}${num(m, d, lg)}${lg === 'ru' ? '·' : ' × '}10${sup(e)}`;
}

export const sciBi = (x: number, d = 1): Bi => bi(sci(x, 'ru', d), sci(x, 'en', d));

/** Russian plural form: 1 связь, 2 связи, 5 связей. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

export const enPl = (n: number, one: string, many: string): string => (n === 1 ? one : many);

/** A current with its unit: «1,6 мА», "1.6 mA". */
export function amps(I: number, lg: 'ru' | 'en'): string {
  const a = Math.abs(I);
  const [k, u] = a >= 1 ? [1, lg === 'ru' ? 'А' : 'A'] : a >= 1e-3 ? [1e3, lg === 'ru' ? 'мА' : 'mA'] : a >= 1e-6 ? [1e6, lg === 'ru' ? 'мкА' : 'μA'] : a >= 1e-9 ? [1e9, lg === 'ru' ? 'нА' : 'nA'] : [1e12, lg === 'ru' ? 'пА' : 'pA'];
  const v = I * (k as number);
  const d = Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2;
  return `${num(v, d, lg).replace(/^-/, '−')} ${u}`;
}
