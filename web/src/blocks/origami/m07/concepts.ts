// Concepts introduced in module 7 (plan §6, М7). `introducedIn` is the id of
// the lesson that explains the concept before it is named anywhere else.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  ...(forms ? { forms } : {}),
});

export const M07_CONCEPTS: Concept[] = [
  c(
    'origami.action-model',
    'origami.action',
    ['модель с действием', 'action model'],
    [
      'Модель с действием двигается в руках после того, как её сложили: машет крыльями, прыгает, открывает клюв или летит. Движение получается из того, как соединены её слои, а не из клея или ниток.',
      'An action model moves in your hands after it is folded: it flaps its wings, jumps, opens its beak or flies. The movement comes from the way its layers are joined, not from glue or thread.',
    ],
    { ru: ['модели с действием', 'моделью с действием', 'моделей с действием', 'моделях с действием'], en: ['action models'] },
  ),
  c(
    'origami.mechanism-hinge',
    'origami.action',
    ['бумажный шарнир', 'paper hinge'],
    [
      'Бумажный шарнир — это складка, вокруг которой одна часть модели поворачивается относительно другой, как дверь на петлях. Шарнир не прижимают до конца, чтобы складка могла раскрываться и закрываться много раз.',
      'A paper hinge is a fold about which one part of a model turns relative to another, like a door on its hinges. A hinge is not pressed completely flat, so that the fold can open and close many times.',
    ],
    { ru: ['бумажного шарнира', 'бумажным шарниром', 'бумажные шарниры', 'шарнир', 'шарнира', 'шарниром', 'шарниры', 'шарниров'], en: ['paper hinges', 'hinge', 'hinges'] },
  ),
  c(
    'origami.paper-airplane-cg',
    'origami.planes',
    ['центр тяжести и центр давления', 'centre of gravity and centre of pressure'],
    [
      'Центр тяжести — точка, в которой можно считать приложенным весь вес самолёта, а центр давления — точка, в которой можно считать приложенной всю силу воздуха на крыльях. Самолёт летит ровно, когда центр давления лежит позади центра тяжести и самолёт не поворачивается вокруг центра тяжести.',
      'The centre of gravity is the point where the whole weight of the plane can be taken to act, and the centre of pressure is the point where the whole force of the air on the wings can be taken to act. A plane flies steadily when the centre of pressure lies behind the centre of gravity and the plane does not turn about its centre of gravity.',
    ],
    { ru: ['центр тяжести', 'центра тяжести', 'центром тяжести', 'центр давления', 'центра давления', 'центром давления'], en: ['centre of gravity', 'centre of pressure', 'center of gravity', 'center of pressure'] },
  ),
  c(
    'origami.flexagon',
    'origami.flexagon',
    ['флексагон', 'flexagon'],
    [
      'Флексагон — плоская фигура, сложенная из полоски бумаги, которую можно перегибать и выворачивать так, что наверх выходят лица, до того спрятанные внутри. Тригексафлексагон из девяти треугольников показывает три лица.',
      'A flexagon is a flat figure folded from a strip of paper that can be flexed and turned inside out so that faces hidden inside come to the top. A trihexaflexagon made of nine triangles shows three faces.',
    ],
    { ru: ['флексагона', 'флексагоном', 'флексагоны', 'флексагонов', 'гексафлексагон', 'гексафлексагона', 'тригексафлексагон'], en: ['flexagons', 'hexaflexagon', 'trihexaflexagon'] },
  ),
];
