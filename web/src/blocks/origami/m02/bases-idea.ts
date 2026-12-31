// Lesson 1 of module 2 «Что такое базовая форма» (plan §7, module 2, lesson
// 1): the base, the flap, the layer; the live model «Дерево баз» (widget
// fold.basetree): the six bases of the module and the windmill base growing from one square, a
// click on a base shows its steps and the catalogue models built on it.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, mcq, options, quiz, text } from '../m01/kit';
import { S1, src } from '../m01/sources';

export const BASES_IDEA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.base-why',
    bi('Почему схемы многих моделей начинаются словами «сложите базовую форму „птица“» и не показывают первые шаги?', 'Why do the diagrams of many models start with “fold a bird base” and skip the first steps?'),
    options(
      [bi('Базовая форма — общее начало многих моделей, и её шаги знают наизусть, как алфавит.', 'A base is the common start of many models, and its steps are known by heart, like an alphabet.'), bi('Из одной базы складывают десятки моделей, поэтому её выучивают один раз, а схемы начинают с её готового вида.', 'Dozens of models are folded from one base, so it is learnt once, and diagrams start from its finished shape.')],
      [bi('Первые шаги не важны и делаются как угодно, поэтому авторы схем экономят место и не рисуют их подробно.', 'The first steps do not matter and can be done any way, so authors save space by not drawing them in detail.'), bi('Первые шаги важнее всех остальных: ошибка в базе тянется до конца модели. Их пропускают, потому что они одинаковы у многих моделей.', 'The first steps matter more than any others: a mistake in the base carries to the end of the model. They are skipped because many models share them.')],
      [bi('Так авторы скрывают свои приёмы от конкурентов, чтобы модель нельзя было повторить без их книги.', 'Authors hide their techniques from competitors that way, so that the model cannot be repeated without their book.'), bi('Шаги базовых форм опубликованы и известны всем, их ничто не скрывает. Схема опускает их ради краткости.', 'The steps of the bases are published and known to everyone; nothing hides them. The diagram leaves them out for brevity.')],
    ),
    ['origami.base'],
  ),
  mcq(
    'origami.q.flap-count',
    bi('Сколько клапанов у базовой формы, если у неё четыре длинных острых конца, каждый из которых можно отогнуть отдельно?', 'How many flaps does a base have if it has four long pointed ends, each of which can be folded on its own?'),
    options(
      [bi('Четыре.', 'Four.'), bi('Клапан — часть модели, которую можно отогнуть отдельно от остального, и каждый острый конец здесь такой клапан. Из клапанов потом получаются голова, хвост, крылья или лапы.', 'A flap is a part of the model that can be folded on its own, and each pointed end here is such a flap. Flaps later become a head, a tail, wings or legs.')],
      [bi('Столько же, сколько слоёв бумаги в самом толстом месте.', 'As many as there are layers of paper at the thickest spot.'), bi('Слой и клапан — разные вещи: один клапан может состоять из нескольких слоёв бумаги. Клапаны считают по частям, которые отгибаются отдельно.', 'A layer and a flap are different things: one flap can consist of several layers of paper. Flaps are counted by the parts that fold on their own.')],
      [bi('Один, потому что модель сложена из одного листа.', 'One, because the model is folded from one sheet.'), bi('Модель сложена из одного листа, но в ней может быть много клапанов: лист складывается так, что разные его части становятся отдельными концами.', 'The model is folded from one sheet, but it may have many flaps: the sheet folds so that different parts of it become separate ends.')],
    ),
    ['origami.flap', 'origami.layer'],
  ),
];

export const basesIdea: Lesson = {
  id: 'origami.bases-idea',
  block: BLOCK,
  title: bi('Что такое базовая форма', 'What a base is'),
  summary: bi(
    'Базовая форма — общее начало многих моделей: несколько складок, после которых у листа появляются клапаны, будущие голова, хвост, крылья и лапы. Шесть баз этого модуля растут из одного квадрата и дают сотни моделей.',
    'A base is the common start of many models: a few folds after which the sheet has flaps, the future head, tail, wings and legs. The six bases of this module grow from one square and give hundreds of models.',
  ),
  introduces: ['origami.base', 'origami.flap', 'origami.layer'],
  uses: ['origami.precrease', 'origami.landmark', 'origami.notation', 'origami.diagram-step'],
  tier: 'core',
  minutes: 20,
  sources: src([S1.yrSystem, S1.senbazuruMet, S1.historyOrigami], [S1.ruOrigami, S1.senbazuruMet]),
  sections: [
    text(
      'hook',
      'Журавль из книги «Сэмбадзуру ориката», напечатанной в Японии в 1797 году, складывается и сегодня по тем же шагам, что двести с лишним лет назад. Первая половина этих шагов одинакова у журавля, машущей птицы и десятков других моделей: она превращает квадрат в форму, у которой есть четыре длинных конца, и только потом из концов делают шею, хвост и крылья. Такую общую первую половину называют базовой формой.\n\nВ этом модуле вы выучите шесть базовых форм и приёмы, которыми их складывают, и сложите восемь традиционных моделей, включая журавля. В этом уроке речь о том, что такое база, из каких частей она состоит и почему стоит выучить её наизусть.',
      'The crane from *Senbazuru Orikata*, printed in Japan in 1797, is still folded by the same steps as over two hundred years ago. The first half of these steps is shared by the crane, the flapping bird and dozens of other models: it turns the square into a shape with four long ends, and only then are the ends made into a neck, a tail and wings. Such a shared first half is called a base.\n\nIn this module you will learn six bases and the moves they are folded with, and fold eight traditional models, the crane among them. This lesson is about what a base is, what parts it has and why it is worth learning by heart.',
      'hook',
    ),
    text(
      'base',
      '[[origami.base|Базовая форма]] — это последовательность из нескольких складок, общая для многих моделей, и форма, которая после неё получается. Схема модели часто начинается словами «сложите базовую форму „птица“» и показывает уже готовую базу, потому что её шаги знают так же, как буквы алфавита. Мастера заметили, что одни и те же начала повторяются у разных моделей, и дали им имена по моделям, из которых их чаще всего складывают: «воздушный змей», «рыба», «птица», «лягушка», «бомбочка».\n\nБаза ценна тем, что у неё уже есть [[origami.flap|клапаны]]. Клапаном называют часть модели, которую можно отогнуть отдельно от остального: острый конец, уголок, треугольник, прикреплённый к модели одной стороной. Из клапанов получаются голова, хвост, крылья и лапы, поэтому, глядя на базу, мастер считает её клапаны и прикидывает, во что они превратятся. У базы «птица» четыре клапана: два узких, из которых журавль делает шею и хвост, и два широких, из которых получаются крылья. У базы «лягушка» четыре длинных узких клапана, и из неё складывают лягушку с четырьмя лапами и лилию с четырьмя лепестками.\n\nКлапан может состоять из нескольких [[origami.layer|слоёв]] бумаги, лежащих друг на друге. Слои важны, когда схема просит отогнуть «только верхний слой» или «один слой спереди»: тогда двигается часть клапана, а остальные слои остаются на месте. Если в таком шаге взять сразу все слои, модель пойдёт не так, и это одна из самых частых ошибок новичка.',
      'A [[origami.base|base]] is a sequence of a few folds shared by many models, together with the shape it produces. A model’s diagram often begins with “fold a bird base” and shows the finished base, because its steps are known like the letters of an alphabet. Folders noticed that the same beginnings repeat across different models and named them after the models most often folded from them: “kite”, “fish”, “bird”, “frog”, “waterbomb”.\n\nWhat makes a base valuable is that it already has [[origami.flap|flaps]]. A flap is a part of the model that can be folded on its own: a pointed end, a corner, a triangle attached to the model along one side. Flaps become the head, the tail, the wings and the legs, so when folders look at a base they count its flaps and estimate what they will turn into. The bird base has four flaps: two narrow ones, which the crane turns into a neck and a tail, and two wide ones, which become the wings. The frog base has four long narrow flaps, and it gives a frog with four legs and a lily with four petals.\n\nA flap may consist of several [[origami.layer|layers]] of paper lying on each other. Layers matter when a diagram says to fold “only the top layer” or “one layer in front”: then part of the flap moves, and the other layers stay put. Taking all the layers at once in such a step sends the model astray, and it is one of the most common mistakes of a beginner.',
    ),
    text(
      'look-intro',
      'Схема ниже показывает, как базовые формы этого модуля связаны между собой. В центре квадрат. От него расходятся ветви: по одной квадрат превращается в «воздушного змея», а змей дальше в «рыбу»; по другой в «предварительную форму», из которой выходят «птица» и «лягушка»; по третьей в «бомбочку». Седьмая база, «мельница», в этот модуль не входит, но тоже растёт из квадрата, и её стоит увидеть рядом с остальными: вы сложите её в пятом модуле вместе с «блинчиком» и «шкафом». На каждой ветви подписаны складки, которые ведут от одной формы к другой, поэтому видно, что «птица» и «лягушка» — это «предварительная форма» и ещё несколько шагов. Щёлкните по любой базе: откроются её шаги в плеере и список моделей каталога, которые с неё начинаются.',
      'The diagram below shows how the bases of this module are related. The square is in the middle. Branches spread out from it: along one the square turns into the kite base, and the kite into the fish base; along another into the preliminary base, from which the bird and the frog bases come; along a third into the waterbomb base. A seventh base, the windmill, is not part of this module, but it also grows from the square, and it is worth seeing beside the others: you will fold it in module 5 together with the blintz and the cupboard bases. Each branch is labelled with the folds that lead from one shape to the next, so you can see that the bird and the frog bases are the preliminary base plus a few steps. Click any base to open its steps in the player and the list of catalogue models that start from it.',
      'look',
    ),
    howto(
      'look-howto',
      'Наведите указатель на ветвь, чтобы прочитать, какие складки ведут к следующей базе. Щелчок по базе открывает под схемой её плеер и модели каталога на ней; кнопка «Все базы» возвращает дерево целиком. Каждую базу можно вращать, перетаскивая её изображение.',
      'Hover over a branch to read which folds lead to the next base. A click on a base opens its player and its catalogue models under the diagram; the “All bases” button brings back the whole tree. Every base can be turned by dragging its picture.',
    ),
    {
      id: 'look-tree',
      kind: 'widget',
      step: 'look',
      widget: 'fold.basetree',
      props: { bases: ['origami.base.kite', 'origami.base.fish', 'origami.base.preliminary', 'origami.base.waterbomb', 'origami.base.bird', 'origami.base.frog', 'origami.base.windmill'] },
    },
    text(
      'after-tree',
      'На дереве видно, что «птица» и «лягушка» растут из одной ветви. Они начинаются с одного и того же, а различаются тем, что делают с клапанами дальше: у птицы каждый из двух передних клапанов раскрывают как лепесток, а у лягушки каждый из четырёх клапанов сначала сплющивают, а потом раскрывают. Этим приёмам, лепестку и расплющиванию, посвящена середина модуля, и после неё вы разберёте обе базы.',
      'The tree shows the bird and the frog bases growing from one branch. They start the same way and differ in what is done to the flaps next: in the bird base each of the two front flaps is opened like a petal, while in the frog base each of the four flaps is first squashed and then opened. These two moves, the petal fold and the squash fold, are the subject of the middle of the module, and after it you will take both bases apart.',
    ),
    text(
      'exit-intro',
      'Следующий урок начинает с самых простых баз, «воздушного змея» и «рыбы». В них нет ничего, кроме складок долиной, а из змея уже на этом уроке получится лебедь.',
      'The next lesson starts with the simplest bases, the kite and the fish. They contain nothing but valley folds, and the kite will already give a swan in that lesson.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.base-why', 'origami.q.flap-count'),
  ],
};
