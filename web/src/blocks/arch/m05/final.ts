// The final lesson of module 5 (arch.m05.final): a recap and a module quiz
// of four kinds: the order of a photolithography cycle, a Rayleigh
// calculation, process node names, and a prediction on the model «Пластина».

import { bi } from '../../../core/i18n';
import type { Lesson, OrderItem, QuizItem } from '../../../core/types';
import { calc, mcq, options, quiz, text } from '../m02/kit';
import { waferCalc } from './models/wafer-core';
import { WAFER_COST } from './models/wafer';
import { R } from './refs';

export const FINAL_ORDER: OrderItem = {
  id: 'arch.m05.qf-order',
  kind: 'order',
  prompt: bi('Расставьте по порядку шаги, которыми рисунок маски переносится в плёнку поликремния.', 'Put in order the steps that transfer the pattern of a mask into a polysilicon film.'),
  steps: [
    { id: 'depo', text: bi('Осадить на пластину слой поликремния', 'Deposit a layer of polysilicon on the wafer') },
    { id: 'resist', text: bi('Покрыть плёнку фоторезистом', 'Coat the film with photoresist') },
    { id: 'expose', text: bi('Осветить резист через фотошаблон', 'Light the resist through the photomask') },
    { id: 'develop', text: bi('Смыть засвеченный резист проявителем', 'Wash away the exposed resist with developer') },
    { id: 'etch', text: bi('Стравить плёнку там, где резиста нет', 'Etch the film where there is no resist') },
    { id: 'strip', text: bi('Снять оставшийся резист', 'Strip the remaining resist') },
  ],
  concepts: ['arch.photolithography', 'arch.photoresist', 'arch.photomask', 'arch.etching', 'arch.deposition'],
};

export const FINAL_CD = calc('arch.m05.qf-cd',
  bi('Литограф со светом лазера KrF, 248 нм, и апертурой 0,8 работает при k1 = 0,35. Какую наименьшую ширину линии CD он напечатает? Ответ дайте в нанометрах.', 'A scanner with KrF laser light of 248 nm and an aperture of 0.8 works at k1 = 0.35. What is the smallest line width CD it prints? Give the answer in nanometres.'),
  (0.35 * 248) / 0.8,
  {
    rel: 0.05,
    hints: [bi('CD = k1 · λ / NA.', 'CD = k1 · λ / NA.')],
    mistakes: [{ answer: (2 * 0.35 * 248) / 0.8, why: bi('Это наименьший шаг, линия вместе с просветом. CD вдвое меньше.', 'This is the smallest pitch, a line together with a space. CD is half of it.') }],
    explain: bi('CD = 0,35 · 248 / 0,8 ≈ 108,5 нм.', 'CD = 0.35 · 248 / 0.8 ≈ 108.5 nm.'),
    concepts: ['arch.rayleigh'],
  });

const c300 = waferCalc(300, 0.2, WAFER_COST).cost, c600 = waferCalc(600, 0.2, WAFER_COST).cost;

export const FINAL_QUIZ: QuizItem[] = [
  FINAL_ORDER,
  FINAL_CD,
  mcq('arch.m05.qf-node', bi('Коллега говорит: «Раз техпроцесс называется „3 нм“, значит, затвор транзистора в нём длиной 3 нм». Что ему ответить?', 'A colleague says: “Since the process node is called ‘3 nm’, its transistor gate must be 3 nm long.” What do you answer?'),
    options(
      [bi('Название давно не совпадает ни с одним размером', 'The name has long matched no size at all'), bi('Да. Уже у «130-нанометрового» поколения затвор был 70 нм, а у «22-нанометровых» транзисторов Intel 2011 года — 26 нм. Число в названии техпроцесса — имя поколения, по которому фабрика отличает его от предыдущего.', 'Yes. Already the “130 nm” generation had 70 nm gates, and Intel’s “22 nm” transistors of 2011 had 26 nm gates. The number in a process node name is the name of a generation that the fab uses to tell it from the previous one.')],
      [bi('Верно: название техпроцесса и есть длина затвора', 'Right: the node name is exactly the gate length'), bi('Так было давно, в ранних поколениях. С тех пор название и длина затвора разошлись: у «22-нанометровых» транзисторов Intel затвор был 26 нм.', 'That was so long ago, in early generations. Since then the name and the gate length parted ways: Intel’s “22 nm” transistors had 26 nm gates.')],
      [bi('Нет: 3 нм — это ширина самой тонкой линии металлизации', 'No: 3 nm is the width of the finest interconnect line'), bi('Ни одна линия на таком кристалле не равна 3 нм: даже High-NA EUV печатает детали в 8 нм. Название — имя поколения, а не размер.', 'No line on such a die is 3 nm: even High-NA EUV prints 8 nm features. The name is the name of a generation, not a size.')],
    ), { concepts: ['arch.process-node'], slot: 2 }),
  mcq('arch.m05.qf-wafer', bi(`В модели «Пластина» при плотности дефектов 0,2 на см² годный кристалл площадью 300 мм² стоит около ${Math.round(c300)} условных единиц. Сколько будет стоить годный кристалл площадью 600 мм² при той же плотности?`, `In the model The wafer, at a defect density of 0.2 per cm², a good die of 300 mm² costs about ${Math.round(c300)} units. What will a good die of 600 mm² cost at the same density?`),
    options(
      [bi(`Около ${Math.round(c600 / 10) * 10}, почти вчетверо дороже`, `About ${Math.round(c600 / 10) * 10}, almost four times more`), bi('Да. Кристаллов на пластине стало меньше вдвое с лишним, а выход годных упал с 55 до 30 %, потому что он экспоненциально зависит от площади. Два множителя вместе дают почти четыре.', 'Yes. The dies on the wafer became more than twice as few, and the yield fell from 55 to 30%, because it depends on the area exponentially. The two factors together give almost four.')],
      [bi(`Около ${Math.round((2 * c300) / 10) * 10}, вдвое дороже`, `About ${Math.round((2 * c300) / 10) * 10}, twice as much`), bi('Так было бы, если бы менялось только число кристаллов на пластине. Но крупный кристалл ещё и чаще ловит дефект, и выход годных падает.', 'That would be so if only the number of dies on the wafer changed. But a large die also catches a defect more often, and the yield falls.')],
      [bi(`Около ${Math.round((8 * c300) / 100) * 100}, в восемь раз дороже`, `About ${Math.round((8 * c300) / 100) * 100}, eight times more`), bi('Цена растёт быстрее площади, но не настолько: число кристаллов уменьшилось примерно вдвое, а выход годных — меньше чем вдвое.', 'The cost grows faster than the area, but not that much: the number of dies fell about twofold, and the yield by less than twofold.')],
    ), { concepts: ['arch.yield', 'arch.die-cost'], slot: 1 }),
];

export const FINAL: Lesson = {
  id: 'arch.m05.final',
  block: 'arch',
  title: bi('Итог модуля 5', 'Module 5 summary'),
  summary: bi('Квиз по всему модулю проверяет, помните ли вы цикл фотолитографии, умеете ли считать разрешение по критерию Рэлея, понимаете ли, что означают названия техпроцессов, и можете ли предсказать цену крупного кристалла.', 'A quiz on the whole module checks whether you remember the photolithography cycle, can work out resolution by the Rayleigh criterion, understand what process node names mean, and can predict the cost of a large die.'),
  introduces: [],
  uses: ['arch.wafer', 'arch.cleanroom', 'arch.photolithography', 'arch.photoresist', 'arch.photomask', 'arch.etching', 'arch.deposition', 'arch.rayleigh', 'arch.multipatterning', 'arch.euv', 'arch.high-na', 'arch.process-node', 'arch.yield', 'arch.die-cost', 'arch.reticle-limit'],
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.asmlRayleigh, R.spectrumNode, R.leachman, R.phCost], en: [R.asmlRayleigh, R.spectrumNode, R.leachman, R.phCost] },
  sections: [
    text('recap',
      'В этом модуле вы прошли путь кристалла от кварцевого песка до готовой пластины. Каждый слой кристалла печатают фотолитографией: плёнку покрывают резистом, освещают через фотошаблон, проявляют, травят и снимают резист, а ионная имплантация и металлизация превращают рисунок в транзисторы и провода. Мельчайшую линию ограничивает критерий Рэлея, и фабрики уменьшали её сначала длиной волны, потом водой под линзой и многократным экспонированием, а затем светом 13,5 нм из оловянной плазмы. Цена кристалла растёт с площадью быстрее самой площади, потому что крупных кристаллов меньше помещается на пластине и дефект губит их чаще, а площадь одного кристалла ограничена полем литографа. Четыре вопроса ниже проверяют, как вы применяете это к новым случаям.',
      'In this module you followed a die from quartz sand to a finished wafer. Every layer of a die is printed by photolithography: the film is coated with resist, lit through a photomask, developed and etched, and the resist is stripped, while ion implantation and the interconnect turn the pattern into transistors and wires. The Rayleigh criterion limits the finest line, and fabs made it smaller first with the wavelength, then with water under the lens and multiple patterning, and then with 13.5 nm light from a tin plasma. The cost of a die grows faster than its area, because fewer large dies fit on a wafer and a defect kills them more often, and the area of one die is limited by the scanner field. The four questions below check how you apply this to new cases.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), 'try', bi('Квиз модуля', 'Module quiz')),
    {
      id: 'to-exam', kind: 'callout', tone: 'note', title: bi('Экзамен модуля', 'The module exam'),
      body: bi('Экзамен проверяет то же на новых задачах: подобрать источник и апертуру под нужный шаг, посчитать выход годных и цену кристалла, объяснить, почему крупный кристалл дорог, и найти число на странице ASML.', 'The exam checks the same on new tasks: pick a source and an aperture for a given pitch, work out the yield and the cost of a die, explain why a large die is expensive, and find a number on an ASML page.'),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/arch.exam.m05' },
    },
  ],
};
