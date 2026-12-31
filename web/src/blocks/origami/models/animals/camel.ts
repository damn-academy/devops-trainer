// Camel (camel): pass 3 of the animals category, replacing the koala. A camel
// standing in profile, folded from the bird base on the skeleton of
// _quadruped.ts but laid the other way up: the fold of the halved model is the
// belly, and the open edges above it rise to a point that becomes the hump.
// One narrow flap goes down as the front leg, the other rises forward as the
// neck, part of the wide end goes down as the hind leg, and an inside reverse
// fold at the top of the neck turns the head forward.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { HALVE, NARROWED } from './_quadruped';
import { courseOrigin, designNote2, square } from './_kit';

const N = L.now;

export const camel: ModelDef = {
  id: 'origami.model.camel',
  title: bi('Верблюд', 'Camel'),
  blurb: bi(
    'Верблюд в профиль: над длинными ногами поднимается горб, а длинная шея выгнута вперёд, и голова на её конце смотрит вперёд.',
    'A camel in profile: a hump rises above the long legs, and the long neck curves forward with the head at its end looking ahead.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['camel', 'desert', 'profile'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.turn-over', 'origami.rotate', 'origami.inside-reverse'] },
  paper: square('paper.ochre', ['kami'], [15, 25], 'paper.ochre'),
  difficulty: 3,
  minutes: 20,
  designNote: designNote2(
    'Модель появилась в третьем проходе вместо коалы. Голова коалы из треугольника читалась как кошачья или собачья морда, потому что двух цветов бумаги не хватало сразу на серую морду, белый мех в ушах и чёрный нос. Верблюда узнают по силуэту, и главная его примета, горб, получается здесь из самой базовой формы. Базовую форму «птица» сужают, складывают пополам и кладут сгибом вниз, а не вверх, как лошадь курса: тогда открытые края сверху сходятся в тупой угол, и он встаёт горбом над серединой туловища. Узкий клапан под горбом опускается передней ногой, второй узкий клапан поднимается вперёд шеей, часть широкого конца уходит вниз задней ногой, а обратная складка у верха шеи поворачивает голову вперёд. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'The model appeared in the third pass in place of the koala. The koala head from a triangle read as a cat’s or a dog’s face, because two paper colours could not give the grey face, the white fur in the ears and the black nose at once. A camel is recognised by its silhouette, and its main feature, the hump, comes here from the base itself. The bird base is narrowed, folded in half and laid with the fold at the bottom rather than at the top, as the course horse is: the open edges at the top then meet in a blunt point, which stands up as a hump above the middle of the body. One narrow flap goes down as the front leg, the other narrow flap rises forward as the neck, part of the wide end goes down as the hind leg, and a reverse fold at the top of the neck turns the head forward. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    ...NARROWED,
    HALVE,
    {
      do: [rotate({ deg: -90 })],
      say: bi(
        'Поверните модель на четверть оборота по часовой стрелке, чтобы сгиб лёг снизу горизонтально. Сгиб станет брюхом, открытые края сверху станут спиной с горбом, узкие клапаны слева станут передней ногой и шеей, а широкий конец справа станет задней ногой.',
        'Turn the model a quarter turn clockwise so that the fold lies horizontally at the bottom. The fold becomes the belly, the open edges at the top become the back with the hump, the narrow flaps on the left become the front leg and the neck, and the wide end on the right becomes the hind leg.',
      ),
      check: bi('Брюхо лежит снизу ровно, над ним открытые края сходятся в тупой угол, а оба узких клапана смотрят влево.', 'The belly lies straight at the bottom, the open edges above it meet in a blunt point, and both narrow flaps point to the left.'),
    },
    {
      do: [insideReverse({ line: N([0.09, 0.2936], [0.225, 0.4406]), moving: P.corner('bl') })],
      say: bi(
        'Опустите один узкий клапан вниз внутренним обратным сгибом по крутой линии, которая идёт от брюха под горбом вверх и вправо. Клапан пройдёт между половинками туловища и встанет отвесно под ним: это передняя нога.',
        'Lower one narrow flap with an inside reverse fold along a steep line that runs from the belly below the hump up and to the right. The flap passes between the halves of the body and stands straight down below it: this is the front leg.',
      ),
      check: bi('Длинная передняя нога стоит отвесно под передней частью горба, а второй узкий клапан по-прежнему лежит влево.', 'The long front leg stands straight down below the front of the hump, and the second narrow flap still lies to the left.'),
    },
    {
      do: [insideReverse({ line: N([0.1, 0.33], [-0.085, 0.4066]), moving: P.corner('tr') })],
      say: bi(
        'Поднимите второй узкий клапан внутренним обратным сгибом по пологой линии, которая идёт от брюха у передней ноги вверх и влево. Клапан встанет вперёд и вверх: это шея.',
        'Raise the second narrow flap with an inside reverse fold along a shallow line that runs from the belly at the front leg up and to the left. The flap rises forwards and upwards: this is the neck.',
      ),
      check: bi('Шея поднимается вперёд и вверх под углом, а её кончик выходит выше горба.', 'The neck rises forwards and upwards at a slant, and its tip ends higher than the hump.'),
    },
    {
      do: [insideReverse({ line: N([0.5, 0.33], [0.4, 0.43]), moving: P.corner('tl') })],
      say: bi(
        'Опустите кончик широкого конца внутренним обратным сгибом по линии, которая идёт от брюха за горбом вверх и влево под углом сорок пять градусов. Кончик уйдёт вниз и станет задней ногой.',
        'Lower the tip of the wide end with an inside reverse fold along a line that runs from the belly behind the hump up and to the left at forty-five degrees. The tip goes down and becomes the hind leg.',
      ),
      check: bi('Задняя нога стоит наклонно позади горба, и верхушка горба осталась целой.', 'The hind leg stands at a slant behind the hump, and the top of the hump is still whole.'),
    },
    {
      do: [insideReverse({ line: N([0, 0.1], [0.4, 0.1]), moving: P.corner('bl') })],
      say: bi(
        'Укоротите переднюю ногу: вдавите её кончик внутрь ноги внутренним обратным сгибом по горизонтальной линии, чтобы нога кончалась на одной высоте с задней.',
        'Shorten the front leg: push its tip into the leg with an inside reverse fold along a horizontal line, so that the leg ends at the same height as the hind one.',
      ),
      check: bi('Обе ноги кончаются на одной высоте, и модель стоит на них ровно.', 'Both legs end at the same height, and the model stands on them evenly.'),
    },
    {
      do: [insideReverse({ line: N([-0.19, 0.53], [-0.285, 0.56]), moving: P.corner('tr') })],
      say: bi(
        'Поверните голову вперёд внутренним обратным сгибом у верха шеи по пологой линии: кончик шеи уйдёт между её слоями и ляжет почти горизонтально.',
        'Turn the head forward with an inside reverse fold at the top of the neck along a shallow line: the tip of the neck goes in between its layers and lies almost horizontally.',
      ),
      check: bi('Голова смотрит вперёд, а шея под ней выгнута, как у верблюда.', 'The head looks forward, and the neck below it is curved like a camel’s.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 10 } },
  expect: { flat: { silhouette: [[0.0323, 0.3988], [-0.057, 0.488], [-0.1149, 0.5063], [-0.2485, 0.4545], [-0.0979, 0.4809], [-0.0342, 0.3856], [0.1018, 0.3293], [0.1227, 0.3293], [0.1423, 0.1], [0.1835, 0.1], [0.2091, 0.3293], [0.4253, 0.3293], [0.5007, 0.1472], [0.5007, 0.3293], [0.372, 0.458], [0.3584, 0.4636]] } },
};
