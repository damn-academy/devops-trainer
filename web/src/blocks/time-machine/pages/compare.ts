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
    'Отметьте любые версии Kubernetes от v0.2 до v1.37 и сравните их на карте функциональности: что в какой версии было, в какой стадии и что появилось, повзрослело, устарело или было удалено между ними.',
    'Tick any Kubernetes versions from v0.2 to v1.37 and compare them on the functionality map: what each version had, at which stage, and what appeared, matured, was deprecated or removed between them.')));
  const state = parseCompareQuery(hashQuery(location.hash));
  const host = h('div.tmm-host');
  const el = h('div.tm-page.tmm-page.tmc-page', {},
    crumbs(bi('Сравнение версий', 'Comparing versions')),
    h('section.hero', {},
      h('p.kicker', {}, t(TOOL_TITLE)),
      h('h1', {}, t(COMPARE_TITLE)),
      h('p.lede', {}, t(bi(
        'Инструкция из 2016 года, манифест коллеги и кластер, который пора обновить, написаны для разных версий Kubernetes. Здесь можно отметить любые версии и увидеть рядом, какие возможности в каждой из них были, в какой стадии, и что появилось или исчезло на пути от одной к другой.',
        'A guide from 2016, a colleague’s manifest and a cluster due for an upgrade were written for different Kubernetes versions. Here you can tick any versions and see side by side which features each of them had, at which stage, and what appeared or disappeared on the way from one to the other.')))),
    howto(bi('Как пользоваться сравнением', 'How to use the comparison'),
      bi(
        'Отметьте галочками две версии или больше либо нажмите кнопку быстрого выбора. Для каждой возможности восьми слоёв в столбце версии нарисован кусок её полосы с карты функциональности и подписана стадия, а справа на миниатюре карты видна вся её история с отметками выбранных версий. Подсвеченные строки различаются между версиями, и под названием сказано, что с возможностью случилось. Переключатель «Только различия» убирает строки, которые не изменились.',
        'Tick two or more versions or press a quick pick. For every feature of the eight layers, the column of a version shows a piece of its bar from the functionality map and names its stage, and the miniature of the map on the right shows its whole history with the picked versions marked. Highlighted rows differ between the versions, and the line under the name says what happened to the feature. The “Differences only” switch hides the rows that did not change.'),
      bi(
        'Щелчок по названию открывает карточку возможности со стадиями и источниками. В заголовке столбца версии есть ссылки на страницу этой версии с песочницей и на её срез на карте. Адрес страницы хранит выбор, поэтому сравнение можно отправить коллеге ссылкой.',
        'A click on a name opens the feature’s card with its stages and sources. The header of a version column links to that version’s page with its sandbox and to its slice on the map. The address keeps the selection, so you can send the comparison to a colleague as a link.')),
    host,
    theory(bi(
      'Счётчики слоя считают каждую возможность один раз на каждый вид изменения: если выбраны три версии и возможность появилась между первой и второй, а стала GA между второй и третьей, она попадёт и в «появились», и в «перешли в бету или GA». Замены вроде PetSet → StatefulSet видны, когда старая возможность работает в более ранней из выбранных версий, а новая — в более поздней.',
      'The layer counters count each feature once per kind of change: with three versions picked, a feature that appeared between the first and the second and became GA between the second and the third counts both as “appeared” and as “moved to beta or GA”. Replacements such as PetSet → StatefulSet show when the old feature works in an earlier picked version and the new one in a later one.')),
    h('p.tmm-next', {},
      h('a', { href: mapHref() }, t(bi('Карта функциональности →', 'Functionality map →'))), ' ',
      h('a', { href: landscapeHref() }, t(bi('Карта проектов cloud native →', 'Cloud native landscape →')))));
  const handle = mountCompare(host, {
    ...state,
    onState: (st) => history.replaceState(history.state, '', compareHref(st)),
  });
  return { el, dispose: () => handle.dispose() };
}
