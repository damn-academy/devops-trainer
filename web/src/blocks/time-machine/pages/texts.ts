// Titles and descriptions of the Time Machine pages, apart from the pages
// (which need a DOM) so core/share.ts can use them in Node for the pages'
// share previews.

import { bi, t } from '../../../core/i18n';
import type { TMVersion } from '../data/versions';
import { fullDate } from '../maps/labels';

export const TOOL_TITLE = bi('Машина времени Kubernetes', 'Kubernetes Time Machine');

/** The hub's description; also its share preview (core/share.ts). */
export const HUB_DESCRIPTION = bi('Все версии Kubernetes с 2014 года, у каждой своя песочница с настоящим control plane той версии.', 'Every Kubernetes version since 2014, each with a sandbox running that version’s real control plane.');

/** A version page's description in the current language; also its share preview. */
export const versionDescription = (v: TMVersion): string => t(bi(`Kubernetes ${v.id}, ${fullDate(v.date)}: документация, список изменений версии и песочница с control plane этой версии.`, `Kubernetes ${v.id}, ${fullDate(v.date)}: docs, release notes and a sandbox with this version’s control plane.`));

export const MAP_TITLE = bi('Карта функциональности Kubernetes', 'Kubernetes functionality map');
/** The page's description; also its share preview (core/share.ts). */
export const MAP_DESCRIPTION = bi(
  'Все возможности Kubernetes на шкале версий от v0.2 до v1.38: когда каждая появилась, перешла в бету и GA, устарела и была удалена.',
  'Every Kubernetes feature on a timeline of versions from v0.2 to v1.38: when each appeared, reached beta and GA, was deprecated and removed.');

export const LANDSCAPE_TITLE = bi('Карта проектов cloud native', 'Cloud native landscape');
/** The page's description; also its share preview (core/share.ts). */
export const LANDSCAPE_DESCRIPTION = bi(
  'Проекты вокруг Kubernetes на той же шкале версий: когда каждый появился, когда прошёл уровни CNCF и на какие возможности Kubernetes он опирается.',
  'The projects around Kubernetes on the same timeline of versions: when each started, when it moved through the CNCF maturity levels and which Kubernetes features it builds on.');

export const COMPARE_TITLE = bi('Сравнение версий Kubernetes', 'Comparing Kubernetes versions');
/** The page's description; also its share preview (core/share.ts). */
export const COMPARE_DESCRIPTION = bi(
  'Отметьте любые версии Kubernetes от v0.2 до v1.38 и сравните их рядом: страница покажет, какие возможности были в каждой версии и в какой стадии, и что между версиями появилось, перешло в бету или GA, устарело или было удалено.',
  'Tick any Kubernetes versions from v0.2 to v1.38 and compare them side by side: the page shows which features each version had and at which stage, and what appeared, moved to beta or GA, was deprecated or removed between them.');

