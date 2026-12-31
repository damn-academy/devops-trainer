// Noshi, the folded token that goes with a Japanese gift: the sheet lies
// coloured side up, the left and right parts fold over along two slanted
// parallel lines, so that a narrow slanted stripe of the colour shows between
// the white flaps, and the bottom is folded behind. A simple traditional
// form (Gilad database; noshi in pictures from 1731, see the sources).
//
// Lines: A through the paper points (0.28, 0) and (0.2, 1), B through
// (0.8, 0) and (0.72, 1); the bottom folds behind along y = 0.1. The outline
// was computed separately by reflecting the polygons (scratchpad
// exp_fa_noshi.py).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const left = (x0: number, x1: number) => valley({ line: L.through(P.paper(x0, 0), P.paper(x1, 1)), moving: P.corner('bl') });
const right = (x0: number, x1: number) => valley({ line: L.through(P.paper(x0, 0), P.paper(x1, 1)), moving: P.corner('br') });
const bottom = (y: number) => mountain({ line: L.through(P.now(0, y), P.now(1, y)), moving: P.now(0.5, 0.02), layers: 'all' });

export const noshi: ModelDef = {
  id: 'origami.model.noshi',
  title: bi('Носи', 'Noshi'),
  blurb: bi('Узкий бумажный знак, который в Японии прикладывают к подарку, с цветной косой полоской между белыми клапанами.', 'A narrow paper token that goes with a gift in Japan, with a slanted stripe of colour between white flaps.'),
  origin: traditional(
    'Носи называется традиционный японский знак, который прикладывают к подарку. Сложенные из бумаги носи изображены в японских источниках начиная с 1731 года, а эта простая форма известна без автора.',
    'Noshi is a traditional Japanese token that goes with a gift. Folded paper noshi appear in Japanese pictures from 1731 on, and this simple form has no known author.',
    ['pphp-noshi', 'wiki-noshi'],
  ),
  catalog: { category: 'traditional', tags: ['noshi', 'japan', 'gift', 'ceremonial'], occasions: ['gift-wrap', 'birthday', 'new-year'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'washi'], start: 'colour-up' },
  difficulty: 1,
  minutes: 10,
  steps: [
    st(
      left(0.28, 0.2),
      ['Положите лист цветной стороной вверх и загните левую часть вправо по наклонной линии, которая внизу проходит чуть дальше от края, чем вверху.', 'Lay the sheet coloured side up and fold the left part over to the right along a slanted line that runs a little farther from the edge at the bottom than at the top.'],
      ['Слева лежит белый клапан, его край наклонён, а справа видна цветная часть листа.', 'A white flap lies on the left with a slanted edge, and the coloured part of the sheet shows on the right.'],
    ),
    st(
      right(0.8, 0.72),
      ['Загните правую часть влево по линии, параллельной первой, и оставьте между краями клапанов узкую цветную полоску.', 'Fold the right part over to the left along a line parallel to the first one, and leave a narrow coloured stripe between the edges of the flaps.'],
      ['Между белыми клапанами видна узкая косая полоска цвета, которая к верху становится шире.', 'A narrow slanted stripe of colour shows between the white flaps and grows wider towards the top.'],
      [[right(0.7, 0.62), 'Правый клапан загнут слишком далеко и закрыл цветную полоску. Линию сгиба нужно сдвинуть вправо, чтобы между клапанами остался зазор.', 'The right flap was folded too far and covered the coloured stripe. Move the fold line to the right so that a gap stays between the flaps.']],
    ),
    st(
      bottom(0.1),
      ['Отогните нижний край назад на узкую полоску, чтобы спрятать неровные кончики клапанов.', 'Fold a narrow strip of the bottom edge behind to hide the uneven tips of the flaps.'],
      ['Нижний край носи стал ровным, а кончики клапанов ушли за модель.', 'The bottom edge of the noshi is now straight, and the tips of the flaps have gone behind the model.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: {
    flat: { silhouette: [[0.2, 1], [0.3975, 1.0318], [0.4026, 1], [0.72, 1], [0.7838, 0.2026], [0.8, 0.2], [0.792, 0.1], [0.272, 0.1]], tol: 0.01 },
  },
};
