// Module 19 «Итоговый проект» (plan §7, module 19): the learner designs a
// model of their own and takes it through every stage the course has taught.
// One project runs through the lessons: the design widget keeps it between
// them (fold.design in project mode, request R-P14-6), so the tree of the
// second lesson is still there when the fourth lesson turns it into steps.
// Module 19 introduces no concepts; it uses those of modules 1–16.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { PROJECT, PROJECT_WIDGET } from './project';
import { S, src } from './sources';

const BLOCK = 'origami';

export const projectStart: Lesson = {
  id: 'origami.project-start',
  block: BLOCK,
  title: bi('Своя модель: тема, замысел и план', 'Your own model: subject, idea and plan'),
  summary: bi('Вы выбираете, что сложите, описываете модель словами и видите, через какие этапы пройдёт проект.', 'You choose what to fold, describe the model in words and see the stages the project will go through.'),
  introduces: [],
  uses: ['origami.tree', 'origami.flap', 'origami.base', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 25,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Весь курс вы складывали чужие модели: традиционные, придуманные для курса, модели из каталога. Каждая из них когда-то начиналась с того, что человек посмотрел на лист бумаги и решил, что из него выйдет журавль, дракон или коробка с перегородками. В этом модуле этим человеком будете вы. За восемь часов вы придумаете модель, спроектируете её схему сгибов, или развёртку, запишете шаги, по которым её можно сложить, получите из этих шагов схему в стандартной нотации и сложите модель из настоящей бумаги.\n\nПроект проходит те же проверки, что и модели курса. Тест движка складывает ваши шаги из плоского квадрата и проверяет, что бумага нигде не рвётся и не проходит сквозь себя, а схему сгибов проверяет решатель порядка слоёв. Если модель прошла проверки, её схема доказана так же, как схема журавля в первом модуле.',
        'Throughout the course you have folded other people’s models: traditional ones, ones designed for the course, models from the catalogue. Each of them once began with someone looking at a sheet of paper and deciding that it would become a crane, a dragon or a box with dividers. In this module that someone is you. In eight hours you will think up a model, design its crease pattern, write down the steps that fold it, turn those steps into a diagram in the standard notation and fold the model from real paper.\n\nThe project goes through the same checks as the course models. The engine’s test folds your steps from the flat square and checks that the paper never tears or passes through itself, and the layer-order solver checks the crease pattern. If the model passes, its diagram is proven the same way the crane’s diagram in module 1 was.',
      ),
    },
    {
      id: 'stages',
      kind: 'text',
      step: 'explain',
      title: bi('Через какие этапы пройдёт проект', 'The stages of the project'),
      body: bi(
        'Проект идёт по урокам этого модуля, и каждый урок отвечает за один этап. Сначала вы выбираете тему и описываете модель словами: что это, сколько у неё клапанов и какой длины каждый. Во втором уроке это описание превращается в дерево модели и в упаковку кругов и рек на квадрате, как в четырнадцатом модуле, или в сетку box pleating, как в пятнадцатом. В третьем уроке из упаковки получается схема сгибов, а движок проверяет, что она складывается плоско. В четвёртом вы записываете последовательность шагов, по которой человек сможет сложить модель, а движок строит из неё схему и трёхмерную сборку. В пятом вы складываете модель из бумаги и фотографируете её, в шестом оцениваете проект по рубрике и проверяете, не придумал ли кто-то такую же модель раньше, а в седьмом решаете, публиковать ли её в каталоге.\n\nЭтапы можно проходить с возвратами. Если на третьем этапе узор не складывается, вы возвращаетесь к упаковке; если схема из четвёртого урока непонятна, вы меняете шаги. Движок хранит проект между уроками, поэтому ничего не придётся начинать заново.',
        'The project follows the lessons of this module, and each lesson handles one stage. First you choose a subject and describe the model in words: what it is, how many flaps it has and how long each is. In the second lesson this description becomes the model’s tree and a packing of circles and rivers on the square, as in module 14, or a box pleating grid, as in module 15. In the third lesson the packing becomes a crease pattern, and the engine checks that it folds flat. In the fourth you write the sequence of steps by which a person can fold the model, and the engine builds a diagram and a 3D fold from it. In the fifth you fold the model from paper and photograph it, in the sixth you assess the project by the rubric and check whether someone designed the same model before, and in the seventh you decide whether to publish it in the catalogue.\n\nYou may go back between stages. If the pattern does not fold at the third stage, you return to the packing; if the diagram of the fourth lesson is unclear, you change the steps. The engine keeps the project between lessons, so nothing has to be started again.',
      ),
    },
    {
      id: 'subject',
      kind: 'text',
      step: 'explain',
      title: bi('Как выбрать тему, которая получится', 'How to choose a subject that will work'),
      body: bi(
        'Для первого собственного проекта подходит модель, у которой от четырёх до восьми клапанов: животное с головой, четырьмя лапами и хвостом, птица, насекомое с короткими лапками, персонаж с руками и плащом. Модель с тремя клапанами слишком похожа на базовую форму, и придумывать в ней почти нечего, а модель с двадцатью клапанами потребует упаковки, которую трудно сложить из листа обычного размера. Можно выбрать и другую тему: украшение, коробку или тесселяцию. Тогда вместо дерева вы проектируете сетку и повторяющийся узор, и уроки показывают, где путь отличается.\n\nОпишите модель словами так, будто объясняете её другу по телефону: какие у неё части, какие из них длинные, а какие короткие, какие должны быть другого цвета. Из этого описания во втором уроке получится дерево. Чем точнее вы назовёте длины, тем меньше переделок понадобится потом. Если не знаете, с чего начать, возьмите животное, которое любите, и посчитайте его клапаны: это и есть ваше первое дерево.',
        'A good first project has four to eight flaps: an animal with a head, four legs and a tail, a bird, an insect with short legs, a character with arms and a cape. A model with three flaps is too close to a base, and there is little to design in it, while a model with twenty flaps needs a packing that is hard to fold from a sheet of ordinary size. You may choose another subject too: a decoration, a box or a tessellation. Then instead of a tree you design a grid and a repeating pattern, and the lessons show where the path differs.\n\nDescribe the model in words as if explaining it to a friend on the phone: what parts it has, which are long and which short, which should be another colour. In the second lesson this description becomes a tree. The more exactly you name the lengths, the fewer changes you will need later. If you do not know where to begin, take an animal you like and count its flaps: that is your first tree.',
      ),
    },
    {
      id: 'idea-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'В поле ниже запишите тему и описание модели. Список частей заполняется строками «название — длина», где длина задана в долях самой длинной части, например «хвост — 1» и «ухо — 0,3». Кнопка «Сохранить замысел» запоминает описание в проекте, и в следующем уроке вы построите по нему дерево.',
        'Write the subject and the description of the model in the field below. The list of parts takes lines «name — length», the length given as a share of the longest part, for instance «tail — 1» and «ear — 0.3». The «Save the idea» button stores the description in the project, and in the next lesson you build a tree from it.',
      ),
    },
    { id: 'idea', kind: 'widget', step: 'try', widget: PROJECT_WIDGET, props: { ...PROJECT, view: 'idea' } },
    {
      id: 'criteria',
      kind: 'text',
      step: 'exit',
      title: bi('По каким признакам проект оценят в конце', 'How the project is assessed at the end'),
      body: bi(
        'В шестом уроке вы оцените проект по четырём признакам, у каждого из которых четыре ступени от нуля до трёх. Складываемость проверяет движок: он складывает ваши шаги и узор. Читаемость схемы оценивает другой ученик или ваша нейросеть: смог ли человек сложить модель по схеме, не заглядывая в трёхмерную сборку. Соответствие задуманному вы оцениваете сами, сравнивая сложенную модель с описанием из этого урока, поэтому описание стоит сохранить уже сейчас. Оригинальность проверяется по базе моделей Гилада Аарони, где собраны десятки тысяч моделей с именами авторов. Подробная рубрика ждёт вас в шестом уроке, а пока достаточно знать, что описание из этого урока станет мерилом всего проекта.',
        'In the sixth lesson you assess the project by four criteria, each with four steps from zero to three. Foldability is checked by the engine: it folds your steps and your pattern. The readability of the diagram is judged by another learner or by your AI: could a person fold the model from the diagram without looking at the 3D fold. You judge the match with the idea yourself, comparing the folded model with the description from this lesson, so the description is worth saving now. Originality is checked against Gilad Aharoni’s database, which holds tens of thousands of models with their designers’ names. The full rubric waits in the sixth lesson; for now it is enough to know that the description from this lesson will be the measure of the whole project.',
      ),
    },
  ],
  sources: src(S.ods, S.gilad),
};

export const projectTree: Lesson = {
  id: 'origami.project-tree',
  block: BLOCK,
  title: bi('Дерево модели и упаковка на квадрате', 'The model’s tree and its packing on the square'),
  summary: bi('Описание модели становится деревом, а дерево упаковкой кругов и рек или сеткой box pleating.', 'The description becomes a tree, and the tree a packing of circles and rivers or a box pleating grid.'),
  introduces: [],
  uses: ['origami.tree', 'origami.uniaxial-base', 'origami.circle-packing', 'origami.river', 'origami.active-path', 'origami.scale-of-base', 'origami.box-pleating', 'origami.22-5-grid'],
  tier: 'core',
  minutes: 40,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Описание из прошлого урока говорит, какие части есть у модели, но ещё не говорит, где на листе бумаги лежит каждая из них. В четырнадцатом модуле вы видели, как дерево модели превращается в упаковку: каждая концевая ветка получает круг, каждая внутренняя ветка получает реку, и масштаб упаковки показывает, насколько большой выйдет модель из данного листа. Сейчас вы проделаете это со своей моделью, и в конце урока у вас будет упаковка, из которой в следующем уроке получится схема сгибов, или развёртка.',
        'The description from the last lesson says which parts the model has but not where on the sheet each one lies. In module 14 you saw how the model’s tree becomes a packing: every end branch gets a circle, every inner branch a river, and the scale of the packing says how large the model comes out of a given sheet. Now you do this with your own model, and by the end of the lesson you will have a packing that the next lesson turns into a crease pattern.',
      ),
    },
    {
      id: 'tree-idea',
      kind: 'text',
      step: 'explain',
      title: bi('Из описания в дерево', 'From the description to a tree'),
      body: bi(
        'Каждая часть из описания становится концевой веткой дерева, а места, где части соединяются, становятся внутренними узлами. У зверя голова и передние лапы отходят от плеч, задние лапы и хвост от бёдер, а плечи и бёдра соединяет туловище, которое в дереве становится внутренней веткой. Длины веток берите из описания. Если сомневаетесь, где должен быть узел, вспомните, что две части, растущие из одного узла, в сложенной модели расходятся из одной точки, как пальцы из ладони.\n\nДерево можно перестроить в любой момент: добавить ветку, сдвинуть узел, изменить длину. Каждое такое изменение меняет упаковку, поэтому лучше сначала договориться с собой о дереве, а потом упаковывать.',
        'Each part of the description becomes an end branch of the tree, and the places where parts join become inner nodes. In an animal the head and the front legs leave the shoulders, the hind legs and the tail leave the hips, and the body between shoulders and hips becomes an inner branch. Take the lengths from the description. If you are unsure where a node belongs, remember that two parts growing from one node spread from one point in the folded model, like fingers from a palm.\n\nThe tree can be rebuilt at any time: add a branch, move a node, change a length. Every such change changes the packing, so settle the tree first and pack afterwards.',
      ),
    },
    {
      id: 'packing',
      kind: 'text',
      step: 'explain',
      title: bi('Упаковка и масштаб', 'The packing and the scale'),
      body: bi(
        'Упаковка ставит концы веток на квадрат так, чтобы круги и реки не перекрывались: любые два конца стоят друг от друга не ближе, чем длина пути между ними по дереву, умноженная на масштаб. Чем больше масштаб, тем длиннее клапаны выйдут из того же листа и тем толще получится модель в местах, где сходится много слоёв. Начните с того, что поставьте самые длинные клапаны в углы квадрата: угол даёт клапану четверть круга, и бумаги на него уходит меньше всего. Короткие клапаны ставьте на стороны, а середину листа оставьте для частей, у которых много соседей.\n\nЕсли модель просится на сетку, например у неё прямоугольное туловище и клапаны с равным шагом, откройте под виджетом упаковки раздел «Подробнее» с сеткой box pleating. Там клапаны ставятся в узлы квадратной сетки, а сетка 22,5° из пятнадцатого модуля нужна, когда углам модели тесно на прямых и диагоналях.',
        'A packing places the ends of the branches on the square so that circles and rivers do not overlap: any two ends are at least the length of the path between them in the tree, times the scale, apart. The larger the scale, the longer the flaps from the same sheet and the thicker the model where many layers meet. Begin by putting the longest flaps in the corners of the square: a corner gives a flap a quarter circle, and it uses the least paper. Put the short flaps on the edges, and keep the middle of the sheet for parts with many neighbours.\n\nIf the model asks for a grid, for instance it has a rectangular body and evenly spaced flaps, open the «More detail» part under the packing widget with the box pleating grid. There the flaps go to the nodes of a square grid, and the 22.5° grid of module 15 helps when the model’s angles do not fit on the straight lines and diagonals.',
      ),
    },
    {
      id: 'tree-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'Первый виджет ниже — редактор дерева. Щелчок по узлу выделяет его, а щелчок по пустому месту добавляет к выделенному узлу новую ветку; узлы можно перетаскивать, и длина ветки меняется вместе с расстоянием. Справа виджет показывает, сколько клапанов будет у базы, и длины путей по дереву от выделенного листа до остальных. Если удобнее начать с похожей модели, выберите её в списке «Готовое дерево» и поправьте.',
        'The first widget below is the tree editor. A click on a node selects it, and a click on empty space adds a new branch to the selected node; nodes can be dragged, and a branch’s length changes with the distance. On the right the widget shows how many flaps the base will have and the path lengths along the tree from the selected leaf to the others. If it is easier to start from a similar model, choose it in the «Ready-made tree» list and adjust it.',
      ),
    },
    { id: 'tree', kind: 'widget', step: 'practice', widget: 'fold.design', props: { ...PROJECT, mode: 'tree' } },
    {
      id: 'pack-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'Второй виджет раскладывает это дерево на квадрате. Перетаскивайте круги клапанов: круги, которые перекрываются, становятся красными, а строка над листом называет пару и говорит, сколько бумаги между ними не хватает. Когда перекрытий нет, строка показывает масштаб базы. Кнопка «Подобрать» сама ищет расстановку с наибольшим масштабом; после неё стоит подвинуть клапаны так, как удобнее вашей модели, например поставить голову между передними лапами.',
        'The second widget lays this tree out on the square. Drag the circles of the flaps: circles that overlap turn red, and the line above the sheet names the pair and says how much paper is missing between them. When there are no overlaps, the line shows the scale of the base. The «Fit» button looks for the placement with the largest scale itself; after it, move the flaps the way your model needs, for instance put the head between the front legs.',
      ),
    },
    { id: 'pack', kind: 'widget', step: 'practice', widget: 'fold.design', props: { ...PROJECT, mode: 'circles' } },
    { id: 'grid', kind: 'widget', step: 'practice', detail: true, widget: 'fold.design', props: { ...PROJECT, mode: 'grid' } },
    {
      id: 'check',
      kind: 'text',
      step: 'exit',
      body: bi(
        'Прежде чем идти дальше, посчитайте, какой длины выйдет самый длинный клапан из листа, на котором вы собираетесь складывать: длина ветки, умноженная на масштаб и на сторону листа. Если клапан получается короче пальца, а лист больше не взять, вернитесь к дереву и подумайте, какие части можно укоротить или объединить. Упаковка с перекрытиями дальше не пройдёт: в следующем уроке из неё строится узор, и перекрытие превратится в бумагу, которой не хватает.',
        'Before going on, work out how long the longest flap will be from the sheet you mean to fold: the branch length times the scale times the side of the sheet. If the flap comes out shorter than a finger and you cannot take a larger sheet, go back to the tree and think which parts can be shortened or merged. A packing with overlaps will not go further: the next lesson builds a pattern from it, and an overlap would turn into paper that is not there.',
      ),
    },
  ],
  sources: src(S.ods, S.treemaker, S.bps),
};

export const projectPattern: Lesson = {
  id: 'origami.project-pattern',
  block: BLOCK,
  title: bi('Схема сгибов и проверка складываемости', 'The crease pattern and the foldability check'),
  summary: bi('Из упаковки получается схема сгибов, а движок проверяет, что она складывается плоско и в какую форму.', 'The packing becomes a crease pattern, and the engine checks that it folds flat and into what shape.'),
  introduces: [],
  uses: ['origami.crease-pattern', 'origami.mv-assignment', 'origami.molecule', 'origami.maekawa', 'origami.kawasaki', 'origami.layer-order', 'origami.uniaxial-base'],
  tier: 'core',
  minutes: 40,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Упаковка показывает, где лежат клапаны, а схема сгибов, или развёртка, показывает, по каким линиям бумагу нужно согнуть, чтобы клапаны выросли из своих кругов. Схема сгибов отличает проект от рисунка, потому что по ней модель либо складывается, либо нет. В этом уроке движок строит схему сгибов из вашей упаковки и проверяет, что она складывается плоско в одноосную базовую форму, а вы сверяете клапаны этой базы с деревом.',
        'The packing shows where the flaps lie, and the crease pattern shows along which lines the paper must be bent so that the flaps grow out of their circles. The pattern is what tells a project from a drawing: by it the model either folds or does not. In this lesson the engine builds a pattern from your packing and checks that it folds flat into a uniaxial base, and you compare the flaps of that base with the tree.',
      ),
    },
    {
      id: 'molecules',
      kind: 'text',
      step: 'explain',
      title: bi('Как движок строит узор', 'How the engine builds the pattern'),
      body: bi(
        'Центры кругов, которые касаются друг друга, соединяются линиями, и лист делится на многоугольники. Каждый многоугольник движок заполняет молекулой, как в четырнадцатом модуле: треугольник заячьим ухом, а выпуклый многоугольник с большим числом сторон универсальной молекулой Ланга. Если многоугольник получился невыпуклым, молекулы его не заполнят, и движок его подсвечивает: в таком месте упаковку нужно поправить, сдвинув круги так, чтобы они коснулись друг друга и разбили многоугольник на выпуклые части. Если вы проектировали на сетке box pleating, движок строит узор из полос и уголков сетки, и этот шаг проходит без молекул.',
        'The centres of circles that touch are joined by lines, and the sheet splits into polygons. The engine fills every polygon with a crease molecule, as in module 14: a triangle with a rabbit ear and a convex polygon with more sides with Lang’s universal molecule. If a polygon comes out non-convex, the molecules cannot fill it, and the engine highlights it: there the packing needs adjusting, moving the circles until they touch and split the polygon into convex parts. If you designed on a box pleating grid, the engine builds the pattern from the grid’s pleats and corners, and this step needs no molecules.',
      ),
    },
    {
      id: 'check',
      kind: 'text',
      step: 'explain',
      title: bi('Что значит «складывается»', 'What «folds» means'),
      body: bi(
        'Проверка идёт от простого к сложному, как в двенадцатом модуле. Сначала каждая вершина узора проверяется по теоремам Маэкавы и Кавасаки и по правилу «большой — маленький — большой»; вершина, которая их нарушает, подсвечивается вместе с названием нарушенного условия. Затем решатель порядка слоёв ищет, как уложить все грани листа друг на друга так, чтобы бумага нигде не проходила сквозь себя. Даже если каждая вершина в порядке, решатель может не найти такого порядка: плоская складываемость целого узора — задача трудная, и поэтому её проверяет программа, а не глаз. Когда порядок найден, движок показывает сложенную базовую форму, и вы сверяете её клапаны с деревом.',
        'The check goes from simple to hard, as in module 12. First every vertex is checked by Maekawa’s and Kawasaki’s theorems and by the big–little–big rule; a vertex that breaks them is highlighted with the name of the broken condition. Then the layer-order solver looks for a way to stack all the faces of the sheet so that the paper never passes through itself. Even when every vertex is fine, the solver may find no such order: flat foldability of a whole pattern is a hard problem, which is why a program checks it, not the eye. When an order is found, the engine shows the folded base, and you compare its flaps with the tree.',
      ),
    },
    {
      id: 'cp-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'Виджет ниже берёт упаковку из проекта и строит по ней узор: активные пути, многоугольники и молекулы в них, а рядом показывает сложенную базу. Ползунок «Сдвиг сторон» показывает, как универсальная молекула сжимает многоугольник и оставляет за собой сгибы. Щелчок по сгибу открывает карточку, где сказано, какую роль он играет в базе, а если узор не складывается в базу, над листом появится надпись, что тень базы не построена. Кнопка «Скачать FOLD» сохраняет узор файлом для других программ.',
        'The widget below takes the packing from the project and builds the pattern from it: active paths, polygons and the molecules in them, and beside it shows the folded base. The «Move the sides» slider shows how the universal molecule shrinks a polygon and leaves creases behind. A click on a crease opens a card that says what role it plays in the base, and if the pattern does not fold into a base, a line above the sheet says that the shadow of the base could not be built. The «Download FOLD» button saves the pattern as a file for other programs.',
      ),
    },
    { id: 'cp', kind: 'widget', step: 'practice', widget: 'fold.design', props: { ...PROJECT, mode: 'molecule' } },
    {
      id: 'outside',
      kind: 'text',
      step: 'exit',
      detail: true,
      title: bi('Как проверить узор в других программах', 'How to check the pattern in other programs'),
      body: bi(
        'Узор можно выгрузить в формате FOLD и открыть в программе Flat-Folder Джейсона Ку, которая показывает все допустимые порядки слоёв, или в Origami Simulator, где ползунок постепенно складывает узор в трёхмерную форму. Обе программы бесплатны и работают в браузере. Совпадение их результатов с результатом движка курса — хорошая дополнительная проверка перед тем, как переходить к шагам.',
        'The pattern can be exported in the FOLD format and opened in Jason Ku’s Flat-Folder, which shows every valid layer order, or in Origami Simulator, where a slider gradually folds the pattern into 3D. Both programs are free and run in the browser. If their results agree with the course engine, that is a good extra check before moving on to the steps.',
      ),
    },
  ],
  sources: src(S.ods, S.flatFolder, S.simulator),
};

export const projectSteps: Lesson = {
  id: 'origami.project-steps',
  block: BLOCK,
  title: bi('Шаги складывания и схема', 'Folding steps and the diagram'),
  summary: bi('Вы записываете шаги, по которым модель складывается из квадрата, и получаете из них схему и трёхмерную сборку.', 'You write the steps that fold the model from a square and get a diagram and a 3D fold from them.'),
  introduces: [],
  uses: ['origami.diagram-step', 'origami.notation', 'origami.precrease', 'origami.collapse', 'origami.landmark', 'origami.reference-point', 'origami.shaping'],
  tier: 'core',
  minutes: 40,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Схема сгибов, или развёртка, доказывает, что модель существует, но по одной схеме модель складывают немногие: нужно наметить все сгибы заранее и собрать лист разом, а это умеют опытные складывальщики. Чтобы модель мог сложить любой, кто прошёл первые модули курса, ей нужна последовательность шагов. В этом уроке вы запишете такие шаги, и движок построит из них такую же схему в нотации Ёсидзавы — Рэндлетта и такую же пошаговую сборку в объёме, как у всех моделей курса.',
        'A crease pattern proves that the model exists, but few people fold a model from the pattern alone: all the creases must be made in advance and the sheet collapsed at once, which only experienced folders can do. For anyone who has done the first modules of the course to fold the model, it needs a sequence of steps. In this lesson you write those steps, and the engine builds from them the same kind of Yoshizawa–Randlett diagram and the same step-by-step 3D folding as for every model of the course.',
      ),
    },
    {
      id: 'sequence',
      kind: 'text',
      step: 'explain',
      title: bi('Как превратить узор в шаги', 'How to turn a pattern into steps'),
      body: bi(
        'Обычный путь такой. Сначала идут намеченные сгибы, которые строятся от опорных точек: диагонали, средние линии, деления сторон, найденные способами тринадцатого модуля. Затем лист собирается в базовую форму, иногда одним шагом по готовым сгибам, иногда через знакомые базы, если узор их содержит. После этого клапаны утончают, выворачивают и поворачивают приёмами второго и пятого модулей, а в конце модели придают объём. Каждый шаг должен опираться на то, что человек видит на бумаге: на угол, край, точку пересечения сгибов. Сгиб «примерно на треть» сложить по схеме нельзя, а сгиб «левый угол к точке пересечения» можно.\n\nРедактор шагов предлагает операции движка: сгибы долиной и горой, «сложить и развернуть», переворот и поворот, обратные складки, приём «раскрыть и расплющить», «лепесток», заячье ухо и утапливание. Линию каждого сгиба вы задаёте одной из первых четырёх операций Хузиты — Жюстина по опорам листа: углам, серединам сторон, краям, диагоналям и сгибам, которым вы дали имена в прошлых шагах.',
        'The usual path goes like this. First come the precreases, built from reference points: diagonals, midlines, divisions of the edges found by the methods of module 13. Then the sheet collapses into a base, sometimes in one step along the creases, sometimes through familiar bases if the pattern contains them. After that the flaps are narrowed, reversed and turned with the techniques of modules 2 and 5, and at the end the model is shaped. Every step must rest on something a person sees on the paper: a corner, an edge, a crossing of creases. A fold «about a third of the way» cannot be folded from a diagram, while a fold «left corner to the crossing point» can.\n\nThe step editor offers the engine’s operations: valley and mountain folds, fold and unfold, turning over and rotating, reverse folds, squash folds, petal folds, rabbit ears and sinks. You set the line of every fold with one of the first four Huzita–Justin operations from the landmarks of the sheet: corners, midpoints of the edges, edges, diagonals and the creases you named in earlier steps.',
      ),
    },
    {
      id: 'steps-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'Виджет ниже — редактор шагов. Задайте короткое имя модели латиницей и названия на двух языках, затем нажмите «Добавить шаг» и выберите операцию, способ построить линию сгиба и две опоры; линия сразу появится на развёрнутом листе. К каждому шагу напишите текст для схемы и то, что ученик должен проверить после шага, по-русски и по-английски, а сгибу, на который будут опираться следующие шаги, дайте имя. Черновик хранится в браузере. В следующем уроке плеер сложит его шаг за шагом тем же движком, что и модели курса, и назовёт первый шаг, который не складывается, а пока линии показаны на развёрнутом листе. Кнопка «Скопировать файл модели» кладёт черновик в буфер обмена как файл модели.',
        'The widget below is the step editor. Give the model a short name in Latin letters and titles in both languages, then press «Add a step» and choose the operation, the way to build the fold line and two landmarks; the line appears on the unfolded sheet at once. For every step write the diagram text and what the learner should check after the step, in Russian and in English, and give a name to a crease that later steps will rest on. The draft is kept in the browser. In the next lesson the player folds it step by step with the same engine as the course models and names the first step that does not fold; until then the lines are shown on the unfolded sheet. «Copy the model file» puts the draft on the clipboard as a model file.',
      ),
    },
    { id: 'steps', kind: 'widget', step: 'practice', widget: 'fold.design', props: { ...PROJECT, mode: 'steps' } },
    {
      id: 'reread',
      kind: 'text',
      step: 'exit',
      body: bi(
        'Прочитайте получившуюся схему так, будто видите её впервые. Каждый шаг должен быть понятен по рисунку и подписи без трёхмерной сборки, как вы учились в первом модуле: что было, что сделать, что получится. Если вам самому приходится открывать сборку, чтобы понять шаг, разбейте его на два или добавьте промежуточный вид. Схема, которую можно сложить без подсказок, получит высшую оценку читаемости в шестом уроке.',
        'Read the resulting diagram as if seeing it for the first time. Every step must be clear from its drawing and caption without the 3D fold, as you learnt in module 1: what was there, what to do, what will come of it. If you yourself have to open the fold to understand a step, split it in two or add an intermediate view. A diagram that can be folded without hints earns the top readability score in the sixth lesson.',
      ),
    },
  ],
  sources: src(S.yrSystem, S.ods),
};

export const projectPaper: Lesson = {
  id: 'origami.project-paper',
  block: BLOCK,
  title: bi('Модель из настоящей бумаги', 'The model from real paper'),
  summary: bi('Вы складываете свою модель по собственной схеме, придаёте ей форму и сравниваете с эталоном.', 'You fold your model from your own diagram, shape it and compare it with the reference.'),
  introduces: [],
  uses: ['origami.paper-weight-gsm', 'origami.paper-grain', 'origami.wet-folding', 'origami.shaping', 'origami.accuracy'],
  tier: 'core',
  minutes: 40,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Движок доказал, что модель складывается, но бумага в руках ведёт себя иначе, чем грани без толщины: у неё есть толщина, волокно и упругость. Там, где в узоре сходятся десятки слоёв, настоящий лист становится толстым и пружинит, и шаг, который движок выполнил мгновенно, может потребовать терпения. В этом уроке вы складываете модель по своей схеме, и это лучшая проверка схемы из возможных.',
        'The engine has proven that the model folds, but paper in the hand behaves differently from faces without thickness: it has thickness, grain and springiness. Where dozens of layers meet in the pattern, a real sheet becomes thick and springy, and a step the engine did instantly may need patience. In this lesson you fold the model from your own diagram, and there is no better test of a diagram.',
      ),
    },
    {
      id: 'paper',
      kind: 'text',
      step: 'explain',
      title: bi('Какую бумагу взять', 'Which paper to take'),
      body: bi(
        'Для первой пробы подойдёт обычная бумага для оригами со стороной 25–35 см: на ней дешевле ошибаться. Если у модели много слоёв в одной точке, возьмите бумагу тоньше, например кальку или фольгированную бумагу из девятого модуля. Если модель должна получиться мягкой и округлой, как животное, её стоит сложить ещё раз из плотной бумаги мокрым складыванием. Сложенная модель, скорее всего, получится не с первого раза, и это нормально: каждая проба показывает, какой шаг схемы стоит прояснить.',
        'For a first try, ordinary origami paper 25–35 cm on a side will do: mistakes on it are cheap. If the model has many layers at one point, take thinner paper, such as tracing paper or the foil paper of module 9. If the model should come out soft and rounded, like an animal, fold it once more from heavy paper by wet folding. The folded model will probably not work the first time, and that is fine: every try shows which step of the diagram is worth clarifying.',
      ),
    },
    {
      id: 'fold-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'Ниже ваша модель в плеере, как любая модель курса: кнопка «Дальше ›» складывает её на один шаг, рядом с объёмной бумагой стоит схема этого шага, а после шага плеер просит сверить вашу бумагу с образцом. Складывайте сначала по схеме, а объёмную сборку смотрите, только если застряли, и отмечайте такие шаги: их стоит переписать. Когда модель сложена, кнопка «Открыть камеру» под плеером включит камеру телефона или ноутбука и наложит на изображение контур вашей модели, а «Выбрать фото» возьмёт готовый снимок. Фотография никуда не отправляется; если вы подключили свою нейросеть, её можно попросить разобрать снимок.',
        'Below is your model in the player, like any model of the course: «Next ›» folds it one step, the diagram of that step stands beside the 3D paper, and after the step the player asks you to compare your paper with the reference. Fold from the diagram first and watch the 3D folding only when stuck, and note such steps: they are worth rewriting. When the model is folded, «Open the camera» under the player turns on the camera of your phone or laptop and lays the outline of your model over the picture, and «Choose a photo» takes a picture you already have. The photo is not sent anywhere; if you connected your own AI, you can ask it to review the picture.',
      ),
    },
    { id: 'player', kind: 'widget', step: 'practice', widget: 'fold.player', props: { ...PROJECT, mode: 'learn' } },
    { id: 'photo', kind: 'widget', step: 'practice', widget: 'fold.photo', props: { ...PROJECT } },
    {
      id: 'notes',
      kind: 'text',
      step: 'exit',
      body: bi(
        'Запишите, на каких шагах вы открывали трёхмерную сборку и где бумага сопротивлялась. Вернитесь в предыдущий урок и поправьте эти шаги: добавьте промежуточный вид, опорную точку или предупреждение в подписи. Схема после такой правки станет понятнее для того, кто будет складывать модель после вас.',
        'Write down at which steps you opened the 3D fold and where the paper resisted. Go back to the previous lesson and fix those steps: add an intermediate view, a reference point or a warning in the caption. After such a fix the diagram becomes clearer for whoever folds the model after you.',
      ),
    },
  ],
  sources: src(S.ods),
};

export const projectReview: Lesson = {
  id: 'origami.project-review',
  block: BLOCK,
  title: bi('Оценка проекта и проверка оригинальности', 'Assessing the project and checking its originality'),
  summary: bi('Вы оцениваете проект по рубрике из четырёх признаков, просите другого человека или свою нейросеть прочитать схему и ищете похожие модели.', 'You assess the project by a rubric of four criteria, ask another person or your AI to read the diagram and look for similar models.'),
  introduces: [],
  uses: ['origami.diagram-step', 'origami.crease-pattern', 'origami.tree'],
  tier: 'core',
  minutes: 30,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Своя модель всегда кажется понятной своему автору: он помнит каждое решение и видит в схеме то, чего в ней нет. Поэтому проект оценивают по рубрике, где у каждого признака описаны четыре ступени, и часть оценки ставит не автор. Складываемость оценивает движок, читаемость схемы — другой человек или ваша нейросеть, а соответствие задуманному и оригинальность вы оцениваете сами по описанию и по базе моделей.',
        'One’s own model always seems clear to its designer: they remember every decision and see in the diagram what is not there. That is why the project is assessed by a rubric in which each criterion has four described steps, and part of the score is not given by the designer. The engine assesses foldability, another person or your AI the readability of the diagram, and you assess the match with the idea and the originality yourself, by the description and by the database of models.',
      ),
    },
    {
      id: 'originality',
      kind: 'text',
      step: 'explain',
      title: bi('Как проверить, что модель своя', 'How to check that the model is your own'),
      body: bi(
        'Многие простые модели придумывали несколько раз независимо друг от друга, и в этом нет ничего постыдного. Но если ваша модель совпадает с чужой, об этом нужно знать и сказать. Откройте базу моделей Гилада Аарони и поищите модели с тем же предметом: «лиса», «дракон», «рыцарь». Сравните не только силуэт, но и базу, из которой модель сложена, и число клапанов. Модель с тем же предметом, но другим узором — ваша модель; модель с тем же узором и теми же шагами — чужая, даже если вы придумали её сами, и в описании нужно назвать автора первой модели.\n\nОб этом же говорят и правила, которых держится курс: права на модель принадлежат её автору, а схема чужой модели, даже перерисованная, остаётся производной работой. Поэтому в каталог курса попадают только модели, у которых нет совпадений, или модели с указанием автора, если он разрешил.',
        'Many simple models have been designed several times independently, and there is nothing shameful in that. But if your model matches someone else’s, you need to know and to say so. Open Gilad Aharoni’s database of models and search for models with the same subject: «fox», «dragon», «knight». Compare not only the silhouette but also the base the model is folded from and the number of flaps. A model with the same subject but another pattern is your model; a model with the same pattern and the same steps is someone else’s, even if you designed it yourself, and its description must name the designer of the first model.\n\nThe rules the course follows say the same: the rights to a model belong to its designer, and the diagram of someone else’s model, even redrawn, remains a derivative work. So the course catalogue takes only models without matches, or models credited to their designer with the designer’s permission.',
      ),
    },
    {
      id: 'rubric-howto',
      kind: 'text',
      role: 'howto',
      body: bi(
        'Ниже рубрика проекта. Складываемость виджет берёт из проверок проекта сам. Для читаемости нажмите «Скопировать просьбу о разборе»: в буфер обмена попадёт текст с рубрикой, который можно отправить другу вместе со схемой или вставить в чат своей нейросети вместе с картинкой схемы. По остальным признакам выберите ступень сами и коротко напишите, на чём основана оценка. Оценки сохраняются в проекте и нужны только вам: рубрика служит зеркалом, в котором видно, что в модели получилось и что стоит доработать.',
        'Below is the project rubric. The widget takes foldability from the project’s checks itself. For readability press «Copy the review request»: the clipboard receives a text with the rubric that you can send to a friend with the diagram or paste into your AI’s chat with a picture of the diagram. For the other criteria choose a step yourself and write briefly what the score rests on. The scores are kept in the project and are for you alone: the rubric is a mirror that shows what worked in the model and what is worth improving.',
      ),
    },
    { id: 'rubric', kind: 'widget', step: 'practice', widget: PROJECT_WIDGET, props: { ...PROJECT, view: 'rubric' } },
  ],
  sources: src(S.gilad, S.langCopyright),
};

export const projectPublish: Lesson = {
  id: 'origami.project-publish',
  block: BLOCK,
  title: bi('Публикация модели в каталоге', 'Publishing the model in the catalogue'),
  summary: bi('Вы выгружаете модель и отправляете её в раздел каталога «Модели учеников», где её проверит автор курса.', 'You export the model and send it to the «Learners’ models» section of the catalogue, where the course author reviews it.'),
  introduces: [],
  uses: ['origami.crease-pattern', 'origami.diagram-step'],
  tier: 'core',
  minutes: 20,
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Модель, которая прошла проверки и сложилась из бумаги, может пригодиться другим ученикам: каталог курса открыт для моделей учеников. Публиковать её не обязательно: проект завершён и без публикации. Если вы решили поделиться, этот урок показывает, как отправить модель и что с ней будет дальше.',
        'A model that has passed the checks and folded from paper may be useful to other learners: the course catalogue is open to learners’ models. Publishing is not required: the project is complete without it. If you decide to share, this lesson shows how to send the model and what happens to it next.',
      ),
    },
    {
      id: 'how',
      kind: 'text',
      step: 'explain',
      title: bi('Как модель попадает в каталог', 'How a model gets into the catalogue'),
      body: bi(
        'Кнопка «Выгрузить модель» в виджете ниже сохраняет файл, в котором есть всё, что нужно каталогу: дерево, схема сгибов в формате FOLD, шаги с подписями на обоих языках, описание и результаты проверок. Приложите этот файл к новой задаче в репозитории курса на GitHub и напишите в ней, под каким именем указать автора. Автор курса откроет модель, повторит проверки и сверит её с базой моделей; если всё в порядке, модель появится в каталоге в разделе «Модели учеников» с вашим именем, а схема и сборка будут работать так же, как у моделей курса. Если найдётся похожая модель или схему нужно поправить, ответ придёт в той же задаче.',
        'The «Export the model» button in the widget below saves a file with everything the catalogue needs: the tree, the crease pattern in the FOLD format, the steps with captions in both languages, the description and the results of the checks. Attach this file to a new issue in the course repository on GitHub and say there under which name to credit the designer. The course author opens the model, repeats the checks and compares it with the database of models; if all is well, the model appears in the catalogue in the «Learners’ models» section with your name, and its diagram and fold work like those of the course models. If a similar model turns up or the diagram needs fixing, the answer comes in the same issue.',
      ),
    },
    { id: 'export', kind: 'widget', step: 'practice', widget: PROJECT_WIDGET, props: { ...PROJECT, view: 'export' } },
    {
      id: 'issue',
      kind: 'callout',
      tone: 'note',
      body: bi('Новая задача открывается в репозитории курса; для неё нужна учётная запись GitHub.', 'The new issue opens in the course repository; it needs a GitHub account.'),
      action: { label: bi('Открыть новую задачу на GitHub', 'Open a new issue on GitHub'), href: 'https://github.com/damn-academy/devops-trainer/issues/new' },
    },
  ],
  sources: src(S.issues, S.langCopyright),
};
