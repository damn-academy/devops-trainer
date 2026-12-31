// A dev-only page that mounts the module-17 living models without the course block:
// npm run dev, then open
// /src/blocks/origami/explainers/eng-harness.html?id=origami.x.eng-miura&lang=en&theme=dark
import '@fontsource-variable/literata/opsz.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '../../../styles/tokens.css';
import '../../../styles/base.css';
import '../../../styles/app.css';
import '../../../styles/explainer.css';
import { setLang } from '../../../core/i18n';
import { mountScene } from '../../deep/explainers/kit';
import { ENG_EXPLAINERS, ENG_SCENES } from './eng-index';

const q = new URLSearchParams(location.search);
setLang(q.get('lang') === 'en' ? 'en' : 'ru');
if (q.get('theme')) document.documentElement.setAttribute('data-theme', q.get('theme')!);
const root = document.getElementById('app')!;
const ids = q.get('id') ? [q.get('id')!] : ENG_EXPLAINERS.map((e) => e.id);
for (const id of ids) {
  const reg = ENG_EXPLAINERS.find((e) => e.id === id);
  if (!reg) continue;
  const host = document.createElement('div');
  host.className = 'ex-host';
  host.style.marginBottom = '40px';
  root.append(host);
  const params = Object.fromEntries([...q].filter(([k]) => k.startsWith('p.')).map(([k, v]) => [k.slice(2), isNaN(Number(v)) ? v : Number(v)]));
  const brk = q.get('b');
  const sc = ENG_SCENES.find((x) => x.id === id);
  const ctx = { level: 'intermediate', params, onComplete: () => host.setAttribute('data-done', '1'), record: () => {}, openDoc: () => {} } as never;
  // ?b=<break> shows a break switched on from the start
  if (brk && sc) { mountScene({ ...sc, run: (pp, b) => sc.run(pp, new Set([...b, brk])) }, host, ctx); continue; }
  reg.mount(host, { level: 'intermediate', params, onComplete: () => host.setAttribute('data-done', '1'), record: () => {}, openDoc: () => {} } as never);
}
