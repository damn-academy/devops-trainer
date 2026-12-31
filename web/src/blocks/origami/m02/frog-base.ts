// Lesson 7 of module 2 «Лягушка» (plan §7, module 2, lesson 7): the frog
// base (the preliminary base with all four flaps squashed and petal-folded),
// the traditional frog and the lily on real paper.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, quiz, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const FROG_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.frog-base',
    bi('Чем базовая форма «лягушка» отличается от «птицы», если обе складывают из предварительной формы?', 'How does the frog base differ from the bird base if both are folded from the preliminary base?'),
    options(
      [bi('В «лягушке» каждый из четырёх клапанов сначала расплющивают, а потом делают лепестком; в «птице» лепесток делают сразу на двух клапанах.', 'In the frog base each of the four flaps is first squashed and then petal-folded; in the bird base the petal fold is made straight away on two flaps.'), bi('Расплющивание четырёх клапанов даёт больше слоёв, и после четырёх лепестков у «лягушки» четыре длинных узких клапана вместо двух.', 'Squashing four flaps gives more layers, and after four petal folds the frog base has four long narrow flaps instead of two.')],
      [bi('«Лягушку» складывают не из предварительной формы, а из бомбочки, поэтому у неё четыре длинных клапана, а у «птицы» только два, и лепестки на них делают по-разному.', 'The frog base is folded not from the preliminary base but from the waterbomb base, which is why it has four long flaps while the bird base has two, and the petals are made differently.'), bi('Обе базы начинаются с предварительной формы. Из бомбочки складывают надувную бомбочку и другие модели.', 'Both bases start from the preliminary base. The waterbomb base gives the inflatable waterbomb and other models.')],
      [bi('Ничем, кроме названия.', 'In nothing but the name.'), bi('У «лягушки» больше клапанов и другая форма: она длиннее и уже, чем «птица».', 'The frog base has more flaps and another shape: it is longer and narrower than the bird base.')],
    ),
    ['origami.frog-base', 'origami.squash', 'origami.petal-fold'],
  ),
  mcq(
    'origami.q.lily-source',
    bi('Где впервые описана лилия, которую складывают из базовой формы «лягушка»?', 'Where was the lily folded from the frog base first described?'),
    options(
      [bi('В японской рукописи «Кан-но мадо» середины XIX века.', 'In the Japanese manuscript Kan no Mado of the mid-nineteenth century.'), bi('Исследователи истории складывания находят лилию в собрании «Кан-но мадо», которое относят примерно к 1845 году.', 'Historians of paperfolding find the lily in the collection Kan no Mado, dated to about 1845.')],
      [bi('В книге Акиры Ёсидзавы 1954 года, где схемы нарисованы его собственными значками.', 'In Akira Yoshizawa’s book of 1954, where the diagrams are drawn in his own symbols.'), bi('Лилия гораздо старше: она известна по японскому собранию середины XIX века.', 'The lily is far older: it is known from a Japanese collection of the mid-nineteenth century.')],
      [bi('В книге Сэмюэла Рэндлетта 1961 года, одной из первых книг по оригами на английском языке.', 'In Samuel Randlett’s book of 1961, one of the first origami books in English.'), bi('Рэндлетт описал систему знаков, а лилия известна более чем на сто лет раньше.', 'Randlett described the system of symbols, while the lily was known more than a hundred years earlier.')],
    ),
    ['origami.frog-base'],
  ),
];

export const frogBase: Lesson = {
  id: 'origami.frog-base',
  block: BLOCK,
  title: bi('Лягушка и лилия', 'The frog base, the frog and the lily'),
  summary: bi(
    'Базовая форма «лягушка» получается из предварительной формы, когда каждый из четырёх клапанов расплющивают и делают лепестком. У неё четыре длинных узких клапана: из них складывают лапы традиционной лягушки и лепестки лилии.',
    'The frog base comes from the preliminary base when each of its four flaps is squashed and petal-folded. It has four long narrow flaps: they become the legs of the traditional frog and the petals of the lily.',
  ),
  introduces: ['origami.frog-base'],
  uses: ['origami.preliminary-base', 'origami.squash', 'origami.petal-fold', 'origami.inside-reverse', 'origami.repeat-symbol', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources: src([S1.pphpLily, S1.giladTraditional, S1.yrSystem], [S1.pphpLily, S1.giladTraditional, S1.ruOrigami]),
  sections: [
    text(
      'hook',
      'Лилия из сложенной бумаги с четырьмя загнутыми наружу лепестками известна уже больше полутора веков: исследователи истории складывания находят её в японском собрании «Кан-но мадо», которое относят примерно к 1845 году. Её складывают из той же базовой формы, что и традиционную лягушку с четырьмя лапами. Эта база требует больше шагов, чем «птица», зато даёт вдвое больше длинных клапанов.\n\nВ этом уроке вы сложите базовую форму «лягушка», увидите, как из неё выходят лягушка и лилия, и получите всё, чтобы в практическом уроке сложить обе модели, а потом и ирис.',
      'A lily of folded paper with four petals curled outwards has been known for more than a century and a half: historians of paperfolding find it in the Japanese collection *Kan no Mado*, dated to about 1845. It is folded from the same base as the traditional frog with four legs. This base takes more steps than the bird base, but it gives twice as many long flaps.\n\nIn this lesson you will fold the frog base, see how the frog and the lily come out of it, and get everything you need to fold both models in the practice lesson, and the iris after them.',
      'hook',
    ),
    text(
      'frog-base',
      'Начните с предварительной формы открытым концом к себе. Поднимите один из клапанов вертикально и расплющьте его, так чтобы корешок лёг на среднюю линию: клапан превратится в маленький ромб. Повторите со вторым клапаном спереди, потом переверните модель и сделайте то же с двумя клапанами сзади. Теперь у модели четыре ромба, и на каждом из них нужно сделать лепесток, как на «птице»: сложить нижние края к середине, опустить верхний треугольник, развернуть всё обратно и приподнять нижний угол. После четырёх лепестков получится [[origami.frog-base|базовая форма «лягушка»]]: узкая, вытянутая, с четырьмя длинными клапанами внизу и четырьмя короткими сверху.\n\nСхемы «лягушки» почти целиком состоят из знаков повторения, потому что каждое движение делают четыре раза. Поэтому достаточно разобрать движение на первом клапане, а с остальными тремя повторить его самому.',
      'Start with the preliminary base, open end towards you. Raise one of the flaps upright and squash it so that its spine lies on the middle line: the flap becomes a small diamond. Repeat with the second flap in front, then turn the model over and do the same with the two flaps behind. The model now has four diamonds, and on each of them you make a petal fold, as in the bird base: the lower edges to the middle, the top triangle down, unfold, lift the bottom corner. After four petal folds you have the [[origami.frog-base|frog base]]: narrow, elongated, with four long flaps below and four short ones above.\n\nDiagrams of the frog base consist almost entirely of repeat symbols, because each movement is made four times. So it is enough to work out the movement on the first flap and repeat it yourself on the other three.',
    ),
    text(
      'frog',
      'Традиционная лягушка складывается из этой базы так: длинные клапаны сужают, кладя края на середину, два из них поднимают внутренними обратными складками и сгибают ещё раз, чтобы получились передние лапы с коленями, а два других опускают и сгибают назад, и получаются задние лапы. В конце лягушку надувают через отверстие снизу, как бомбочку, и спинка становится объёмной.',
      'The traditional frog is folded from this base as follows: the long flaps are narrowed by laying their edges on the middle, two of them are raised with inside reverse folds and bent once more to make front legs with knees, and the other two are lowered and bent back to make hind legs. At the end the frog is inflated through the hole underneath, like the waterbomb, and its back becomes rounded.',
      'practice',
    ),
    text(
      'lily',
      'Лилию складывают из той же базы иначе. Короткие клапаны сверху перекладывают так, чтобы наружу вышли гладкие грани, затем нижние края каждой грани кладут на середину, и база становится ещё уже. Четыре длинных лепестка в конце отгибают вниз и скручивают, наматывая на карандаш, и цветок раскрывается. Если не скручивать лепестки, а сложить их вниз пополам, получится цветок, который в западных книгах обычно называют ирисом, и его вы тоже найдёте в практическом уроке.',
      'The lily is folded from the same base in another way. The short flaps at the top are swung so that smooth faces come to the front, then the lower edges of each face are laid on the middle, and the base becomes narrower still. At the end the four long petals are bent down and curled round a pencil, and the flower opens. If the petals are not curled but folded down in half, you get the flower Western books usually call the iris, which you will also find in the practice lesson.',
      'practice',
    ),
    text(
      'exit-intro',
      'Теорию модуля вы прошли и теперь знаете шесть базовых форм, обратные складки, расплющивание и лепесток. Дальше идут практические уроки, где вы сложите пять моделей модуля на настоящей бумаге, а после них итоговый квиз и экзамен.',
      'You have covered the theory of the module: you know six bases, the reverse folds, the squash fold and the petal fold. The practice lessons come next, where you will fold the five models of the module on real paper, followed by the final quiz and the exam.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.frog-base', 'origami.q.lily-source'),
  ],
};
