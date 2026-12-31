import { messagesPage } from '../engine/feedback/messages';
// Every page except the route map. Loaded together with the full content
// (shell.ts), so the home page does not download lessons, labs or engines.

import { UI } from '../core/i18n';
import { href, type Route } from '../core/router';
import { aboutPage } from './about';
import { blockPage } from './block';
import { emptyState, type Page } from './common';
import { examPage } from './exam-page';
import { placementPage } from './exam-placement';
import { labPage } from './lab-page';
import { localLabPage } from './local-lab';
import { origamiCatalogPage, origamiModelPage } from './origami-catalog';
import { lessonPage } from './lesson';
import { explainerPage } from './pages';
import { reviewPage } from './review-page';
import { coursesPage, professionsPage, projectsPage, workshopsPage } from './courses-page';
import { coursePage } from './course-page';
import { trackPage } from './track-page';
import { workshopHostPage, workshopPage, workshopRunPage } from './workshop-page';
import { lessonPlanPage, planPage } from './plan-page';
import { professionPage } from './home';
import { settingsPage } from './settings';
import { sandboxEmulatorPage, sandboxPage } from './sandbox/page';
import { timeMachinePage, versionPage } from '../blocks/time-machine/pages';
import { featureMapPage } from '../blocks/time-machine/pages/map';
import { landscapePage } from '../blocks/time-machine/pages/landscape';
import { comparePage as versionsComparePage } from '../blocks/time-machine/pages/compare';
import { comparePage as taskComparePage, framePage, taskPage } from '../blocks/time-machine/tasks/page';

export { closeDoc } from '../engine/docs/viewer';

export function renderPage(r: Exclude<Route, { name: 'home' }>): Page {
  switch (r.name) {
    case 'profession':
      return professionPage(r.id);
    case 'block':
      return blockPage(r.id);
    case 'placement':
      return placementPage(r.id);
    case 'lesson':
      return lessonPage(r.id, r.section);
    case 'explainer':
      return explainerPage(r.id);
    case 'exam':
      return examPage(r.id);
    case 'messages':
      return messagesPage();
    case 'settings':
      return settingsPage();
    case 'transfer':
      return settingsPage(r.code);
    case 'review':
      return reviewPage();
    case 'courses':
      return coursesPage();
    case 'professions':
      return professionsPage();
    case 'projects':
      return projectsPage();
    case 'workshops':
      return workshopsPage();
    case 'course':
      return coursePage(r.id);
    case 'track':
      return trackPage(r.id);
    case 'plan':
      return r.n ? planPage(r.id, r.n) : lessonPlanPage(r.id);
    case 'lab':
      return labPage(r.id);
    case 'workshop':
      return r.part === 'run' ? workshopRunPage(r.id) : r.part === 'host' ? workshopHostPage(r.id) : workshopPage(r.id);
    case 'local-lab':
      return localLabPage();
    case 'time-machine':
      if (r.view === 'task') return taskPage(r.task ?? '', r.version);
      if (r.view === 'compare') return taskComparePage(r.task ?? '', r.version ?? '', r.b ?? '');
      if (r.view === 'frame' || r.view === 'before') return framePage(r.task ?? '', r.version ?? '', r.view === 'before');
      return r.page === 'map' ? featureMapPage() : r.page === 'landscape' ? landscapePage() : r.page === 'compare' ? versionsComparePage() : r.version ? versionPage(r.version) : timeMachinePage();
    case 'sandbox':
      return r.id ? sandboxEmulatorPage(r.id) : sandboxPage();
    case 'about':
      return aboutPage(r.page, r.section);
    case 'origami':
      return r.slug ? origamiModelPage(r.slug) : origamiCatalogPage();
    case 'notfound':
      return { el: emptyState(UI.notFound, undefined, { label: UI.backHome, href: href({ name: 'home' }) }) };
  }
}
