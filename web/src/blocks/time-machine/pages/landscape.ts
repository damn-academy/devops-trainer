// #/time-machine/landscape — the cloud native landscape page (optionally ?project=<id>&year=<YYYY>).

import { h } from '../../../core/dom';
import { bi, fmt, t } from '../../../core/i18n';
import { setDescription, setTitle, type Page } from '../../../app/common';
import { PROJECTS } from '../data/landscape';
import { mountLandscape } from '../maps/landscape';
import { hashQuery, landscapeHref, mapHref } from '../maps/links';
import '../maps/maps.css';
import { TOOL_TITLE, crumbs, howto, theory } from './common';

export const LANDSCAPE_TITLE = bi('Карта проектов cloud native', 'Cloud native landscape');

export function landscapePage(): Page {
  setTitle(t(LANDSCAPE_TITLE), t(TOOL_TITLE));
  setDescription(t(bi(
    'Проекты вокруг Kubernetes на той же шкале версий: когда каждый появился, когда прошёл уровни CNCF и на какие возможности Kubernetes он опирается.',
    'The projects around Kubernetes on the same timeline of versions: when each started, when it moved through the CNCF maturity levels and which Kubernetes features it builds on.')));
  const q = hashQuery(location.hash);
  const year = q.year && /^\d{4}$/.test(q.year) ? Number(q.year) : undefined;
  const host = h('div.tmm-host');
  const el = h('div.tm-page.tmm-page', {},
    crumbs(bi('Карта проектов cloud native', 'Cloud native landscape')),
    h('section.hero', {},
      h('p.kicker', {}, t(TOOL_TITLE)),
      h('h1', {}, t(LANDSCAPE_TITLE)),
      h('p.lede', {}, t(fmt(bi(
        'Kubernetes сам запускает контейнеры и следит, чтобы их было столько, сколько просили, а многое другое взяли на себя проекты вокруг него: пакетный менеджер Helm, система мониторинга Prometheus, сетевой плагин Cilium, операторы и целые платформы. На этой карте {n} проектов на той же шкале версий, что и на карте функциональности, и у каждого видно, когда он появился и когда прошёл уровни фонда CNCF.',
        'Kubernetes itself runs containers and keeps as many of them as you asked for, and much of the rest is done by the projects around it: the Helm package manager, the Prometheus monitoring system, the Cilium network plugin, operators and whole platforms. This map places {n} projects on the same timeline of versions as the functionality map, and shows for each when it started and when it moved through the CNCF maturity levels.'), { n: PROJECTS.length })))),
    theory(
      bi(
        'Фонд CNCF (Cloud Native Computing Foundation) принимает проекты на трёх уровнях. В Sandbox попадают ранние проекты, которым фонд даёт нейтральное место для развития. На уровень Incubating переходят проекты, которыми уже пользуются в рабочих системах, а уровень Graduated получают зрелые проекты с широким кругом пользователей и устоявшимся управлением. Проект, который перестали развивать, уходит в архив. Не все проекты карты прошли этот путь: Docker, Calico и Mesos развивались вне фонда, а Cluster API, Kustomize и Gateway API входят в сам Kubernetes как его подпроекты.',
        'The CNCF (Cloud Native Computing Foundation) accepts projects at three levels. Sandbox takes early projects and gives them a neutral place to grow. Projects already used in production move to Incubating, and mature projects with a broad user base and settled governance become Graduated. A project nobody develops any more is archived. Not every project on the map took this road: Docker, Calico and Mesos grew outside the foundation, and Cluster API, Kustomize and Gateway API are subprojects of Kubernetes itself.'),
      bi(
        'Карта показывает, как экосистема держится на возможностях самого Kubernetes. Операторы и платформы вроде Crossplane, KubeVirt и Cozystack описывают свои объекты через CustomResourceDefinition, то есть способ добавить в API свой тип объекта, который появился в v1.7 на смену ThirdPartyResource. Rook и Longhorn подключают диски через интерфейс хранилищ CSI, а containerd и CRI-O запускают контейнеры через интерфейс CRI, который отделил kubelet от Docker. Эти возможности стоят на нижней дорожке карты, и по линиям от проектов видно, сколько всего выросло на одной CustomResourceDefinition.',
        'The map shows how the ecosystem rests on features of Kubernetes itself. Operators and platforms such as Crossplane, KubeVirt and Cozystack describe their objects with CustomResourceDefinition, the way to add your own object type to the API, which appeared in v1.7 in place of ThirdPartyResource. Rook and Longhorn attach disks through CSI, the Container Storage Interface, and containerd and CRI-O run containers through CRI, the Container Runtime Interface, which separated the kubelet from Docker. These features sit on the bottom lane of the map, and the lines from the projects show how much grew on CustomResourceDefinition alone.')),
    howto(bi('Как пользоваться картой', 'How to use the map'),
      bi(
        'Бегунок «Год» ставит красную линию на конец выбранного года. Проекты, которых к этому времени ещё не было, бледнеют, а под картой появляется список «Экосистема в … году» с уровнем каждого проекта в CNCF. Цвет полосы показывает уровень проекта начиная с даты, когда он его получил, а буква в кружке отмечает саму дату перехода: S для Sandbox, I для Incubating, G для Graduated и A для архива.',
        'The “Year” slider puts a red line at the end of the chosen year. Projects that did not exist by then fade, and under the map a list headed “The ecosystem in …” gives each project’s CNCF level. The colour of a bar shows the project’s level from the date it reached it, and the letter in a circle marks that date: S for Sandbox, I for Incubating, G for Graduated and A for archived.'),
      bi(
        'Щелчок по проекту открывает карточку: что он добавил к Kubernetes, какую задачу облегчил и когда переходил с уровня на уровень, со ссылками на источники. Одновременно пунктирные линии ведут от проекта к возможностям Kubernetes на нижней дорожке, на которые он опирается. Щелчок по возможности на нижней дорожке показывает все проекты, которые на неё опираются, и ссылку на карту функциональности. Щелчок по названию категории слева сворачивает её.',
        'A click on a project opens its card: what it added to Kubernetes, what it made easier and when it moved between levels, with links to the sources. At the same time, dashed lines lead from the project to the Kubernetes features it builds on in the bottom lane. A click on a feature in the bottom lane shows every project that builds on it and a link to the functionality map. A click on a category name on the left collapses it.')),
    host,
    theory(bi(
      'Даты на карте взяты со страниц проектов на cncf.io и из первых публичных репозиториев, тегов и версий, и ссылка на каждый источник есть в карточке проекта. Чтобы увидеть, как менялась сама возможность, на которую опирается проект, откройте её на карте функциональности: в карточке проекта названия возможностей ведут туда.',
      'The dates come from the projects’ pages on cncf.io and from their first public repositories, tags and releases, and every source is linked in the project’s card. To see how the feature a project builds on changed over time, open it on the functionality map: the feature names in a project’s card lead there.')),
    h('p.tmm-next', {}, h('a', { href: mapHref() }, t(bi('← Карта функциональности', '← Functionality map')))));
  const handle = mountLandscape(host, {
    ...(q.project ? { project: q.project } : {}),
    ...(year ? { year } : {}),
    onState: (st) => history.replaceState(history.state, '', landscapeHref({ project: st.project, year: st.year })),
  });
  return { el, dispose: () => handle.dispose() };
}
