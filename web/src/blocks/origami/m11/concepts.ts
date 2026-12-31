// Concepts of module 11 «Криволинейные складки» (plan §6, line М11). P0
// appends them to the course list in blocks/origami/concepts.ts.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

export const M11_CONCEPTS: Concept[] = [
  {
    id: 'origami.hypar',
    term: bi('гиперпараболоид', 'hypar'),
    short: bi(
      'Гиперпараболоид, или гипар, — модель из квадрата с концентрическими квадратами и обеими диагоналями: складки концентрических квадратов чередуются горой и долиной, и когда их отпускают, лист сам закручивается в седло, похожее на гиперболический параболоид геометрии. Модель известна с подготовительного курса Йозефа Альберса в Баухаусе 1927–1928 годов.',
      'The hypar, short for hyperbolic paraboloid, is a model folded from a square with concentric squares and both diagonals: the concentric squares alternate mountain and valley, and once they are let go, the sheet twists by itself into a saddle that resembles the hyperbolic paraboloid of geometry. The model is known from Josef Albers’ preliminary course at the Bauhaus in 1927–1928.',
    ),
    introducedIn: 'origami.hypar',
    forms: {
      ru: ['гиперпараболоида', 'гиперпараболоиду', 'гиперпараболоидом', 'гиперпараболоиде', 'гиперпараболоиды', 'гиперпараболоидов', 'гипар', 'гипара', 'гипаром', 'гипаре', 'гиперболический параболоид', 'гиперболического параболоида'],
      en: ['hypars', 'hyperbolic paraboloid', 'hyperbolic paraboloids'],
    },
  },
  {
    id: 'origami.curved-crease',
    term: bi('кривая складка', 'curved crease'),
    short: bi(
      'Кривая складка — складка, проведённая по кривой линии, а не по прямой. Сложить по ней лист плоско нельзя: бумага по обе стороны такой складки обязана изогнуться, и лист выходит в объём сам, без клея и опор.',
      'A curved crease is a crease made along a curved line rather than a straight one. A sheet cannot be folded flat along it: the paper on both sides of such a crease has to bend, and the sheet rises into 3D by itself, without glue or supports.',
    ),
    introducedIn: 'origami.curved',
    forms: {
      ru: ['кривой складки', 'кривую складку', 'кривой складкой', 'кривые складки', 'кривых складок', 'кривыми складками', 'кривым складкам', 'криволинейная складка', 'криволинейные складки', 'криволинейных складок'],
      en: ['curved creases', 'curved-crease', 'curved folding'],
    },
  },
  {
    id: 'origami.ruling',
    term: bi('линейчатая линия', 'ruling'),
    short: bi(
      'Линейчатая линия — прямой отрезок на изогнутой бумаге, вдоль которого лист остаётся прямым. Изогнутый лист без складок весь состоит из таких отрезков: вдоль них он не гнётся, а гнётся только поперёк.',
      'A ruling is a straight segment on bent paper along which the sheet stays straight. A bent sheet without creases is made entirely of such segments: it does not bend along them, only across them.',
    ),
    introducedIn: 'origami.curved',
    // The English term «ruling» is an ordinary word in business lessons earlier in the route.
    scan: false,
    forms: {
      ru: ['линейчатой линии', 'линейчатую линию', 'линейчатой линией', 'линейчатые линии', 'линейчатых линий', 'линейчатыми линиями', 'линейчатым линиям'],
      en: ['rulings', 'rule line', 'rule lines', 'rule segment', 'rule segments'],
    },
  },
  {
    id: 'origami.developable-surface',
    term: bi('развёртывающаяся поверхность', 'developable surface'),
    short: bi(
      'Развёртывающаяся поверхность — поверхность, которую можно развернуть на плоскость без растяжения и сжатия, а значит, согнуть из листа бумаги: цилиндр, конус, плоскость. Сферу и седло гиперболического параболоида из листа без складок и растяжения не получить.',
      'A developable surface is a surface that can be unrolled onto a plane without stretching or compressing, and so can be bent from a sheet of paper: a cylinder, a cone, a plane. A sphere and the saddle of a hyperbolic paraboloid cannot be made from a sheet without creases or stretching.',
    ),
    introducedIn: 'origami.curved',
    forms: {
      ru: ['развёртывающейся поверхности', 'развёртывающуюся поверхность', 'развёртывающейся поверхностью', 'развёртывающиеся поверхности', 'развёртывающихся поверхностей'],
      en: ['developable surfaces', 'developable'],
    },
  },
];
