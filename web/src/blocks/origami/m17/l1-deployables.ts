// Module 17, lesson 1 «Сложить большое в маленькое». What a deployable
// structure is and what an engineer asks of it: how compactly it packs, how
// many motions it takes to open, and how the material's thickness gets in the
// way. Living model: origami.x.eng-fairing (accordion, map, Miura under one
// fairing).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, note, options, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const DEPLOY_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-deploy-motions',
    bi(
      'Плёнку для спутника можно сложить картой, в два этапа, или по Миуре. Блок по Миуре получается чуть крупнее. Почему инженер всё равно может выбрать Миуру?',
      'A membrane for a satellite can be folded like a map, in two stages, or on the Miura pattern. The Miura block comes out slightly larger. Why might an engineer still choose Miura?',
    ),
    options(
      [bi('Лист Миуры раскрывается одним движением, и в космосе нужен один привод вместо нескольких.', 'A Miura sheet opens with one motion, so in space it needs one drive instead of several.'), bi('Каждое движение раскрытия в космосе требует своего привода и может отказать. Карту раскрывают по этапам в строгом порядке, а лист Миуры разворачивается, если развести два противоположных угла.', 'Every opening motion in space needs its own drive and can fail. A map opens in stages in a strict order, while a Miura sheet unfolds when two opposite corners are pulled apart.')],
      [bi('Лист Миуры не имеет толщины после складывания.', 'A Miura sheet has no thickness once folded.'), bi('Толщина у сложенной плёнки есть при любом узоре и растёт с числом слоёв. Миура выигрывает не толщиной, а числом движений.', 'A folded membrane has thickness with any pattern, and it grows with the number of layers. Miura wins not on thickness but on the number of motions.')],
      [bi('Карту нельзя сложить из плёнки.', 'A map cannot be folded from a membrane.'), bi('Сложить картой можно и плёнку, и бумагу. Неудобство карты в том, что её нужно раскрывать в несколько приёмов и по порядку.', 'A membrane can be folded like a map as well as paper. The inconvenience of the map is that it has to be opened in several steps and in order.')],
    ),
    ['origami.deployable-structure', 'origami.miura-ori'],
  ),
];

export const deployablesLesson: Lesson = {
  id: 'origami.deployables',
  block: 'origami',
  title: bi('Сложить большое в маленькое', 'Folding something big into something small'),
  summary: bi(
    'Солнечные батареи, экраны телескопов и подушки безопасности хранят сложенными и раскрывают в работе. Урок объясняет, что инженер требует от такой конструкции, и на живой модели сравнивает гармошку, карту и узор Миуры под одним обтекателем ракеты.',
    'Solar arrays, telescope shades and airbags are stored folded and opened in service. The lesson explains what an engineer demands of such a structure and compares the accordion, the map and the Miura pattern under one rocket fairing on a living model.',
  ),
  introduces: ['origami.deployable-structure'],
  uses: ['origami.miura-ori', 'origami.rigid-origami', 'origami.pleat', 'origami.tessellation'],
  tier: 'core',
  minutes: 30,
  sources: src([S.jplSolar, S.miuraWiki, S.schenkGuest], [S.jplSolar, S.miuraWiki, S.schenkGuest]),
  sections: [
    text(
      'hook',
      'Ракета выводит груз на орбиту под обтекателем, носовым колпаком диаметром в несколько метров. Солнечной батарее спутника или экрану телескопа в работе нужны десятки метров, и всё это нужно уместить под колпаком, а на орбите раскрыть без людей. В этом модуле вы увидите, как инженеры решают такую задачу узорами складок, которые вы уже складывали из бумаги, и как те же приёмы работают в медицине, в автомобилях, в роботах и даже в молекулах ДНК.',
      'A rocket carries its payload to orbit under a fairing, a nose cone a few metres across. A satellite’s solar array or a telescope’s shade needs tens of metres in service, all of it has to fit under the cone, and in orbit it has to open with no people around. In this module you will see how engineers solve this with crease patterns you have already folded from paper, and how the same techniques work in medicine, in cars, in robots and even in DNA molecules.',
      'hook',
    ),
    text(
      'idea',
      'Изделие, которое хранят и перевозят сложенным, а в работе раскрывают до размера во много раз больше, называют [[origami.deployable-structure|раскрываемой конструкцией]]. От неё инженер требует трёх вещей. Первая — плотная укладка, при которой сложенный блок помещается в отведённый ему объём. Вторая — простое раскрытие: каждое движение требует своего привода, а в космосе каждый привод может отказать, поэтому чем меньше движений, тем надёжнее. Третья — толщина: бумага почти не имеет толщины, а панели солнечных батарей толстые, и с каждым сгибом слоёв становится больше.\n\nИнженер JPL Брайан Триз, работавший над складной солнечной батареей вместе с оригамистом Робертом Лэнгом, сказал об этом так: многое в узоре приходится переосмыслить, чтобы учесть толщину, которая начинает накапливаться с каждым сгибом. Батарея их группы в сложенном виде имела 2,7\u00a0м в поперечнике, а раскрытая — 25\u00a0м.',
      'A product that is stored and carried folded and opened in service to a size many times larger is called a [[origami.deployable-structure|deployable structure]]. An engineer demands three things of it. The first is compact packing: the folded block must fit the space it is given. The second is simple opening: every motion needs its own drive, and in space every drive can fail, so the fewer the motions, the more reliable the structure. The third is thickness: paper has almost none, while solar panels are thick, and every fold adds layers.\n\nThe JPL engineer Brian Trease, who worked on a folding solar array with the origami artist Robert Lang, put it this way: you have to rethink a lot of the design to accommodate the thickness that starts to accumulate with each bend. Their group’s array measured 2.7\u00a0m across folded and 25\u00a0m open.',
    ),
    ...look(
      'fairing',
      'origami.x.eng-fairing',
      bi(
        'На модели квадратная панель, которую нужно уложить под обтекатель ракеты и потом раскрыть. Её можно сложить тремя способами: гармошкой в одну сторону, картой в два этапа и по [[origami.miura-ori|узору Миуры]], который вы складывали в модуле о тесселяциях. Начните с панели по умолчанию и пройдите шаги: следите, помещается ли сложенный блок в обтекатель и сколько движений нужно, чтобы его раскрыть.',
        'The model shows a square panel that has to be packed under a rocket fairing and opened later. It can be folded three ways: as an accordion in one direction, as a map in two stages, and on the [[origami.miura-ori|Miura pattern]] you folded in the tessellation module. Start with the default panel and step through: watch whether the folded block fits the fairing and how many motions it takes to open it.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги, «Проиграть» показывает их подряд. Ручка «Сторона панели» меняет размер панели, ручка «Диаметр обтекателя» — ширину колпака. Щелчок по любому элементу рисунка открывает карточку с объяснением. В разделе «Сломать» можно раскрыть карту в неправильном порядке и посмотреть, что произойдёт.',
        'The buttons above the drawing switch steps, and «Play» shows them in a row. The «Panel side» knob changes the panel’s size, the «Fairing diameter» knob the width of the cone. A click on any element of the drawing opens a card with an explanation. In the «Break» section you can open the map in the wrong order and see what happens.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает выбор, который инженеры делают на самом деле. Гармошка проста, но сжимает панель только в одну сторону, и длинная полоса не помещается в обтекатель. Карта сжимает в обе стороны, но раскрывается в два этапа, и второй этап невозможен, пока не закончен первый. Узор Миуры тоже сжимает панель в обе стороны и при этом раскрывается одним движением, потому что складывается жёстко и все его складки связаны между собой, как вы видели в уроке о [[origami.rigid-origami|жёстком оригами]]. Марк Шенк и Саймон Гест показали, что лист Миуры при раскрытии расширяется сразу вдоль и поперёк; к этому свойству мы вернёмся в уроке о метаматериалах.',
      'The model shows a choice engineers actually make. The accordion is simple but compresses the panel in one direction only, and the long strip does not fit the fairing. The map compresses both ways but opens in two stages, and the second stage cannot start until the first is done. The Miura pattern also compresses the panel both ways and opens with one motion, because it folds rigidly and all its creases are linked, as you saw in the lesson on [[origami.rigid-origami|rigid origami]]. Mark Schenk and Simon Guest showed that a Miura sheet expands lengthwise and crosswise at once as it opens; we will return to this property in the lesson on metamaterials.',
    ),
    quiz('quiz-1', 'origami.q.m17-deploy-motions'),
    note(
      'summary',
      'Раскрываемую конструкцию хранят сложенной и раскрывают в работе. Инженер оценивает её по плотности укладки, по числу движений при раскрытии и по тому, как с ней уживается толщина материала. Узор Миуры сжимает панель в обе стороны и раскрывается одним движением, поэтому его и выбирают для космоса, хотя карта укладывается чуть плотнее.',
      'A deployable structure is stored folded and opened in service. An engineer judges it by how compactly it packs, by how many motions it takes to open, and by how it copes with the material’s thickness. The Miura pattern compresses a panel both ways and opens with one motion, which is why it is chosen for space, even though a map packs slightly more compactly.',
    ),
  ],
};
