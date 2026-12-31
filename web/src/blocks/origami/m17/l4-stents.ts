// Module 17, lesson 4 «Стент из одного листа». Kuribayashi and colleagues
// (2006): a stent graft folded from a single TiNi shape-memory foil that
// opens at body temperature; Velvaluri and colleagues (2021) on the waterbomb
// pattern of that stent and on how the alloy restores the unfolded shape.
// Living model: origami.x.eng-stent.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, more, note, options, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const STENT_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-stent-temp',
    bi(
      'Лаборатория выбирает сплав для складного стента. У одного сплава превращение начинается при 15\u00a0°C, у другого при 30\u00a0°C, у третьего при 42\u00a0°C. Какой подойдёт, если стент раскрывается теплом тела?',
      'A laboratory chooses an alloy for a folding stent. One alloy transforms at 15\u00a0°C, another at 30\u00a0°C, a third at 42\u00a0°C. Which will do, if the stent opens with body heat?',
    ),
    options(
      [bi('Сплав с превращением при 30\u00a0°C.', 'The alloy that transforms at 30\u00a0°C.'), bi('Температура превращения должна быть выше комнатной, чтобы стент оставался сложенным до установки, и ниже температуры тела, около 37\u00a0°C, чтобы в сосуде он раскрылся.', 'The transformation temperature has to be above room temperature, so the stent stays folded until it is placed, and below body temperature, about 37\u00a0°C, so it opens in the vessel.')],
      [bi('Сплав с превращением при 15\u00a0°C.', 'The alloy that transforms at 15\u00a0°C.'), bi('Такой стент раскроется ещё в операционной и не пройдёт по катетеру.', 'Such a stent opens already in the operating room and will not pass through the catheter.')],
      [bi('Сплав с превращением при 42\u00a0°C.', 'The alloy that transforms at 42\u00a0°C.'), bi('Тело не нагреет стент до 42\u00a0°C, и он останется сложенным. Его пришлось бы раскрывать механически.', 'The body will not warm the stent to 42\u00a0°C, and it will stay folded. It would have to be opened mechanically.')],
    ),
    ['origami.stent'],
  ),
];

export const stentsLesson: Lesson = {
  id: 'origami.stents',
  block: 'origami',
  title: bi('Стент из одного листа', 'A stent from one sheet'),
  summary: bi(
    'Стент вводят в сузившийся сосуд тонкой трубкой и раскрывают внутри. Урок показывает стент, сложенный из одного листа фольги с памятью формы по узору «водяная бомбочка», и объясняет, почему он раскрывается сам, когда согревается до температуры тела.',
    'A stent is brought into a narrowed vessel as a thin tube and opened inside. The lesson shows a stent folded from a single sheet of shape-memory foil on the waterbomb pattern and explains why it opens by itself when it warms to body temperature.',
  ),
  introduces: ['origami.stent'],
  uses: ['origami.deployable-structure', 'origami.waterbomb-base', 'origami.waterbomb-tessellation', 'origami.mountain', 'origami.valley'],
  tier: 'core',
  minutes: 25,
  sources: src([S.kuribayashi, S.velvaluri]),
  sections: [
    text(
      'hook',
      'Когда сосуд сужается из-за отложений на стенке, врачи вводят в него [[origami.stent|стент]], трубку, которая изнутри раздвигает стенки и держит их. Ввести стент можно только тонким, через катетер, а работать он должен широким и жёстким. Значит, это раскрываемая конструкция того же рода, что солнечная батарея, только размером в сантиметры и внутри человека. В этом уроке вы увидите, как такую трубку сложили из одного листа.',
      'When a vessel narrows because of deposits on its wall, doctors place a [[origami.stent|stent]] in it, a tube that pushes the walls apart from inside and holds them. A stent can only go in thin, through a catheter, yet it has to work wide and stiff. So it is a deployable structure of the same kind as a solar array, only centimetres in size and inside a person. In this lesson you will see how such a tube was folded from a single sheet.',
      'hook',
    ),
    text(
      'idea',
      'В 2006 году Каори Курибаяси, Коити Цутия, Чжун Ю и их соавторы опубликовали в журнале Materials Science and Engineering A работу о самораскрывающемся стенте из оригами. Его делают из одного листа фольги сплава никеля и титана с памятью формы. Узор складок наносят на фольгу травлением, затем фольгу складывают по горам и долинам в тонкую трубку. Раскрывается стент при температуре тела, а при необходимости его можно раскрыть нагревом или механически. По размеру авторы рассчитывали на стенты для пищевода и аорты.\n\nПочему сплав раскрывает стент сам? Сплав с памятью формы при низкой температуре мягкий и держит любую форму, которую ему придали, а при нагреве до температуры превращения переходит в высокотемпературную фазу и возвращает форму, заданную при изготовлении. Прасант Велвалури с соавторами в 2021 году пишут, что стент Курибаяси был сложен по узору «водяная бомбочка», той же основе, что и базовая форма из модуля 2, повторённой много раз. Трубка из таких ячеек сжимается в тонкий жгут, а в высокотемпературной фазе раскрывается обратно в трубку.',
      'In 2006 Kaori Kuribayashi, Koichi Tsuchiya, Zhong You and their co-authors published a paper in Materials Science and Engineering A about a self-deployable origami stent. It is made from a single foil of nickel–titanium shape-memory alloy. The crease pattern is etched onto the foil, and then the foil is folded along mountains and valleys into a thin tube. The stent deploys at body temperature: it can be opened by heating or mechanically. The authors sized it for oesophageal and aortic stents.\n\nWhy does the alloy open the stent by itself? At low temperature a shape-memory alloy is soft and holds any shape it is given, and when heated to its transformation temperature it enters a high-temperature phase and returns to the shape set when it was made. Prasanth Velvaluri and colleagues write in 2021 that Kuribayashi’s stent was folded on the waterbomb pattern, the same unit as the base from module 2, repeated many times. A tube of such cells compresses into a thin bundle and in the high-temperature phase opens back into a tube.',
    ),
    ...look(
      'stent',
      'origami.x.eng-stent',
      bi(
        'На модели сосуд, суженный отложением, и катетер, который подводит к сужению сложенный стент. Пройдите шаги и следите за двумя вещами: за температурой стента внизу слева и за тем, как ячейки «водяной бомбочки» на трубке расходятся, когда сплав переходит в горячую фазу.',
        'The model shows a vessel narrowed by a deposit and a catheter that brings a folded stent to the narrowing. Step through and watch two things: the stent’s temperature at the bottom left, and how the waterbomb cells on the tube spread apart when the alloy enters its hot phase.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги. Ручка «Температура превращения сплава» меняет сплав: попробуйте значения ниже комнатной температуры и выше температуры тела. В разделе «Сломать» можно взять сплав, который превращается при 45\u00a0°C. Щелчок по любому элементу открывает карточку с объяснением.',
        'The buttons above the drawing switch steps. The «Transformation temperature of the alloy» knob changes the alloy: try values below room temperature and above body temperature. In the «Break» section you can take an alloy that transforms at 45\u00a0°C. A click on any element opens a card with an explanation.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает, от чего зависит работа стента. Температуру превращения выбирают между комнатной и температурой тела: если она ниже комнатной, стент раскроется ещё на столе и не войдёт в катетер, а если выше температуры тела, останется сложенным в сосуде. Значения температур на модели условные, а принцип тот же, что в статьях.',
      'The model shows what the stent’s work depends on. The transformation temperature is chosen between room and body temperature: if it is below room temperature, the stent opens on the table and will not enter the catheter, and if it is above body temperature, the stent stays folded in the vessel. The temperatures on the model are illustrative, while the principle is the one in the papers.',
    ),
    quiz('quiz-1', 'origami.q.m17-stent-temp'),
    ...more(
      text(
        'later',
        'Работа Велвалури и соавторов 2021 года продолжает ту же линию: они делают из тонких плёнок сплава с памятью формы устройства по мотивам оригами и описывают трубку из ячеек «водяной бомбочки», у которой несколько устойчивых трубчатых состояний.',
        'The 2021 work by Velvaluri and colleagues continues the same line: they make origami-inspired devices from thin films of shape-memory alloy and describe a tube of waterbomb cells with several stable tubular states.',
      ),
    ),
    note(
      'summary',
      'Стент Курибаяси и соавторов сложен из одного листа фольги сплава никеля и титана по узору «водяная бомбочка». Сложенным он проходит по катетеру, а при температуре тела сплав переходит в высокотемпературную фазу и раскрывает стент в трубку. Температуру превращения выбирают между комнатной и температурой тела.',
      'The stent of Kuribayashi and colleagues is folded from a single nickel–titanium foil on the waterbomb pattern. Folded, it passes through a catheter, and at body temperature the alloy enters its high-temperature phase and opens the stent into a tube. The transformation temperature is chosen between room and body temperature.',
    ),
  ],
};
