// Lesson 23.2 «Что сейчас и что дальше» (csintro.now-and-next): current
// directions, each told as a continuation of an idea of the course and
// checked against its primary source on 31.12.2026 (log-w4.md): quantum
// error correction (Google Willow, Quantinuum Helios, IBM Starling) and the
// Church–Turing thesis, the neuromorphic system Hala Point and module 21,
// the RISC-V profile RVA23 and the instruction set, mathlib and the proof
// of BB(5) in Coq, WebAssembly 3.0 and the engines of this course, AI
// assistants and what from the course is needed to check their work. No
// forecasts. After each part the learner judges a news sentence or matches
// a direction with the idea it rests on.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../shared';
import { R } from './refs';
import { uses } from './uses';

export const QUANTUM_QUIZ: QuizItem[] = [
  mcq('csintro.m23.q2-quantum', bi('Заголовок новости: «Квантовый компьютер наконец решит задачи, которые обычным машинам не под силу в принципе, например проблему остановки». Что в нём неверно?', 'A news headline: “A quantum computer will finally solve problems that ordinary machines cannot solve in principle, such as the halting problem.” What is wrong in it?'),
    options(
      [bi('Квантовая машина бывает быстрее, но вычисляет те же функции, что машина Тьюринга, и проблема остановки для неё тоже неразрешима', 'A quantum machine can be faster, but it computes the same functions as a Turing machine, and the halting problem is undecidable for it too'), bi('Дойч в 1985 году показал, что квантовая машина не вычисляет функций, невычислимых для машины Тьюринга; меняется скорость для некоторых задач, а не класс вычислимого.', 'Deutsch showed in 1985 that a quantum machine computes no function that is uncomputable for a Turing machine; what changes is the speed for some problems, not the class of the computable.')],
      [bi('Ничего: кубиты могут находиться в нескольких состояниях сразу, поэтому квантовая машина перебирает все программы одновременно и видит, какие из них остановятся', 'Nothing: qubits can be in several states at once, so a quantum machine goes through all programs at the same time and sees which of them halt'), bi('Доказательство неразрешимости не зависит от скорости перебора: противоречие возникает для любой машины, которую можно описать программой.', 'The proof of undecidability does not depend on the speed of the search: the contradiction arises for any machine that a program can describe.')],
      [bi('Неверно только то, что такие компьютеры уже есть', 'The only thing wrong is that such computers already exist'), bi('Квантовые машины уже есть, а ошибка заголовка в другом: проблему остановки не решает никакая машина.', 'Quantum machines already exist; the headline is wrong about something else: no machine solves the halting problem.')],
    ), { concepts: ['csintro.church-turing-thesis', 'csintro.halting-problem'] }),
];

export const MATCH_QUIZ: QuizItem[] = [
  {
    id: 'csintro.m23.q2-match',
    kind: 'match',
    prompt: bi('Соедините каждое направление с идеей курса, без которой его не понять.', 'Match each direction with the idea of the course without which it cannot be understood.'),
    pairs: [
      { id: 'quantum', left: bi('Квантовые компьютеры Willow, Helios и Starling', 'The quantum computers Willow, Helios and Starling'), right: bi('Тезис Чёрча — Тьюринга: от устройства машины зависит скорость, а не класс вычислимого', 'The Church–Turing thesis: the design of a machine affects speed, not the class of the computable') },
      { id: 'riscv', left: bi('Профиль RISC-V RVA23', 'The RISC-V profile RVA23'), right: bi('Набор команд, которые понимает процессор', 'The set of instructions a processor understands') },
      { id: 'coq', left: bi('Доказательство BB(5), проверенное в Coq', 'The proof of BB(5) checked in Coq'), right: bi('Невычислимая функция, значения которой приходится доказывать по одному', 'An uncomputable function whose values have to be proved one by one') },
      { id: 'wasm', left: bi('WebAssembly 3.0', 'WebAssembly 3.0'), right: bi('Байт-код и виртуальная машина, которая его исполняет', 'Bytecode and the virtual machine that runs it') },
      { id: 'hala', left: bi('Нейроморфная система Hala Point', 'The neuromorphic system Hala Point'), right: bi('Искусственные нейроны, соединённые весами', 'Artificial neurons connected by weights') },
    ],
    concepts: ['csintro.church-turing-thesis', 'csintro.busy-beaver'],
  } as QuizItem,
];

export const AI_QUIZ: QuizItem[] = [
  mcq('csintro.m23.q2-assistant', bi('ИИ-помощник написал функцию сортировки и уверяет, что она «верная и работает за линейное время». Что из курса проверит оба утверждения?', 'An AI assistant wrote a sorting function and assures you that it is “correct and runs in linear time”. What from the course checks both claims?'),
    options(
      [bi('Тесты на краевых случаях и замер числа шагов на входах растущего размера', 'Tests on edge cases and a count of steps on inputs of growing size'), bi('Тесты ловят неверный ответ, а рост числа шагов при удвоении входа показывает порядок роста; кроме того, сортировка сравнениями в худшем случае не бывает быстрее n log n.', 'Tests catch a wrong answer, and the growth of the step count when the input doubles shows the order of growth; besides, a comparison sort cannot be faster than n log n in the worst case.')],
      [bi('Достаточно спросить помощника ещё раз', 'It is enough to ask the assistant again'), bi('Языковая модель предсказывает правдоподобный текст, и повторный ответ ничего не проверяет.', 'A language model predicts plausible text, and a second answer checks nothing.')],
      [bi('Запустить функцию на коротком списке и посмотреть, что она вернула правильный порядок и ответила быстро', 'Run the function on a short list and see that it returned the right order and answered quickly'), bi('Один запуск не покажет ни ошибки на краях, ни порядка роста.', 'One run shows neither a mistake at the edges nor the order of growth.')],
    ), { concepts: ['csintro.big-o', 'csintro.comparison-lower-bound'] }),
];

export const L2_QUIZ: QuizItem[] = [...QUANTUM_QUIZ, ...MATCH_QUIZ, ...AI_QUIZ];

export const L2: Lesson = {
  id: 'csintro.now-and-next',
  block: 'csintro',
  title: bi('Что сейчас и что дальше', 'What is happening now and what comes next'),
  summary: bi(
    'Линия идей курса не закончилась. Урок рассказывает о шести нынешних направлениях, от квантовых компьютеров до ИИ-помощников программиста, и для каждого показывает, на какую идею курса оно опирается. Прогнозов в уроке нет: только то, что уже сделано и подтверждено источником. После каждой части вы проверите новость или сопоставите направление с идеей курса.',
    'The line of ideas of the course has not ended. The lesson tells about six current directions, from quantum computers to AI assistants for programmers, and for each shows which idea of the course it rests on. There are no forecasts in the lesson: only what has already been done and is confirmed by a source. After each part you will check a news item or match a direction with an idea of the course.'),
  introduces: [],
  uses: uses('church-turing-thesis', 'turing-machine', 'halting-problem', 'busy-beaver', 'uncomputable-function', 'big-o', 'comparison-lower-bound', 'test-case', 'instruction', 'machine-code', 'bytecode', 'virtual-machine-lang', 'neural-network', 'weight', 'language-model', 'next-token-prediction', 'hamming-code'),
  tier: 'core',
  minutes: 35,
  sources: {
    ru: [R.willow, R.helios, R.ibmStarling, R.halaPoint, R.rva23, R.mathlib, R.bb5Paper, R.wasm3],
    en: [R.willow, R.helios, R.ibmStarling, R.halaPoint, R.rva23, R.mathlib, R.bb5Paper, R.wasm3],
  },
  sections: [
    text('hook',
      'На карте идей последняя точка стоит в 2024 году, но работа продолжается и сейчас. В новостях о ней легко запутаться: одни пишут, что квантовые компьютеры отменят всё, что вы знали о вычислениях, другие обещают, что программист больше не нужен. Курс дал вам инструменты, чтобы такие фразы проверять. В этом уроке шесть направлений, и у каждого указано, на какую идею курса оно опирается и что в нём действительно сделано.',
      'On the map of ideas the last dot stands in 2024, but the work goes on now. News about it is easy to get lost in: some write that quantum computers will cancel everything you knew about computation, others promise that programmers are no longer needed. The course has given you the tools to check such sentences. This lesson has six directions, and each one comes with the idea of the course it rests on and what has really been done in it.',
      'hook'),
    text('quantum',
      'Квантовый компьютер хранит данные в кубитах. Кубит — квантовый аналог бита: пока его не измерили, он может находиться в смеси состояний 0 и 1, и для некоторых задач квантовая программа пользуется этим, чтобы найти ответ за меньшее число шагов, чем обычная. Главная трудность таких машин — ошибки: кубиты теряют состояние от малейшего шума. Вы уже знаете, как с ошибками справляются обычные машины: коды Хэмминга добавляют проверочные биты и исправляют одиночную ошибку. Квантовые машины делают похожее, собирая из многих физических кубитов один логический, защищённый от ошибок.\n\n9 декабря 2024 года Google показал чип Willow из 105 кубитов. Команда сообщила, что получила коррекцию ошибок «ниже порога»: чем больше кубитов отдавали защите, тем меньше становилось ошибок, а не больше. 5 ноября 2025 года Quantinuum объявила о коммерческом запуске машины Helios с 98 физическими кубитами на захваченных ионах. 10 июня 2025 года IBM объявила план построить к 2029 году в Покипси отказоустойчивую машину Starling, рассчитанную на 200 логических кубитов и программы из 100 миллионов квантовых операций.\n\nВ уроке о тезисе Чёрча — Тьюринга вы видели вывод Дэвида Дойча: квантовая машина не вычисляет функций, которые невычислимы для машины Тьюринга. Квантовые машины обещают ускорение для некоторых задач, но не расширяют круг того, что вообще можно вычислить.',
      'A quantum computer keeps data in qubits. A qubit is the quantum counterpart of a bit: until it is measured, it can be in a mixture of the states 0 and 1, and for some problems a quantum program uses this to find the answer in fewer steps than an ordinary one. The main difficulty of such machines is errors: qubits lose their state from the slightest noise. You already know how ordinary machines cope with errors: Hamming codes add check bits and correct a single error. Quantum machines do something similar, building one logical qubit, protected from errors, out of many physical ones.\n\nOn 9 December 2024 Google showed the Willow chip with 105 qubits. The team reported that it had achieved error correction “below threshold”: the more qubits were given to protection, the fewer errors there were, not the more. On 5 November 2025 Quantinuum announced the commercial launch of the Helios machine with 98 physical qubits on trapped ions. On 10 June 2025 IBM announced a plan to build by 2029, in Poughkeepsie, the fault-tolerant machine Starling, designed for 200 logical qubits and programs of 100 million quantum operations.\n\nIn the lesson on the Church–Turing thesis you saw David Deutsch’s conclusion: a quantum machine computes no function that is uncomputable for a Turing machine. Quantum machines promise a speed-up for some problems, but they do not widen the range of what can be computed at all.',
      'explain', bi('Квантовые вычисления', 'Quantum computing')),
    quiz('quantum-quiz', QUANTUM_QUIZ.map((q) => q.id)),
    text('others',
      'Нейроморфными называют процессоры, устроенные по образцу нервной системы: вместо одного процессора, который по очереди выполняет команды, в них много простых искусственных нейронов, которые работают одновременно. 17 апреля 2024 года Intel представила нейроморфную систему Hala Point из 1 152 процессоров Loihi 2 с 1,15 миллиарда искусственных нейронов; первой её получила Сандийская национальная лаборатория. Это те же нейроны, соединённые весами, что и в маленькой сети модуля 21, только устроенные в самом железе.\n\n21 октября 2024 года RISC-V International утвердила профиль RVA23. RISC-V — открытый стандарт набора команд процессора, такой же договор о командах, как у игрушечного компьютера модуля 17, только настоящий. Профиль фиксирует, какие расширения процессор обязан поддерживать, чтобы программы работали на чипах разных производителей; в RVA23 обязательны векторные команды и поддержка виртуальных машин.\n\nМатематики всё чаще проверяют доказательства на компьютере. Доказательство BB(5), которое вы видели в модуле 15, проверено в системе Coq, а библиотека mathlib для системы Lean 4 по состоянию на 31 декабря 2026 года содержит 147 325 определений и 302 106 теорем, которые написали 772 участника. Проверка доказательства программой опирается на ту же идею, что и машина Тьюринга: строгое рассуждение можно записать как последовательность механических шагов.\n\n17 сентября 2025 года вышла версия 3.0 стандарта WebAssembly, байт-кода, который браузер исполняет в своей виртуальной машине. На WebAssembly работает Python в редакторах этого курса: интерпретатор CPython скомпилирован в него и загружается в вашу вкладку. Байт-код и виртуальная машина знакомы вам по модулю 20.',
      'Processors built on the model of the nervous system are called neuromorphic: instead of one processor that carries out instructions one by one, they hold many simple artificial neurons that work at the same time. On 17 April 2024 Intel presented the neuromorphic system Hala Point of 1,152 Loihi 2 processors with 1.15 billion artificial neurons; Sandia National Laboratories received it first. These are the same neurons connected by weights as in the small network of module 21, only built into the hardware itself.\n\nOn 21 October 2024 RISC-V International ratified the profile RVA23. RISC-V is an open standard instruction set of a processor, the same kind of agreement about instructions as the toy computer of module 17 has, only real. A profile fixes which extensions a processor must support so that programs run on chips of different makers; in RVA23 the vector instructions and the support for virtual machines are mandatory.\n\nMathematicians more and more often check proofs by computer. The proof of BB(5) you saw in module 15 is checked in the Coq system, and the mathlib library for the Lean 4 system holds, as of 31 December 2026, 147,325 definitions and 302,106 theorems written by 772 contributors. Checking a proof by a program rests on the same idea as the Turing machine: a rigorous argument can be written down as a sequence of mechanical steps.\n\nOn 17 September 2025 version 3.0 of the WebAssembly standard appeared, the bytecode that a browser runs in its virtual machine. Python in the editors of this course runs on WebAssembly: the CPython interpreter is compiled into it and loads into your tab. Bytecode and the virtual machine are familiar to you from module 20.',
      'explain', bi('Железо, стандарты и доказательства', 'Hardware, standards and proofs')),
    quiz('match-quiz', MATCH_QUIZ.map((q) => q.id), bi('Направление и его идея', 'A direction and its idea')),
    text('assistants',
      'ИИ-помощники программиста построены на языковых моделях из модуля 21: модель предсказывает правдоподобное продолжение текста, в том числе текста программы. Правдоподобное не значит верное, поэтому пользоваться таким помощником без проверки нельзя. Курс дал всё, что для проверки нужно. Тесты на краевых случаях ловят неверный ответ, трассировка показывает, где программа свернула не туда, подсчёт шагов на растущих входах показывает порядок роста, а модуль 15 напоминает, что никакой помощник не может гарантировать, что любая программа остановится. Сравните это с утверждением помощника в вопросе ниже.',
      'AI assistants for programmers are built on the language models of module 21: a model predicts a plausible continuation of a text, including the text of a program. Plausible does not mean correct, so such an assistant cannot be used without checking. The course has given you everything you need for the check. Tests on edge cases catch a wrong answer, tracing shows where the program took a wrong turn, counting steps on growing inputs shows the order of growth, and module 15 reminds you that no assistant can guarantee that every program halts. Compare this with the assistant’s claim in the question below.',
      'explain', bi('ИИ-помощники программиста', 'AI assistants for programmers')),
    quiz('exit', AI_QUIZ.map((q) => q.id)),
  ],
};
