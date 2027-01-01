import { bi } from '../../../../core/i18n';
import { cubeCompound } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardCube6 = modularModel({
  slug: 'card-cube-6',
  title: bi('Куб из шести визиток', 'Cube of six business cards'),
  blurb: bi(
    'Шесть визиток с загнутыми концами сцепляются в куб без клея, и такую модульную модель собирают за десять минут.',
    'Six business cards with their ends folded lock into a cube without glue, and the modular model takes ten minutes.',
  ),
  note: bi(
    'Модули из визиток удобно складывать попарно: две визитки кладут крест-накрест и загибают концы нижней через верхнюю. Три таких пары дают куб, и клапаны оказываются снаружи.',
    'Business-card units work in pairs: two cards are laid crosswise and the ends of each are folded over the other. Three such pairs make a cube, with the flaps on the outside.',
  ),
  polyhedron: cubeCompound('card-cube-6', [[0, 0, 0]]),
  scheme: 'card-cube',
  difficulty: 1,
  colours: 1,
  tags: ['card', 'cube', 'quick'],
  techniques: ['origami.business-card-cube'],
  sources: [],
  featured: true,
  cells: [[0, 0, 0]],
});
