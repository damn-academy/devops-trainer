// A dev-only page for the module-4 models and diagrams: npm run dev, then open
// /src/blocks/deep/m04/explainers/harness.html?id=deep.tetris&lang=en&step=3
import '@fontsource-variable/literata/opsz.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '../../../../styles/tokens.css';
import '../../../../styles/base.css';
import '../../../../styles/app.css';
import '../../../../styles/explainer.css';
import { setLang } from '../../../../core/i18n';
import { explainersM04 } from './index';
import { diagrams } from '../../diagrams';

const q = new URLSearchParams(location.search);
setLang(q.get('lang') === 'en' ? 'en' : 'ru');
if (q.get('theme')) document.documentElement.setAttribute('data-theme', q.get('theme')!);
const root = document.getElementById('app')!;
const all = [...explainersM04, ...diagrams.filter((d) => /^deep\.d\.(workloads|sched-cycle|disruptions)$/.test(d.id))];
const ids = q.get('id') ? [q.get('id')!] : all.map((e) => e.id);
for (const id of ids) {
  const reg = all.find((e) => e.id === id);
  if (!reg) continue;
  const host = document.createElement('div');
  host.className = 'ex-host';
  host.style.marginBottom = '40px';
  root.append(host);
  reg.mount(host, { level: 'intermediate', onComplete: () => host.setAttribute('data-done', '1'), record: () => {}, openDoc: () => {} });
  const step = Number(q.get('step') ?? 0);
  for (let i = 0; i < step; i++) host.querySelector('.dx')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
}
