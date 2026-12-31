import { bi } from '../../../../core/i18n';
import { cubeCompound, MENGER_1_CELLS } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const cardMenger1 = modularModel({
  slug: 'card-menger-1',
  title: bi('Губка Менгера первого уровня', 'Level-1 Menger sponge'),
  blurb: bi(
    'Двадцать кубов из визиток с туннелями насквозь по трём осям: первый шаг фрактала, который Джинин Мозли довела до третьего уровня из 66 048 визиток.',
    'Twenty business-card cubes with tunnels right through along three axes: the first step of the fractal that Jeannine Mosely took to level three with 66,048 cards.',
  ),
  note: bi(
    'Губка Менгера получается так: куб делят на 27 кубиков и убирают центральный кубик и шесть кубиков в центрах граней; с каждым оставшимся кубиком делают то же самое. Наша губка — первый уровень, двадцать кубов. Её поверхность не подчиняется формуле Эйлера для выпуклых тел: из-за туннелей у неё вершины минус рёбра плюс грани дают −8, а не 2.',
    'A Menger sponge is made like this: a cube is divided into 27 smaller cubes, the central one and the six in the centres of the faces are removed, and the same is done with every remaining cube. Our sponge is level one, twenty cubes. Its surface does not obey Euler\'s formula for convex solids: because of the tunnels, vertices minus edges plus faces gives −8, not 2.',
  ),
  polyhedron: cubeCompound('card-menger-1', MENGER_1_CELLS),
  scheme: 'card-cube',
  difficulty: 4,
  colours: 1,
  tags: ['card', 'fractal', 'large'],
  techniques: ['origami.business-card-cube'],
  sources: ['wiki-menger'],
  featured: true,
  cells: MENGER_1_CELLS,
  covered: true,
});
