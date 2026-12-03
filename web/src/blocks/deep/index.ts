// Hidden course «Kubernetes Deep Dive», module 1 «Контейнеризация изнутри»
// (text: ~/projects/damn-academy/deep/module-01/text-*.ru.md). Every lesson
// is a run of short portions — a few paragraphs of the lead's text, then a
// step on the lesson's real machine (widget deep.step, one machine per
// lesson), an explainer or a mini-quiz — so that the module can be taught
// live, portion by portion. The consolidated tasks, the hand-made container
// and the homework labs live in the trainer course `training`. Not on the
// route map and not in the catalog yet (hidden: true); reachable by
// #/course/deep.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, Lesson, QuizItem } from '../../core/types';
import { lazyWidget } from '../../engine/v86/lazy';
import { DEEP_CONCEPTS } from './concepts';
import { diagrams } from './diagrams';
import { explainers } from './explainers';
import { S } from './sources';
import { intro, INTRO_QUIZ } from './l0-intro';
import { ns, NS_QUIZ } from './l1-ns';
import { pid1, PID1_QUIZ } from './l2-pid1';
import { rootfs, ROOTFS_QUIZ } from './l3-rootfs';
import { boundaries, BOUNDARIES_QUIZ } from './l4-boundaries';
import { cgroups, CGROUPS_QUIZ } from './l5-cgroups';
import { net, NET_QUIZ } from './l6-net';
import { runtime, RUNTIME_QUIZ } from './l7-runtime';
import { hardening, HARDENING_QUIZ } from './l8-hardening';
import { byHand } from './l9-by-hand';
import { PRESENTER } from './presenter';

// Every concept is in its lesson's `introduces`, also when the lesson's
// portions do not link it, so that its card is in the glossary from there on.
const withConcepts = (l: Lesson): Lesson => {
  const own = DEEP_CONCEPTS.filter((c) => c.introducedIn === l.id && !l.introduces.includes(c.id)).map((c) => c.id);
  // Course cards and the lesson lede show the summary as plain text: no code marks.
  const plain = (s: string) => s.replace(/`/g, '');
  const summary = l.summary && bi(plain(l.summary.ru), plain(l.summary.en));
  return { ...l, introduces: [...l.introduces, ...own], ...(summary ? { summary } : {}) };
};

// The presenter layer (presenter/*.ts) goes onto the sections by id.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id];
  if (!notes) return l;
  const sections = l.sections.map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  // The lesson's live-teaching estimate is the sum of its main-line portions.
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}) };
};

export const DEEP_LESSONS: Lesson[] = [intro, ns, pid1, rootfs, cgroups, net, boundaries, runtime, hardening, byHand].map(withConcepts).map(withPresenter);
export const DEEP_QUIZ: QuizItem[] = [...INTRO_QUIZ, ...NS_QUIZ, ...PID1_QUIZ, ...ROOTFS_QUIZ, ...BOUNDARIES_QUIZ, ...CGROUPS_QUIZ, ...NET_QUIZ, ...RUNTIME_QUIZ, ...HARDENING_QUIZ];

// Module 1 «Контейнеризация изнутри» is taught live in sessions of about 60–90
// minutes (lesson minutes are the live-teaching estimate); a course module is
// one session.
const BOOT = bi(
  'У каждого урока своя учебная машина Linux в браузере, и её первая загрузка занимает время. Попросите слушателей запустить машину урока, как только начнёте рассказывать урок, а не когда дойдёте до первого задания.',
  'Every lesson has its own Linux machine in the browser, and its first boot takes a while. Ask learners to start the lesson machine as soon as you begin the lesson, not when you reach its first task.',
);
const SESSIONS: [string, string, Lesson[], string, string][] = [
  ['Модуль 1, занятие 1. Контейнер с хоста и пространства имён', 'Module 1, session 1. A container seen from the host; namespaces', [intro, ns],
    'Docker на учебных машинах нет. Для порции о двух номерах процесса подготовьте свою машину с Docker и заранее запустите контейнер командой `docker run -d --name web nginx:alpine`: в образе на Alpine есть `ps`, поэтому `docker exec web ps aux` сработает. Если машины с Docker нет, покажите рисунок с двумя номерами, он стоит перед этой порцией.',
    'There is no Docker on the lesson machines. For the portion on the two numbers of a process, prepare your own machine with Docker and start a container beforehand with `docker run -d --name web nginx:alpine`: the Alpine-based image has `ps`, so `docker exec web ps aux` works. If you have no machine with Docker, show the figure with the two numbers, which stands right before that portion.'],
  ['Модуль 1, занятие 2. Процесс номер 1 и корень контейнера', 'Module 1, session 2. PID 1 and the container’s root filesystem', [pid1, rootfs],
    'Самая наглядная часть занятия — модель остановки контейнера в уроке о процессе номер 1: на ней видно, почему контейнер останавливается десять секунд вместо долей секунды. Подготовьте её заранее и проверьте переключатель, который выбирает первый процесс.',
    'The most vivid part of the session is the container-stop model in the lesson on PID 1: it shows why a container takes ten seconds to stop instead of a fraction of a second. Open it beforehand and try the switch that picks the first process.'],
  ['Модуль 1, занятие 3. Контрольные группы', 'Module 1, session 3. Cgroups', [cgroups],
    'Ядро учебной машины поддерживает квоты процессора (`cpu.max`), поэтому троттлинг слушатели видят на настоящей машине, а не только на модели.',
    'The lesson machine’s kernel supports CPU quotas (`cpu.max`), so learners see throttling on a real machine, not only in the model.'],
  ['Модуль 1, занятие 4. Сеть контейнера', 'Module 1, session 4. The container’s network', [net],
    'Задания урока идут на одной машине и опираются друг на друга: сеть, собранная в одном задании, нужна в следующем. Попросите слушателей не перезапускать машину урока до конца занятия.',
    'The tasks of the lesson run on one machine and build on each other: the network wired in one task is needed in the next. Ask learners not to restart the lesson machine until the end of the session.'],
  ['Модуль 1, занятие 5. Границы изоляции и контейнерная среда', 'Module 1, session 5. Isolation boundaries and the container runtime', [boundaries, runtime],
    'Цепочку программ от `docker run` до процесса в контейнере удобно показать на своей машине с Docker: запустите контейнер и покажите `ps -ef --forest`, где видны dockerd, containerd и shim.',
    'The chain of programs from `docker run` to the process in the container is easy to show on your own machine with Docker: start a container and show `ps -ef --forest`, where dockerd, containerd and the shim are visible.'],
  ['Модуль 1, занятие 6. Защита контейнера и контейнер своими руками', 'Module 1, session 6. Container hardening and a container by hand', [hardening, byHand],
    'Урок «Контейнер руками» идёт несколькими заданиями подряд на одной машине, и каждое опирается на предыдущее. Следите за отстающими и показывайте подсказки заданий, иначе следующие шаги у них не сработают.',
    'The lesson “A container by hand” is several tasks in a row on one machine, each building on the one before. Watch for those falling behind and point them to the task hints, or the next steps will not work for them.'],
];
export const DEEP_MODULES: CourseModule[] = SESSIONS.map(([ru, en, ls, pru, pen]) => ({
  title: bi(ru, en),
  lessons: ls.map((l) => l.id),
  presenter: bi(`${BOOT.ru}\n\n${pru}`, `${BOOT.en}\n\n${pen}`),
}));

const block: Block = {
  id: 'deep',
  order: 1010,
  hidden: true,
  title: bi('Kubernetes Deep Dive', 'Kubernetes Deep Dive'),
  summary: bi(
    'Контейнер — это обычный процесс Linux в своих пространствах имён, со своей контрольной группой, своим корнем из слоёв образа и урезанными полномочиями. Пространства имён решают, что процесс видит, а ядро при этом остаётся общим. Контрольные группы решают, сколько процесс потребляет, и отсюда статус OOMKilled и троттлинг. Пара veth и мост выводят пакеты контейнера наружу, и так же сеть приходит в под. Docker и Kubernetes в конце концов вызывают runc, а runc делает то же, что вы сделали руками.',
    'A container is an ordinary Linux process in its own namespaces, with its own cgroup, its own root built from image layers and trimmed capabilities. Namespaces decide what the process sees, while the kernel stays shared. Cgroups decide how much the process uses, and that is where the OOMKilled status and throttling come from. A veth pair and a bridge carry the container’s packets out, and the network reaches a pod the same way. Docker and Kubernetes in the end call runc, and runc does what you have done by hand.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Работаете с Linux и запускали контейнеры в Docker', 'You work with Linux and have run containers in Docker'),
    intermediate: bi('Пользуетесь Docker и Kubernetes каждый день', 'You use Docker and Kubernetes every day'),
    experienced: bi('Разбираете неисправности контейнеров на узлах кластера', 'You debug container faults on cluster nodes'),
  },
  modules: DEEP_MODULES,
  lessons: DEEP_LESSONS.map((l) => l.id),
  sources: { en: [S.namespaces, S.cgroupsMan, S.cgroupV2, S.ociRuntime], ru: [S.ruNamespacesWiki, S.ruCgroupsWiki, S.namespaces, S.cgroupV2, S.ociRuntime] },
  placement: [],
};

export default defineModule({
  blocks: [block],
  lessons: DEEP_LESSONS,
  concepts: DEEP_CONCEPTS,
  quiz: DEEP_QUIZ,
  explainers: [...explainers, ...diagrams],
  widgets: [lazyWidget('deep.step', async () => (await import('./step/widget')).mountDeepStep)],
});
