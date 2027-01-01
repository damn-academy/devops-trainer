// Practice lessons of module 7 (plan §7, М7 п. 6) on real paper: the models
// that move in your hands, then the models that fly and the flexagon. The
// plan's list is split in two lessons so that each stays within 40 minutes.
// Every model gets the player with «Смотреть сборку» and self-checks and the
// photo check.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { callout, photo, player, text } from '../m05/shared';
import { src7 } from './shared-extra';

const model = (slug: string, intro: [string, string]): Section[] => [
  text(`${slug}-intro`, intro[0], intro[1], 'practice'),
  player(slug, `origami.model.${slug}`, { mode: 'learn' }),
  photo(`${slug}-photo`, `origami.model.${slug}`),
];

export const labToys: Lesson = {
  id: 'origami.m07.lab-toys',
  block: 'origami',
  title: bi('Практика: модели, которые двигаются в руках', 'Practice: models that move in your hands'),
  summary: bi(
    'Вы складываете из настоящей бумаги машущую птицу, прыгающую лягушку, говорящую ворону, гадалку, хлопушку, вертушку и прыгающую звезду и проверяете, что каждая двигается.',
    'You fold the flapping bird, the jumping frog, the talking crow, the fortune teller, the banger, the pinwheel and the jumping star from real paper and check that each of them moves.',
  ),
  introduces: [],
  uses: ['origami.action-model', 'origami.mechanism-hinge', 'origami.bird-base', 'origami.blintz-base', 'origami.windmill-base', 'origami.pleat'],
  tier: 'core',
  minutes: 40,
  sources: src7(['action-origami-wiki', 'paper-fortune-teller-wiki'], ['action-origami-wiki', 'paper-fortune-teller-wiki', 'ru-origami-wiki']),
  sections: [
    text(
      'hook',
      'Здесь собраны семь моделей, которые двигаются: каждую вы складываете по шагам, сверяетесь с эталоном после каждого шага, а в конце проверяете главное — двигается ли она. Если модель сложена верно, но не двигается, почти всегда виноват шарнир: он проглажен до залома или зажат соседним слоем. Порядок любой, но машущую птицу и лягушку лучше сложить первыми, потому что на них разобраны шарнир и пружина.',
      'Here are seven models that move: you fold each of them step by step, compare it with the reference after every step, and at the end check the main thing, whether it moves. If a model is folded correctly but does not move, the hinge is almost always to blame: it has been pressed into a kink or is clamped by a neighbouring layer. Any order works, but fold the flapping bird and the frog first, because the hinge and the spring were explained on them.',
      'hook',
    ),
    ...model('flapping-bird', ['Машущая птица складывается из базовой формы «птица». В конце держите её за основание шеи и тяните хвост: крылья должны подниматься и опускаться.', 'The flapping bird is folded from the bird base. At the end hold it by the base of the neck and pull the tail: the wings should rise and fall.']),
    ...model('jumping-frog', ['Прыгающую лягушку лучше складывать из половины каталожной карточки. Нажмите на ступеньку под спиной и дайте пальцу соскользнуть: лягушка должна подпрыгнуть.', 'The jumping frog is best folded from half an index card. Press the pleat under its back and let your finger slide off: the frog should jump.']),
    ...model('talking-crow', ['Говорящая ворона открывает клюв, когда вы сближаете её бока. Если клюв открывается туго, ослабьте сгиб между его половинами.', 'The talking crow opens its beak when you bring its sides together. If the beak opens stiffly, loosen the fold between its halves.']),
    ...model('fortune-teller', ['Гадалка складывается из «блинчика», сложенного дважды. Вставьте пальцы в карманы и проверьте, что она открывается в обе стороны по очереди.', 'The fortune teller is folded from the blintz base made twice. Put your fingers into the pockets and check that it opens both ways in turn.']),
    ...model('banger', ['Хлопушку складывают из прямоугольника. Возьмите её за острые углы и резко взмахните вниз: внутренний клапан должен вывернуться и хлопнуть.', 'The banger is folded from a rectangle. Hold it by the sharp corners and swing it down hard: the inner flap should swing out and bang.']),
    ...model('pinwheel', ['Вертушка складывается из базовой формы «мельница», которую вы прошли в пятом модуле. Закрепите её на палочке булавкой через центр, не прижимая, и подуйте на лопасти.', 'The pinwheel is folded from the windmill base you met in module 5. Fix it to a stick with a pin through the centre without pressing it tight, and blow on the vanes.']),
    ...model('jumping-star', ['Прыгающая звезда — модель курса: её лучи сжимают, и, распрямляясь, они подбрасывают звезду, так же как ступенька подбрасывает лягушку.', 'The jumping star is a course model: you press its points together, and as they straighten they throw the star up, just as the pleat throws the frog.']),
    callout(
      'done',
      'note',
      'Чтобы почувствовать, как бумага работает шарниром и пружиной, сложите хотя бы три модели и после каждого шага сверяйтесь с эталоном. Готовую модель можно сфотографировать и сравнить с контуром эталона.',
      'To get a feel for how paper works as a hinge and a spring, fold at least three models and check each step against the reference. You can photograph a finished model and compare it with the outline of the reference.',
      undefined,
      'review',
    ),
  ],
};

export const labFlight: Lesson = {
  id: 'origami.m07.lab-flight',
  block: 'origami',
  title: bi('Практика: три самолёта и флексагон', 'Practice: three planes and a flexagon'),
  summary: bi(
    'Вы складываете «стрелу», планер и журавль-планёр, настраиваете их полёт рулями высоты и скрепкой и складываете гексафлексагон с тремя лицами.',
    'You fold the dart, the glider and the crane glider, trim their flight with the elevators and a paper clip, and fold a hexaflexagon with three faces.',
  ),
  introduces: [],
  uses: ['origami.paper-airplane-cg', 'origami.flexagon', 'origami.action-model'],
  tier: 'core',
  minutes: 40,
  sources: src7(['nasa-trim', 'paper-plane-wiki', 'flexagon-wiki'], ['nasa-trim', 'ru-paper-plane-wiki', 'ru-flexagon-wiki']),
  sections: [
    text(
      'hook',
      'Три самолёта летают по-разному: «стрела» быстро и прямо, планер медленно и плавно, а журавль-планёр показывает, что лететь может и модель, сложенная как птица. Сложите каждый, бросьте пять раз и по полёту определите, что подправить: пикирование лечат отгибом задних краёв крыльев вверх, волны со сваливанием — уменьшением отгиба или скрепкой на носу, кувырки — скрепкой на носу. В конце сложите флексагон и найдите его третье лицо.',
      'The three planes fly differently: the dart fast and straight, the glider slowly and smoothly, and the crane glider shows that a model folded like a bird can fly too. Fold each one, throw it five times, and tell from the flight what to adjust: a dive is cured by bending the trailing edges up, waves with stalls by reducing the bend or a clip on the nose, tumbling by a clip on the nose. At the end fold the flexagon and find its third face.',
      'hook',
    ),
    ...model('plane-dart', ['«Стрелу» бросают резко и чуть вверх. Если она пикирует, отогните задние края крыльев вверх на два миллиметра.', 'Throw the dart hard and slightly upwards. If it dives, bend the trailing edges of the wings up by two millimetres.']),
    ...model('plane-glider', ['Планер бросают плавно, почти горизонтально. Если он взмывает и сваливается, опустите задние края крыльев.', 'Throw the glider smoothly, almost level. If it shoots up and stalls, lower the trailing edges of the wings.']),
    ...model('crane-glider', ['Журавль-планёр бросают плавно, держа за низ тела. Настраивайте его так же, рулями высоты и скрепкой.', 'Throw the crane glider smoothly, holding it by the bottom of the body. Trim it the same way, with the elevators and a clip.']),
    ...model('hexaflexagon', ['Когда флексагон склеен, нарисуйте на каждом лице свой знак или раскрасьте его своим цветом, чтобы различать лица. Сделайте три перегиба подряд и проверьте, что флексагон вернулся к первому лицу.', 'Once the flexagon is glued, draw a sign or use a colour of its own on each face so that you can tell the faces apart. Make three flexes in a row and check that the flexagon has come back to the first face.']),
    { ...text('longrange-intro', 'Если три самолёта освоены, сложите четвёртый, дальний. У него тяжёлый нос, который не раскрывается в полёте, поэтому его можно бросать сильно, и он уходит далеко по пологой линии. Настраивают его так же, рулями высоты.', 'Once the three planes work, fold a fourth, the long-range plane. Its heavy nose does not open in flight, so it can be thrown hard and travels far along a shallow path. It is trimmed the same way, with the elevators.', 'practice'), detail: true },
    { ...player('plane-longrange', 'origami.model.plane-longrange', { mode: 'diagram' }), detail: true },
    { ...text('hexahexa-intro', 'Гексагексафлексагон складывают из длинной полоски в девятнадцать треугольников: её сначала скручивают, а потом складывают так же, как тригексафлексагон. У него шесть лиц, и три последних приходится поискать.', 'The hexahexaflexagon is folded from a long strip of nineteen triangles: the strip is first rolled up and then folded the same way as the trihexaflexagon. It has six faces, and the last three take some searching.', 'practice'), detail: true },
    { ...player('hexahexaflexagon', 'origami.model.hexahexaflexagon', { mode: 'diagram' }), detail: true },
    callout(
      'done',
      'note',
      'Из этого урока стоит сложить хотя бы один самолёт и флексагон, сверяясь с эталоном после каждого шага: самолёт покажет, как центр тяжести меняет полёт, а флексагон покажет, как бумага выворачивается новой гранью.',
      'From this lesson, fold at least one plane and the flexagon, checking each step against the reference: the plane shows how the centre of gravity changes the flight, and the flexagon shows how paper turns inside out to show a new face.',
      undefined,
      'review',
    ),
  ],
};
