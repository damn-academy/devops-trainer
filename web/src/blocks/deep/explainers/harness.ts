// A dev-only page that mounts the deep explainers without the course block:
// npm run dev, then open
// /src/blocks/deep/explainers/harness.html?id=deep.budget&lang=en&theme=dark&step=3
import '@fontsource-variable/literata/opsz.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '../../../styles/tokens.css';
import '../../../styles/base.css';
import '../../../styles/app.css';
import '../../../styles/explainer.css';
import { setLang } from '../../../core/i18n';
import { explainers as m01 } from '.';
import { M09_EXPLAINERS } from '../m09/explainers';

const explainers = [...m01, ...M09_EXPLAINERS];

const q = new URLSearchParams(location.search);
setLang(q.get('lang') === 'en' ? 'en' : 'ru');
if (q.get('theme')) document.documentElement.setAttribute('data-theme', q.get('theme')!);
const root = document.getElementById('app')!;
const ids = q.get('id') ? [q.get('id')!] : explainers.map((e) => e.id);
for (const id of ids) {
  const reg = explainers.find((e) => e.id === id);
  if (!reg) continue;
  const host = document.createElement('div');
  host.className = 'ex-host';
  host.style.marginBottom = '40px';
  root.append(host);
  reg.mount(host, { level: 'intermediate', onComplete: () => host.setAttribute('data-done', '1'), record: () => {}, openDoc: () => {} });
}
