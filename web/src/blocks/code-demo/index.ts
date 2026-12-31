// A hidden showcase of the shared code runner (engine/code): one lesson with
// a Python and a JavaScript task for every check type, the step tracer and a
// playground. It is not on the route map; courses of the computer science
// line build their own lessons on the same widget. Open it at
// /ru/lesson/code-demo.tasks or /en/lesson/code-demo.tasks.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Section, Sources } from '../../core/types';
import type { CodeWidgetProps } from '../../engine/code/widget';
import { DEMO_TASKS } from './tasks';

const sources: Sources = {
  en: [
    { title: 'Pyodide documentation', url: 'https://pyodide.org/en/stable/' },
    { title: 'Philip Guo. Online Python Tutor: embeddable web-based program visualization for CS education (SIGCSE 2013)', url: 'https://pg.ucsd.edu/publications/Online-Python-Tutor-web-based-program-visualization_SIGCSE-2013.pdf' },
    { title: 'Hypothesis: property-based testing for Python', url: 'https://hypothesis.readthedocs.io/en/latest/' },
  ],
  ru: [
    { title: 'Документация Pyodide', url: 'https://pyodide.org/en/stable/' },
    { title: 'Тестирование на основе свойств — Википедия', url: 'https://en.wikipedia.org/wiki/Software_testing#Property_testing' },
    { title: 'Мутационное тестирование — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9C%D1%83%D1%82%D0%B0%D1%86%D0%B8%D0%BE%D0%BD%D0%BD%D0%BE%D0%B5_%D1%82%D0%B5%D1%81%D1%82%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B5' },
  ],
};

const KINDS = [
  { kind: 'values', title: bi('Ответы на заданных входах', 'Answers on given inputs') },
  { kind: 'io', title: bi('Вывод программы', 'Output of the program') },
  { kind: 'property', title: bi('Сверка с эталоном на случайных входах', 'Comparison with a reference on random inputs') },
  { kind: 'counterexample', title: bi('Контрпример к чужому коду', 'A counterexample to someone else’s code') },
  { kind: 'structure', title: bi('Устройство кода', 'How the code is built') },
  { kind: 'growth', title: bi('Рост числа операций', 'Growth of the operation count') },
  { kind: 'mutation', title: bi('Тесты, которые ловят ошибки', 'Tests that catch mistakes') },
];

const taskSections: Section[] = KINDS.flatMap(({ kind, title }) => {
  const tasks = DEMO_TASKS.filter((d) => d.kind === kind);
  const head: Section = { id: `kind-${kind}`, kind: 'text', title, body: bi(`Ниже две задачи с проверкой этого вида: первая на Python, вторая на JavaScript.`, `Below are two tasks with this kind of check: the first in Python, the second in JavaScript.`) };
  return [
    head,
    ...tasks.map((d): Section => ({
      id: `task-${d.id}`,
      kind: 'widget',
      step: 'practice',
      widget: 'code',
      props: { id: d.id, title: d.title, lang: d.lang, starter: d.starter, task: d.task, prompt: d.prompt, trace: 'simple' } satisfies CodeWidgetProps,
    })),
  ];
});

const lesson: Lesson = {
  id: 'code-demo.tasks',
  block: 'code-demo',
  title: bi('Витрина движка кода: задачи с проверками всех видов', 'Code engine showcase: tasks with every kind of check'),
  summary: bi('Скрытый урок ядра: редактор кода, запуск Python и JavaScript в браузере, пошаговый просмотр и проверки семи видов.', 'A hidden lesson of the core: the code editor, Python and JavaScript running in the browser, the step-by-step view and seven kinds of checks.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  sources,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      body: bi(
        'Программы в этом уроке работают прямо в браузере, без сервера и без доступа к сети. Python запускается в Pyodide, то есть в CPython, собранном в WebAssembly, а JavaScript и TypeScript исполняет сам браузер в отдельном потоке. Если программа зациклится, её остановит ограничение по времени или кнопка «Стоп», и страница при этом не зависнет.\n\nКаждая задача ниже проверяется по-своему. Одни проверки сравнивают ответы функции с верными, другие сверяют её с эталоном на случайных входах, смотрят на устройство кода или на то, как растёт число операций с размером входа. Есть и задачи наоборот: в них вы ищете вход, на котором ошибается чужой код, или пишете тесты, которые должны поймать неверные версии функции.',
        'Programs in this lesson run right in the browser, without a server and without network access. Python runs in Pyodide, which is CPython built for WebAssembly, and the browser itself runs JavaScript and TypeScript in a separate thread. If a program loops forever, the time limit or the Stop button stops it, and the page does not freeze.\n\nEach task below is checked in its own way. Some checks compare the answers of a function with the correct ones, others compare it with a reference on random inputs, look at how the code is built or at how the operation count grows with the size of the input. There are also tasks the other way round: in them you look for an input on which someone else’s code is wrong, or write tests that must catch wrong versions of a function.',
      ),
    },
    {
      id: 'howto',
      kind: 'text',
      role: 'howto',
      title: bi('Как пользоваться редактором', 'How to use the editor'),
      body: bi(
        'Кнопка «Запустить» выполняет программу и показывает её вывод, а «Проверить» прогоняет тесты задачи и объясняет, что не сошлось. Кнопка «По шагам» записывает выполнение программы, после чего стрелками можно пройти его вперёд и назад и посмотреть, какие имена и значения были в каждом кадре. Код сохраняется в браузере, поэтому после перезагрузки страницы он останется на месте.',
        'The Run button runs the program and shows its output, and Check runs the task’s tests and explains what did not match. The Step by step button records the run of the program, after which the arrows move through it forward and back and show which names and values each frame held. The code is saved in the browser, so it stays in place after the page reloads.',
      ),
    },
    {
      id: 'playground',
      kind: 'widget',
      widget: 'code',
      props: {
        id: 'playground',
        title: bi('Песочница с пошаговым просмотром', 'A playground with the step-by-step view'),
        lang: 'python',
        langs: ['python', 'javascript', 'typescript'],
        trace: 'full',
        starter: {
          python: 'def mean(xs):\n    total = 0\n    for x in xs:\n        total += x\n    return total / len(xs)\n\nscores = [3, 5, 4]\nprint(mean(scores))\n',
          javascript: 'function mean(xs) {\n  let total = 0\n  for (const x of xs) total += x\n  return total / xs.length\n}\n\nconst scores = [3, 5, 4]\nconsole.log(mean(scores))\n',
          typescript: 'function mean(xs: number[]): number {\n  let total = 0\n  for (const x of xs) total += x\n  return total / xs.length\n}\n\nconst scores: number[] = [3, 5, 4]\nconsole.log(mean(scores))\n',
        },
      } satisfies CodeWidgetProps,
    },
    ...taskSections,
  ],
};

const block: Block = {
  id: 'code-demo',
  order: 901,
  hidden: true,
  title: bi('Витрина движка кода', 'Code engine showcase'),
  summary: bi('Скрытый блок ядра платформы: задачи на Python и JavaScript со всеми видами проверок общего движка кода.', 'A hidden block of the platform core: Python and JavaScript tasks with every kind of check of the shared code engine.'),
  checklistStep: null,
  levels: {
    beginner: bi('Программирует впервые', 'Programming for the first time'),
    intermediate: bi('Писал небольшие программы', 'Has written small programs'),
    experienced: bi('Пишет код каждый день', 'Writes code every day'),
  },
  hours: { beginner: 1, intermediate: 0.7, experienced: 0.4 },
  lessons: ['code-demo.tasks'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson] });
