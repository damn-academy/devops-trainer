// Workshop pages:
//   #/workshop/<id>       the landing: what the workshop is, how long it takes,
//                         what you build, what you need, where it was held
//   #/workshop/<id>/run   the interactive part: the widget `lab:<id>` that the
//                         workshop's engine registers (engine/workshop shell + a stage)
//   #/workshop/<id>/host  "Run it yourself": presenter material from
//                         src/workshops/<id>/host.<lang>.md

import { h } from '../core/dom';
import { bi, count, lang, t, UI } from '../core/i18n';
import { productById, type Product } from '../core/products';
import { registry } from '../core/registry';
import { href } from '../core/router';
import { store } from '../core/store';
import { openDoc } from '../engine/docs/viewer';
import { emptyState, prose, setDescription, setTitle, type Page } from './common';

const HOST_FILES = import.meta.glob<string>('../workshops/*/host.*.md', { query: '?raw', import: 'default', eager: true });

/** The presenter material of a workshop in the current language (English if there is none). */
export function hostMarkdown(id: string): string | undefined {
  return HOST_FILES[`../workshops/${id}/host.${lang()}.md`] ?? HOST_FILES[`../workshops/${id}/host.en.md`];
}

function workshopOf(id: string): Product | undefined {
  const p = productById(id);
  return p?.kind === 'workshop' && p.workshop ? p : undefined;
}

const notFound = (): Page => ({ el: emptyState(UI.notFound, undefined, { label: UI.backHome, href: href({ name: 'home' }) }) });

const crumbs = (p: Product, here?: string) =>
  h('nav.crumbs', {},
    h('a', { href: href({ name: 'home' }) }, t(bi('Начало', 'Start'))), ' › ',
    here ? h('a', { href: href({ name: 'workshop', id: p.id }) }, t(p.title)) : t(p.title),
    ...(here ? [' › ', here] : []));

function heldDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang() === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function workshopPage(id: string): Page {
  const p = workshopOf(id);
  if (!p) return notFound();
  const w = p.workshop!;
  setTitle(t(p.title));
  setDescription(t(p.summary));
  const fact = (term: string, ...value: (Node | string)[]) => h('div.workshop-fact', {}, h('dt', {}, term), h('dd', {}, ...value));
  return {
    el: h('div.workshop-page', {},
      crumbs(p),
      h('section.hero', {},
        h('p.kicker', {}, t(bi('Воркшоп', 'Workshop'))),
        h('h1', {}, t(p.title)),
        h('p.lede', {}, t(p.summary)),
        h('p.workshop-actions', {},
          h('a.btn.primary', { href: href({ name: 'workshop', id, part: 'run' }) }, t(bi('Начать', 'Start'))),
          h('a.btn.ghost', { href: href({ name: 'workshop', id, part: 'host' }) }, t(bi('Провести самому', 'Run it yourself'))))),
      h('dl.workshop-facts', {},
        fact(t(bi('Длительность', 'Duration')), count(w.minutes, ['минута', 'минуты', 'минут'], ['minute', 'minutes'])),
        fact(t(bi('Уровень', 'Level')), t(w.level)),
        fact(t(bi('Что вы построите', 'What you build')), t(w.builds)),
        w.learn?.length ? fact(t(bi('Что вы узнаете', 'What you learn')), h('ul.workshop-learn', {}, ...w.learn.map((x) => h('li', {}, t(x))))) : null,
        w.plan?.length ? fact(t(bi('Как устроены 90 минут', 'How the 90 minutes go')).replace('90', String(w.minutes)), h('ol.workshop-plan', {}, ...w.plan.map((x, i) => h('li', {}, h('span.workshop-plan-min', {}, `${x.minutes}${lang() === 'ru' ? '\u00a0мин' : ' min'}`), ` ${i + 1}. ${t(x.title)}`)))) : null,
        w.prerequisites.length ? fact(t(bi('Что понадобится', 'What you need')), h('ul', {}, ...w.prerequisites.map((x) => h('li', {}, t(x))))) : null,
        w.held.length ? fact(t(bi('Где проводился', 'Where it was held')), h('ul.workshop-held', {}, ...w.held.map((r) => h('li', {}, `${t(r.place)}, `, h('time', { datetime: r.date }, heldDate(r.date)))))) : null)),
  };
}

export function workshopRunPage(id: string): Page {
  const p = workshopOf(id);
  const widget = p && registry.widgets.get(`lab:${id}`);
  if (!p || !widget) return notFound();
  setTitle(t(p.title));
  const el = h('div.lab-page.workshop-run');
  const m = widget.mount(el, {}, { level: 'beginner', complete() {}, record: (e) => store.record(e), openDoc: (r) => openDoc(r) });
  return { el, dispose: () => m.dispose() };
}

export function workshopHostPage(id: string): Page {
  const p = workshopOf(id);
  const md = p && hostMarkdown(id);
  if (!p || md === undefined) return notFound();
  // The file's first "# " line is the page title; the site's Markdown starts at "##".
  const head = /^#\s+(.+)\n?/.exec(md);
  const title = head ? head[1].trim() : t(bi('Провести самому', 'Run it yourself'));
  const body = head ? md.slice(head[0].length) : md;
  setTitle(title, t(p.title));
  return {
    el: h('div.workshop-host', {},
      crumbs(p, title),
      h('h1', {}, title),
      body.trim() ? prose(body) : null,
      h('p', {}, h('a.btn.primary', { href: href({ name: 'workshop', id, part: 'run' }) }, t(bi('Открыть интерактивную часть', 'Open the interactive part'))))),
  };
}
