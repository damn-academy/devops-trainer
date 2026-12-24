// C1 «Cozystack для команд приложений» (design: cozystack/C1-DESIGN.ru.md):
// twelve modules (mN/), the capstone and closing lesson (final/), the exam
// (exam.ts) and the labs (labs/) on the in-tab Cozystack. The course reuses
// the concepts `cozy.*` of C0 and adds its own.

import { bi } from '../../../core/i18n';
import type { Block, Lesson } from '../../../core/types';
import { M1_CONCEPTS, M1_EXPLAINERS, M1_LESSONS, M1_MODULE, M1_QUIZ } from './m1';
import { M2_CONCEPTS, M2_EXPLAINERS, M2_LESSONS, M2_MODULE, M2_QUIZ } from './m2';
import { M3_CONCEPTS, M3_EXPLAINERS, M3_LESSONS, M3_MODULE, M3_QUIZ } from './m3';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from './m4';
import { M5_CONCEPTS, M5_EXPLAINERS, M5_LESSONS, M5_MODULE, M5_QUIZ } from './m5';
import { M6_CONCEPTS, M6_EXPLAINERS, M6_LESSONS, M6_MODULE, M6_QUIZ } from './m6';
import { M7_CONCEPTS, M7_EXPLAINERS, M7_LESSONS, M7_MODULE, M7_QUIZ } from './m7';
import { M8_CONCEPTS, M8_EXPLAINERS, M8_LESSONS, M8_MODULE, M8_QUIZ } from './m8';
import { M9_CONCEPTS, M9_EXPLAINERS, M9_LESSONS, M9_MODULE, M9_QUIZ } from './m9';
import { M10_CONCEPTS, M10_EXPLAINERS, M10_LESSONS, M10_MODULE, M10_QUIZ } from './m10';
import { M11_CONCEPTS, M11_EXPLAINERS, M11_LESSONS, M11_MODULE, M11_QUIZ } from './m11';
import { M12_CONCEPTS, M12_EXPLAINERS, M12_LESSONS, M12_MODULE, M12_QUIZ } from './m12';
import { FINAL_LESSONS, FINAL_QUIZ } from './final';
import { C1_EXAMS } from './exam';
import { c1Placement } from './placement';

export const C1_ID = 'cozystack-app-teams';

export const C1_CONCEPTS = [...M1_CONCEPTS, ...M2_CONCEPTS, ...M3_CONCEPTS, ...M4_CONCEPTS, ...M5_CONCEPTS, ...M6_CONCEPTS, ...M7_CONCEPTS, ...M8_CONCEPTS, ...M9_CONCEPTS, ...M10_CONCEPTS, ...M11_CONCEPTS, ...M12_CONCEPTS];

// Every concept is in its lesson's `introduces`, so that its card is in the glossary from there on.
const withConcepts = (l: Lesson): Lesson => {
  const own = C1_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

export const C1_MODULES = [M1_MODULE, M2_MODULE, M3_MODULE, M4_MODULE, M5_MODULE, M6_MODULE, M7_MODULE, M8_MODULE, M9_MODULE, M10_MODULE, M11_MODULE, M12_MODULE].filter((m) => m.lessons.length > 0);
export const C1_LESSONS: Lesson[] = [...M1_LESSONS, ...M2_LESSONS, ...M3_LESSONS, ...M4_LESSONS, ...M5_LESSONS, ...M6_LESSONS, ...M7_LESSONS, ...M8_LESSONS, ...M9_LESSONS, ...M10_LESSONS, ...M11_LESSONS, ...M12_LESSONS, ...FINAL_LESSONS].map(withConcepts);
export const C1_QUIZ = [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...M7_QUIZ, ...M8_QUIZ, ...M9_QUIZ, ...M10_QUIZ, ...M11_QUIZ, ...M12_QUIZ, ...FINAL_QUIZ];
export const C1_EXPLAINERS = [...M1_EXPLAINERS, ...M2_EXPLAINERS, ...M3_EXPLAINERS, ...M4_EXPLAINERS, ...M5_EXPLAINERS, ...M6_EXPLAINERS, ...M7_EXPLAINERS, ...M8_EXPLAINERS, ...M9_EXPLAINERS, ...M10_EXPLAINERS, ...M11_EXPLAINERS, ...M12_EXPLAINERS];
export { C1_EXAMS };
const finalModule = FINAL_LESSONS.length ? [{ title: bi('Итоговый проект и экзамен', 'Capstone and exam'), lessons: FINAL_LESSONS.map((l) => l.id), ...(C1_EXAMS[0] ? { exam: C1_EXAMS[0].id } : {}) }] : [];

export const C1_ALL_MODULES = [...C1_MODULES, ...finalModule];

export const C1_BLOCK: Block = {
  id: C1_ID,
  order: 1110,
  hidden: true,
  title: bi('Cozystack для команд приложений', 'Cozystack for Application Teams'),
  summary: bi(
    'Курс для команды, которая запускает свой сервис на Cozystack с правами одного тенанта: базы данных, кэш, очереди и бакеты, пароли и резервные копии, виртуальная машина и свой кластер Kubernetes, публикация наружу, GitOps, метрики, журналы и поиск неисправностей. Платформа с тремя узлами работает во вкладке браузера.',
    'A course for a team that runs its service on Cozystack with the permissions of one tenant: databases, a cache, queues and buckets, passwords and backups, a virtual machine and a Kubernetes cluster of its own, exposing services, GitOps, metrics, logs and troubleshooting. A platform with three nodes runs in your browser tab.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Прошли курс «Основы Cozystack»', 'You have done the course Cozystack Fundamentals'),
    intermediate: bi('Работаете с Kubernetes, Git, контейнерами и Terraform', 'You work with Kubernetes, Git, containers and Terraform'),
    experienced: bi('Запускаете сервисы в Kubernetes для настоящих пользователей', 'You run services on Kubernetes in production'),
  },
  modules: C1_ALL_MODULES,
  lessons: C1_LESSONS.map((l) => l.id),
  sources: {
    en: [{ title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' }],
    ru: [{ title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' }],
  },
  placement: c1Placement([M1_QUIZ, M2_QUIZ, M3_QUIZ, M4_QUIZ, M5_QUIZ, M6_QUIZ, M7_QUIZ, M8_QUIZ, M9_QUIZ, M10_QUIZ, M11_QUIZ, M12_QUIZ]),
};
