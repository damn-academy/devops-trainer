// Module 11, practice lesson «Практика: кривые складки на бумаге»: four models
// on real paper (hypar, concentric-circles, curved-box, shell), each with the
// player in learn mode (self-check after every step), the final self-check
// and the photo check. Real paper is never graded (FOLD-ENGINE §8.4): the
// lesson counts as done when the learner has gone through the steps and
// confirmed the final self-checks. The minutes are the models' minutes:
// 30 + 40 + 30 + 35 = 135.

import type { Lesson } from '../../../core/types';
import { M11, src } from './sources';
import { bi, note, photo, player, selfcheck, text } from './shared';

export const labCurved: Lesson = {
  id: 'origami.m11.lab-curved',
  block: 'origami',
  title: bi('Практика: кривые складки на бумаге', 'Practice: curved creases on paper'),
  summary: bi(
    'Вы складываете из настоящей бумаги четыре модели с объёмной формой: гиперпараболоид, кольцевую волну, кривую коробочку и раковину, сверяясь с эталоном после каждого шага.',
    'You fold four models with a 3D shape from real paper: the hypar, the ring wave, the curved box and the shell, comparing with the reference after every step.',
  ),
  introduces: [],
  uses: ['origami.hypar', 'origami.curved-crease', 'origami.ruling', 'origami.developable-surface', 'origami.pleat', 'origami.precrease', 'origami.collapse'],
  tier: 'core',
  minutes: 135,
  sources: src([M11.curvedHistory, M11.hyparGC, M11.reviewPdf], [M11.curvedHistory, M11.hyparGC, M11.reviewPdf]),
  sections: [
    text(
      'intro',
      'practice',
      'В этом уроке четыре модели, и на все вместе уйдёт около двух с четвертью часов, поэтому их удобно складывать в два-три вечера. Для гипара и кольцевой волны подойдёт обычная бумага для оригами плотностью 70–90\u00a0г/м², а для кривой коробочки и раковины лучше взять бумагу плотнее, около 120\u00a0г/м², или лист для акварели потоньше: плотная бумага лучше держит изгиб. Кроме бумаги понадобятся линейка, карандаш и пустой стержень шариковой ручки или спица, чтобы продавливать кривые складки. Каждая модель открывается в режиме, где после каждого шага можно сверить свою бумагу с эталоном и посмотреть типичные ошибки. В конце модели подтвердите, что ваша модель похожа на эталон, а если хотите, наведите на неё камеру телефона и совместите с контуром эталона.',
      'This lesson has four models, and together they take about two and a quarter hours, so it is convenient to fold them over two or three evenings. For the hypar and the ring wave ordinary origami paper of 70–90\u00a0gsm will do, and for the curved box and the shell heavier paper of about 120\u00a0gsm or a thin watercolour sheet is better: heavy paper holds a bend better. Besides paper you will need a ruler, a pencil and an empty ballpoint refill or a knitting needle to score the curved creases. Each model opens in a mode where after every step you can compare your paper with the reference and look at the typical mistakes. At the end of a model, confirm that your model looks like the reference and, if you like, point your phone camera at it and line it up with the reference outline.',
    ),
    text(
      'hypar-intro',
      'practice',
      'Первая модель — [[origami.hypar|гиперпараболоид]] из квадрата со стороной 20–25\u00a0см. Самое долгое в нём — наметить кольца так, чтобы горы и долины чередовались, как в складке-гармошке; шаги схемы показывают, в каком порядке их сгибать. Собирайте кольца без спешки, понемногу по всем четырём сторонам сразу, сжимая модель к центру, и в конце отпустите её: седло появится само. Если углы перекашивает, проверьте, что складки колец переходят через диагонали без сдвига.',
      'The first model is the [[origami.hypar|hypar]] from a 20–25\u00a0cm square. The longest part is marking the rings so that mountains and valleys alternate, as in a pleat; the steps of the diagram show the order in which to fold them. Gather the rings without hurrying, a little at a time on all four sides at once, squeezing the model towards the centre, and at the end let it go: the saddle appears by itself. If the corners skew, check that the ring creases cross the diagonals without shifting.',
    ),
    player('hypar-player', 'origami.model.hypar'),
    selfcheck('hypar-check', 'origami.model.hypar'),
    photo('hypar-photo', 'origami.model.hypar'),
    text(
      'circles-intro',
      'practice',
      'Вторая модель — кольцевая волна, модель Баухауса из концентрических окружностей. Окружности сложить сгибом нельзя, их продавливают по разметке: ведите стержень по линии равномерно, без рывков, чтобы бороздка была одной глубины по всему кругу. Затем сожмите каждую бороздку пальцами, переходя по кругу, чтобы горы и долины чередовались. Начинайте от центра и двигайтесь к краю, а когда все окружности сложены, разведите руки: кольца пойдут волной, и лист изогнётся седлом. Если волна получилась несимметричной, найдите кольцо, сложенное слабее соседних, и сожмите его сильнее.',
      'The second model is the ring wave, the Bauhaus model of concentric circles. Circles cannot be folded by a straight fold; they are scored along the marking: run the refill along the line evenly, without jerks, so that the groove has the same depth all round the circle. Then pinch each groove with your fingers, moving round the circle, so that mountains and valleys alternate. Start at the centre and work towards the rim, and when all the circles are folded, let go: the rings go into a wave, and the sheet bends into a saddle. If the wave comes out lopsided, find the ring folded more weakly than its neighbours and pinch it harder.',
    ),
    player('circles-player', 'origami.model.concentric-circles'),
    selfcheck('circles-check', 'origami.model.concentric-circles'),
    photo('circles-photo', 'origami.model.concentric-circles'),
    text(
      'box-intro',
      'practice',
      'Третья модель — кривая коробочка, придуманная для курса: четыре дуги соединяют углы квадрата, и когда их складывают, бумага по обе стороны каждой дуги изгибается, а лист поднимается в объём и превращается в неглубокую чашу с изогнутыми стенками. Здесь пригодится наблюдение из урока о кривой складке: бумагу нельзя прижимать к столу. Продавите все четыре дуги, сложите каждую понемногу на весу и подправьте форму, проводя пальцем от складки к краю вдоль линейчатых линий, а не поперёк.',
      'The third model is the curved box, designed for the course: four arcs join the corners of the square, and when they are folded, the paper on both sides of each arc bends, and the sheet rises into 3D as a shallow bowl with curved walls. Here the observation from the curved-crease lesson comes in handy: the paper must not be pressed to the table. Score all four arcs, fold each a little at a time in the air and adjust the shape by running a finger from the crease to the edge along the rulings, not across them.',
    ),
    player('box-player', 'origami.model.curved-box'),
    selfcheck('box-check', 'origami.model.curved-box'),
    photo('box-photo', 'origami.model.curved-box'),
    text(
      'shell-intro',
      'practice',
      'Четвёртая модель — раковина: концентрические дуги вокруг одного угла листа, которые чередуются горой и долиной. Это та же гармошка, что в кольцевой волне, только свёрнутая не в полный круг, а в четверть круга, поэтому лист закручивается вокруг угла, как створка раковины. Складывайте дуги от угла к краю и сжимайте их одновременно, чтобы изгиб распределился по всей модели.',
      'The fourth model is the shell: concentric arcs around one corner of the sheet that alternate mountain and valley. It is the same accordion as in the ring wave, only wrapped not into a full circle but into a quarter circle, so the sheet twists around the corner like a valve of a shell. Fold the arcs from the corner to the edge and pinch them together so that the bend spreads over the whole model.',
    ),
    player('shell-player', 'origami.model.shell'),
    selfcheck('shell-check', 'origami.model.shell'),
    photo('shell-photo', 'origami.model.shell'),
    note(
      'more',
      'review',
      'Если хочется ещё, в каталоге есть четыре модели того же рода. Пятиугольный и шестиугольный гиперпараболоиды складывают так же, как квадратный, только из пятиугольника и шестиугольника, и край у них изгибается сложнее, чем у квадратного седла. «Одна кривая складка» — самая простая модель модуля, её вы видели в уроке о кривой складке, а «Кривая гармошка» состоит из нескольких кривых складок, которые чередуются горой и долиной, как в складке-гармошке.',
      'If you want more, the catalogue has four models of the same kind. The pentagonal and hexagonal hypars are folded like the square one, only from a pentagon and a hexagon, and their rims curve in a more complex way than the square saddle’s. “One curved crease” is the simplest model of the module, which you saw in the curved-crease lesson, and “Curved pleats” is made of several curved creases that alternate mountain and valley, as in a pleat.',
      bi('Ещё четыре модели', 'Four more models'),
    ),
  ],
};
