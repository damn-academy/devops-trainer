// Pages of the Kubernetes Time Machine:
//   #/time-machine            the timeline of every minor version, grouped by era
//   #/time-machine/<version>  one version: what it is, its links, its sandbox

import { clear, h } from '../../core/dom';
import { bi, fmt, lang, t, UI, type Bi } from '../../core/i18n';
import { href } from '../../core/router';
import { emptyState, setDescription, setTitle, type Page } from '../../app/common';
import { compareVersions, servedApiVersions, versionById, VERSIONS, type Era, type TMVersion } from './data/versions';
import { landscapeHref, mapHref } from './maps/links';
import { compareHref } from './maps/compare';
import { fullDate as fullDateLabel } from './maps/labels';
import { TASKS } from './tasks';
import { solvedStops } from './tasks/solved';
import type { Task } from './tasks/types';
import './time-machine.css';

export const TOOL_TITLE = bi('Машина времени Kubernetes', 'Kubernetes Time Machine');

export const ERAS: { id: Era; range: string; title: Bi; text: Bi }[] = [
  {
    id: 'A', range: 'v0.2–v0.4',
    title: bi('2014 год: kubecfg и узлы, которые читают etcd', '2014: kubecfg and nodes that read etcd'),
    text: bi(
      'Control plane хранит все объекты в etcd второй версии, а командная строка называется kubecfg. Узлы тогда звали миньонами, и apiserver узнавал о них из флага -machines. Kubelet находил свои поды, читая etcd напрямую, а apiserver раз в несколько секунд спрашивал kubelet по HTTP, работают ли контейнеры.',
      'The control plane keeps every object in etcd v2, and the command-line tool is kubecfg. Nodes were called minions, and the apiserver learned about them from the -machines flag. The kubelet found its pods by reading etcd directly, and the apiserver asked each kubelet over HTTP every few seconds whether the containers ran.'),
  },
  {
    id: 'B', range: 'v0.5–v0.9',
    title: bi('Конец 2014 года: появляется kubectl', 'Late 2014: kubectl arrives'),
    text: bi(
      'В v0.5 появилась командная строка kubectl, а kubecfg ещё оставалась в комплекте до v0.10. Kubelet по-прежнему читал свои поды из etcd, но теперь это был объект BoundPods по ключу /registry/nodes/<узел>/boundpods, и apiserver так же опрашивал узлы по HTTP.',
      'v0.5 brought the kubectl command-line tool, while kubecfg stayed in the box until v0.10. The kubelet still read its pods from etcd, now as a BoundPods object at /registry/nodes/<node>/boundpods, and the apiserver still polled the nodes over HTTP.'),
  },
  {
    id: 'C', range: 'v0.10–v1.5',
    title: bi('2015–2016 годы: путь к v1.0 и kubelet, который говорит с API', '2015–2016: the road to v1.0 and a kubelet that talks to the API'),
    text: bi(
      'С v0.13 kubelet узнаёт о своих подах у apiserver, с v0.14 сам записывает статус подов и узла, а с v0.18 сам регистрирует узел. Версия v1.0 вышла в июле 2015 года, и вместе с ней основной стала версия API v1. Хранилищем по-прежнему служит etcd второй версии.',
      'From v0.13 the kubelet learns about its pods from the apiserver, from v0.14 it writes pod and node status itself, and from v0.18 it registers its node. v1.0 came out in July 2015 with API v1 as the default. Storage is still etcd v2.'),
  },
  {
    id: 'D', range: 'v1.6–v1.37',
    title: bi('С 2017 года: etcd третьей версии и Lease узлов', 'Since 2017: etcd v3 and node leases'),
    text: bi(
      'С v1.6 control plane хранит данные в etcd третьей версии. Узел сам регистрируется и пишет статусы, а с v1.14 ещё и продлевает свой Lease в пространстве имён kube-node-lease, по которому control plane понимает, что узел жив.',
      'From v1.6 the control plane keeps its data in etcd v3. A node registers itself and writes its status, and from v1.14 it also renews its Lease in namespace kube-node-lease, which tells the control plane the node is alive.'),
  },
];

// '8 сентября 2014 года' / '8 September 2014': no trailing «г.» that a sentence's full stop would double.
const fullDate = fullDateLabel;

function shortDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang() === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d);
}

export const crumbs = (here?: string) => h('nav.crumbs', {},
  h('a', { href: href({ name: 'home' }) }, t(bi('Начало', 'Start'))), ' › ',
  here ? h('a', { href: href({ name: 'time-machine' }) }, t(TOOL_TITLE)) : t(TOOL_TITLE),
  ...(here ? [' › ', here] : []));

/** Marks the chips of versions whose sandbox is published on this site. */
async function markPublished(root: HTMLElement): Promise<void> {
  const { publishedVersions } = await import('../../engine/time-machine/manifest');
  const have = await publishedVersions({ pageUrl: location.href });
  for (const a of root.querySelectorAll<HTMLElement>('[data-version]')) {
    if (have.has(a.dataset.version!)) {
      a.classList.add('tm-live');
      a.setAttribute('title', t(bi('Песочница этой версии работает на сайте', 'This version’s sandbox runs on the site')));
    }
  }
}

export function timeMachinePage(): Page {
  setTitle(t(TOOL_TITLE));
  setDescription(t(bi('Все версии Kubernetes с 2014 года, у каждой своя песочница с настоящим control plane той версии.', 'Every Kubernetes version since 2014, each with a sandbox running that version’s real control plane.')));
  const eras = ERAS.map((era) => {
    const vs = VERSIONS.filter((v) => v.era === era.id);
    const years = [...new Set(vs.map((v) => v.date.slice(0, 4)))];
    return h('section.tm-era', { 'data-era': era.id },
      h('h2', {}, t(era.title)),
      h('p.tm-era-text', {}, t(era.text)),
      h('div.tm-years', {}, ...years.map((y) => h('div.tm-year', {},
        h('span.tm-year-label', {}, y),
        h('div.tm-vers', {}, ...vs.filter((v) => v.date.startsWith(y)).map((v) =>
          h('a.tm-ver', { href: href({ name: 'time-machine', version: v.id }), 'data-version': v.id },
            h('b', {}, v.id), h('span', {}, shortDate(v.date)))))))));
  });
  const el = h('div.tm-page', {},
    crumbs(),
    h('section.hero', {},
      h('p.kicker', {}, t(bi('Инструмент', 'Tool'))),
      h('h1', {}, t(TOOL_TITLE)),
      h('p.lede', {}, t(bi(
        'Инженер, который пришёл в Kubernetes недавно, видит готовые Deployment, Ingress и RBAC и не знает, какую боль снял каждый из этих объектов. Здесь собраны все минорные версии Kubernetes от v0.2 (сентябрь 2014 года) до v1.37 (август 2026 года), и у каждой есть страница с песочницей, где работает настоящий control plane той версии с командной строкой той эпохи.',
        'An engineer who came to Kubernetes recently sees Deployments, Ingress and RBAC ready-made and does not know what pain each of them took away. Here is every minor version of Kubernetes from v0.2 (September 2014) to v1.37 (August 2026), each with a page and a sandbox that runs that version’s real control plane with the command-line tool of its time.')))),
    h('div.howto', { role: 'note' },
      h('p.howto-tag', {}, t(bi('Как пользоваться шкалой', 'How to use the timeline'))),
      h('p', {}, t(bi(
        'Версии разложены по годам и по эпохам: эпоха меняется, когда меняются хранилище, командная строка или способ, которым узел узнаёт о своих подах. Щёлкните версию, чтобы открыть её страницу. Версии с зелёной точкой уже можно запустить в песочнице на этом сайте.',
        'Versions are laid out by year and by era; an era changes when the storage, the command-line tool or the way a node learns about its pods changes. Click a version to open its page. Versions with a green dot can already run in the sandbox on this site.')))),
    h('section.tm-maps', {},
      h('h2', {}, t(bi('Карты возможностей и проектов за всю историю Kubernetes', 'Maps of features and projects across the whole history of Kubernetes'))),
      h('p', {}, t(bi(
        'Карта функциональности показывает на шкале всех версий, когда каждая возможность Kubernetes появилась, стала общедоступной, устарела и была удалена. На странице сравнения можно отметить галочками любые версии, например v0.2 и v1.36, и увидеть рядом, какие возможности в каждой из них были, а каких ещё не было. Карта проектов cloud native показывает на той же шкале, когда появились проекты экосистемы и на какие возможности Kubernetes они опираются.',
        'The functionality map shows on a timeline of all versions when each Kubernetes feature appeared, became generally available, was deprecated and removed. On the comparison page you can tick any versions, such as v0.2 and v1.36, and see side by side which features each of them had and which it lacked. The cloud native landscape shows on the same timeline when the ecosystem projects appeared and which Kubernetes features they build on.'))),
      h('p.tm-maps-links', {},
        h('a', { href: mapHref() }, t(bi('Карта функциональности →', 'Functionality map →'))),
        h('a', { href: compareHref({ versions: ['v0.2', 'v1.36'] }) }, t(bi('Сравнить любые версии →', 'Compare any versions →'))),
        h('a', { href: landscapeHref() }, t(bi('Карта проектов cloud native →', 'Cloud native landscape →'))))),
    TASKS.length ? taskList(TASKS) : null,
    ...eras);
  void markPublished(el).catch(() => undefined);
  return { el };
}

/** "Compare v1.4 with [v1.37] →": a version list and a link to the comparison of the two. */
function compareWith(id: string): HTMLElement {
  const latest = VERSIONS[VERSIONS.length - 1].id;
  const other = id === latest ? VERSIONS[0].id : latest;
  const link = h('a.tm-compare-go', { href: compareHref({ versions: [id, other] }) }, t(bi('Открыть сравнение →', 'Open the comparison →')));
  const sel = h('select.tm-compare-sel', { 'aria-label': t(fmt(bi('Версия, с которой сравнить {v}', 'Version to compare {v} with'), { v: id })) },
    ...VERSIONS.filter((x) => x.id !== id).map((x) => h('option', { value: x.id, ...(x.id === other ? { selected: true } : {}) }, x.id))) as HTMLSelectElement;
  sel.addEventListener('change', () => link.setAttribute('href', compareHref({ versions: [id, sel.value] })));
  return h('span.tm-compare', {}, h('label', {}, t(fmt(bi('Сравнить {v} с', 'Compare {v} with'), { v: id })), ' ', sel), ' ', link);
}

/** The tasks that exist: each is one goal solved at every version where the way to solve it changed. */
function taskList(tasks: Task[]): HTMLElement {
  return h('section.tm-task-list', {},
    h('h2', {}, t(bi('Задачи', 'Tasks'))),
    h('p.tm-era-text', {}, t(bi(
      'Каждая задача — одна практическая цель, которую можно решить в любой версии. На странице задачи ползунок проводит по версиям, а на остановках, где способ решения менялся, показано, что стало проще и что ломалось раньше.',
      'Each task is one practical goal that can be reached in any version. On the task page a slider walks through the versions, and the stops where the way to solve it changed show what became easier and what used to break.'))),
    h('ul.tm-task-items', {}, ...tasks.map((task) => h('li', {},
      h('a', { href: href({ name: 'time-machine', view: 'task', task: task.id }), 'data-task': task.id }, t(task.title)),
      h('p', {}, t(task.situation)),
      h('p.tm-task-stops', {}, task.stops.map((s) => s.version).join(' → ')),
      solvedStops(task.id).length ? h('p.tm-task-solved', {}, t(bi(`Решено в этом браузере: ${solvedStops(task.id).join(', ')}`, `Solved in this browser: ${solvedStops(task.id).join(', ')}`))) : null))));
}

function nodeWay(v: TMVersion): Bi {
  const at = (x: string) => compareVersions(v.id, x);
  if (at('v0.4') <= 0) return bi('читает свои поды из etcd (ключ /registry/hosts/<узел>/kubelet), apiserver опрашивает его по HTTP', 'reads its pods from etcd (key /registry/hosts/<node>/kubelet); the apiserver polls it over HTTP');
  if (at('v0.12') <= 0) return bi('читает объект BoundPods из etcd, apiserver опрашивает его по HTTP', 'reads a BoundPods object from etcd; the apiserver polls it over HTTP');
  if (at('v0.13') <= 0) return bi('узнаёт о подах у apiserver, а статус подов apiserver выясняет, опрашивая узел', 'learns about pods from the apiserver, which polls the node for pod status');
  if (at('v1.13') <= 0) return bi('узнаёт о подах у apiserver и сам пишет статус подов и узла', 'learns about pods from the apiserver and writes pod and node status itself');
  return bi('узнаёт о подах у apiserver, сам пишет статусы и продлевает Lease', 'learns about pods from the apiserver, writes status and renews its Lease');
}

export function versionPage(id: string): Page {
  const v = versionById(id);
  if (!v) return { el: emptyState(UI.notFound, undefined, { label: bi('Ко всем версиям', 'All versions'), href: href({ name: 'time-machine' }) }) };
  setTitle(`Kubernetes ${v.id}`, t(TOOL_TITLE));
  setDescription(t(bi(`Kubernetes ${v.id}, ${fullDate(v.date)}: документация, список изменений версии и песочница с control plane этой версии.`, `Kubernetes ${v.id}, ${fullDate(v.date)}: docs, release notes and a sandbox with this version’s control plane.`)));
  const era = ERAS.find((e) => e.id === v.era)!;
  const i = VERSIONS.indexOf(v);
  const prev = VERSIONS[i - 1];
  const next = VERSIONS[i + 1];
  const fact = (term: Bi, ...value: (Node | string)[]) => h('div.workshop-fact', {}, h('dt', {}, t(term)), h('dd', {}, ...value));
  const box = h('div.tm-sandbox-box');
  const runtimeNote = v.id === 'v1.37'
    ? bi('Для v1.37 это движок kube-wasm сайта, собранный из тега v1.37.2.', 'For v1.37 this is the site’s kube-wasm engine, built from tag v1.37.2.')
    : bi(`Control plane собран из исходников тега ${v.tag} современным компилятором Go.`, `The control plane is built from the sources of tag ${v.tag} with a current Go compiler.`);
  const el = h('div.tm-page.tm-version-page', {},
    crumbs(v.id),
    h('section.hero', {},
      h('p.kicker', {}, `${t(TOOL_TITLE)} · ${v.date.slice(0, 4)}`),
      h('h1', {}, `Kubernetes ${v.id}`),
      h('p.lede', {}, t(bi(`Тег ${v.tag} появился ${fullDate(v.date)}. ${era.text.ru}`, `Tag ${v.tag} was cut on ${fullDate(v.date)}. ${era.text.en}`)))),
    h('dl.workshop-facts.tm-facts', {},
      fact(bi('Командная строка', 'Command line'), v.clis.join(', ')),
      fact(bi('Версии API', 'API versions'), servedApiVersions(v.id).join(', ')),
      fact(bi('Хранилище', 'Storage'), v.era === 'D' ? 'etcd v3' : 'etcd v2'),
      fact(bi('Как узел получает поды', 'How a node gets its pods'), t(nodeWay(v))),
      ...(v.tagNote ? [fact(bi('Почему этот тег', 'Why this tag'), t(v.tagNote))] : []),
      ...(v.eraNote ? [fact(bi('Граница эпох', 'Era boundary'), t(v.eraNote))] : []),
      fact(bi('Источники', 'Sources'),
        h('a', { href: v.links.docs, rel: 'noopener', target: '_blank' }, t(bi('документация', 'documentation'))), ', ',
        h('a', { href: v.links.releaseNotes, rel: 'noopener', target: '_blank' }, t(bi('список изменений версии', 'release notes'))),
        ...(v.links.blog ? [', ', h('a', { href: v.links.blog, rel: 'noopener', target: '_blank' }, t(bi('пост в блоге', 'blog post')))] : []))),
    v.highlights.length ? h('section.tm-highlights', {},
      h('h2', {}, t(bi('Что появилось в этой версии', 'What this version brought'))),
      h('ul', {}, ...v.highlights.map((x) => h('li', {}, t(x.text), ' ', h('a.tm-src', { href: x.source, rel: 'noopener', target: '_blank' }, t(bi('источник', 'source'))))))) : null,
    h('nav.tm-prevnext', { 'aria-label': t(bi('Соседние версии', 'Neighbouring versions')) },
      prev ? h('a', { href: href({ name: 'time-machine', version: prev.id }) }, `← ${prev.id}`) : h('span'),
      h('a', { href: href({ name: 'time-machine' }) }, t(bi('Все версии', 'All versions'))),
      h('a', { href: mapHref({ v: v.id }) }, t(bi('Эта версия на карте функциональности', 'This version on the functionality map'))),
      next ? h('a', { href: href({ name: 'time-machine', version: next.id }) }, `${next.id} →`) : h('span')),
    h('p.tm-compare-row', {}, compareWith(v.id)),
    h('section.tm-sandbox-section', {},
      h('h2', {}, t(bi(`Песочница Kubernetes ${v.id}`, `Kubernetes ${v.id} sandbox`))),
      h('p.tm-theory', {}, t(bi(
        `В песочнице работает настоящий kube-apiserver версии ${v.id} вместе с controller-manager и скедулером той же версии, а команды вы набираете в ${v.clis.join(' или ')} той эпохи. Всё это выполняется в этой вкладке браузера как WebAssembly. Три узла эмулированы: программа на JavaScript говорит с control plane так, как говорил kubelet этой версии, но контейнеров не запускает, поэтому под переходит в состояние Running, а под задания — в Succeeded.`,
        `The sandbox runs the real kube-apiserver of ${v.id} together with the controller-manager and scheduler of the same version, and you type commands into the ${v.clis.join(' or ')} of that time. It all runs in this browser tab as WebAssembly. The three nodes are emulated: a JavaScript program talks to the control plane the way this version’s kubelet did, without running containers, so a pod becomes Running and a job pod Succeeded.`)), ' ', t(runtimeNote)),
      box));
  let mounted: { dispose(): void } | undefined;
  let disposed = false;
  void import('../../engine/time-machine/sandbox').then(({ mountSandbox }) => {
    if (disposed) return;
    clear(box);
    mounted = mountSandbox(box, v.id);
  });
  return { el, dispose: () => { disposed = true; mounted?.dispose(); } };
}
