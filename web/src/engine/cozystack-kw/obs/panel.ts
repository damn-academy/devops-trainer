import { h, clear } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import type { CozystackTab, Identity } from '../platform';
import { metricSeries, alertFacts, recordMonitoringView } from './metrics';

export function mountMonitoring(el: HTMLElement, tab: CozystackTab, identity: () => Identity): () => void {
  const filter = h('select', { 'aria-label': t(bi('Приложение', 'Application')) }) as HTMLSelectElement; // ru-review
  const body = h('div.ckl-metrics-grid');
  el.append(h('h2', {}, t(bi('Мониторинг', 'Monitoring'))), filter, body); // ru-review
  let stopped = false, busy = false, lastViewed = '';
  const seenAll = new Set<string>();
  const render = async () => {
    if (stopped || busy) return; busy = true;
    try {
      const who = identity();
      const all = metricSeries(), permitted = new Set<string>();
      for (const ns of new Set(all.map((m) => m.ns))) {
        if (who.groups.includes('system:masters')) { permitted.add(ns); continue; }
        const sar = await tab.client.create('/apis/authorization.k8s.io/v1/subjectaccessreviews', { apiVersion: 'authorization.k8s.io/v1', kind: 'SubjectAccessReview', spec: { user: who.user, groups: who.groups, resourceAttributes: { verb: 'list', group: 'cozystack.io', resource: 'metrics', namespace: ns } } });
        if (sar.status?.allowed) permitted.add(ns);
      }
      if (stopped || identity().id !== who.id) return;
      const visible = all.filter((m) => permitted.has(m.ns));
      const selected = filter.value;
      clear(filter); filter.append(h('option', { value: '' }, t(bi('Все приложения', 'All applications')))); // ru-review
      for (const app of new Set(visible.map((m) => `${m.ns}/${m.app}`))) filter.append(h('option', { value: app }, app));
      filter.value = [...filter.options].some((o) => o.value === selected) ? selected : '';
      // A lab goal can ask that the learner looked at an application's charts.
      if (filter.value && filter.value !== lastViewed && !document.hidden && el.offsetParent !== null) { lastViewed = filter.value; recordMonitoringView(filter.value, who.id, Date.now(), true); }
      // «All applications» shows every chart too: each application on it counts as looked at, once
      // per showing (personas C1 round 2: «PVC 100.0%» seen there did not count).
      if (!filter.value && !document.hidden && el.offsetParent !== null) {
        for (const app of new Set(visible.map((m) => `${m.ns}/${m.app}`))) if (!seenAll.has(app)) { seenAll.add(app); recordMonitoringView(app, who.id); }
      } else seenAll.clear();
      clear(body);
      for (const m of visible.filter((m) => !filter.value || filter.value === `${m.ns}/${m.app}`)) {
        const card = h('section.ckl-metric-card', {}, h('p.ckl-metric-title', {}, `${m.ns} / ${m.app}`), h('p', {}, m.pod));
        // kubelet_volume_stats exist only for a mounted claim; cnpg_backends_waiting_total is charted for the primary.
        const fields = (['cpu', 'memory', 'disk', 'waiting'] as const).filter((x) => (x !== 'disk' || (m.volumes ?? 1) > 0) && (x !== 'waiting' || m.points.some((p) => p.waiting !== undefined)));
        for (const field of fields) {
          const limit = field === 'cpu' ? m.cpuLimit : field === 'memory' ? m.memoryLimit : field === 'waiting' ? Math.max(400, ...m.points.map((p) => p.waiting ?? 0)) : 1;
          const value = m.points.at(-1)?.[field] ?? 0;
          // cnpg_backends_waiting_total: the series behind the CloudNativePG rule BackendsWaiting.
          const label = field === 'cpu' ? `CPU ${(value * 1000).toFixed(0)}m / ${m.cpuLimit * 1000}m` : field === 'memory' ? `RAM ${(value / 1024 ** 2).toFixed(0)} MiB` : field === 'waiting' ? `${t(bi('Ждут блокировку', 'Waiting backends'))} ${value}` : `PVC ${(value * 100).toFixed(1)}%`; // ru-review
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 300 64'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label);
          const line = document.createElementNS(svg.namespaceURI, 'polyline');
          line.setAttribute('points', m.points.map((p, i) => `${i * 300 / Math.max(1, m.points.length - 1)},${62 - Math.min(1, (p[field] ?? 0) / limit) * 60}`).join(' '));
          line.setAttribute('fill', 'none'); line.setAttribute('stroke', field === 'cpu' ? '#73bf69' : field === 'memory' ? '#5794f2' : field === 'waiting' ? '#f2495c' : '#ff9830'); line.setAttribute('stroke-width', '2'); svg.append(line);
          card.append(h('p', {}, label), svg);
        }
        body.append(card);
      }
      const alerts = h('section.ckl-metric-card', {}, h('h3', {}, t(bi('Оповещения', 'Alerts')))); // ru-review
      for (const a of alertFacts().filter((a) => permitted.has(a.ns))) alerts.append(h('p', { 'data-state': a.state }, `${a.rule} · ${a.app}/${a.pod} · ${a.state} · ${new Date(a.since).toLocaleTimeString()}`));
      body.append(alerts);
    } finally { busy = false; }
  };
  const update = () => void render().catch(() => {});
  filter.addEventListener('change', update);
  const onIdentity = () => { clear(body); clear(filter); update(); };
  window.addEventListener('cozystack-identity', onIdentity);
  const timer = setInterval(update, 3000); update();
  return () => { stopped = true; clearInterval(timer); window.removeEventListener('cozystack-identity', onIdentity); filter.removeEventListener('change', update); clear(el); };
}
