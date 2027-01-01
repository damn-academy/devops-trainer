// The exam of module 5 (arch.exam.m05): a source and an aperture for a
// pitch (critical, 30), a Rayleigh calculation (15), the Poisson yield (15),
// the cost of a good die (20), the reticle limit (10) and a number read from
// an ASML product page (beyond, 10), plus an "explain" question on why a
// large die is disproportionately expensive. Every quiz task has an
// alternative in its pool, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { calc, mcq, options } from '../m02/kit';
import { diesOnWafer, poissonYield } from './models/wafer-core';
import { R } from './refs';

const dies400 = diesOnWafer(400).length, dies150 = diesOnWafer(150).length;
const cost = (dies: number, areaCm2: number, d0: number, wafer: number) => wafer / (dies * poissonYield(areaCm2, d0));

export const EXAM_QUIZ: QuizItem[] = [
  mcq('arch.exam.m05.e-pitch-a', bi('Слою нужен шаг 80 нм, и печатать его нужно одним экспонированием. Процесс фабрики держит k1 = 0,3. Какая пара из источника и оптики справится?', 'A layer needs a pitch of 80 nm, printed in one exposure. The fab’s process holds k1 = 0.3. Which pair of source and optics can do it?'),
    options(
      [bi('EUV, 13,5 нм, апертура 0,33', 'EUV, 13.5 nm, aperture 0.33'), bi('Наименьший шаг 2 · 0,3 · 13,5 / 0,33 ≈ 25 нм, меньше 80 нм, так что слой печатается с запасом.', 'The smallest pitch is 2 · 0.3 · 13.5 / 0.33 ≈ 25 nm, below 80 nm, so the layer prints with room to spare.')],
      [bi('ArF в воде, 193 нм, апертура 1,35', 'ArF in water, 193 nm, aperture 1.35'), bi('Наименьший шаг 2 · 0,3 · 193 / 1,35 ≈ 86 нм, чуть больше 80 нм: одним экспонированием не хватит.', 'The smallest pitch is 2 · 0.3 · 193 / 1.35 ≈ 86 nm, a little above 80 nm: one exposure is not enough.')],
      [bi('ArF в воздухе, 193 нм, апертура 0,93', 'ArF in air, 193 nm, aperture 0.93'), bi('Наименьший шаг 2 · 0,3 · 193 / 0,93 ≈ 125 нм, намного больше 80 нм.', 'The smallest pitch is 2 · 0.3 · 193 / 0.93 ≈ 125 nm, far above 80 nm.')],
      [bi('KrF, 248 нм, апертура 0,8', 'KrF, 248 nm, aperture 0.8'), bi('Наименьший шаг 2 · 0,3 · 248 / 0,8 ≈ 186 нм, больше 80 нм более чем вдвое.', 'The smallest pitch is 2 · 0.3 · 248 / 0.8 ≈ 186 nm, more than twice 80 nm.')],
    ), { concepts: ['arch.rayleigh', 'arch.euv'], slot: 2 }),
  mcq('arch.exam.m05.e-pitch-b', bi('Слою нужен шаг 100 нм, одним экспонированием и на самой старой из подходящих машин. Процесс держит k1 = 0,3. Какую пару из источника и оптики выбрать?', 'A layer needs a pitch of 100 nm, in one exposure and on the oldest suitable machine. The process holds k1 = 0.3. Which pair of source and optics should you pick?'),
    options(
      [bi('ArF в воде, 193 нм, апертура 1,35', 'ArF in water, 193 nm, aperture 1.35'), bi('Наименьший шаг 2 · 0,3 · 193 / 1,35 ≈ 86 нм, меньше 100 нм, а обе более старые пары не дотягивают.', 'The smallest pitch is 2 · 0.3 · 193 / 1.35 ≈ 86 nm, below 100 nm, while both older pairs fall short.')],
      [bi('ArF в воздухе, 193 нм, апертура 0,93', 'ArF in air, 193 nm, aperture 0.93'), bi('Наименьший шаг ≈ 125 нм, больше 100 нм.', 'The smallest pitch is ≈ 125 nm, above 100 nm.')],
      [bi('KrF, 248 нм, апертура 0,8', 'KrF, 248 nm, aperture 0.8'), bi('Наименьший шаг ≈ 186 нм, больше 100 нм.', 'The smallest pitch is ≈ 186 nm, above 100 nm.')],
      [bi('EUV, 13,5 нм, апертура 0,33', 'EUV, 13.5 nm, aperture 0.33'), bi('EUV напечатает шаг 100 нм, но это самая новая и дорогая машина, а иммерсионный ArF уже справляется.', 'EUV will print a 100 nm pitch, but it is the newest and most expensive machine, and immersion ArF already copes.')],
    ), { concepts: ['arch.rayleigh', 'arch.immersion-litho'], slot: 1 }),
  calc('arch.exam.m05.e-cd-a', bi('Литограф High-NA EUV: свет 13,5 нм, апертура 0,55, процесс держит k1 = 0,3. Какую наименьшую ширину линии CD он напечатает? Ответ в нанометрах.', 'A High-NA EUV scanner: 13.5 nm light, aperture 0.55, the process holds k1 = 0.3. What is the smallest line width CD it prints? Answer in nanometres.'), (0.3 * 13.5) / 0.55, { rel: 0.05, explain: bi('CD = 0,3 · 13,5 / 0,55 ≈ 7,4 нм.', 'CD = 0.3 · 13.5 / 0.55 ≈ 7.4 nm.'), concepts: ['arch.rayleigh', 'arch.high-na'] }),
  calc('arch.exam.m05.e-cd-b', bi('Литограф EUV: свет 13,5 нм, апертура 0,33, процесс держит k1 = 0,35. Какую наименьшую ширину линии CD он напечатает? Ответ в нанометрах.', 'An EUV scanner: 13.5 nm light, aperture 0.33, the process holds k1 = 0.35. What is the smallest line width CD it prints? Answer in nanometres.'), (0.35 * 13.5) / 0.33, { rel: 0.05, explain: bi('CD = 0,35 · 13,5 / 0,33 ≈ 14,3 нм.', 'CD = 0.35 · 13.5 / 0.33 ≈ 14.3 nm.'), concepts: ['arch.rayleigh', 'arch.euv'] }),
  calc('arch.exam.m05.e-yield-a', bi('Кристалл площадью 250 мм² делают при плотности дефектов 0,12 на см². Какую долю годных даёт модель Пуассона? Ответ в процентах.', 'A die of 250 mm² is made at a defect density of 0.12 per cm². What yield does the Poisson model give? Answer in percent.'), 100 * poissonYield(2.5, 0.12), { rel: 0.05, explain: bi('A·D0 = 2,5 · 0,12 = 0,3, и Y = e^(−0,3) ≈ 74 %.', 'A·D0 = 2.5 · 0.12 = 0.3, and Y = e^(−0.3) ≈ 74%.'), concepts: ['arch.yield'] }),
  calc('arch.exam.m05.e-yield-b', bi('Кристалл площадью 80 мм² делают при плотности дефектов 0,5 на см². Какую долю годных даёт модель Пуассона? Ответ в процентах.', 'A die of 80 mm² is made at a defect density of 0.5 per cm². What yield does the Poisson model give? Answer in percent.'), 100 * poissonYield(0.8, 0.5), { rel: 0.05, explain: bi('A·D0 = 0,8 · 0,5 = 0,4, и Y = e^(−0,4) ≈ 67 %.', 'A·D0 = 0.8 · 0.5 = 0.4, and Y = e^(−0.4) ≈ 67%.'), concepts: ['arch.yield'] }),
  calc('arch.exam.m05.e-cost-a', bi(`Пластина 300 мм обходится в 16 000 условных единиц, на ней помещается ${dies400} кристаллов площадью 400 мм², а плотность дефектов 0,15 на см². Сколько стоит один годный кристалл? Ответ в условных единицах.`, `A 300 mm wafer costs 16,000 units, it holds ${dies400} dies of 400 mm², and the defect density is 0.15 per cm². What does one good die cost? Answer in units.`), cost(dies400, 4, 0.15, 16000), { rel: 0.05, explain: bi(`Y = e^(−4 · 0,15) = e^(−0,6) ≈ 0,549, годных ${dies400} · 0,549 ≈ ${(dies400 * poissonYield(4, 0.15)).toFixed(0)}, и кристалл стоит 16 000 / ${(dies400 * poissonYield(4, 0.15)).toFixed(1).replace('.', ',')} ≈ ${cost(dies400, 4, 0.15, 16000).toFixed(0)} у. е.`, `Y = e^(−4 · 0.15) = e^(−0.6) ≈ 0.549, good dies ${dies400} · 0.549 ≈ ${(dies400 * poissonYield(4, 0.15)).toFixed(0)}, and a die costs 16,000 / ${(dies400 * poissonYield(4, 0.15)).toFixed(1)} ≈ ${cost(dies400, 4, 0.15, 16000).toFixed(0)} units.`), concepts: ['arch.die-cost', 'arch.yield'] }),
  calc('arch.exam.m05.e-cost-b', bi(`Пластина 300 мм обходится в 12 000 условных единиц, на ней помещается ${dies150} кристаллов площадью 150 мм², а плотность дефектов 0,3 на см². Сколько стоит один годный кристалл? Ответ в условных единицах.`, `A 300 mm wafer costs 12,000 units, it holds ${dies150} dies of 150 mm², and the defect density is 0.3 per cm². What does one good die cost? Answer in units.`), cost(dies150, 1.5, 0.3, 12000), { rel: 0.05, explain: bi(`Y = e^(−1,5 · 0,3) = e^(−0,45) ≈ 0,638, и кристалл стоит 12 000 / (${dies150} · 0,638) ≈ ${cost(dies150, 1.5, 0.3, 12000).toFixed(0)} у. е.`, `Y = e^(−1.5 · 0.3) = e^(−0.45) ≈ 0.638, and a die costs 12,000 / (${dies150} · 0.638) ≈ ${cost(dies150, 1.5, 0.3, 12000).toFixed(0)} units.`), concepts: ['arch.die-cost', 'arch.yield'] }),
  mcq('arch.exam.m05.e-reticle-a', bi('Какой наибольший кристалл литограф с апертурой 0,33 напечатает за одну экспозицию?', 'What is the largest die a scanner with an aperture of 0.33 prints in one exposure?'),
    options(
      [bi('26 × 33 мм, то есть 858 мм²', '26 × 33 mm, that is, 858 mm²'), bi('Это поле одной экспозиции, предел фотошаблона.', 'This is the field of one exposure, the reticle limit.')],
      [bi('26 × 16,5 мм, то есть 429 мм²', '26 × 16.5 mm, that is, 429 mm²'), bi('Это поле литографов High-NA с апертурой 0,55, а у апертуры 0,33 поле вдвое больше.', 'This is the field of High-NA scanners with an aperture of 0.55; at 0.33 the field is twice as large.')],
      [bi('Всю пластину 300 мм за один раз', 'The whole 300 mm wafer at once'), bi('Литограф печатает пластину поле за полем, и одно поле не больше 26 × 33 мм.', 'A scanner prints a wafer field by field, and one field is at most 26 × 33 mm.')],
    ), { concepts: ['arch.reticle-limit'], slot: 0 }),
  mcq('arch.exam.m05.e-reticle-b', bi('Кристалл площадью 600 мм² переносят с литографа с апертурой 0,33 на литограф High-NA. Что изменится в его печати?', 'A die of 600 mm² moves from a scanner with an aperture of 0.33 to a High-NA scanner. What changes in how it is printed?'),
    options(
      [bi('Его придётся печатать двумя кусками со стыком', 'It will have to be printed in two pieces with a seam'), bi('Поле High-NA 26 × 16,5 мм, 429 мм², меньше 600 мм². Кристалл печатают двумя экспозициями и сшивают.', 'The High-NA field is 26 × 16.5 mm, 429 mm², less than 600 mm². The die is printed in two exposures and stitched.')],
      [bi('Ничего: он меньше 858 мм² и помещается в одно поле', 'Nothing: it is under 858 mm² and fits one field'), bi('858 мм² — это поле литографа с апертурой 0,33. У High-NA поле вдвое меньше, 429 мм².', '858 mm² is the field of a 0.33 scanner. High-NA has half that field, 429 mm².')],
      [bi('Его нельзя напечатать на High-NA никаким способом', 'It cannot be printed on High-NA in any way'), bi('Напечатать можно: кристалл делят на две экспозиции и сшивают на стыке.', 'It can be printed: the die is split into two exposures and stitched at the seam.')],
    ), { concepts: ['arch.reticle-limit', 'arch.high-na'], slot: 2 }),
  mcq('arch.exam.m05.e-asml-a', bi(`Откройте [страницу литографа ASML TWINSCAN EXE:5200B](${R.asmlExe.url}) и найдите, при какой дозе указана его производительность в пластинах в час. Какая это доза и почему производитель её называет?`, `Open the [page of the ASML TWINSCAN EXE:5200B scanner](${R.asmlExe.url}) and find at what dose its throughput in wafers per hour is given. What is the dose, and why does the maker state it?`),
    options(
      [bi('50 мДж/см²: чем больше доза, тем дольше экспонируется каждое поле', '50 mJ/cm²: the higher the dose, the longer each field is exposed'), bi('Да. Доза — энергия света на квадратный сантиметр резиста. Чувствительному резисту хватает меньшей дозы, и литограф успевает обработать больше пластин в час, поэтому производительность без дозы ничего не говорит.', 'Yes. The dose is the light energy per square centimetre of resist. A sensitive resist needs a smaller dose, and the scanner gets through more wafers an hour, so a throughput without a dose says nothing.')],
      [bi('30 мДж/см²: это доза, при которой резист не нужен', '30 mJ/cm²: the dose at which no resist is needed'), bi('30 мДж/см² указаны на странице NXE:3800E, а без резиста литография невозможна при любой дозе. У EXE:5200B доза 50 мДж/см².', '30 mJ/cm² is given on the NXE:3800E page, and lithography is impossible without resist at any dose. The EXE:5200B is rated at 50 mJ/cm².')],
      [bi('13,5 мДж/см²: доза всегда равна длине волны', '13.5 mJ/cm²: the dose always equals the wavelength'), bi('13,5 нм — длина волны, а не доза. Доза на странице — 50 мДж/см², и от неё зависит, сколько пластин в час успеет литограф.', '13.5 nm is the wavelength, not the dose. The dose on the page is 50 mJ/cm², and it decides how many wafers an hour the scanner can do.')],
    ), { concepts: ['arch.high-na', 'arch.euv'], slot: 0 }),
  mcq('arch.exam.m05.e-asml-b', bi(`Откройте [страницу литографа ASML TWINSCAN NXE:3800E](${R.asmlNxe.url}) и найдите, при какой дозе указана его производительность. Какая это доза и что случится с производительностью, если резисту нужна доза вдвое больше?`, `Open the [page of the ASML TWINSCAN NXE:3800E scanner](${R.asmlNxe.url}) and find at what dose its throughput is given. What is the dose, and what happens to the throughput if the resist needs twice the dose?`),
    options(
      [bi('30 мДж/см², и пластин в час станет меньше', '30 mJ/cm², and there will be fewer wafers an hour'), bi('Да. При вдвое большей дозе каждое поле нужно экспонировать дольше, и литограф не успеет обработать 220 пластин в час.', 'Yes. At twice the dose each field has to be exposed longer, and the scanner will not get through 220 wafers an hour.')],
      [bi('30 мДж/см², и производительность не изменится', '30 mJ/cm², and the throughput will not change'), bi('Мощность источника не меняется, поэтому вдвое большую дозу он набирает дольше, и пластин в час становится меньше.', 'The source power does not change, so it takes longer to deliver twice the dose, and the wafers per hour go down.')],
      [bi('50 мДж/см², и пластин в час станет больше', '50 mJ/cm², and there will be more wafers an hour'), bi('50 мДж/см² указаны для EXE:5200B. У NXE:3800E доза 30 мДж/см², а большая доза уменьшает число пластин в час.', '50 mJ/cm² is given for the EXE:5200B. The NXE:3800E is rated at 30 mJ/cm², and a larger dose lowers the wafers per hour.')],
    ), { concepts: ['arch.euv'], slot: 1 }),
];

const quizTask = (id: string, pool: string, weight: number, extra: Partial<ExamTask> = {}): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)!, ...extra } as ExamTask);

export const EXAM_M05: Exam = {
  id: 'arch.exam.m05',
  block: 'arch',
  title: bi('Экзамен модуля 5', 'Module 5 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы рассуждать о производстве чипов числами: подобрать литограф под нужный шаг по критерию Рэлея, посчитать выход годных и цену кристалла и объяснить, почему крупный кристалл дорог. Задание о выборе литографа обязательно. Одно задание выходит за рамки курса: число для него нужно найти на странице ASML. Числовые ответы принимаются с точностью 5 %.',
    'The exam checks whether you can reason about chip manufacturing with numbers: pick a scanner for a given pitch by the Rayleigh criterion, work out the yield and the cost of a die, and explain why a large die is expensive. The task on choosing a scanner is required. One task goes beyond the course: you find its number on an ASML page. Numeric answers are accepted within 5%.'),
  minutes: 30,
  pass: 0.7,
  allowedDocs: ['asml.com'],
  tasks: [
    quizTask('arch.exam.m05.e-pitch-a', 'pitch', 30, { critical: true }),
    quizTask('arch.exam.m05.e-pitch-b', 'pitch', 30, { critical: true }),
    quizTask('arch.exam.m05.e-cd-a', 'cd', 15),
    quizTask('arch.exam.m05.e-cd-b', 'cd', 15),
    quizTask('arch.exam.m05.e-yield-a', 'yield', 15),
    quizTask('arch.exam.m05.e-yield-b', 'yield', 15),
    quizTask('arch.exam.m05.e-cost-a', 'cost', 20),
    quizTask('arch.exam.m05.e-cost-b', 'cost', 20),
    quizTask('arch.exam.m05.e-reticle-a', 'reticle', 10),
    quizTask('arch.exam.m05.e-reticle-b', 'reticle', 10),
    quizTask('arch.exam.m05.e-asml-a', 'asml', 10, { beyond: true }),
    quizTask('arch.exam.m05.e-asml-b', 'asml', 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'arch.m05.x-bigdie',
      prompt: bi('Продуктовая команда увеличила площадь кристалла со 100 до 200 мм², и цена годного кристалла выросла не вдвое, а в два с половиной раза. Объясните команде, откуда взялась лишняя цена и есть ли у площади кристалла предел.', 'A product team increased the die area from 100 to 200 mm², and the cost of a good die grew not twofold but two and a half times. Explain to the team where the extra cost came from and whether die area has a limit.'),
      keyPoints: [
        bi('Цена пластины делится между годными кристаллами: стоимость кристалла = цена пластины / (число кристаллов · выход годных).', 'The wafer price is shared among the good dies: die cost = wafer price / (number of dies · yield).'),
        bi('Вдвое более крупных кристаллов на круглой пластине помещается меньше половины прежнего числа, потому что у края пропадает больше места.', 'Fewer than half as many dies of twice the size fit on a round wafer, because more room is lost at the edge.'),
        bi('Выход годных по модели Пуассона e^(−A·D0) падает экспоненциально с площадью: крупный кристалл чаще ловит дефект.', 'The Poisson yield e^(−A·D0) falls exponentially with the area: a large die catches a defect more often.'),
        bi('Кристалл нельзя сделать больше поля одной экспозиции, 26 × 33 мм (858 мм²), а у High-NA поле вдвое меньше.', 'A die cannot be larger than one exposure field, 26 × 33 mm (858 mm²), and High-NA has half that field.'),
      ],
    },
  ],
};
