import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { MASU_STEPS, masu } from './masu';

// A masu with a lid: the lid is a masu folded from a sheet a little larger
// than the box's. The steps below fold the lid; the box is the same sequence
// from the smaller sheet (variant `box`). Module 6 explains how much larger
// the lid sheet must be (lesson origami.masu, concept origami.box-lid-scaling).

export const masuWithLid: ModelDef = {
  ...masu,
  id: 'origami.model.masu-with-lid',
  title: bi('Масу с крышкой', 'Masu box with a lid'),
  blurb: bi(
    'Две масу, одна чуть больше другой: большая надевается на меньшую как крышка, и получается настоящая коробка для подарка.',
    'Two masu boxes, one slightly larger than the other: the larger one slips over the smaller as a lid, and you get a real gift box.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Крышку для масу складывают так же, как саму коробку, только из листа побольше; база Гилада Аарони приводит масу с крышкой среди традиционных моделей.',
      'The lid of a masu is folded like the box itself, only from a larger sheet; Gilad Aharoni’s database lists the masu with a lid among traditional models.',
    ),
    sources: ['gilad-masu-lid', 'gilad-masu'],
  },
  catalog: { category: 'boxes', tags: ['box', 'masu', 'lid', 'gift'], occasions: ['gift-wrap', 'birthday', 'new-year'], sheets: 2, bases: ['origami.base.blintz'], techniques: ['origami.precrease', 'origami.blintz-base', 'origami.masu', 'origami.box-lid-scaling'] },
  paper: { shape: 'square', sizeCm: [15.5, 31], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'washi', 'tant'] },
  difficulty: 2,
  minutes: 20,
  variants: [
    {
      id: 'box',
      title: bi('Коробка', 'The box'),
      paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.crimson', back: 'paper.white' },
      note: bi(
        'Коробку складывают теми же шагами из листа, сторона которого на 3–5\u00a0% меньше, чем у листа крышки: для листа крышки 15,5\u00a0см подойдёт лист 15\u00a0см.',
        'The box is folded with the same steps from a sheet 3–5\u00a0% smaller than the lid’s: for a 15.5\u00a0cm lid sheet a 15\u00a0cm sheet fits.',
      ),
    },
  ],
  steps: [...MASU_STEPS],
  final: {
    ...masu.final,
    view: { yaw: 35, pitch: 40 },
  },
};
