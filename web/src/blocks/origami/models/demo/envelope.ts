import { bi } from '../../../../core/i18n';
import { O2 } from '../../../../engine/fold/axioms';
import { tag, valley } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import type { ModelDef } from '../../../../engine/fold/types';
import { DEMO_ORIGIN, DEMO_PAPER, demoCatalog } from './_common';

export const envelope: ModelDef = {
  id: 'origami.demo.envelope',
  title: bi('Конверт с замком', 'Locked envelope'),
  blurb: bi('Все четыре угла сгибают к центру, а последний угол заправляют под первый, поэтому конверт держится без клея.', 'All four corners are folded to the centre and the last one is tucked under the first, so the envelope holds without glue.'),
  origin: DEMO_ORIGIN('A traditional locking pattern.', 'Традиционный способ сложить клапаны так, чтобы они держали друг друга.'),
  catalog: demoCatalog(['lock', 'envelope'], ['origami.valley', 'origami.lock']),
  paper: DEMO_PAPER,
  difficulty: 1,
  minutes: 3,
  steps: [
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }), tag('first', { flapAt: P.corner('bl') })],
      say: bi('Согните нижний левый угол к центру листа.', 'Fold the bottom left corner to the centre of the sheet.'),
      check: bi('Кончик нижнего левого угла касается центра листа.', 'The corner touches the centre.'),
    },
    {
      do: [valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }), valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
      say: bi('Так же согните к центру нижний правый и верхний правый углы.', 'Fold the bottom right and top right corners to the centre in the same way.'),
      check: bi('Три угла листа сошлись в центре.', 'Three corners meet at the centre.'),
    },
    {
      do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl'), under: 'first' })],
      say: bi('Согните к центру последний, верхний левый угол и заправьте его край под первый клапан, то есть под нижний левый угол.', 'Fold the last, top left corner to the centre and tuck its edge under the first flap, the bottom left corner.'),
      check: bi('Клапаны держат друг друга по кругу, и конверт не раскрывается.', 'The flaps hold one another in a ring, and the envelope stays closed.'),
    },
  ],
  expect: { flat: { silhouette: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], tol: 0.01 } },
};
