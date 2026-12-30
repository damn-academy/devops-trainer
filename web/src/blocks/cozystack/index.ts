// The Cozystack courses (plan: ~/projects/damn-academy/cozystack/PLAN.ru.md).
// C0 «Основы Cozystack» (design: cozystack/C0-DESIGN.ru.md) lives in c0/: one
// folder per module (mN/) with its lessons, concepts, explainers and module
// quiz, the final lesson (final.ts), the course exam (exam.ts) and the labs
// that run on the in-tab Cozystack (labs/, engine/cozystack-kw). Later courses
// of the line (C1, C2) add their blocks next to it and share the concepts
// `cozy.*` registered here.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson } from '../../core/types';
import { lazyWidget } from '../../engine/v86/lazy';
import { M1_CONCEPTS, M1_EXPLAINERS, M1_LESSONS, M1_MODULE, M1_QUIZ } from './c0/m1';
import { M2_CONCEPTS, M2_EXPLAINERS, M2_LESSONS, M2_MODULE, M2_QUIZ } from './c0/m2';
import { M3_CONCEPTS, M3_EXPLAINERS, M3_LESSONS, M3_MODULE, M3_QUIZ } from './c0/m3';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from './c0/m4';
import { M5_CONCEPTS, M5_EXPLAINERS, M5_LESSONS, M5_MODULE, M5_QUIZ } from './c0/m5';
import { M6_CONCEPTS, M6_EXPLAINERS, M6_LESSONS, M6_MODULE, M6_QUIZ } from './c0/m6';
import { FINAL_LESSONS, FINAL_QUIZ } from './c0/final';
import { DECISION_CONCEPTS } from './c0/decision';
import { C0_EXAMS } from './c0/exam';
import { C0_PLACEMENT } from './c0/placement';
import { C1_BLOCK, C1_CONCEPTS, C1_EXAMS, C1_EXPLAINERS, C1_LESSONS, C1_QUIZ } from './c1';
import { C2_BLOCK, C2_CONCEPTS, C2_EXAMS, C2_EXPLAINERS, C2_LESSONS, C2_QUIZ } from './c2';

export const C0_ID = 'cozystack-fundamentals';

export const C0_CONCEPTS = [...M1_CONCEPTS, ...M2_CONCEPTS, ...M3_CONCEPTS, ...M4_CONCEPTS, ...M5_CONCEPTS, ...M6_CONCEPTS, ...DECISION_CONCEPTS];

// Every concept is in its lesson's `introduces`, so that its card is in the glossary from there on.
const withConcepts = (l: Lesson): Lesson => {
  const own = C0_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  // Course cards and the lesson lede show the summary as plain text: no code marks.
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

export const C0_MODULES = [M1_MODULE, M2_MODULE, M3_MODULE, M4_MODULE, M5_MODULE, M6_MODULE].filter((m) => m.lessons.length > 0);
export const C0_LESSONS: Lesson[] = [...M1_LESSONS, ...M2_LESSONS, ...M3_LESSONS, ...M4_LESSONS, ...M5_LESSONS, ...M6_LESSONS, ...FINAL_LESSONS].map(withConcepts);
const finalModule = FINAL_LESSONS.length ? [{ title: bi('Итог курса', 'Course wrap-up'), lessons: FINAL_LESSONS.map((l) => l.id), ...(C0_EXAMS[0] ? { exam: C0_EXAMS[0].id } : {}) }] : [];

/** The modules under the name scripts/export-module-text.mjs looks for (folder name in capitals). */
export const COZYSTACK_MODULES = [...C0_MODULES, ...finalModule];

const block: Block = {
  id: C0_ID,
  order: 1100,
  hidden: true,
  title: bi('Основы Cozystack', 'Cozystack Fundamentals'),
  summary: bi(
    'Курс о том, что такое Cozystack — платформа для построения облаков: из каких слоёв она состоит, как устроены тенанты и каталог приложений. Вы заказываете базу данных и виртуальную машину в настоящей консоли Cozystack и через kubectl, а потом выводите узел на обслуживание и выключаете его. Платформа с тремя узлами работает во вкладке браузера.',
    'A course on Cozystack, a platform for building clouds: the layers it is made of, and how tenants and the application catalog work. You order a database and a virtual machine in the real Cozystack console and with kubectl, then take a node down for maintenance and power one off. A platform with three nodes runs right in your browser tab.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi(
      'Прошли блоки Linux и Kubernetes профессии DevOps-инженера. Сюда же относятся администраторы VMware и Proxmox, которые не работали с Kubernetes: им сначала нужны семь уроков блока Kubernetes, которые называет первый урок курса, а из курса — модули 1, 5 и 6 и урок о слоях платформы из модуля 2. Вы проходите все уроки по порядку, от рабочего случая через объяснение к вопросам и лабораторным.',
      'You have done the Linux and Kubernetes blocks of the DevOps engineer profession. This level also suits VMware and Proxmox administrators who have not worked with Kubernetes: they first need the seven lessons of the Kubernetes block that the first lesson of the course names, and then modules 1, 5 and 6 of the course with the lesson on the platform layers from module 2. You take every lesson in order, from a work case through the explanation to the questions and labs.',
    ),
    intermediate: bi(
      'Работаете с Kubernetes и знаете Helm. Короткая проверка уровня из вопросов по всем модулям засчитывает уроки, темы которых вы знаете, и оставляет открытыми те, где вы ошиблись. Уроки те же, что у новичка, а объяснения знакомых понятий Kubernetes ведут на уроки профессии, и их можно пролистывать.',
      'You work with Kubernetes and know Helm. A short level check of questions on every module credits the lessons whose topics you know and leaves open those where you made mistakes. The lessons are the same as for a beginner, and the explanations of familiar Kubernetes notions link to the profession’s lessons, so you can skim them.',
    ),
    experienced: bi(
      'Обслуживаете платформы на Kubernetes. Проверка уровня задаёт более трудные вопросы: о порядке шагов, поиске ошибок в манифестах и отказах. Сданная проверка засчитывает уроки, кроме уроков по темам ошибок, и вы можете сразу перейти к экзамену, а лабораторные остаются доступными для практики.',
      'You run platforms on Kubernetes. The level check asks harder questions: on the order of steps, on finding mistakes in manifests and on failures. A passed check credits the lessons, except those on the topics you got wrong, so you can go straight to the exam, while the labs stay available for practice.',
    ),
  },
  modules: COZYSTACK_MODULES,
  lessons: C0_LESSONS.map((l) => l.id),
  sources: {
    en: [{ title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' }],
    ru: [{ title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' }],
  },
  placement: C0_PLACEMENT,
};

export default defineModule({
  blocks: [block, C1_BLOCK, C2_BLOCK],
  lessons: [...C0_LESSONS, ...C1_LESSONS, ...C2_LESSONS],
  concepts: [...C0_CONCEPTS, ...C1_CONCEPTS, ...C2_CONCEPTS],
  quiz: [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...FINAL_QUIZ, ...C1_QUIZ, ...C2_QUIZ],
  exams: [...C0_EXAMS, ...C1_EXAMS, ...C2_EXAMS],
  explainers: [...M1_EXPLAINERS, ...M2_EXPLAINERS, ...M3_EXPLAINERS, ...M4_EXPLAINERS, ...M5_EXPLAINERS, ...M6_EXPLAINERS, ...C1_EXPLAINERS, ...C2_EXPLAINERS],
  widgets: [
    // The exam clock waits for the platform: mountExam calls ctx.ready once the drawn tasks are prepared.
    { reportsReady: true, ...lazyWidget('cozystack.lab', async () => {
      const [{ mountCozyLab }, { C0_LABS }, { C1_LABS }, { C2_LABS }] = await Promise.all([import('../../engine/cozystack-kw/lab'), import('./c0/labs'), import('./c1/labs'), import('./c2/labs')]);
      return (el, props, ctx) => mountCozyLab(el, props as { lab: string; mode?: 'lesson' | 'exam' }, ctx, { ...C0_LABS, ...C1_LABS, ...C2_LABS });
    }) },
    // The simulator labs of C2 modules 7 and 8 (c2/sim): the lab shell with a model instead of the platform.
    lazyWidget('cozystack.sim', async () => {
      const { mountSimLab, C2_SIM_LABS } = await import('./c2/sim');
      return (el, props, ctx) => mountSimLab(el, props as { lab: string }, ctx, C2_SIM_LABS);
    }),
  ],
});
