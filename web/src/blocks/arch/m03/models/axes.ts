// Tick labels for the plots of module 3. The plane engine picks one number
// step for both axes, which hides the numbers of one axis when the axes have
// very different ranges (kelvins against a logarithm); these plots switch the
// engine's numbers off and put their own labels at the ticks as plane items.

import type { PlaneItem } from '../../../../engine/scene';
import { num } from './fmt';
import { lang } from '../../../../core/i18n';

export function tickLabels(x: [number, number], y: [number, number], xs: number[], ys: number[], digits = 0): PlaneItem[] {
  const lg = lang() as 'ru' | 'en';
  const dx = (x[1] - x[0]) * 0.012, dy = (y[1] - y[0]) * 0.045;
  return [
    ...xs.map((v): PlaneItem => ({ t: 'label', at: [v - dx * 2, y[0] + dy], text: num(v, digits, lg), fam: 'muted' })),
    ...ys.map((v): PlaneItem => ({ t: 'label', at: [x[0] + dx, v], text: num(v, digits, lg), fam: 'muted' })),
  ];
}
