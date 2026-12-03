// The presenter layer of module 7, kept beside the lessons: per lesson and
// section id the minutes, what the presenter shows, the expected answer and
// what to drop when short of time; per lesson and for the module, what to
// prepare. The module index puts it onto the lessons; the lesson page shows it
// in presenter mode, and the plan pages (#/plan/<lesson>, #/plan/deep/7) gather it.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { AUDIT_PRESENTER, AUTHN_PRESENTER, MUTATING_PRESENTER, PSA_PRESENTER, RBAC_PRESENTER, SA_PRESENTER, VAP_PRESENTER } from './lessons';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.authentication': AUTHN_PRESENTER,
  'deep.service-accounts': SA_PRESENTER,
  'deep.authorization': RBAC_PRESENTER,
  'deep.validating-policy': VAP_PRESENTER,
  'deep.mutating-webhooks': MUTATING_PRESENTER,
  'deep.pod-security': PSA_PRESENTER,
  'deep.api-audit': AUDIT_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Модуль продолжает третий: путь запроса через API-сервер слушатели уже прошли и знают, что каждый запрос попадает в окно приёма. Теперь они открывают окна этого пути по очереди: проверку документа, права, изменяющие и проверяющие правила, безопасность подов и журнал. Из первого модуля понадобятся полномочия процесса, seccomp и флаг no_new_privs, из второго — Deployment, метки и события. Модуль удобно вести за пять встреч не длиннее 90 минут: уроки 1–2, урок 3, урок 4, уроки 5–6 и урок 7 вместе с разбором лабораторных. Лабораторные, проверку и экзамен модуля слушатели проходят сами. Первую порцию каждого урока ведущий рассказывает без экрана, с образом окна приёма, и только потом открывает терминал. Все задания работают и в симуляторе, и на настоящем кластере во вкладке, кроме команды `cluster audit`: на сервере компании её нет, потому что журнал его API-сервера лежит на узле, к которому у слушателя нет доступа. OIDC в тренажёре только на модели: поставщика учётных записей в кластере нет.',
  'The module continues module 3: learners have already followed a request through the API server and know every request comes to the reception window. Now they open the windows along that path one by one: the document check, the rights, the mutating and validating rules, pod security and the log. From module 1 they need process capabilities, seccomp and the no_new_privs flag, from module 2 Deployments, labels and events. It is easy to teach in five meetings of at most 90 minutes: lessons 1–2, lesson 3, lesson 4, lessons 5–6, and lesson 7 together with a review of the labs. Learners do the labs, the module check and the module exam on their own. The presenter tells the first portion of each lesson, with the reception-window picture, without the screen and only then opens the terminal. Every task works both in the simulator and on the real cluster in the tab, except the `cluster audit` command: the company server lacks it, because its API server keeps the log on a node the learner cannot reach. OIDC appears in the trainer only on the model: the cluster has no identity provider.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.authentication': bi('Для показа с проектора удобнее настоящий кластер во вкладке: он запускается секунд за пятнадцать, и на нём выписывается настоящий сертификат. Попросите слушателей запустить его в начале урока.', 'For the projector the real cluster in the tab is handier: it starts in about fifteen seconds and issues a real certificate. Ask learners to start it at the beginning of the lesson.'),
  'deep.service-accounts': bi('Отзыв токена после удаления ServiceAccount срабатывает примерно через десять секунд: сервер помнит удачную проверку. Если группа спешит, подождите вместе, а не повторяйте команду.', 'Revoking the token after deleting the ServiceAccount takes about ten seconds: the server remembers a successful check. If the group hurries, wait together rather than repeat the command.'),
  'deep.validating-policy': bi('В шаге с CEL слушатели впервые правят файл в редакторе `edit` тренажёра. Покажите его на экране до начала шага.', 'In the CEL step learners first edit a file in the trainer’s `edit` editor. Show it on screen before the step begins.'),
  'deep.pod-security': bi('Под по уровню restricted не может работать от root, поэтому в уроке образ `trainer/web:8080`, который слушает непривилегированный порт. Если кто-то возьмёт `trainer/web:1.0`, под создастся, но не запустится: порт 80 требует полномочия, которые restricted сбрасывает.', 'A pod at the restricted level cannot run as root, so the lesson uses the image `trainer/web:8080`, which listens on an unprivileged port. If someone takes `trainer/web:1.0`, the pod is created but does not start: port 80 needs a capability restricted drops.'),
  'deep.api-audit': bi('Команда `cluster audit` есть в симуляторе и на настоящем кластере во вкладке, но не на сервере компании. После урока оставьте время на разбор лабораторных: они собирают весь модуль.', 'The `cluster audit` command exists in the simulator and on the real cluster in the tab, but not on the company server. After the lesson leave time to go over the labs: they bring the whole module together.'),
};
