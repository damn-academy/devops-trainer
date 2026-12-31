import { bi } from '../../../../core/i18n';
import { POLY } from '../../m08/geometry';
import { modularModel } from '../../m08/kit';

export const sonobeJewel3 = modularModel({
  slug: 'sonobe-jewel-3',
  title: bi('Драгоценность из трёх модулей', 'Three-unit jewel'),
  blurb: bi(
    'Самая маленькая сборка Сонобе: три модуля дают двойную пирамидку, похожую на огранённый камень.',
    'The smallest Sonobe assembly: three units make a double pyramid that looks like a cut gem.',
  ),
  note: bi(
    'Схему этой сборки Тосиэ Такахама опубликовала в 1969 году в книге «Creative Life with Creative Origami» и написала, что взяла модуль из «цветной шкатулки» Мицунобу Сонобе. Три модуля держат друг друга и образуют по пирамиде с каждой стороны плоского треугольника.',
    'Toshie Takahama published the diagram of this assembly in 1969 in her book Creative Life with Creative Origami and wrote that she had taken the unit from Mitsunobu Sonobe\'s "Color Box". Three units hold one another and form a pyramid on each side of a flat triangle.',
  ),
  polyhedron: POLY.dihedron(),
  scheme: 'edge',
  difficulty: 2,
  minutes: 12,
  colours: 3,
  tags: ['sonobe', 'gem', 'small'],
  techniques: ['origami.sonobe-unit', 'origami.assembly-map', 'origami.colouring-rule'],
  sources: ['wiki-sonobe', 'phpp-sonobe'],
});
