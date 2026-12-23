// Entry point: fonts and styles, language, the progress store, the app shell.
// The route map paints from the light manifest; the full content (every block
// and engine module) is loaded when the learner opens any other page.

import '@fontsource-variable/literata/opsz.css';
import '@fontsource-variable/literata/opsz-italic.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import './styles/widgets.css';
import './styles/explainer.css';

import manifest from 'virtual:dt-manifest';
import { installNetworkNotice } from './app/network-notice';
import { installWidePre } from './core/wide-pre';
import { startApp } from './app/shell';
import { initLang, langFromQuery, searchWithoutLang, storedLang } from './core/i18n';
import { legacyTarget } from './core/legacy';
import { installLinkInterceptor, locationLang, offsiteTarget } from './core/router';
import { loadSiteConfig } from './core/site-config';
import { useManifest } from './core/registry';
import { store } from './core/store';

async function boot(): Promise<void> {
  // An old '#/' link or the bare root becomes its prefixed address before anything is shown.
  const legacy = legacyTarget(location, storedLang(), navigator.languages ?? []);
  if (legacy) history.replaceState(null, '', legacy);
  // The root redirect keeps an old link's `?lang=`; the prefix says it now.
  else if (langFromQuery(location.search)) history.replaceState(null, '', location.pathname + searchWithoutLang(location.search) + location.hash);
  initLang(locationLang());
  installLinkInterceptor();
  installNetworkNotice();
  useManifest(manifest);
  // The operator's settings (feedback address) are read before anything sends a report.
  await Promise.all([store.init(), loadSiteConfig().catch(() => undefined)]);
  // A page this copy of the site sends to another host (site-config.json's offsite) opens there.
  const away = offsiteTarget();
  if (away) {
    location.replace(away);
    return;
  }
  void store.requestPersist();
  const root = document.getElementById('app');
  if (root) startApp(root);
  installWidePre();
}

void boot();
