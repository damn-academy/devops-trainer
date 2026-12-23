// Entry of the standalone Kubernetes Time Machine (vite.time-machine.config.ts):
// only the Time Machine pages of damn.academy, in Russian and English, without
// the catalog, the courses and the feedback service. The pages and the
// sandboxes are the site's own modules; this file and shell.ts only replace
// the site's shell.

import '@fontsource-variable/literata/opsz.css';
import '@fontsource-variable/literata/opsz-italic.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/app.css';
import '../styles/widgets.css';

import { initLang } from '../core/i18n';
import { useHashRoutes } from '../core/router';
import { setTitleSuffix } from '../app/page-head';
import { site } from '../blocks/time-machine/pages';
import { startTimeMachine } from './shell';

// Served from any folder without a server that knows the routes: '#/' routes.
useHashRoutes();
initLang();
site.standalone = true;
setTitleSuffix(null);
const root = document.getElementById('app');
if (root) startTimeMachine(root);
