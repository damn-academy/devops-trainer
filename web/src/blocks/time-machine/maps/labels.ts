// Names the two maps show for layers, stages, CNCF levels, project categories,
// harness eras and the ten tasks. The task titles follow the table of tasks in
// design/k8s-time-machine/DESIGN.ru.md; milestone 3 brings the task pages.

import { bi, lang, type Bi } from '../../../core/i18n';
import type { Era } from '../data/versions';
import type { Layer, Stage } from '../data/features';
import type { CncfStage, ProjectCategory } from '../data/landscape';

export const LAYER_TITLES: Record<Layer, Bi> = {
  api: bi('Объекты API', 'API objects'),
  workloads: bi('Нагрузки', 'Workloads'),
  networking: bi('Сеть', 'Networking'),
  storage: bi('Хранение', 'Storage'),
  security: bi('Безопасность', 'Security'),
  extensibility: bi('Расширяемость', 'Extensibility'),
  scheduling: bi('Скедулинг', 'Scheduling'),
  operations: bi('Эксплуатация', 'Operations'),
};

/** Short stage names for chips and counters. */
export const STAGE_TITLES: Record<Stage, Bi> = {
  alpha: bi('альфа', 'alpha'),
  beta: bi('бета', 'beta'),
  ga: bi('GA', 'GA'),
  deprecated: bi('устарела', 'deprecated'),
  removed: bi('удалена', 'removed'),
};

/** What the first stage of a feature means: it appeared at once in that stage. */
export const FIRST_STAGE_EVENTS: Record<'alpha' | 'beta' | 'ga', Bi> = {
  alpha: bi('появилась в альфа-версии, которую включают флагом', 'appeared in alpha, switched on by a flag'),
  beta: bi('появилась сразу в бете', 'appeared already in beta'),
  ga: bi('появилась сразу общедоступной (GA)', 'appeared already generally available (GA)'),
};

/** What reaching a stage means, as a sentence about the feature. */
export const STAGE_EVENTS: Record<Stage, Bi> = {
  alpha: bi('появилась в альфа-версии, которую включают флагом', 'appeared in alpha, switched on by a flag'),
  beta: bi('перешла в бету', 'moved to beta'),
  ga: bi('стала общедоступной (GA)', 'became generally available (GA)'),
  deprecated: bi('объявлена устаревшей', 'was deprecated'),
  removed: bi('удалена', 'was removed'),
};

export const CNCF_TITLES: Record<CncfStage, Bi> = {
  sandbox: bi('Sandbox', 'Sandbox'),
  incubating: bi('Incubating', 'Incubating'),
  graduated: bi('Graduated', 'Graduated'),
  archived: bi('Archived', 'Archived'),
};

/** One letter on the stage mark of a project bar. */
export const CNCF_LETTERS: Record<CncfStage, string> = { sandbox: 'S', incubating: 'I', graduated: 'G', archived: 'A' };

export const CATEGORY_TITLES: Record<ProjectCategory, Bi> = {
  runtime: bi('Среды запуска контейнеров', 'Container runtimes'),
  'storage-db': bi('Хранилища и базы данных', 'Storage and databases'),
  networking: bi('Сеть', 'Networking'),
  'service-mesh': bi('Service mesh', 'Service mesh'),
  observability: bi('Наблюдаемость', 'Observability'),
  packaging: bi('Пакеты и шаблоны', 'Packaging'),
  'gitops-cd': bi('GitOps и доставка', 'GitOps and delivery'),
  'security-policy': bi('Безопасность и политики', 'Security and policy'),
  operators: bi('Операторы', 'Operators'),
  platform: bi('Платформы и кластеры', 'Platforms and clusters'),
  serverless: bi('Serverless', 'Serverless'),
  virtualization: bi('Виртуализация', 'Virtualization'),
};

/** Category order on the landscape: from the machine up to the platform. */
export const CATEGORY_ORDER: ProjectCategory[] = [
  'runtime', 'storage-db', 'networking', 'service-mesh', 'observability', 'packaging',
  'gitops-cd', 'security-policy', 'operators', 'platform', 'serverless', 'virtualization',
];

/** Harness eras (DESIGN.ru.md, «Эпохи обвязки»), short enough for the axis band. */
export const ERA_TITLES: Record<Era, Bi> = {
  A: bi('Эпоха A: kubecfg, узлы читают etcd', 'Era A: kubecfg, nodes read etcd'),
  B: bi('Эпоха B: появился kubectl', 'Era B: kubectl arrives'),
  C: bi('Эпоха C: путь к v1.0, kubelet переходит на API-сервер', 'Era C: the road to v1.0, the kubelet moves to the API server'),
  D: bi('Эпоха D: etcd третьей версии', 'Era D: etcd v3'),
};

/** The titles of the ten tasks, as their pages show them (tasks/*.ts). */
export const TASK_TITLES: Record<string, Bi> = {
  replicas: bi('Держать три копии веб-сервера', 'Keep three copies of a web server'),
  rollout: bi('Выкатить новый образ и откатить его', 'Roll out a new image and roll it back'),
  expose: bi('Дать веб-серверу постоянный адрес и пустить к нему трафик снаружи', 'Give a web server a stable address and let outside traffic reach it'),
  config: bi('Передать приложению настройки и пароль', 'Hand an application its settings and a password'),
  stateful: bi('Запустить базу данных, данные которой переживают под', 'Run a database whose data outlives its pod'),
  jobs: bi('Запустить резервное копирование один раз и по расписанию', 'Run a backup once and on a schedule'),
  access: bi('Дать разработчику доступ только к своему пространству имён', 'Give a developer access to one namespace only'),
  extend: bi('Добавить в кластер свой тип объекта', 'Add your own object type to the cluster'),
  admission: bi('Не пустить привилегированные контейнеры', 'Keep privileged containers out'),
  scheduling: bi('Разложить копии по разным узлам', 'Spread the copies over different nodes'),
};

const MONTHS_RU = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_RU_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const MONTHS_RU_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];

/** 'в июле 2016 года' / 'in July 2016' from 'YYYY-MM'. */
export function inMonthYear(iso: string): string {
  const y = iso.slice(0, 4);
  const m = Number(iso.slice(5, 7)) - 1;
  return lang() === 'ru' ? `в ${MONTHS_RU_PREP[m]} ${y} года` : `in ${MONTHS_EN[m]} ${y}`;
}

/** 'сентябрь 2019' / 'September 2019' from 'YYYY-MM' or 'YYYY-MM-DD'. */
export function monthYear(iso: string): string {
  const y = iso.slice(0, 4);
  const m = Number(iso.slice(5, 7)) - 1;
  return lang() === 'ru' ? `${MONTHS_RU[m]} ${y}` : `${MONTHS_EN[m]} ${y}`;
}

/** '18 сентября 2019 года' / '18 September 2019' from 'YYYY-MM-DD'. */
export function fullDate(iso: string): string {
  const y = iso.slice(0, 4);
  const m = Number(iso.slice(5, 7)) - 1;
  const d = Number(iso.slice(8, 10));
  return lang() === 'ru' ? `${d} ${MONTHS_RU_GEN[m]} ${y} года` : `${d} ${MONTHS_EN[m]} ${y}`;
}
