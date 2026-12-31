// Shared steps of the `vehicles` category. Files whose name starts with an
// underscore hold helpers, not models. Most vehicles here are side views
// folded as a "tent": the square is folded in half lengthwise, so the fold
// becomes the roof (or the keel) and the two halves become the two sides of
// the body. Reverse folds through all the layers shape the ends, and the
// reflected corners that poke out below the body become the wheels. In 3D
// the two sides open a little, so the body gets its width.

import { bi, type Bi } from '../../../../core/i18n';
import type { LineRef, OriginDef, StepDef, Vec2 } from '../../../../engine/fold/types';
import { tag, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

/** A line through two points of the current folded state. */
export const now = (a: Vec2, b: Vec2): LineRef => L.now(a, b);

export const courseOrigin: OriginDef = {
  kind: 'course',
  note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'),
  sources: [],
};

const RIGHTS: Bi = bi(
  'Сверку с базой Гилада Аарони (giladorigami.com) на совпадение с авторскими моделями проводит рецензент прав перед выпуском.',
  'The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) for matches with designers’ models before release.',
);

export const designNote = (ru: string, en: string): Bi => bi(`${ru} ${RIGHTS.ru}`, `${en} ${RIGHTS.en}`);

/** The region of the near side of a tent (paper y < 1/2): the 3D pose opens it from the far side. */
export const NEAR_SIDE = tag('side', { region: [[-0.01, -0.01], [1.01, -0.01], [1.01, 0.5], [-0.01, 0.5]] });

/** The 3D pose of a tent: the near side opens from the far side by `angle` degrees. */
export const openSides = (angle: number) => ({ shaping: [{ kind: 'spread' as const, region: 'side', angle }], view: { yaw: -20, pitch: 20 } });

/**
 * The tent with the hems inside: turn over, fold the top and bottom edges in
 * by h, fold in half with the hems inside. Outside is the colour that was up
 * at the start (the back of the paper), inside is the front colour.
 */
export function tentSteps(h: number, outsideRu: string, outsideEn: string, insideRu: string, insideEn: string): StepDef[] {
  const pct = Math.round(h * 100);
  return [
    {
      do: [turnOver()],
      say: bi(
        `Положите квадрат ${outsideRu} стороной вверх и переверните его: сверху окажется ${insideRu} сторона, которая потом спрячется внутрь.`,
        `Lay the square ${outsideEn} side up and turn it over: the ${insideEn} side, which will later hide inside, is now on top.`,
      ),
      check: bi(`Сверху лежит ${insideRu} сторона.`, `The ${insideEn} side is on top.`),
    },
    {
      do: [
        valley({ line: L.through(P.frac('left', pct, 100), P.frac('right', pct, 100)), moving: P.paper(0.5, 0.01) }),
        valley({ line: L.through(P.frac('left', 100 - pct, 100), P.frac('right', 100 - pct, 100)), moving: P.paper(0.5, 0.99) }),
      ],
      say: bi(
        `Подогните нижний и верхний края к середине на ${pct} сотых стороны листа: получатся две полосы-подгибки ${outsideRu} цвета.`,
        `Fold the bottom and top edges towards the middle by ${pct} hundredths of the side: this gives two ${outsideEn} hems.`,
      ),
      check:
        h < 0.25
          ? bi('Обе подгибки одной ширины, а между их краями видна полоса середины.', 'Both hems have the same width, and a band of the middle shows between their edges.')
          : h === 0.25
            ? bi('Обе подгибки одной ширины, и их края встретились на середине листа.', 'Both hems have the same width, and their edges meet in the middle of the sheet.')
            : bi('Обе подгибки одной ширины и заходят друг на друга посередине.', 'Both hems have the same width and overlap in the middle.'),
    },
    {
      do: [valley({ line: L.through(P.mid('left'), P.mid('right')), moving: P.paper(0.5, 0.7), layers: 'all' })],
      say: bi(
        'Сложите лист пополам сверху вниз так, чтобы подгибки оказались внутри. Сгиб наверху станет крышей, а две половины станут бортами корпуса.',
        'Fold the sheet in half from top to bottom so that the hems end up inside. The fold at the top becomes the roof, and the two halves become the sides of the body.',
      ),
      check: bi(`Получилась длинная полоса ${outsideRu} цвета со сгибом сверху.`, `You have a long ${outsideEn} strip with the fold at the top.`),
    },
  ];
}

/** The region of the far side of a tent (paper y > 1/2). */
export const FAR_SIDE = tag('side', { region: [[-0.01, 0.5], [1.01, 0.5], [1.01, 1.01], [-0.01, 1.01]] });
