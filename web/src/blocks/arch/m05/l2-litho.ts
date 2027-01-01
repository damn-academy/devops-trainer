// Lesson 5.2 «Фотолитография: печать светом» (arch.photolithography): how a
// pattern gets onto a wafer (deposition, photoresist, exposure through a
// photomask, development, etching, resist strip), how ion implantation makes
// the source and drain, the model «Фабрика в разрезе» with the prediction
// «что будет, если пропустить проявление», and the interconnect on top with
// chemical-mechanical polishing.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../m02/kit';
import { R } from './refs';

export const L2_QUIZ: QuizItem[] = [
  mcq('arch.m05.q2-implant', bi('В модели вы сделали ионную имплантацию, не сняв резист с затвора, и разрез всё равно совпал с эталоном. Почему так можно?', 'In the model you did the ion implantation without stripping the resist from the gate, and the section still matched the reference. Why is that allowed?'),
    options(
      [bi('Ионы и так не дойдут до кремния под затвором', 'The ions would not reach the silicon under the gate anyway'), bi('Да. Над каналом лежат поликремний затвора и тонкий окисел, и ионы застревают в них. Резист сверху лишь добавляет ещё одну преграду, поэтому снять его можно и до имплантации, и после неё.', 'Yes. The polysilicon of the gate and the thin oxide lie over the channel, and the ions get stuck in them. The resist on top only adds one more barrier, so it can be stripped either before or after the implantation.')],
      [bi('Резист пропускает ионы, и он им не мешает', 'Resist lets ions through and does not get in their way'), bi('Резист задерживает ионы: на этом построена имплантация через маску. Здесь он лежит на затворе, который и без него закрывает канал.', 'Resist stops ions: masked implantation is built on that. Here it lies on the gate, which covers the channel without it.')],
      [bi('Проверка смотрит только на затвор, а исток и сток не проверяет', 'The check looks only at the gate and ignores the source and drain'), bi('Проверка сравнивает и легирование кремния: исток и сток n-типа по бокам и канал p-типа под затвором. Совпало и то и другое.', 'The check also compares the doping of the silicon: the n-type source and drain at the sides and the p-type channel under the gate. Both matched.')],
    ), { concepts: ['arch.ion-implantation', 'arch.photoresist'], slot: 0 }),
  mcq('arch.m05.q2-cmp', bi('Металл осадили на всю пластину, и он заполнил окна в окисле и лёг сверху сплошным слоем. Что будет, если следующий слой проводов положить прямо на него, без химико-механической полировки?', 'Metal was deposited over the whole wafer; it filled the windows in the oxide and lay on top as a solid layer. What happens if the next layer of wires is laid straight on it, without chemical-mechanical polishing?'),
    options(
      [bi('Все контакты окажутся замкнуты одним слоем металла', 'All the contacts end up shorted by one sheet of metal'), bi('Да. Пока металл лежит сплошным слоем, исток, затвор и сток соединены друг с другом. Полировка снимает металл до верха окисла, и в каждом окне остаётся свой отдельный контакт.', 'Yes. While the metal lies as a solid sheet, the source, the gate and the drain are connected to one another. Polishing removes the metal down to the top of the oxide, and each window keeps its own separate contact.')],
      [bi('Ничего: лишний металл только увеличит толщину проводов', 'Nothing: the extra metal only makes the wires thicker'), bi('Лишний металл лежит не только над окнами, но и между ними, и соединяет все контакты друг с другом.', 'The extra metal lies not only over the windows but also between them, and connects all the contacts to each other.')],
      [bi('Металл сам стечёт в окна, и сверху останется окисел', 'The metal flows into the windows by itself, leaving oxide on top'), bi('Осаждённый металл твёрдый и никуда не стекает. Убрать его сверху может только полировка.', 'Deposited metal is solid and does not flow anywhere. Only polishing can remove it from the top.')],
    ), { concepts: ['arch.cmp', 'arch.interconnect'], slot: 2 }),
];

export const L2: Lesson = {
  id: 'arch.photolithography',
  block: 'arch',
  title: bi('Фотолитография: печать светом', 'Photolithography: printing with light'),
  summary: bi(
    'Рисунок транзистора переносят на пластину так же, как фотографию печатают с негатива: светом через фотошаблон на светочувствительный слой. Урок разбирает этот процесс по шагам на живой модели разреза пластины: осаждение плёнок, фоторезист, экспонирование, проявление, травление и ионную имплантацию, а затем металлизацию и химико-механическую полировку.',
    'The pattern of a transistor is carried to the wafer the way a photograph is printed from a negative: with light through a photomask onto a light-sensitive layer. The lesson takes this process step by step on a living model of a wafer cross-section: film deposition, photoresist, exposure, development, etching and ion implantation, and then the interconnect and chemical-mechanical polishing.'),
  introduces: ['arch.photolithography', 'arch.photoresist', 'arch.photomask', 'arch.etching', 'arch.ion-implantation', 'arch.deposition', 'arch.cmp', 'arch.interconnect'],
  uses: ['arch.wafer', 'arch.cleanroom', 'arch.doping', 'arch.n-type', 'arch.p-type', 'arch.nmos', 'arch.gate-oxide'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.asmlSteps, R.asmlHowMade], en: [R.asmlSteps, R.asmlHowMade] },
  sections: [
    text('hook',
      'В прошлом модуле вы разобрали МОП-транзистор: затвор над тонким окислом, а по бокам от него исток и сток из кремния n-типа. На кристалле процессора таких транзисторов миллиарды, и каждый размером в десятки нанометров. Нарисовать их по одному невозможно, поэтому фабрика печатает рисунок целиком, как печатают фотографию с негатива: свет проходит через рисунок и оставляет его отпечаток на светочувствительном слое. Этот урок показывает, как такой отпечаток превращается в настоящий транзистор.',
      'In the previous module you took apart the MOS transistor: a gate over thin oxide, with a source and a drain of n-type silicon on either side. A processor die holds billions of such transistors, each tens of nanometres in size. Drawing them one by one is impossible, so the fab prints the whole pattern at once, the way a photograph is printed from a negative: light passes through the pattern and leaves its print on a light-sensitive layer. This lesson shows how such a print turns into a real transistor.',
      'hook'),
    text('steps',
      'Сначала на пластину наносят плёнку, из которой будет сделана деталь, например поликремний для затвора. Такое нанесение называют **осаждением**: плёнку изолятора, полупроводника или металла кладут на пластину тонким ровным слоем. Поверх плёнки наносят **фоторезист**, коротко резист, то есть светочувствительный полимер. Затем пластину освещают через **фотошаблон**, стеклянную пластину с рисунком одного слоя, которую называют ещё маской. У самого распространённого резиста, позитивного, свет меняет строение засвеченных мест, и в проявителе они растворяются. После проявления на плёнке остаётся рисунок из резиста, повторяющий рисунок маски. Весь этот перенос рисунка светом и называется **фотолитографией**.',
      'First a film is laid on the wafer, the material a part will be made of, for example polysilicon for the gate. Laying a film like this is called **deposition**: a film of insulator, semiconductor or metal is put on the wafer as a thin, even layer. On top of the film goes **photoresist**, or resist for short, a light-sensitive polymer. Then the wafer is lit through a **photomask**, a glass plate with the pattern of one layer, also called a mask. With the most common resist, the positive kind, light changes the structure of the exposed places, and they dissolve in the developer. After development the film carries a pattern of resist that repeats the pattern of the mask. This whole transfer of a pattern by light is called **photolithography**.',
      'explain'),
    text('etch',
      'Рисунок из резиста ещё не деталь, а трафарет. Следующий шаг, **травление**, снимает плёнку везде, где её не закрывает резист: жидким травителем или ионами газовой плазмы. Под резистом плёнка остаётся, и рисунок маски переходит в неё. После этого резист снимают, и на пластине остаётся затвор из поликремния. Исток и сток делают **ионной имплантацией**: пластину обстреливают разогнанными ионами фосфора, они застревают в открытом кремнии и делают его кремнием n-типа, а там, где кремний закрыт плёнкой или резистом, ионы застревают, не дойдя до него.',
      'The pattern of resist is not yet a part but a stencil. The next step, **etching**, removes the film wherever resist does not cover it, with a liquid etchant or with the ions of a gas plasma. Under the resist the film stays, and the mask pattern passes into it. After that the resist is stripped, and a polysilicon gate is left on the wafer. The source and drain are made by **ion implantation**: the wafer is bombarded with accelerated phosphorus ions, which get stuck in bare silicon and turn it into n-type silicon, while where the silicon is covered by a film or by resist, the ions get stuck before they reach it.',
      'explain'),
    text('fab-intro',
      'Модель ниже показывает разрез пластины, то есть вид сбоку на тонкий срез. Внизу лежит кремний p-типа, а над ним плёнки разного цвета; справа или внизу стоит эталон, разрез готового транзистора. Модель уже проиграла первые шаги: окисление, осаждение поликремния, нанесение резиста, экспонирование через маску затвора и проявление. Доведите транзистор до эталона сами и посмотрите, что меняет каждый шаг.',
      'The model below shows a cross-section of a wafer, that is, a side view of a thin slice. At the bottom lies p-type silicon, with films of different colours above it; on the right or below stands the reference, the section of a finished transistor. The model has already played the first steps: oxidation, polysilicon deposition, resist coating, exposure through the gate mask and development. Bring the transistor to the reference yourself and see what each step changes.',
      'look'),
    {
      id: 'fab', kind: 'explainer', step: 'look', explainer: 'arch.m05.fab',
      howto: bi('Модель проигрывает первые шаги сама, а подпись над разрезом говорит, что сделал последний шаг. Нажмите кнопку «Травление», на которую указывает метка, затем «Снятие резиста» и «Ионная имплантация». Под разрезом появится сверка с эталоном по слоям. Кнопка «Отменить последний шаг» возвращает разрез назад, а переключатель «Пропустить проявление» в разделе «Сломать» показывает, что будет без проявителя. Щелчок по любому слою открывает его карточку.', 'The model plays the first steps by itself, and the caption above the section says what the last step did. Press the Etching button that the mark points at, then Resist strip and Ion implantation. A layer-by-layer check against the reference appears under the section. The Undo the last step button takes the section back, and the Skip development switch under Break it shows what happens without the developer. A click on any layer opens its card.'),
      caption: bi('Порядок шагов важен, но не всегда единственен: резист можно снять и после имплантации, потому что затвор и без резиста закрывает канал от ионов. Зато пропущенное проявление или травление без резиста сразу оставляет брак, который виден на разрезе.', 'The order of steps matters, but it is not always unique: the resist can also be stripped after the implantation, because the gate covers the channel from the ions even without resist. A skipped development or an etch without resist, on the other hand, leaves a defect at once, and it shows on the section.'),
    },
    quiz('check-fab', [L2_QUIZ[0].id]),
    text('metal',
      'Готовые транзисторы ещё не соединены друг с другом. Над ними осаждают толстый слой окисла, и ещё одна фотолитография вытравливает в нём окна над истоком, затвором и стоком. Затем на всю пластину осаждают металл: он заполняет окна и ложится сверху сплошным слоем, который замкнул бы все контакты между собой. Лишний металл снимают **химико-механической полировкой**, шлифовкой, в которой работают вместе химический состав и абразив. После неё поверхность снова плоская, а металл остаётся только в окнах. На плоскую поверхность ложится следующий слой проводов, и так слой за слоем строится **металлизация**, сеть проводов, которая соединяет транзисторы в схему. Эту часть вы проведёте сами в лабораторной работе модуля.',
      'The finished transistors are not yet connected to one another. A thick layer of oxide is deposited over them, and one more photolithography etches windows in it above the source, the gate and the drain. Then metal is deposited over the whole wafer: it fills the windows and lies on top as a solid sheet that would short all the contacts together. The extra metal is removed by **chemical-mechanical polishing**, grinding in which chemistry and an abrasive work together. Afterwards the surface is flat again, and metal stays only in the windows. The next layer of wires goes onto the flat surface, and so, layer by layer, the **interconnect** is built, the network of wires that connects the transistors into a circuit. You will take this part through yourself in the module’s lab.',
      'explain'),
    quiz('check-metal', [L2_QUIZ[1].id]),
  ],
};
