// Module 4, practice lesson «Украшаем ёлку»: real paper with the models of the
// New Year catalogue (COURSE-PLAN.ru.md §7 module 4, item 6 and §8). The
// lesson dresses one tree and the room around it: the star on top, decorations
// for the branches, the ball of thirty Sonobe units from module 3, snowflakes
// for the windows, characters under the tree, a gift and a garland. Only
// models that exist in models/new-year/, models/modular/ and the character
// gallery (models/characters/) are used, and each
// is described from its own file. Each opens in the player with «Смотреть
// сборку» and the self-check; the photo check closes the lesson. A real-paper
// lesson counts as done when the learner has gone through the steps with the
// self-checks (FOLD-ENGINE.md §8.4).

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { M, src } from './sources';
import { howto, model, summary, text, widget } from './shared';

/** One model of the practice: a sentence on why it is here, the player, and where to put the result. */
function practice(slug: string, intro: Bi, after: Bi): Section[] {
  return [
    { id: `${slug}-intro`, kind: 'text', step: 'look', body: intro },
    { id: slug, kind: 'widget', step: 'practice', widget: 'fold.player', props: model(slug) },
    { id: `${slug}-after`, kind: 'text', step: 'explain', body: after },
  ];
}

export const labNewYear: Lesson = {
  id: 'origami.m04.lab-new-year',
  block: 'origami',
  title: bi('Практика: украшаем ёлку', 'Practice: dressing the tree'),
  summary: bi(
    'Практика модуля украшает одну ёлку и комнату вокруг неё моделями каталога «Новый год»: звезда на макушку, игрушки на ветки, шар из тридцати модулей Сонобе, снежинки на окна, персонажи под ёлкой, подарок и гирлянда. Каждая модель открывается схемой с «Смотреть сборку» и самопроверкой, а в конце готовую звезду можно сверить с образцом через камеру телефона.',
    'The module practice dresses one tree and the room around it with models of the «New Year» catalogue: a star for the top, decorations for the branches, the ball of thirty Sonobe units, snowflakes for the windows, characters under the tree, a gift and a garland. Each model opens as a diagram with «Смотреть сборку» and the self-check, and at the end you can compare the finished star with the reference through your phone camera.',
  ),
  introduces: [],
  uses: ['origami.hexagon-from-square', 'origami.strip-folding', 'origami.lock', 'origami.garland', 'origami.fold-and-cut-practice', 'origami.sonobe-unit', 'origami.colouring-rule'],
  tier: 'core',
  minutes: 40,
  sources: src([M.snowflake, M.sonobe], [M.ruSnowflake]),
  sections: [
    text(
      'idea',
      'Все приёмы модуля сходятся здесь, на одной ёлке. Её не обязательно украшать за один вечер: выберите сначала то, что нужно к празднику, а остальное оставьте на каникулы. Модели идут в том порядке, в каком ёлку украшают на самом деле: сначала звезда на макушку, потом игрушки на ветки и шар, потом снежинки на окна, персонажи под ёлкой, подарок и гирлянда через всю комнату. Время у каждой модели указано на её странице в каталоге, а уровень сложности — точками от одной до пяти.',
      'All the techniques of the module come together here, on one tree. It does not have to be dressed in a single evening: choose first what you need for the holiday and leave the rest for the holidays. The models come in the order in which a tree is really dressed: first the star for the top, then decorations and the ball for the branches, then snowflakes for the windows, characters under the tree, a gift and a garland across the room. Each model’s page in the catalogue gives its time, and its difficulty as dots from one to five.',
      'hook',
    ),
    howto(
      'how',
      'Каждая модель открывается схемой. Прокрутите схему до непонятного шага и нажмите «Смотреть сборку», чтобы увидеть его в трёхмерной модели; «Дальше» и «Назад» переходят между шагами. После каждого шага ответьте на вопрос «Ваша модель выглядит так?»: ответ «Нет, иначе» откроет типичные ошибки этого шага. Модель считается сложенной, когда вы подтвердили последний шаг.',
      'Each model opens as a diagram. Scroll the diagram to the unclear step and press «Смотреть сборку» to see it in the 3D model; «Next» and «Back» move between steps. After each step answer the question «Does yours look like this?»: the answer «No, different» opens the typical mistakes of that step. A model counts as folded when you have confirmed its last step.',
    ),
    ...practice('star-six',
      bi('Звезду на макушку складывают из шестиугольника первого урока, золотой стороной наружу. Когда все шесть углов сложены внутрь, в середине между золотыми треугольниками проступает белая шестилучевая звезда в золотой рамке. Её ставят на макушку ёлки или вешают на нитку.', 'The star for the top is folded from the hexagon of the first lesson, gold side out. Once all six corners are folded in, a white six-point star in a gold frame shows in the middle between the gold triangles. It goes on the top of the tree or hangs on a thread.'),
      bi('Пятиконечная и четырёхлучевая звёзды из урока о звёздах тоже годятся на макушку или на ветки; выбирайте те, что лучше смотрятся на вашей ёлке.', 'The five-point and four-point stars of the star lesson also suit the top or the branches; choose whichever look better on your tree.')),
    ...practice('tree-waterbomb',
      bi('Если большой ёлки нет, сложите маленькую на стол. Её складывают из базовой формы «бомбочка»: четыре клапана сужают к средней линии, и получается узкий змей в несколько слоёв, а две складки-ступеньки делят его на три яруса.', 'If there is no big tree, fold a small one for the table. It is folded from the waterbomb base: its four flaps are narrowed to the middle line, giving a narrow kite of several layers, and two pleats divide it into three tiers.'),
      bi('На такую ёлку можно поставить звезду из урока о звёздах, сложенную из маленького квадрата.', 'A star from the star lesson, folded from a small square, can go on top of this tree.')),
    ...practice('icicle',
      bi('Ёлочный шар и колокольчик вы сложили в уроке об игрушках, а теперь к ним добавится сосулька. Это длинная узкая модель из одного квадрата: две пары складок к диагонали делают нижний угол совсем острым, а одна складка выравнивает верх.', 'You folded the bauble and the bell in the lesson on decorations, and now an icicle joins them. It is a long narrow model from one square: two pairs of folds to the diagonal make the bottom corner very sharp, and one fold levels the top.'),
      bi('Варежка с большим пальцем, рождественский носок для подарков и леденец-трость из урока о звёздах тоже годятся на ветки, их схемы есть в каталоге. Ниже идут ещё три игрушки, свеча, фонарик и подарок.', 'The mitten with a thumb, the Christmas stocking for gifts and the candy cane from the star lesson also suit the branches, and their diagrams are in the catalogue. Below are three more decorations: a candle, a lantern and a gift box.')),
    ...practice('candle',
      bi('Свечу складывают из красного квадрата, и её белое пламя — изнанка листа: оно открывается, когда уголки клапанов отгибают наружу.', 'The candle is folded from a red square, and its white flame is the back of the sheet: it shows when the corners of the flaps are folded outwards.'),
      bi('Сложите две-три свечи разного размера и повесьте их рядом: на ветке они смотрятся как подсвечник.', 'Fold two or three candles of different sizes and hang them side by side: on a branch they look like a candlestick.')),
    ...practice('lantern',
      bi('Бумажный фонарик единственный из игрушек требует ножниц: от прямоугольника отрезают узкую полоску для ручки, лист складывают пополам вдоль и от сгиба надрезают оба слоя восемью прорезями, не доводя их до краёв. Развёрнутый лист сворачивают в трубку и слегка сжимают, и полоски между прорезями выгибаются наружу, как рёбра настоящего фонаря.', 'The paper lantern is the only decoration that needs scissors: a narrow strip is cut off the rectangle for the handle, the sheet is folded in half lengthwise, and eight slits are cut through both layers from the fold, stopping short of the edges. The unfolded sheet is rolled into a tube and squeezed a little, and the strips between the slits bow outwards like the ribs of a real lantern.'),
      bi('Фонарик держится на ручке, поэтому вешайте его на ветку за ручку, а не за край трубки.', 'The lantern hangs by its handle, so put it on a branch by the handle, not by the edge of the tube.')),
    ...practice('gift-box',
      bi('Подарок с лентой складывают из квадрата, красного с одной стороны и золотого с другой. Сверху он выглядит как коробка, перевязанная крест-накрест, и лента — изнанка бумаги, которая остаётся видна между уголками.', 'The gift box with a ribbon is folded from a square that is red on one side and gold on the other. Seen from above it looks like a box tied crosswise, and the ribbon is the back of the paper that stays visible between the corners.'),
      bi('Такой подарок складывается за несколько минут, поэтому его удобно класть на стол рядом с тарелками как карточку с именем гостя.', 'This gift takes a few minutes, so it is handy to lay on the table next to the plates as a place card with a guest’s name.')),
    ...widget(
      'ball',
      'fold.assembly',
      { model: 'origami.model.sonobe-icosahedron-30', mode: 'watch', colouring: 'three-colour' },
      bi('Шар из тридцати модулей Сонобе вы собирали в третьем модуле: тридцать модулей образуют икосаэдр с пирамидой на каждой из двадцати граней. Для ёлки сложите модули трёх цветов и соберите их так, чтобы соседние модули не совпадали по цвету: это правило раскраски из урока о раскраске.', 'You assembled the ball of thirty Sonobe units in module 3: thirty units form an icosahedron with a pyramid on each of its twenty faces. For the tree fold units in three colours and assemble them so that neighbouring units never share a colour: this is the colouring rule from the lesson on colouring.'),
      bi('«Дальше» подлетает следующий модуль, и подпись говорит, в чей карман входит его клапан. Цвет модуля на сборке — тот, который нужно взять. Модель вращается мышью или пальцем.', '«Next» brings in the next unit, and the caption says whose pocket its tab goes into. The colour of the unit in the assembly is the one to take. The model rotates with the mouse or a finger.'),
      bi('Каталог оценивает шар примерно в полтора часа работы, поэтому складывайте модули заранее, по несколько за раз. Шар вешают на нитку, продетую между модулями у двух противоположных вершин.', 'The catalogue puts the ball at about an hour and a half of work, so fold the units in advance, a few at a time. The ball hangs on a thread passed between the units at two opposite vertices.'),
      'practice',
    ),
    ...practice('snowflake-cut-square',
      bi('Снежинки на окна вырезают так, как в уроке о снежинках. Эта снежинка вырезается из квадрата: его складывают в клин с углом 30°, и один прямой разрез даёт шестилучевую снежинку-звезду.', 'The snowflakes for the windows are cut as in the lesson on snowflakes. This one is cut from a square: it is folded into a wedge with a 30° angle, and one straight cut gives a six-armed snowflake star.'),
      bi('Для окна сделайте несколько снежинок разного размера. Вырезанная снежинка из шестиугольника и сложенная снежинка без ножниц из урока о снежинках смотрятся рядом с ней хорошо.', 'Make several snowflakes of different sizes for the window. The cut snowflake from a hexagon and the folded snowflake without scissors from the lesson on snowflakes look good next to it.')),
    ...practice('wreath',
      bi('На дверь вешают венок. Его вырезают из квадрата так же, как снежинку: лист складывают в узкий клин из шестнадцати слоёв, два реза делают иголки, а третий вырезает середину. Красный бант получается из изнанки последней складкой.', 'A wreath goes on the door. It is cut from a square like a snowflake: the sheet is folded into a narrow wedge of sixteen layers, two cuts make the needles and a third takes out the middle. The red bow comes from the back of the sheet with the last fold.'),
      bi('Венок вешают на дверь за верхнюю иголку, продев в неё ленту или нитку.', 'The wreath hangs on the door by its top needle, with a ribbon or a thread passed through it.')),
    ...practice('christmas-gnome',
      bi('Рождественского гнома складывают из квадрата, красного с одной стороны и белого с другой, начиная со складок воздушного змея из второго модуля. Высокий красный колпак получается из треугольника над клапанами, большая белая борода получается из самих клапанов, а красный нос выглядывает из-под колпака, когда уголки клапанов отгибают наружу.', 'The Christmas gnome is folded from a square that is red on one side and white on the other, starting with the kite folds of module 2. The tall red hat is the triangle above the flaps, the big white beard is the flaps themselves, and a red nose peeks out from under the hat when the corners of the flaps are folded outward.'),
      bi('Гнома ставят под ёлку: головы у него нет, и колпак сидит прямо на бороде.', 'The gnome stands under the tree: it has no head, and the hat sits straight on the beard.')),
    ...practice('reindeer',
      bi('Голову северного оленя складывают из базовой формы «птица»: две узкие нижние ножки формы расходятся ветвистыми рогами, а верхний ромб становится длинной мордой. Обратные складки рогов вы делали в журавле.', 'The reindeer head is folded from the bird base: the two narrow lower flaps spread out as branching antlers, and the upper diamond becomes the long face. You made reverse folds like those of the antlers in the crane.'),
      bi('Коричневая крафтовая бумага делает оленя похожим на настоящего; поставьте его под ёлку рядом с подарками.', 'Brown kraft paper makes the reindeer look real; stand it under the tree next to the gifts.')),
    ...practice('father-frost',
      bi('Рядом с гномом и оленем под ёлку можно поставить и других персонажей. Голову Деда Мороза из галереи персонажей курса складывают за пять шагов из квадрата, сложенного треугольником синей стороной наружу: подбородок переднего слоя поднимают, и белая изнанка становится лицом и большой бородой, а синяя шапка уголком спускается на лоб. По синей шапке без помпона его и отличают от Санты.', 'Other characters can stand under the tree next to the gnome and the reindeer. The head of Father Frost from the course’s character gallery is folded in five steps from a square folded into a triangle with the blue side out: the chin of the front layer is lifted, the white back of the paper becomes the face and the big beard, and the blue hat comes down over the forehead in a point. The blue hat without a pompom is what sets him apart from Santa.'),
      bi('В галерее персонажей у Деда Мороза есть ещё две версии: фигура в шубе с круглой шапкой и белой опушкой и фигура в шапке-боярке.', 'The character gallery has two more versions of Father Frost: a figure in a coat with a round hat and white fur trim, and a figure in a round boyar hat.')),
    ...practice('santa',
      bi('Голова Санты складывается из красного квадрата: колпак с белым помпоном, белая борода клином и восемь сгибов.', 'Santa’s head is folded from a red square: a hat with a white pompom, a pointed white beard and eight folds.'),
      bi('Колпак Санты из урока об игрушках можно повесить на ёлку, а голову Санты поставить под неё, рядом с Дедом Морозом.', 'The Santa hat from the lesson on decorations can hang on the tree, and Santa’s head can stand under it, next to Father Frost.')),
    ...practice('snowman',
      bi('Снеговика во весь рост складывают из длинной полоски, чёрной с одной стороны и белой с другой. Шею даёт гармошка, суженная по краям, а чёрные шляпа и шарф получаются из лицевой стороны бумаги.', 'The full-length snowman is folded from a long strip, black on one side and white on the other. The neck is a pleat narrowed at its edges, and the black hat and scarf are the front of the paper.'),
      bi('Поставьте снеговика рядом с Дедом Морозом и Сантой, и компания под ёлкой собрана.', 'Stand the snowman next to Father Frost and Santa, and the company under the tree is complete.')),
    ...practice('gift-envelope',
      bi('Под ёлкой нужен подарок. Конверт из урока об игрушках закрывается замком без клея, и в него помещается открытка; сложите его из квадрата со стороной 20 см.', 'A gift is needed under the tree. The envelope from the lesson on decorations closes with a lock without glue and holds a card; fold it from a 20 cm square.'),
      bi('Положите открытку внутрь до того, как заправлять верхний угол под нижний клапан.', 'Put the card inside before tucking the top corner under the bottom flap.')),
    ...practice('champagne-bottle',
      bi('На праздничный стол сложите бутылку шампанского. Её складывают из прямоугольника 2 : 1 за четыре шага: золотая фольга на горлышке получается сменой цвета, а плечи бутылки — двумя наклонными складками назад.', 'For the festive table fold a champagne bottle. It is folded from a 2 : 1 rectangle in four steps: the gold foil on the neck comes from a colour change, and the shoulders of the bottle from two slanted folds behind.'),
      bi('Бутылку можно положить на тарелку гостя вместе с подарком с лентой.', 'The bottle can lie on a guest’s plate together with the gift box.')),
    ...practice('garland-flag',
      bi('Через всю комнату протяните гирлянду из флажков. Каждая полоска даёт четыре флажка за несколько минут, а нитку закрепляют внутри загнутой кромки.', 'Run a garland of flags across the room. Each strip gives four flags in a few minutes, and the thread is held inside the folded hem.'),
      bi('Завяжите узелки между полосками, чтобы они не съехали к середине провисающей нитки.', 'Tie knots between the strips so that they do not slide to the middle of the sagging thread.')),
    ...widget(
      'photo',
      'fold.photo',
      model('star-six'),
      bi('Когда звезда на макушку готова, сверьте её с образцом. Камера телефона показывает вашу звезду, а поверх неё — контур образца; так видно, какой луч вышел короче.', 'When the star for the top is ready, compare it with the reference. The phone camera shows your star with the outline of the reference on top; that way you can see which point came out shorter.'),
      bi('Нажмите «Включить камеру» и наведите её на звезду, лежащую на столе. Перетащите контур так, чтобы он совпал с вашей моделью, и меняйте его размер и поворот ручками по углам. Фотография никуда не отправляется. Если вы подключили свою нейросеть, кнопка «Попросить разбор у вашей нейросети» отправит ей снимок и образец и покажет ответ; на прогресс разбор не влияет.', 'Press «Turn on the camera» and point it at the star lying on the table. Drag the outline to match your model, and change its size and rotation with the handles at the corners. The photo is not sent anywhere. If you have connected your own AI, the button «Ask your AI for a review» sends it the photo and the reference and shows the answer; the review does not affect progress.'),
      bi('Звезда, у которой один луч заметно короче, выдаёт неточный шестиугольник: проверьте его углы так, как это делали в первом уроке, и сложите звезду из нового листа.', 'A star with one point visibly shorter betrays an inexact hexagon: check its angles as you did in the first lesson and fold the star from a new sheet.'),
      'practice',
    ),
    summary(
      'Ёлка украшена: шестилучевая звезда на макушке, игрушки на ветках, шар из тридцати модулей в три цвета, снежинки на окнах, персонажи под ёлкой, конверт с замком и гирлянда из флажков. В итоговом уроке модуля короткий квиз проверит, что вы помните о многоугольниках, звёздах, замке и разрезах, а экзамен попросит сложить клин для пятиугольника виртуально и предсказать фигуру по разрезу.',
      'The tree is dressed: the six-point star on top, decorations on the branches, the ball of thirty units in three colours, snowflakes on the windows, characters under the tree, an envelope with a lock and a garland of flags. In the module’s final lesson a short quiz checks what you remember about polygons, stars, the lock and cuts, and the exam asks you to fold the wedge for a pentagon virtually and predict a shape from a cut.',
    ),
  ],
};
