// Lesson 5.4 «EUV: свет из оловянной плазмы» (arch.euv): the jump from
// 193 nm to 13.5 nm, the tin-droplet source (ASML), multilayer mirrors in a
// vacuum with about 70 % reflectance each (NIST, LLNL; an order of
// magnitude), the model «Источник EUV», the NXE:3800E and EXE:5200B from
// data/chips.ts, High-NA with its half-size field, Intel's acceptance for
// 14A and TSMC's reported plan to do A14 without High-NA, and what a
// process node name is.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { CHIPS } from '../data/chips';
import { mcq, options, quiz, text } from '../m02/kit';
import { R } from './refs';

const chip = (id: string) => CHIPS.find((c) => c.id === id)!.facts;
const EXE = chip('asml-exe5200b');
const NXE = chip('asml-nxe3800e');
const ru = (x: number | string) => String(x).replace('.', ',');

export const L4_QUIZ: QuizItem[] = [
  mcq('arch.m05.q4-mirrors', bi('Вы видели в модели, что после шести отражений до пластины доходит около 12 % собранного света. Почему в литографе EUV нельзя заменить зеркала линзами, чтобы не терять свет?', 'You saw in the model that after six reflections about 12% of the collected light reaches the wafer. Why can’t an EUV scanner replace the mirrors with lenses to avoid losing light?'),
    options(
      [bi('Линза поглотила бы свет 13,5 нм почти целиком', 'A lens would absorb 13.5 nm light almost entirely'), bi('Да. Почти любое вещество поглощает свет с длиной волны 13,5 нм, и даже воздух, поэтому вся оптика EUV зеркальная и стоит в вакууме. Многослойное зеркало отражает около 70 %, и это лучшее, что есть для такого света.', 'Yes. Almost any substance absorbs light with a wavelength of 13.5 nm, even air, so all EUV optics are mirrors standing in a vacuum. A multilayer mirror reflects about 70%, and that is the best there is for such light.')],
      [bi('Линзы для EUV слишком дорого шлифовать с нужной точностью', 'Lenses for EUV are too costly to grind to the needed accuracy'), bi('Точность и правда огромная, но зеркала EUV шлифуют ещё точнее. Линз нет по другой причине: стекло поглощает свет 13,5 нм.', 'The accuracy is indeed enormous, but EUV mirrors are polished even more precisely. There are no lenses for another reason: glass absorbs 13.5 nm light.')],
      [bi('Линзы разворачивали бы рисунок маски вверх ногами', 'Lenses would turn the mask pattern upside down'), bi('Переворот рисунка легко учесть в самой маске. Линзы не годятся потому, что стекло поглощает свет 13,5 нм.', 'A flipped pattern is easy to allow for in the mask itself. Lenses will not do because glass absorbs 13.5 nm light.')],
    ), { concepts: ['arch.euv'], slot: 2 }),
  mcq('arch.m05.q4-highna', bi(`Литограф High-NA EUV с апертурой ${ru(EXE.na)} печатает детали в ${EXE.resolutionNm} нм, а литограф с апертурой ${ru(NXE.na)} — в ${NXE.resolutionNm} нм. Чем фабрика платит за более мелкие детали?`, `A High-NA EUV scanner with an aperture of ${EXE.na} prints ${EXE.resolutionNm} nm features, while a scanner with an aperture of ${NXE.na} prints ${NXE.resolutionNm} nm. What does the fab pay for the finer features?`),
    options(
      [bi('Поле одной экспозиции вдвое меньше, и кадров нужно вдвое больше', 'One exposure field is half the size, so twice as many shots are needed'), bi('Да. Оптика High-NA по-разному уменьшает рисунок вдоль и поперёк, и поле экспозиции стало 26 × 16,5 мм вместо 26 × 33 мм. Чтобы покрыть ту же пластину, литографу нужно вдвое больше экспозиций, а кристалл крупнее половины поля приходится сшивать из двух.', 'Yes. High-NA optics reduce the pattern differently along and across, and the exposure field became 26 × 16.5 mm instead of 26 × 33 mm. To cover the same wafer the scanner needs twice as many exposures, and a die larger than half the field has to be stitched from two.')],
      [bi('Литограф переходит на более длинную волну', 'The scanner moves to a longer wavelength'), bi('Длина волны осталась прежней, 13,5 нм. Мелкие детали дала большая апертура, а платят за неё размером поля.', 'The wavelength stayed the same, 13.5 nm. The finer features come from the larger aperture, and the price is the size of the field.')],
      [bi('Ничем: High-NA дешевле и быстрее предыдущих машин', 'Nothing: High-NA is cheaper and faster than the previous machines'), bi(`По страницам ASML машина с апертурой ${ru(NXE.na)} обрабатывает не меньше 220 пластин в час при дозе 30 мДж/см², а EXE:5200B не меньше 175 при дозе 50 мДж/см², да ещё поле у неё вдвое меньше.`, `According to ASML’s pages the ${NXE.na} machine processes at least 220 wafers an hour at a dose of 30 mJ/cm² and the EXE:5200B at least 175 at 50 mJ/cm², and its field is half the size as well.`)],
    ), { concepts: ['arch.high-na'], slot: 0 }),
];

export const L4: Lesson = {
  id: 'arch.euv',
  block: 'arch',
  title: bi('EUV: свет из оловянной плазмы', 'EUV: light from a tin plasma'),
  summary: bi(
    'Чтобы печатать детали ещё мельче одним экспонированием, понадобился свет с длиной волны 13,5 нм, в четырнадцать раз короче прежнего. Такой свет поглощают воздух и стекло, поэтому литограф EUV получает его из оловянной плазмы, собирает зеркалами и держит в вакууме. Урок показывает источник на живой модели, объясняет, что даёт и чего стоит следующее поколение, High-NA, и почему названия техпроцессов вроде 14A не означают никаких размеров.',
    'To print still finer features in one exposure, light with a wavelength of 13.5 nm was needed, fourteen times shorter than before. Air and glass absorb such light, so an EUV scanner gets it from a tin plasma, gathers it with mirrors and keeps it in a vacuum. The lesson shows the source on a living model, explains what the next generation, High-NA, gives and what it costs, and why process names such as 14A do not stand for any size.'),
  introduces: ['arch.euv', 'arch.high-na', 'arch.process-node'],
  uses: ['arch.rayleigh', 'arch.photolithography', 'arch.photomask', 'arch.multipatterning', 'arch.wafer'],
  tier: 'core',
  minutes: 30,
  sources: {
    ru: [R.asmlLight, R.asmlLenses, R.nistMirrors, R.llnlMirrors, R.asmlHowMade, R.asmlNxe, R.asmlExe, R.asmlHighNa, R.spectrumHighNa, R.intelHighNa, R.trendIntel, R.trendTsmc],
    en: [R.asmlLight, R.asmlLenses, R.nistMirrors, R.llnlMirrors, R.asmlHowMade, R.asmlNxe, R.asmlExe, R.asmlHighNa, R.spectrumHighNa, R.intelHighNa, R.trendIntel, R.trendTsmc],
  },
  sections: [
    text('hook',
      'Вода и многократное экспонирование выжали из света 193 нм почти всё, и каждый новый проход по слою делал кристалл дороже. Следующий шаг потребовал сменить сам свет. ASML выбрала длину волны 13,5 нм, более чем в четырнадцать раз короче, чем у лазера ArF. Такой свет называют крайним ультрафиолетом, по-английски extreme ultraviolet, коротко EUV. Литографию таким светом называют **EUV-литографией**, и всё в ней пришлось изобрести заново: источник, оптику и маску.',
      'Water and multiple patterning squeezed almost everything out of 193 nm light, and every new pass over a layer made the die more expensive. The next step required changing the light itself. ASML chose a wavelength of 13.5 nm, more than fourteen times shorter than that of an ArF laser. Such light is called extreme ultraviolet, EUV for short. Lithography with such light is called **EUV lithography**, and everything in it had to be invented anew: the source, the optics and the mask.',
      'hook'),
    text('source',
      'Свет 13,5 нм литограф ASML получает из плазмы. Генератор выпускает капли расплавленного олова диаметром около 25 мкм со скоростью 70 м/с. Слабый лазерный импульс бьёт по капле и расплющивает её в блин, а следующий, мощный импульс испаряет блин, и олово превращается в плазму, которая светится и излучает нужную волну. Всё это повторяется 50 000 раз в секунду, так что капли летят друг за другом примерно через 1,4 мм.',
      'An ASML scanner makes its 13.5 nm light from a plasma. A generator releases droplets of molten tin about 25 µm across at 70 m/s. A weak laser pulse hits a droplet and flattens it into a pancake, and the next, powerful pulse vaporises the pancake, turning the tin into a plasma that glows and emits the needed wave. All this repeats 50,000 times a second, so the droplets follow one another about 1.4 mm apart.',
      'explain'),
    text('mirrors',
      'Свет 13,5 нм поглощает почти любое вещество, включая воздух и стекло. Поэтому линз в литографе EUV нет: свет собирают и направляют многослойные зеркала, у каждого больше ста слоёв, подобранных так, чтобы отражать эту волну как можно лучше. Вся оптика стоит в вакуумной камере, и даже маска здесь не пропускает свет, а отражает его. Но и лучшее такое зеркало отражает лишь около 70 % света, а каждое следующее отражение снова умножает потери.',
      'Almost any substance absorbs 13.5 nm light, including air and glass. So there are no lenses in an EUV scanner: the light is gathered and steered by multilayer mirrors, each with more than a hundred layers chosen to reflect this wave as well as possible. All the optics stand in a vacuum chamber, and even the mask here does not let light through but reflects it. Yet even the best such mirror reflects only about 70% of the light, and each further reflection multiplies the losses again.',
      'explain'),
    text('euv-intro',
      'Модель ниже показывает источник и путь света. Слева вакуумная камера, в которой падают капли олова и вспыхивает плазма, посередине зеркало-коллектор, справа цепочка зеркал с маской в конце и пластина. Столбики над зеркалами показывают, сколько света осталось после каждого отражения. Модель уже проиграла один удар по капле; посмотрите, как меняется свет на пластине, если отражений становится больше.',
      'The model below shows the source and the path of the light. On the left is the vacuum chamber where the tin droplets fall and the plasma flashes, in the middle the collector mirror, on the right the chain of mirrors with the mask at its end, and the wafer. The bars above the mirrors show how much light is left after each reflection. The model has already played one hit on a droplet; see how the light on the wafer changes when there are more reflections.',
      'look'),
    {
      id: 'euv', kind: 'explainer', step: 'look', explainer: 'arch.m05.euv',
      howto: bi('Модель проигрывает удар по капле сама, а подпись над камерой говорит, что происходит на этом шаге. Откройте список «Число отражений до пластины», на который указывает метка, и выберите 12; модель сначала спросит, во сколько раз меньше света дойдёт. Щелчок по капле, импульсу, зеркалу или пластине открывает карточку с объяснением.', 'The model plays the hit on a droplet by itself, and the caption above the chamber says what is happening in this step. Open the list Reflections before the wafer that the mark points at and pick 12; the model will first ask how many times less light arrives. A click on a droplet, a pulse, a mirror or the wafer opens a card with an explanation.'),
      caption: bi('В модели каждое зеркало отражает ровно 70 %: это порядок величины для зеркал из слоёв молибдена и кремния, а у настоящих зеркал коэффициент немного различается, и число зеркал в литографе модель не воспроизводит. Вывод от этого не меняется: потери перемножаются, поэтому каждое лишнее зеркало требует более мощного источника.', 'In the model every mirror reflects exactly 70%: this is the order of magnitude for mirrors made of layers of molybdenum and silicon, while real mirrors differ slightly, and the model does not reproduce the number of mirrors in a scanner. The conclusion does not change: the losses multiply, so every extra mirror demands a more powerful source.'),
    },
    quiz('check-mirrors', [L4_QUIZ[0].id]),
    text('machines',
      `EUV-литографию не ставят на все слои кристалла. Литографы EUV печатают самые ответственные слои с самыми мелкими деталями, а слои с деталями крупнее по-прежнему печатают машины со светом 193 нм и 248 нм. Серийный литограф ASML NXE:3800E с апертурой ${ru(NXE.na)} печатает детали в ${NXE.resolutionNm} нм. Подставьте это в критерий Рэлея, и выйдет k1 ≈ 0,32: фабрики работают недалеко от предела 0,25.`,
      `EUV lithography is not used for every layer of a die. EUV scanners print the most critical layers with the finest features, while layers with larger features are still printed by machines with 193 nm and 248 nm light. ASML’s production scanner NXE:3800E with an aperture of ${NXE.na} prints ${NXE.resolutionNm} nm features. Put this into the Rayleigh criterion, and you get k1 ≈ 0.32: fabs work not far from the limit of 0.25.`,
      'explain'),
    text('high-na',
      `Следующее поколение, **High-NA EUV**, поднимает апертуру зеркальной оптики с ${ru(NXE.na)} до ${ru(EXE.na)}. Литограф EXE:5200B печатает детали в ${EXE.resolutionNm} нм, в 1,7 раза мельче, и обрабатывает не меньше 175 пластин в час при дозе 50 мДж/см². Но большая апертура досталась дорогой ценой. Оптика High-NA уменьшает рисунок вдоль и поперёк по-разному, и поле одной экспозиции стало 26 × 16,5 мм вместо прежних 26 × 33 мм. Литографу нужно вдвое больше экспозиций на пластину, а кристалл крупнее половины поля приходится печатать двумя кусками и сшивать на стыке.`,
      `The next generation, **High-NA EUV**, raises the aperture of the mirror optics from ${NXE.na} to ${EXE.na}. The EXE:5200B scanner prints ${EXE.resolutionNm} nm features, 1.7 times smaller, and processes at least 175 wafers an hour at a dose of 50 mJ/cm². But the larger aperture came at a price. High-NA optics reduce the pattern differently along and across, and one exposure field became 26 × 16.5 mm instead of the former 26 × 33 mm. The scanner needs twice as many exposures per wafer, and a die larger than half the field has to be printed in two pieces and stitched at the seam.`,
      'explain'),
    text('node',
      'В декабре 2025 года Intel сообщила, что EXE:5200B прошёл приёмочные испытания и будет использоваться для разработки её **техпроцесса** 14A, первого, который опирается на High-NA в самых ответственных слоях. TSMC, по сообщениям отраслевой прессы, которые пересказывает TrendForce, собиралась обойтись без High-NA в своём техпроцессе A14, выпуск которого по плану компании начнётся в 2028 году. Техпроцессом называют поколение производственного процесса фабрики, и его имя легко понять неправильно. Когда-то число в названии равнялось длине затвора, но это соответствие давно разошлось: у транзисторов «130-нанометрового» поколения затвор был длиной 70 нм, а в 2011 году у «22-нанометровых» транзисторов Intel длина затвора была 26 нм. Сегодня «3 нм» или «14A» — это имена, по которым фабрика отличает одно своё поколение от другого, а не размер какой-либо детали.',
      'In December 2025 Intel announced that the EXE:5200B had passed acceptance testing and would be used to develop its 14A **process node**, the first to rely on High-NA for its most critical layers. TSMC, according to industry press reports that TrendForce summarises, planned to do without High-NA for its A14 node, which by the company’s roadmap enters mass production in 2028. A process node is a generation of a fab’s manufacturing process, and its name is easy to misread. Once the number in the name equalled the gate length, but this match fell apart long ago: transistors of the “130 nm” generation had 70 nm gates, and in 2011 Intel’s “22 nm” transistors had a gate length of 26 nm. Today “3 nm” or “14A” are names a fab uses to tell one of its generations from another, not the size of any part.',
      'explain'),
    quiz('check-highna', [L4_QUIZ[1].id]),
  ],
};
