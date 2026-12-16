// #/time-machine/map — the functionality map page (optionally ?feature=<id>&v=<version>).

import { h } from '../../../core/dom';
import { bi, count, fmt, t } from '../../../core/i18n';
import { setDescription, setTitle, type Page } from '../../../app/common';
import { FEATURES } from '../data/features';
import { VERSIONS } from '../data/versions';
import { mountFeatureMap } from '../maps/feature-map';
import { hashQuery, landscapeHref, mapHref } from '../maps/links';
import { compareHref, FIRST, LATEST } from '../maps/compare';
import '../maps/maps.css';
import { TOOL_TITLE, crumbs, howto, theory } from './common';

export const MAP_TITLE = bi('Карта функциональности Kubernetes', 'Kubernetes functionality map');

export function featureMapPage(): Page {
  setTitle(t(MAP_TITLE), t(TOOL_TITLE));
  setDescription(t(bi(
    'Все возможности Kubernetes на шкале версий от v0.2 до v1.37: когда каждая появилась, перешла в бету и GA, устарела и была удалена.',
    'Every Kubernetes feature on a timeline of versions from v0.2 to v1.37: when each appeared, reached beta and GA, was deprecated and removed.')));
  const q = hashQuery(location.hash);
  const vars = { n: count(FEATURES.length, ['возможность', 'возможности', 'возможностей'], ['feature', 'features']), m: VERSIONS.length };
  const mapHost = h('div.tmm-host');
  const compareLink = h('a.tmm-compare-link', { 'data-compare': '' });
  const setCompare = (v: string) => {
    compareLink.setAttribute('href', compareHref({ versions: [v, v === LATEST ? FIRST : LATEST] }));
    compareLink.textContent = t(fmt(bi('Сравнить {v} с другими версиями →', 'Compare {v} with other versions →'), { v }));
  };
  setCompare(q.v ?? LATEST);
  const el = h('div.tm-page.tmm-page', {},
    crumbs(bi('Карта функциональности', 'Functionality map')),
    h('section.hero', {},
      h('p.kicker', {}, t(TOOL_TITLE)),
      h('h1', {}, t(MAP_TITLE)),
      h('p.lede', {}, t(fmt(bi(
        'Каждая возможность Kubernetes прошла свой путь: появилась в альфа-версии, перешла в бету, стала общедоступной, а иногда была объявлена устаревшей и удалена. На этой карте {n} из восьми слоёв системы, и каждая стоит на шкале всех {m} минорных версий, от v0.2 в сентябре 2014 года до v1.37 в августе 2026 года.',
        'Every Kubernetes feature has travelled its own road: it appeared in alpha, moved to beta, became generally available, and sometimes was deprecated and removed. This map holds {n} from eight layers of the system, each placed on a timeline of all {m} minor versions, from v0.2 in September 2014 to v1.37 in August 2026.'), vars)))),
    theory(
      bi(
        'Карта отвечает на вопрос, который возникает у каждого, кто читает старую инструкцию или чужой манифест: была ли эта возможность в нужной версии и насколько на неё тогда можно было полагаться. Альфа-версия выключена по умолчанию, её включают флагом, и в следующей версии она может измениться или исчезнуть. Возможность в бете уже испытана, но её поля ещё могут изменить. Общедоступную возможность (GA) разработчики Kubernetes обязуются сохранять. Возможностью, объявленной устаревшей, ещё можно пользоваться, но в одной из следующих версий её удалят.',
        'The map answers a question everyone meets when reading an old guide or someone else’s manifest: did this feature exist in that version, and how far could you rely on it then? An alpha feature is off by default, you switch it on with a flag, and the next version may change or drop it. A beta feature has been tested, but its fields may still change. A generally available (GA) feature is one the Kubernetes developers promise to keep. A deprecated feature still works, but one of the next versions will remove it.'),
      bi(
        'Возможности разложены по восьми слоям: объекты API, нагрузки, сеть, хранение, безопасность, расширяемость, скедулинг и эксплуатация. Интереснее всего сравнить два среза. В v1.0, вышедшей в июле 2015 года, у Kubernetes были поды, контроллеры репликации, сервисы и тома, а почти всё, к чему инженеры привыкли сегодня, появилось позже: Deployment перешёл в бету в v1.2, StatefulSet появился в v1.5 на месте PetSet, RBAC перешёл в бету в v1.6, а CustomResourceDefinition появился в v1.7. Некоторые возможности прожили недолго и уступили место новым, и эти замены рассказывают историю системы: ThirdPartyResource сменился на CustomResourceDefinition, а PodSecurityPolicy — на Pod Security Admission.',
        'The features are laid out on eight layers: API objects, workloads, networking, storage, security, extensibility, scheduling and operations. Two slices are worth comparing first. In v1.0, released in July 2015, Kubernetes had pods, replication controllers, services and volumes, and almost everything engineers take for granted today came later: Deployment reached beta in v1.2, StatefulSet arrived in v1.5 in place of PetSet, RBAC reached beta in v1.6, and CustomResourceDefinition appeared in v1.7. Some features lived briefly and gave way to new ones, and these replacements tell the story of the system: ThirdPartyResource gave way to CustomResourceDefinition, and PodSecurityPolicy to Pod Security Admission.')),
    howto(bi('Как пользоваться картой', 'How to use the map'),
      bi(
        'Бегунок «Версия» над картой выбирает срез. Столбец выбранной версии подсвечен, полосы возможностей, которых в ней ещё не было или которые к ней уже были удалены, бледнеют, а у каждого слоя слева написано, сколько его возможностей было в этой версии в GA, в бете и в альфе. Бегунок двигают мышью, стрелками на клавиатуре, кнопками «←» и «→» или щелчком по номеру версии на шкале. Под картой список «Что изменилось» называет возможности, которые в выбранной версии появились, перешли в бету или GA, были объявлены устаревшими или удалены.',
        'The “Version” slider over the map picks a slice. The column of the chosen version is highlighted, bars of features that did not exist yet or were already removed fade, and each layer on the left says how many of its features were in GA, beta and alpha in that version. Move the slider with the mouse, the arrow keys, the “←” and “→” buttons or by clicking a version number on the timeline. Under the map, the “What changed” list names the features that appeared, reached beta or GA, were deprecated or removed in the chosen version.'),
      bi(
        'Щелчок по полосе открывает карточку возможности: что она делает, в каких версиях она меняла стадию, со ссылками на источники, что она заменила и какие проекты cloud native на неё опираются. Дуга со стрелкой ведёт от старой возможности к той, что пришла ей на смену. Поле поиска и список слоёв оставляют на карте только нужное, а щелчок по названию слоя сворачивает его в столбики, высота которых показывает, сколько возможностей слоя работало в каждой версии. Карта прокручивается в обе стороны, на телефоне её листают пальцем. Ссылка над картой открывает сравнение выбранной версии с любыми другими: версии отмечают галочками и видят их рядом, слой за слоем.',
        'A click on a bar opens the feature’s card: what it does, in which versions it changed stage, with links to the sources, what it replaced and which cloud native projects build on it. An arrowed arc leads from an old feature to the one that replaced it. The search box and the layer list keep only what you need on the map, and a click on a layer name collapses it into columns whose height shows how many of its features worked in each version. The map scrolls both ways; on a phone, swipe it. The link over the map opens a comparison of the chosen version with any others: tick the versions and see them side by side, layer by layer.')),
    h('p.tmm-compare-p', {}, compareLink),
    mapHost,
    theory(bi(
      'Номер версии в карточке открывает страницу этой версии с песочницей, где работает настоящий control plane той версии, поэтому сказанное на карте можно проверить самому. Например, в v1.4 базу данных ещё описывали объектом PetSet, а в v1.5 этот тип объекта удалили, и на его место пришёл StatefulSet. Как вокруг этих возможностей выросли проекты экосистемы, показывает карта проектов cloud native.',
      'The version number in a card opens that version’s page with a sandbox running its real control plane, so you can check the map yourself. In v1.4, for example, a database was still described as a PetSet, while v1.5 removed that object type and StatefulSet took its place. The cloud native landscape shows how the ecosystem projects grew around these features.')),
    h('p.tmm-next', {}, h('a', { href: landscapeHref() }, t(bi('Карта проектов cloud native →', 'Cloud native landscape →')))));
  const handle = mountFeatureMap(mapHost, {
    ...(q.feature ? { feature: q.feature } : {}),
    ...(q.v ? { version: q.v } : {}),
    onState: (st) => {
      history.replaceState(history.state, '', mapHref({ feature: st.feature, v: st.version }));
      setCompare(st.version);
    },
  });
  return { el, dispose: () => handle.dispose() };
}
