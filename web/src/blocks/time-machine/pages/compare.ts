// #/time-machine/compare?v=v0.2,v1.36 — the comparison of any versions on the
// functionality map (optionally &diff=1 for differences only, &feature=<id>
// for an open card).

import { h } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import { setDescription, setTitle, type Page } from '../../../app/common';
import { compareHref, parseCompareQuery } from '../maps/compare';
import { mountCompare } from '../maps/compare-view';
import { hashQuery, landscapeHref, mapHref } from '../maps/links';
import '../maps/maps.css';
import { TOOL_TITLE, crumbs, howto, theory } from './common';

export const COMPARE_TITLE = bi('Сравнение версий Kubernetes', 'Comparing Kubernetes versions');

export function comparePage(): Page {
  setTitle(t(COMPARE_TITLE), t(TOOL_TITLE));
  setDescription(t(bi(
    'Отметьте любые версии Kubernetes от v0.2 до v1.37 и сравните их рядом: страница покажет, какие возможности были в каждой версии и в какой стадии, и что между версиями появилось, перешло в бету или GA, устарело или было удалено.',
    'Tick any Kubernetes versions from v0.2 to v1.37 and compare them side by side: the page shows which features each version had and at which stage, and what appeared, moved to beta or GA, was deprecated or removed between them.')));
  const state = parseCompareQuery(hashQuery(location.hash));
  const host = h('div.tmm-host');
  const el = h('div.tm-page.tmm-page.tmc-page', {},
    crumbs(bi('Сравнение версий', 'Comparing versions')),
    h('section.hero', {},
      h('p.kicker', {}, t(TOOL_TITLE)),
      h('h1', {}, t(COMPARE_TITLE)),
      h('p.lede', {}, t(bi(
        'Инструкция из 2016 года и манифест коллеги написаны для разных версий Kubernetes, а кластер, который пора обновить, работает на третьей. Здесь можно отметить любые версии и увидеть рядом, какие возможности были в каждой из них и в какой стадии и что появилось или исчезло на пути от одной версии к другой.',
        'A guide from 2016 and a colleague’s manifest were written for different Kubernetes versions, and the cluster due for an upgrade runs a third one. Here you can tick any versions and see side by side which features each of them had and at which stage, and what appeared or disappeared on the way from one version to the next.')))),
    howto(bi('Как пользоваться сравнением', 'How to use the comparison'),
      bi(
        'Отметьте галочками две версии или больше либо нажмите кнопку быстрого выбора. Для каждой возможности восьми слоёв в столбце версии нарисован отрезок её полосы с карты функциональности и подписана стадия, а справа на миниатюре карты видна вся её история с отметками выбранных версий. Подсвеченные строки различаются между версиями, и под названием сказано, что с возможностью случилось. Переключатель «Только различия» убирает строки, которые не изменились.',
        'Tick two or more versions, or use one of the quick-pick buttons. For every feature in the eight layers, each version’s column shows a piece of its bar from the functionality map and names its stage, and the mini-map on the right shows its whole history with the selected versions marked. Highlighted rows differ between the versions, and the line under the name says what happened to the feature. The “Differences only” switch hides the rows that did not change.'),
      bi(
        'Щелчок по названию открывает карточку возможности со стадиями и источниками. В заголовке столбца версии есть ссылки на страницу этой версии с песочницей и на её срез на карте. Выбранные версии сохраняются в адресе страницы, поэтому сравнение можно отправить коллеге ссылкой.',
        'A click on a name opens the feature’s card with its stages and sources. The header of a version column links to that version’s page with its sandbox and to its slice on the map. The selected versions are kept in the page address, so you can send the comparison to a colleague as a link.')),
    host,
    theory(bi(
      'В счётчиках слоя каждая возможность учитывается один раз для каждого вида изменения: если выбраны три версии и возможность появилась между первой и второй, а стала GA между второй и третьей, она попадёт и в «появились», и в «перешли в бету или GA». Замены, например PetSet на StatefulSet, видны, когда новая возможность работает в более поздней из выбранных версий, а старая к ней устарела или удалена.',
      'The layer counters count each feature once per kind of change: with three versions selected, a feature that appeared between the first and the second and became GA between the second and the third counts both as “appeared” and as “moved to beta or GA”. Replacements, such as PetSet giving way to StatefulSet, show when the new feature works in a later selected version and the old one has been deprecated or removed by then.')),
    h('p.tmm-next', {},
      h('a', { href: mapHref() }, t(bi('Карта функциональности →', 'Functionality map →'))), ' ',
      h('a', { href: landscapeHref() }, t(bi('Карта проектов cloud native →', 'Cloud native landscape →')))));
  const handle = mountCompare(host, {
    ...state,
    onState: (st) => history.replaceState(history.state, '', compareHref(st)),
  });
  return { el, dispose: () => handle.dispose() };
}
