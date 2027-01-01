// Small helpers of module 1: milliseconds in both languages and the
// registration of a living scene as an explainer of the course arch.

import { bi, type Bi } from '../../../core/i18n';
import type { ExplainerReg } from '../../../core/types';
import { mountScene, type Scene } from '../../deep/explainers/kit';

const NB = '\u00a0';

/** A number with one decimal in each language: «27,7» and "27.7". */
export const dec = (x: number, digits = 1): Bi => {
  const s = (Math.round(x * 10 ** digits) / 10 ** digits).toFixed(digits);
  return bi(s.replace('.', ','), s);
};

/** Milliseconds with one decimal and a non-breaking space: «27,7 мс», "27.7 ms". */
export const ms = (x: number): Bi => {
  const d = dec(x);
  return bi(`${d.ru}${NB}мс`, `${d.en}${NB}ms`);
};

/** Volts with one decimal: «4,2 В», "4.2 V". */
export const volts = (x: number): Bi => {
  const d = dec(x);
  return bi(`${d.ru}${NB}В`, `${d.en}${NB}V`);
};

/** A scene of the deep kit (deep/explainers/kit.ts) as an explainer of the course arch. */
export function scene<S>(sc: Scene<S>, concepts?: string[]): ExplainerReg {
  return { id: sc.id, title: sc.title, block: 'arch', summary: sc.summary, ...(concepts ? { concepts } : {}), mount: (el, ctx) => mountScene(sc, el, ctx) };
}
