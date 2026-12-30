// C2 «Оператор платформы Cozystack» (design: cozystack/C2-DESIGN.ru.md): the
// course for the platform team that runs Cozystack for its company or for
// external customers. Eleven modules (mN/), labs (labs/) on the in-tab
// Cozystack. The modules whose lessons are not written yet are listed with
// their titles and show as «in preparation» on the course page.

import { bi } from '../../../core/i18n';
import type { Block, CourseModule, Lesson } from '../../../core/types';
import { M1_CONCEPTS, M1_EXPLAINERS, M1_LESSONS, M1_MODULE, M1_QUIZ } from './m1';
import { M2_CONCEPTS, M2_EXPLAINERS, M2_LESSONS, M2_MODULE, M2_QUIZ } from './m2';
import { M3_CONCEPTS, M3_EXPLAINERS, M3_LESSONS, M3_MODULE, M3_QUIZ } from './m3';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from './m4';
import { M5_CONCEPTS, M5_LESSONS, M5_MODULE, M5_QUIZ } from './m5';
import { M6_CONCEPTS, M6_LESSONS, M6_MODULE, M6_QUIZ } from './m6';
import { M7_CONCEPTS, M7_LESSONS, M7_MODULE, M7_QUIZ } from './m7';
import { M8_CONCEPTS, M8_LESSONS, M8_MODULE, M8_QUIZ } from './m8';
import { M9_CONCEPTS, M9_LESSONS, M9_MODULE, M9_QUIZ } from './m9';
import { M10_CONCEPTS, M10_LESSONS, M10_MODULE, M10_QUIZ } from './m10';
import { M11_CONCEPTS, M11_LESSONS, M11_MODULE, M11_QUIZ } from './m11';
import { BLOCK } from './shared';
import { C2_EXAMS } from './exam';
import { FINAL_LESSONS, FINAL_QUIZ } from './final';
import { c2Placement } from './placement';

export { C2_EXAMS };

export const C2_ID = BLOCK;

export const C2_CONCEPTS = [...M1_CONCEPTS, ...M2_CONCEPTS, ...M3_CONCEPTS, ...M4_CONCEPTS, ...M5_CONCEPTS, ...M6_CONCEPTS, ...M7_CONCEPTS, ...M8_CONCEPTS, ...M9_CONCEPTS, ...M10_CONCEPTS, ...M11_CONCEPTS];

// Every concept is in its lesson's `introduces`, so that its card is in the glossary from there on.
const withConcepts = (l: Lesson): Lesson => {
  const own = C2_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

export const C2_MODULES: CourseModule[] = [
  M1_MODULE,
  M2_MODULE,
  M3_MODULE,
  M4_MODULE,
  M5_MODULE,
  M6_MODULE,
  M7_MODULE,
  M8_MODULE,
  M9_MODULE,
  M10_MODULE,
  M11_MODULE,
  { title: bi('Итоговый проект и экзамен', 'Capstone and exam'), lessons: FINAL_LESSONS.map((l) => l.id), exam: C2_EXAMS[0].id },
];
export const C2_LESSONS: Lesson[] = [...M1_LESSONS, ...M2_LESSONS, ...M3_LESSONS, ...M4_LESSONS, ...M5_LESSONS, ...M6_LESSONS, ...M7_LESSONS, ...M8_LESSONS, ...M9_LESSONS, ...M10_LESSONS, ...M11_LESSONS, ...FINAL_LESSONS].map(withConcepts);
export const C2_QUIZ = [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...M7_QUIZ, ...M8_QUIZ, ...M9_QUIZ, ...M10_QUIZ, ...M11_QUIZ, ...FINAL_QUIZ];
export const C2_EXPLAINERS = [...M1_EXPLAINERS, ...M2_EXPLAINERS, ...M3_EXPLAINERS, ...M4_EXPLAINERS];

export const C2_BLOCK: Block = {
  id: C2_ID,
  order: 1120,
  hidden: true,
  requires: ['cozystack-app-teams'],
  title: bi('Оператор платформы Cozystack', 'Cozystack Platform Operator'),
  summary: bi(
    'Курс для платформенной команды, которая обслуживает Cozystack для своей компании или для внешних клиентов: как собрана платформа из пакетов, дерево тенантов, подключение и отключение клиентов, квоты, доступ через Keycloak, каталог, резервные копии как услуга, здоровье и ёмкость платформы, кластеры и машины клиентов и разбор обращений. Платформа с тремя узлами работает во вкладке браузера.',
    'A course for the platform team that runs Cozystack for its company or for external customers: how the platform is built from packages, the tenant tree, onboarding and offboarding customers, quotas, access through Keycloak, the catalog, backups as a service, platform health and capacity, customers’ clusters and virtual machines, and working tickets. A platform with three nodes runs in your browser tab.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Прошли курс «Cozystack для команд приложений» и знаете RBAC, CRD и контроллеры Kubernetes на уровне модулей 7 и 8 курса Kubernetes Deep Dive', 'You have done the course Cozystack for Application Teams and know Kubernetes RBAC, CRDs and controllers at the level of modules 7 and 8 of Kubernetes Deep Dive'),
    intermediate: bi('Обслуживаете Kubernetes и знаете Helm и Flux', 'You run Kubernetes and know Helm and Flux'),
    experienced: bi('Обслуживаете платформу на Kubernetes для нескольких команд или клиентов', 'You run a Kubernetes platform for several teams or customers'),
  },
  modules: C2_MODULES,
  lessons: C2_LESSONS.map((l) => l.id),
  sources: {
    en: [{ title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' }],
    ru: [{ title: 'Cozystack documentation v1.8', url: 'https://cozystack.io/docs/v1.8/' }],
  },
  placement: c2Placement([M1_QUIZ, M2_QUIZ, M3_QUIZ, M4_QUIZ, M5_QUIZ, M6_QUIZ, M7_QUIZ, M8_QUIZ, M9_QUIZ, M10_QUIZ, M11_QUIZ]),
};
