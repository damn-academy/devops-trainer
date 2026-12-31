// Concepts of module 6 «Коробки и вещи, которыми пользуются» (plan §6, М6).
// Each is introduced by exactly one lesson of this module; index.ts of the
// course appends M06_CONCEPTS to the course list.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M06_CONCEPTS: Concept[] = [
  c(
    'origami.masu',
    'origami.masu',
    ['масу', 'masu'],
    [
      'Масу — традиционная японская коробка без клея, которую складывают из одного квадрата: сначала «блинчик», затем складки к центру, а потом стенки поднимают и запирают загнутыми уголками. Название повторяет имя деревянной меры для риса, на которую коробка похожа.',
      'A masu is a traditional Japanese box folded from one square without glue: first a blintz, then creases to the centre, then the walls are raised and locked with the folded-in corners. The name is that of the wooden rice measure the box resembles.',
    ],
    { ru: ['масу'], en: ['masu box'] },
  ),
  c(
    'origami.box-lid-scaling',
    'origami.masu',
    ['крышка из большего листа', 'lid from a larger sheet'],
    [
      'Крышку коробки складывают точно так же, как саму коробку, но из листа чуть большего размера. Прибавка нужна потому, что стенки коробки состоят из нескольких слоёв бумаги: снаружи коробка шире, чем расстояние между её складками, а внутри крышка уже.',
      'A box lid is folded exactly like the box itself, but from a slightly larger sheet. The extra size is needed because the walls are made of several layers of paper: on the outside the box is wider than the distance between its creases, and on the inside the lid is narrower.',
    ],
  ),
  c(
    'origami.box-size-formula',
    'origami.box-size',
    ['формула размера масу', 'masu size formula'],
    [
      'Для масу с дном шириной b и высотой стенок h нужен квадрат со стороной √2 · (b + 2h). Обычная масу получается, когда стенки складывают к центру, и тогда h = b / 2, дно равно S / (2√2), а высота равна S / (4√2), где S — сторона листа.',
      'A masu with a floor of width b and walls of height h needs a square of side √2 · (b + 2h). The ordinary masu comes out when the edges are folded to the centre: then h = b / 2, the floor is S / (2√2) and the height is S / (4√2), where S is the side of the sheet.',
    ],
  ),
  c(
    'origami.tato',
    'origami.tato',
    ['тато', 'tato'],
    [
      'Тато — плоский сложенный кошелёк или конверт, который запирается без клея: каждый клапан ложится на соседний, а последний заправляют под первый, и замок держит сам себя. Название идёт от японского слова «татогами», так в Японии называют сложенную бумажную обёртку.',
      'A tato is a flat folded purse or envelope that locks without glue: each flap lies on the next one, the last is tucked under the first, and the lock holds itself. The name comes from the Japanese word tatōgami, a folded paper wrapper.',
    ],
    { ru: ['тато'], en: ['tato'] },
  ),
  c(
    'origami.divider',
    'origami.dividers',
    ['перегородка', 'divider'],
    [
      'Перегородка — отдельная сложенная вставка, которая делит коробку на отделения. Крестовину для масу складывают из «водяной бомбочки», сторона квадрата которой равна стороне дна, поэтому она достаёт до края коробки и упирается в стенки без клея.',
      'A divider is a separate folded insert that splits a box into compartments. The cross divider for a masu is folded from a waterbomb base whose square equals the side of the floor, so it reaches the rim and touches the walls without glue.',
    ],
    { ru: ['перегородка', 'перегородки', 'перегородку', 'перегородкой'], en: ['dividers'] },
  ),
];
