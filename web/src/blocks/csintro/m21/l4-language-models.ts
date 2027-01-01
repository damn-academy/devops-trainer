// Lesson 21.4 «Языковые модели» (csintro.language-models): a language model
// as a guess of the next word from the words before it, the bigram model on
// the fairy tales of Bregenz-on-Lethe written in code, Shannon's word
// approximations of 1948, why big models write coherent text and still make
// things up, and what the Stack Overflow survey of 2025 says about
// developers using AI tools and trusting them.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { BIGRAMS, BIGRAMS_REF, GENERATE_PLAY, NEXT_REF, PREDICT_NEXT } from './tasks';
import { uses } from './uses';

export const L4_QUIZ: QuizItem[] = [
  predict('csintro.m21.q4-next', bi('Что напечатает программа? Функции — из заданий урока.', 'What will the program print? The functions are from the lesson’s tasks.'),
    `${BIGRAMS_REF}\n${NEXT_REF}\n\ncounts = bigrams('the cat sat on the mat the cat ran'.split())\nprint(predict_next(counts, 'the'), predict_next(counts, 'cat'))\n`,
    {
      options: options(
        ['cat ran', bi('После «the» дважды шло «cat» и один раз «mat». После «cat» по разу шли «sat» и «ran», и при равенстве выбирается первое по алфавиту.', 'After “the” came “cat” twice and “mat” once. After “cat” came “sat” and “ran” once each, and on a tie the first in alphabetical order is chosen.')],
        ['cat sat', bi('«sat» встретилось первым, но правило при равенстве — алфавит, а «ran» в алфавите раньше.', '“sat” occurred first, but the tie rule is alphabetical order, and “ran” comes earlier.')],
        ['mat ran', bi('«mat» шло после «the» один раз, а «cat» дважды.', '“mat” came after “the” once, and “cat” twice.')],
      ),
      concepts: ['csintro.language-model', 'csintro.next-token-prediction'],
    }),
  mcq('csintro.m21.q4-made-up', bi('Языковая модель уверенно назвала несуществующую функцию библиотеки. Почему так бывает?', 'A language model has confidently named a library function that does not exist. Why does this happen?'),
    options(
      [bi('Модель продолжает текст правдоподобными словами, а правдоподобное название не обязано существовать', 'The model continues the text with plausible words, and a plausible name does not have to exist'), bi('Модель обучена угадывать следующее слово, а не сверяться с документацией; поэтому её ответ нужно проверять запуском или по справке.', 'The model is trained to guess the next word, not to check the documentation; so its answer has to be checked by running it or against the reference.')],
      [bi('Модель нашла функцию в другой версии библиотеки', 'The model found the function in another version of the library'), bi('Так бывает, но модель ничего не ищет: она только продолжает текст.', 'That happens, but the model searches for nothing: it only continues the text.')],
      [bi('Модель сломалась', 'The model broke'), bi('Модель работала как обычно: правдоподобное продолжение и есть её задача.', 'The model worked as usual: a plausible continuation is exactly its job.')],
    ), { concepts: ['csintro.language-model'] }),
];

export const L4: Lesson = {
  id: 'csintro.language-models',
  block: 'csintro',
  title: bi('Языковые модели', 'Language models'),
  summary: bi(
    'Языковая модель угадывает, какое слово скорее всего идёт дальше. Вы построите самую простую такую модель, которая считает пары соседних слов в сказках Брегенца-на-Лете, заставите её сочинять продолжения и увидите, почему текст выходит похожим на сказку, хотя модель ничего о сказке не знает. Отсюда понятно, что делают большие модели, которыми пользуются программисты, и почему их ответы надо проверять.',
    'A language model guesses which word most likely comes next. You will build the simplest such model, which counts pairs of neighbouring words in the fairy tales of Bregenz-on-Lethe, make it compose continuations and see why the text comes out looking like a tale, although the model knows nothing about tales. From this it is clear what the big models programmers use do and why their answers must be checked.'),
  introduces: ['csintro.language-model', 'csintro.next-token-prediction'],
  uses: uses('machine-learning', 'training-data', 'neural-network', 'generalization', 'dictionary', 'string', 'list', 'function'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.shannon1948, R.so2025, R.aima], en: [R.shannon1948, R.so2025, R.aima] },
  sections: [
    text('hook',
      'Наберите в телефоне «спокойной» — и клавиатура предложит «ночи». Она не понимает пожеланий, она помнит, что после «спокойной» чаще всего пишут «ночи». Эта простая мысль, угадывать следующее слово по предыдущим, лежит и в основе больших программ, которые пишут связный текст и код.',
      'Type “good” on a phone, and the keyboard suggests “morning”. It does not understand wishes; it remembers that “morning” most often comes after “good”. This simple idea, guessing the next word from the previous ones, also lies at the heart of the big programs that write coherent text and code.',
      'hook'),
    text('lm',
      '**Языковая модель** оценивает, насколько вероятно то или иное продолжение текста. Её обучают на задаче **предсказания следующего слова**: показывают начало фразы из обучающего текста и сравнивают её догадку с тем словом, которое было в тексте на самом деле. Самая простая языковая модель смотрит только на одно предыдущее слово и считает, какие слова и как часто шли после него. Напишите такой счётчик для сказки о мельнике и его сыновьях.',
      'A **language model** estimates how likely one or another continuation of a text is. It is trained on the task of **next-token prediction**: it is shown the beginning of a phrase from the training text, and its guess is compared with the word that actually followed in the text. The simplest language model looks only at one previous word and counts which words came after it and how often. Write such a counter for the tale of the miller and his sons.',
      'practice'),
    code('bigrams', BIGRAMS, { step: 'practice' }),
    text('next-intro',
      'По этому словарю модель уже может угадывать: после слова она называет то, что шло после него чаще всего.',
      'With this dictionary the model can already guess: after a word it names the one that most often came after it.',
      'practice'),
    code('next', PREDICT_NEXT, { step: 'practice' }),
    text('generate-intro',
      'Если раз за разом выбирать следующее слово и приписывать его к тексту, модель начнёт сочинять. Чтобы текст не ходил по кругу, слово выбирают случайно, но чем чаще оно встречалось после текущего, тем вероятнее выбор.',
      'If the next word is chosen again and again and appended to the text, the model starts composing. So that the text does not go round in circles, the word is chosen at random, but the more often it occurred after the current one, the likelier the choice.',
      'try'),
    code('generate', GENERATE_PLAY, { step: 'try' }),
    text('meaning',
      'Соседние пары слов выходят правильными, потому что каждую такую пару модель видела в сказке, а целая фраза быстро теряет смысл: младший сын у модели может пойти на ярмарку и поймать там козу. Модель помнит одно слово назад и не знает, о чём идёт речь. Большие языковые модели устроены как нейросети с миллиардами весов, учитывают тысячи предыдущих слов и обучены на огромных текстах, поэтому держат смысл гораздо дольше. Но задача у них та же: продолжить текст правдоподобно. Правдоподобное не обязано быть верным, и модель может уверенно назвать несуществующую функцию или неверную дату.',
      'Neighbouring pairs of words come out right, because the model saw each such pair in the tale, while a whole phrase quickly loses its meaning: the model’s youngest son may go to the fair and catch a goat there. The model remembers one word back and does not know what the story is about. Big language models are built as neural networks with billions of weights, take thousands of previous words into account and are trained on enormous texts, so they keep the meaning much longer. But their task is the same: to continue the text plausibly. What is plausible does not have to be true, and a model may confidently name a function that does not exist or a wrong date.',
      'explain'),
    text('survey',
      'Программисты пользуются такими моделями каждый день и знают об их недостатке. В опросе разработчиков Stack Overflow 2025 года 84 % ответивших сказали, что пользуются инструментами ИИ при разработке или собираются начать, а на вопрос о доверии к точности их ответов 46 % ответили, что не доверяют, и только 33 % — что доверяют. Отсюда практическое правило для этого курса и для работы: ответ модели — черновик, который проверяют запуском, тестами и справкой.',
      'Programmers use such models every day and know their weakness. In the Stack Overflow developer survey of 2025, 84% of respondents said they use or plan to use AI tools in development, while to the question about trusting the accuracy of their output 46% answered that they distrust it and only 33% that they trust it. Hence a practical rule for this course and for work: a model’s answer is a draft that is checked by running it, by tests and against the documentation.',
      'explain'),
    ...history('history',
      bi('Приближения Шеннона', 'Shannon’s approximations'),
      bi(
        'В 1948 году Клод Шеннон в статье «Математическая теория связи» составлял английский текст, выбирая каждое слово по частоте, с которой оно шло после предыдущего, то есть делал то же, что ваша программа.',
        'In 1948 Claude Shannon, in the paper “A Mathematical Theory of Communication”, composed English text by choosing each word by the frequency with which it followed the previous one, that is, he did the same as your program.'),
      bi(
        'Клод Шеннон опубликовал «Математическую теорию связи» в 1948 году; в модуле 3 вы уже встречали из неё энтропию. В третьем разделе статьи он строит ряд приближений к английскому языку. В приближении второго порядка по словам каждое следующее слово выбирается с учётом того, как часто оно идёт после предыдущего, и Шеннон приводит получившийся текст: «THE HEAD AND IN FRONTAL ATTACK ON AN ENGLISH WRITER THAT THE CHARACTER OF THIS POINT IS THEREFORE ANOTHER METHOD FOR THE LETTERS THAT THE TIME OF WHO EVER TOLD THE PROBLEM FOR AN UNEXPECTED». Как и у вашей модели, соседние слова сочетаются, а смысла у целого нет.',
        'Claude Shannon published “A Mathematical Theory of Communication” in 1948; in module 3 you already met entropy from it. In the third section of the paper he builds a series of approximations to English. In the second-order word approximation each next word is chosen according to how often it follows the previous one, and Shannon gives the resulting text: “THE HEAD AND IN FRONTAL ATTACK ON AN ENGLISH WRITER THAT THE CHARACTER OF THIS POINT IS THEREFORE ANOTHER METHOD FOR THE LETTERS THAT THE TIME OF WHO EVER TOLD THE PROBLEM FOR AN UNEXPECTED.” As with your model, neighbouring words fit together, while the whole has no meaning.')),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
