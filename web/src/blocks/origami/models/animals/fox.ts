// Fox (fox): pass 3 of the animals category. A fox seen from the side, folded
// from a square doubled with the orange outside (moves in _profile.ts). A long
// slit frees the upper band of the body from the head back; the end of the
// band is turned out white as the tip of the tail, and the band swings back
// and down behind the rump as the big bushy tail. Slits from the belly free
// slim legs, two short strips at the head stand up as the ears, and the chin
// is folded away so the snout comes to a point.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { H, allFold, bellySlits, halfFold, reverse, slit, swing, tuckFar, tuckNear } from './_profile';
import { courseOrigin, designNote2, square } from './_kit';

/** The tail: the band above TY, cut free from the front edge back to TX and swung about a line at 78° from the end of the slit. */
const TY = 0.32;
const TX = 0.62;
const TAIL_HINGE: [number, number] = [TX + (H - TY) / Math.tan((78 * Math.PI) / 180), H];
/** Height of the slim legs, the slits that free them and the strips tucked between them. */
const LEG = 0.12;
const SLITS = [0.13, 0.19, 0.55, 0.61];
const TUCKED = [0.065, 0.37, 0.8];
/** The ears: two strips of width EW under the tail slit, as long as EAR1 and EAR2. */
const EW = 0.05;
const EAR1 = 0.17;
const EAR2 = 0.11;

export const fox: ModelDef = {
  id: 'origami.model.fox',
  title: bi('Лиса', 'Fox'),
  blurb: bi('Рыжая лиса в профиль: острые уши и морда, тонкие ноги и пушистый хвост с белым кончиком.', 'A red fox in profile: pointed ears and snout, slim legs and a bushy tail with a white tip.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['fox', 'forest', 'tail'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.outside-reverse', 'origami.kirigami'] },
  paper: { ...square('paper.orange', ['kami'], [15, 25], 'paper.white'), cuts: true },
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории и заменила белку, которую в профиль принимали за таксу или лису. Лису узнают по большому хвосту, вытянутому назад, и по его белому кончику, поэтому хвостом становится вся верхняя полоса сложенного листа: её конец выворачивают наружу белой стороной, а затем полосу отводят назад и чуть вниз за круп.',
    'Designed for the course in the third pass over the category, replacing the squirrel, which viewers took for a dachshund or a fox in profile. A fox is known by its big tail stretched backwards and by the white tip of that tail, so the whole upper band of the folded sheet becomes the tail: its end is turned out white side outward, and then the band is swung back and slightly down behind the rump.',
  ),
  steps: [
    {
      do: [halfFold()],
      say: bi(
        'Положите квадрат белой стороной вверх и сложите его пополам сверху вниз. Сгиб наверху станет спиной лисы, голова будет слева.',
        'Lay the square white side up and fold it in half from top to bottom. The fold at the top becomes the fox’s back, and the head will be on the left.',
      ),
      check: bi('Получился рыжий прямоугольник со сгибом по верхнему краю.', 'The result is an orange rectangle with the fold along its top edge.'),
    },
    {
      do: [slit([-0.05, TY], [TX, TY])],
      say: bi('Надрежьте оба слоя от переднего края вглубь почти на две трети длины, чуть выше середины высоты. Верхняя полоса станет хвостом.', 'Slit both layers from the front edge inward for almost two thirds of the length, a little above half the height. The upper band becomes the tail.'),
      check: bi('Верхняя полоса держится только сзади.', 'The upper band is held only at the back.'),
    },
    {
      do: [reverse([0.1, H], [0.16, TY], [0.01, 0.41], true)],
      say: bi(
        'Выверните конец полосы наружу по почти отвесной линии на десятой части длины от края: раскройте её слои и оберните их назад вокруг полосы. На конце откроется белая изнанка.',
        'Outside-reverse fold the end of the band along an almost upright line one tenth of the length from the edge: open its layers and wrap them back round the band. The white back of the paper shows at the end.',
      ),
      check: bi('Конец верхней полосы стал белым с обеих сторон.', 'The end of the upper band is now white on both sides.'),
    },
    {
      do: [allFold([0.7, 0.52], [1.03, 0.36], [0.99, 0.49])],
      say: bi('Отогните назад через все слои верхний задний угол модели: круп станет покатым.', 'Fold the top rear corner of the model behind through every layer: the rump becomes sloping.'),
      check: bi('Задний верхний угол скошен.', 'The top rear corner is bevelled.'),
    },
    {
      do: [swing([TX, TY], TAIL_HINGE, [0.2, 0.45])],
      say: bi(
        'Отведите полосу назад, сложив её через оба слоя по крутой линии от конца разреза к спине. Полоса перевернётся через круп и вытянется за ним назад и чуть вниз.',
        'Swing the band back, folding it through both layers along a steep line from the end of the slit to the back. The band turns over the rump and stretches out behind it, back and slightly down.',
      ),
      check: bi('За крупом тянется длинный пушистый хвост с белым кончиком.', 'A long bushy tail with a white tip stretches out behind the rump.'),
    },
    {
      do: bellySlits(SLITS, LEG),
      say: bi('Надрежьте оба слоя снизу вверх на четверть высоты: двумя близкими разрезами у головы отделите тонкую переднюю ногу, двумя разрезами посередине длины отделите заднюю.', 'Slit both layers from the bottom edge upward for a quarter of the height: two close cuts near the head free a slim front leg, and two cuts in the middle of the length free the back leg.'),
      check: bi('Внизу четыре разреза и две узкие полоски ног.', 'There are four slits at the bottom and the two narrow strips of the legs.'),
    },
    {
      do: tuckNear(TUCKED, LEG),
      say: bi('Загните вверх внутрь передний слой трёх полосок, которые не станут ногами.', 'Fold the front layer of the three strips that do not become legs up inside.'),
      check: bi('Передние слои этих полосок спрятаны между слоями тела.', 'The front layers of these strips are hidden between the layers of the body.'),
    },
    {
      do: tuckFar(TUCKED, LEG),
      say: bi('Так же загните внутрь задний слой тех же полосок.', 'Fold the back layer of the same strips inside in the same way.'),
      check: bi('Лиса стоит на двух тонких ногах.', 'The fox stands on two slim legs.'),
    },
    {
      do: [slit([-0.05, TY - EW], [EAR1, TY - EW])],
      say: bi('Надрежьте голову через оба слоя от переднего края, коротко и параллельно верхнему краю: эта полоска станет первым ухом.', 'Slit the head through both layers from the front edge, a short way and parallel to its top edge: this strip becomes the first ear.'),
      check: bi('На макушке отделилась короткая полоска.', 'A short strip has come free on top of the head.'),
    },
    {
      do: [swing([EAR1, TY - EW], [EAR1 - EW, TY], [0.01, TY - 0.01])],
      say: bi('Отогните полоску вверх по линии под углом сорок пять градусов от конца разреза: ухо встанет торчком.', 'Fold the strip up along a line at forty-five degrees from the end of the slit: the ear stands upright.'),
      check: bi('На голове торчит острое ухо.', 'A pointed ear sticks up on the head.'),
    },
    {
      do: [slit([-0.05, TY - 2 * EW], [EAR2, TY - 2 * EW])],
      say: bi('Чуть ниже сделайте второй такой же надрез, покороче: эта полоска станет вторым ухом.', 'A little lower, make a second, shorter cut of the same kind: this strip becomes the second ear.'),
      check: bi('Под первым ухом отделилась вторая короткая полоска.', 'A second short strip has come free below the first ear.'),
    },
    {
      do: [swing([EAR2, TY - 2 * EW], [EAR2 - EW, TY - EW], [0.01, TY - EW - 0.01])],
      say: bi('Так же отогните её вверх: второе ухо встанет перед первым.', 'Fold it up in the same way: the second ear stands in front of the first.'),
      check: bi('На голове два уха.', 'There are two ears on the head.'),
    },
    {
      do: [allFold([0, 0.2], [0.06, 0.1], [0.005, LEG + 0.005])],
      say: bi('Отогните назад через все слои нижний передний угол головы: морда станет острой.', 'Fold the lower front corner of the head behind through every layer: the snout becomes pointed.'),
      check: bi('Морда сужается вперёд, над ней стоят уши, а хвост тянется далеко назад.', 'The snout narrows to the front, the ears stand above it, and the tail stretches far behind.'),
    },
  ],
  expect: { flat: { silhouette: [[1.0541, 0.3238], [1, 0.3478], [1, 0.3745], [0.7412, 0.5], [0.6583, 0.5], [0.62, 0.32], [0.62, 0.3195], [0.1695, 0.3195], [0.1695, 0.44], [0.1205, 0.44], [0.1205, 0.3195], [0.1695, 0.2705], [0.17, 0.2705], [0.17, 0.2695], [0.1095, 0.2695], [0.1095, 0.33], [0.0605, 0.33], [0.0605, 0.2695], [0.09, 0.24], [0, 0.24], [0, 0.2205], [0.11, 0.2205], [0.11, 0.2195], [0, 0.2195], [0, 0.2], [0.048, 0.12], [0.1305, 0.12], [0.1305, 0], [0.1895, 0], [0.1895, 0.12], [0.5505, 0.12], [0.5505, 0], [0.6095, 0], [0.6095, 0.12], [1, 0.12], [1, 0.1514], [1.0406, 0.1333], [1.1683, 0.2729], [1.1196, 0.3603]] } },
};
