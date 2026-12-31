import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const platonicDodecahedron = modularModel({
  slug: 'platonic-dodecahedron',
  title: bi('Додекаэдр из пятиугольных граней', 'Dodecahedron of pentagonal faces'),
  blurb: bi(
    'Двенадцать пятиугольников собирают на тридцати скрепках в многогранник, который Платон связывал с небом.',
    'Twelve pentagons are joined with thirty clips into the solid that Plato associated with the heavens.',
  ),
  note: bi(
    'Пятиугольные грани складываются из пятиугольного листа, который четвёртая часть курса учит получать из квадрата. Чтобы соседние грани различались, нужно четыре цвета.',
    'The pentagonal faces are folded from a pentagonal sheet, which the fourth part of the course teaches you to make from a square. Four colours are needed for neighbouring faces to differ.',
  ),
  polyhedron: POLY.dodecahedron(),
  scheme: 'face-clip',
  difficulty: 3,
  colours: 4,
  tags: ['platonic', 'dodecahedron'],
  techniques: ['origami.unit', 'origami.tab-pocket', 'origami.platonic-solids'],
  sources: ['wiki-platonic'],
  featured: true,
});
