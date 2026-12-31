// The last lesson of module 11: the module quiz (4–6 items, at least two
// kinds, at least one application item) and what comes next in the course.
// The items mix the lessons: the hypar and its
// extra creases, why a curved crease bends the paper, rulings, the circles.

import type { Lesson, QuizItem } from '../../../core/types';
import { M11, src } from './sources';
import { bi, match, mcq, multi, opt, options, order, text } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  match(
    'origami.q.m11-final-match',
    bi('Сопоставьте модель с тем, что происходит с бумагой, когда её отпускают', 'Match the model with what happens to the paper when it is let go'),
    [
      ['hypar', bi('квадрат с концентрическими квадратами и диагоналями', 'a square with concentric squares and diagonals'), bi('закручивается в седло; без мелких лишних складок не складывается', 'twists into a saddle; does not fold without small extra creases')],
      ['circles', bi('круг с концентрическими окружностями', 'a circle with concentric circles'), bi('складки уходят волной из плоскости, лист изгибается седлом', 'the creases leave the plane in a wave, the sheet bends into a saddle')],
      ['arc', bi('квадрат с одной дугой', 'a square with one arc'), bi('бумага по обе стороны дуги изгибается в противоположные стороны', 'the paper on both sides of the arc bends in opposite senses')],
      ['line', bi('квадрат с одной прямой складкой', 'a square with one straight crease'), bi('обе половины остаются плоскими', 'both halves stay flat')],
    ],
    ['origami.hypar', 'origami.curved-crease'],
    bi(
      'Прямая складка оставляет бумагу плоской, кривая заставляет её изогнуться. Из кривых складок, чередующихся горой и долиной, получаются седла, а гипар из прямых складок приходит к седлу только с помощью мелких изломов между кольцами.',
      'A straight crease leaves the paper flat, a curved one makes it bend. Curved creases that alternate mountain and valley give saddles, while the hypar of straight creases reaches a saddle only with the help of small kinks between the rings.',
    ),
  ),
  multi(
    'origami.q.m11-final-true',
    bi('Какие утверждения о кривых складках верны? Отметьте все.', 'Which statements about curved creases are true? Mark all of them.'),
    [
      opt('bend', true, bi('Лист, сложенный по кривой складке, не может остаться плоским по обе её стороны.', 'A sheet folded along a curved crease cannot stay flat on both sides of it.'), bi('Две плоскости пересекаются только по прямой, а складка кривая.', 'Two planes meet only along a straight line, and the crease is curved.')),
      opt('ruling', true, bi('Изогнутая бумага в каждой точке прямая хотя бы в одном направлении.', 'Bent paper is straight in at least one direction at every point.'), bi('Это направление линейчатой линии: бумага изгибается только поперёк неё.', 'This is the direction of the ruling: paper bends only across it.')),
      opt('stretch', false, bi('Возле кривой складки бумага немного растягивается, иначе она бы не изогнулась.', 'Near a curved crease the paper stretches a little, otherwise it could not bend.'), bi('Бумага изгибается без растяжения: каждая половина остаётся развёртывающейся поверхностью.', 'Paper bends without stretching: each half stays a developable surface.')),
      opt('flat', false, bi('Если нажать посильнее, кривая складка ляжет плоско.', 'If you press harder, a curved crease lies flat.'), bi('Плоско кривая складка не ложится никогда; нажим только ломает бумагу заломами.', 'A curved crease never lies flat; pressing only breaks the paper into kinks.')),
    ],
    ['origami.curved-crease', 'origami.ruling', 'origami.developable-surface'],
    bi(
      'Кривая складка изгибает бумагу, но не растягивает её. Изогнутый лист состоит из прямых линейчатых линий, и форма модели определяется тем, как они расположены.',
      'A curved crease bends paper but does not stretch it. A bent sheet is made of straight rulings, and the shape of the model is set by how they are arranged.',
    ),
  ),
  mcq(
    'origami.q.m11-final-lamp',
    bi(
      'Вы делаете абажур из полосы плотной бумаги с волнистой складкой посередине. Чтобы выровнять стенку, вы хотите провести по ней ребром линейки. В каком направлении линейка ляжет на бумагу всей длиной?',
      'You are making a lampshade from a strip of heavy paper with a wavy crease along the middle. To even out the wall, you want to run the edge of a ruler over it. In which direction does the ruler lie on the paper along its whole length?',
    ),
    options(
      bi('Вдоль линейчатых линий, от складки к краю полосы.', 'Along the rulings, from the crease to the edge of the strip.'),
      [
        bi('Вдоль складки.', 'Along the crease.'),
        bi('Складка волнистая и в объёме тоже кривая, поэтому прямая линейка ляжет на неё только в одной точке.', 'The crease is wavy and curved in 3D too, so a straight ruler touches it at a single point.'),
      ],
      [
        bi('В любом направлении, если бумага достаточно плотная и не мнётся.', 'In any direction, as long as the paper is heavy enough not to crumple.'),
        bi('Плотность не делает изогнутую бумагу плоской: поперёк линейчатых линий стенка изогнута у любой бумаги.', 'Weight does not make bent paper flat: across the rulings the wall is curved whatever the paper.'),
      ],
    ),
    ['origami.ruling'],
    bi(
      'Изогнутая стенка прямая только вдоль линейчатых линий, поэтому и разглаживать её нужно в этом направлении, от складки к краю.',
      'A bent wall is straight only along its rulings, so it should also be smoothed in that direction, from the crease to the edge.',
    ),
  ),
  order(
    'origami.q.m11-final-order',
    bi('Расставьте по порядку, как складывают кольцевую волну из готового круга с разметкой', 'Put in order how the ring wave is folded from a marked circle'),
    [
      ['score', bi('Продавить все окружности по разметке стержнем', 'Score all the circles along the marking with a refill')],
      ['pinch', bi('Сжать каждую бороздку пальцами по кругу, чередуя горы и долины', 'Pinch each groove with the fingers round the circle, alternating mountains and valleys')],
      ['gather', bi('Собрать все кольца понемногу, от центра к краю', 'Gather all the rings a little at a time, from the centre to the rim')],
      ['release', bi('Отпустить модель, чтобы лист сам нашёл седло', 'Let the model go so that the sheet finds the saddle by itself')],
    ],
    ['origami.curved-crease'],
    bi(
      'Кривые складки сначала продавливают, потому что сгибом их не сделать, потом складывают по всему кругу и в конце отпускают: форму находит сама бумага.',
      'Curved creases are scored first, because they cannot be made by a straight fold, then folded all round the circle and finally let go: the paper finds the shape by itself.',
    ),
  ),
  mcq(
    'origami.q.m11-final-hypar-kinks',
    bi(
      'Руководительница кружка показывает ученикам гипар и замечает между кольцами крошечные изломы, которых нет на схеме. Это ошибка складывания?',
      'The leader of a folding club shows her group a hypar and notices tiny kinks between the rings that are not in the diagram. Is this a folding mistake?',
    ),
    options(
      bi('Нет: с одними складками схемы модель сложиться не может, и бумага добавляет мелкие складки сама.', 'No: the model cannot fold with the diagram’s creases alone, and the paper adds small creases by itself.'),
      [
        bi('Да: изломы означают, что кольца намечены неровно.', 'Yes: the kinks mean the rings were marked unevenly.'),
        bi('Неровная разметка даёт перекос углов, а мелкие изломы появляются и у идеально размеченного гипара: так доказали в 2011 году.', 'Uneven marking skews the corners, while small kinks appear even in a perfectly marked hypar: this was proved in 2011.'),
      ],
      [
        bi('Да: бумага слишком тонкая.', 'Yes: the paper is too thin.'),
        bi('Изломы появятся на бумаге любой плотности, потому что их требует геометрия модели, а не материал.', 'The kinks appear on paper of any weight, because the geometry of the model requires them, not the material.'),
      ],
    ),
    ['origami.hypar'],
    bi(
      'Статья Демейнов, Харт, Прайса и Тати доказывает, что узор гипара в точности не складывается, а с дополнительными складками складывается. Изломы между кольцами и есть эти дополнительные складки.',
      'The paper by the Demaines, Hart, Price and Tachi proves that the hypar pattern does not fold as it stands but folds with additional creases. The kinks between the rings are those additional creases.',
    ),
  ),
];

export const final: Lesson = {
  id: 'origami.m11.final',
  block: 'origami',
  title: bi('Итоги модуля 11: повторение и что дальше', 'Module 11 wrap-up: review and what comes next'),
  summary: bi(
    'Вопросы по модулю повторяют, как кривая складка изгибает бумагу, где лист остаётся прямым и почему гипару нужны лишние складки, а в конце урока рассказано, чем займётся следующий модуль.',
    'The module quiz goes over how a curved crease bends paper, where the sheet stays straight and why the hypar needs extra creases, and the end of the lesson tells you what the next module is about.',
  ),
  introduces: [],
  uses: ['origami.hypar', 'origami.curved-crease', 'origami.ruling', 'origami.developable-surface'],
  tier: 'core',
  minutes: 10,
  sources: src([M11.hyparGC, M11.reviewPdf, M11.developable], [M11.hyparGC, M11.reviewPdf, M11.ruDevelopable]),
  sections: [
    text(
      'intro',
      'hook',
      'Проверка ниже состоит из пяти заданий и занимает около десяти минут. Она охватывает весь модуль сразу: что происходит с бумагой у прямой и у кривой складки, где изогнутый лист остаётся прямым, в каком порядке складывают кольцевую волну и откуда у гипара берутся изломы, которых нет на схеме.',
      'The quiz below has five items and takes about ten minutes. It covers the whole module at once: what happens to paper at a straight and at a curved crease, where a bent sheet stays straight, in what order the ring wave is folded and where the hypar’s kinks that are not in the diagram come from.',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Вопросы по модулю', 'Questions on the module'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'next',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Что дальше', 'What comes next'),
      body: bi(
        'Если какой-то вопрос поставил вас в тупик, сложите кольцевую волну из концентрических кругов ещё раз и посмотрите, где лист между складками остаётся прямым: эти прямые и есть образующие, о которых шла речь в модуле. В двенадцатом модуле вы узнаете, почему одни узоры складываются в плоскую фигуру, а другие нет, и научитесь проверять это по правилам Маэкавы и Кавасаки.',
        'If a question left you stuck, fold the ring wave of concentric circles once more and see where the sheet between the creases stays straight: those straight lines are the rulings the module talked about. In the twelfth module you will learn why some patterns fold flat and others do not, and how to check it by the Maekawa and Kawasaki rules.',
      ),
    },
  ],
};
