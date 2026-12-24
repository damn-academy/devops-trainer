import { bi, t } from '../../../core/i18n';
import type { CozystackTab, Identity } from '../platform';
import { podApp, readLogs, recordLogView, subscribeLogs, type LogLine } from './logs';
import { metricSeries } from './metrics';

// Cozystack v1.8.0 internal/observabilityproxy/route.go ResourceAttributes;
// console lib/observability/proxy.ts (NDJSON and Prometheus matrix contracts).
export async function observabilityResponse(tab: CozystackTab, who: Identity, path: string, signal?: AbortSignal): Promise<Response | undefined> {
  const u = new URL(path, 'http://tab');
  const match = /^\/apis\/(cozystack.io|apps.cozystack.io)\/v1alpha1\/namespaces\/([^/]+)\/(?:([^/]+)\/([^/]+)\/)?(logs|log|metrics)\/(.+)$/.exec(u.pathname);
  if (!match) return;
  const [, group, ns, plural, app, mode, endpoint] = match;
  const attrs = app ? { verb: 'get', group, resource: plural, subresource: mode, namespace: ns, name: app } : { verb: 'list', group, resource: mode, namespace: ns };
  if (!who.groups.includes('system:masters')) {
    const checks = app ? [{ verb: 'list', group: 'cozystack.io', resource: mode === 'log' ? 'logs' : 'metrics', namespace: ns }, attrs] : [attrs];
    for (const check of checks) {
    const sar = await tab.client.create('/apis/authorization.k8s.io/v1/subjectaccessreviews', { apiVersion: 'authorization.k8s.io/v1', kind: 'SubjectAccessReview', spec: { user: who.user, groups: who.groups, resourceAttributes: check } });
    if (!sar.status?.allowed) return new Response('Forbidden', { status: 403 });
    }
  }
  let allowedPods: Set<string> | undefined;
  if (app) {
    const pods = (await tab.client.get(`/api/v1/namespaces/${ns}/pods`)).items ?? [];
    const kind = ({ postgreses: 'postgres', mariadbs: 'mariadb', clickhouses: 'clickhouse', rabbitmqs: 'rabbitmq', redises: 'redis', kafkas: 'kafka', buckets: 'bucket' } as Record<string, string>)[plural] ?? plural.replace(/s$/, '');
    allowedPods = new Set(pods.filter((p: Record<string, any>) => [app, `${kind}-${app}`].includes(podApp(p))).map((p: Record<string, any>) => p.metadata.name));
  }
  if (mode === 'metrics') {
    if (endpoint !== 'api/v1/query_range') return new Response('Not found', { status: 404 });
    const query = u.searchParams.get('query') ?? '';
    const field = query.includes('cpu_usage') ? 'cpu' : query.includes('memory_working') ? 'memory' : query.includes('volume_stats') ? 'disk' : undefined;
    const start = Number(u.searchParams.get('start') ?? 0) * 1000, end = Number(u.searchParams.get('end') ?? Date.now() / 1000) * 1000;
    const result = field ? metricSeries().filter((m) => m.ns === ns && (!allowedPods || allowedPods.has(m.pod))).map((m) => ({ metric: { namespace: ns, pod: m.pod }, values: m.points.filter((p) => p.at >= start && p.at <= end).map((p) => [p.at / 1000, String(field === 'disk' ? query.includes('capacity_bytes') ? m.diskCapacity : p.disk * m.diskCapacity : p[field])]) })) : [];
    return Response.json({ status: 'success', data: { resultType: 'matrix', result } });
  }
  const query = u.searchParams.get('query') ?? '*';
  const start = Date.parse(u.searchParams.get('start') ?? ''), end = Date.parse(u.searchParams.get('end') ?? '');
  // Console logs.ts buildLogsQuery: stream pickers wrap the text filter.
  const stream = /^\{([^}]*)\}\s*\((.*)\)$/.exec(query);
  const selectors = [...(stream?.[1] ?? '').matchAll(/(kubernetes_pod_name|kubernetes_container_name)="((?:[^"\\]|\\.)*)"/g)];
  const textQuery = stream ? stream[2] : query;
  if (textQuery.includes('|')) return new Response(t(bi('Эта операция LogsQL не поддерживается', 'Unsupported LogsQL pipeline in this lab')), { status: 400 }); // ru-review
  const textMatch = (line: string) => textQuery.split(/\s+OR\s+/i).some((part) => part.split(/\s+AND\s+/i).every((term) => {
    const text = term.trim().replace(/^"|"$/g, '');
    if (text === '*' || text === '') return true;
    const field = /^(level|error_severity)[:=]"?([^" ]+)"?$/.exec(text);
    if (field) {
      let entry: Record<string, any> = {};
      try { entry = JSON.parse(line); } catch { /* Plain-text programs keep their severity in the prefix. */ }
      const severity = entry.record?.error_severity ?? entry.error_severity;
      const value = field[1] === 'error_severity' ? severity : severity && ['FATAL', 'ERROR', 'PANIC'].includes(severity) ? 'error' : entry.level ?? /\[(info|warning|error|debug)\]| (INFO|WARN|ERROR|DEBUG) |<(Information|Warning|Error|Debug)>/i.exec(line)?.slice(1).find(Boolean);
      return String(value ?? '').toLowerCase().replace('information', 'info') === field[2].toLowerCase();
    }
    return line.toLowerCase().includes(text.toLowerCase());
  }));
  const since = Date.parse(u.searchParams.get('since') ?? '');
  const matches = (l: LogLine) => l.ns === ns && (!allowedPods || allowedPods.has(l.pod)) && (!Number.isFinite(start) || Date.parse(l.at) >= start) && (!Number.isFinite(end) || Date.parse(l.at) <= end) && (!Number.isFinite(since) || Date.parse(l.at) >= since) && selectors.every((m) => (m[1] === 'kubernetes_pod_name' ? l.pod : l.container) === JSON.parse(`"${m[2]}"`)) && textMatch(l.line);
  const rows = readLogs(ns).filter(matches);
  const entry = (l: LogLine) => ({ _time: l.at, _msg: l.line, _stream_id: `${l.ns}/${l.pod}/${l.container}`, namespace: l.ns, pod: l.pod, container: l.container, kubernetes_namespace_name: l.ns, kubernetes_pod_name: l.pod, kubernetes_container_name: l.container });
  if (/select\/logsql\/(stream_)?field_values$/.test(endpoint)) {
    const field = u.searchParams.get('field') ?? '';
    const values = [...new Set(rows.map((l) => (entry(l) as Record<string, string>)[field]).filter(Boolean))];
    return Response.json({ values: values.map((value) => ({ value, hits: rows.length })) });
  }
  if (!['select/logsql/query', 'select/logsql/tail'].includes(endpoint)) return new Response('Not found', { status: 404 });
  const limit = Math.max(1, Math.min(1000, Number(u.searchParams.get('limit')) || 100));
  recordLogView(ns, app, query, who.id, { pods: selectors.filter((m) => m[1] === 'kubernetes_pod_name').map((m) => JSON.parse(`"${m[2]}"`) as string), lines: rows.slice(-limit).map((l) => l.line) });
  const encode = (l: LogLine) => new TextEncoder().encode(JSON.stringify(entry(l)) + '\n');
  if (endpoint.endsWith('/tail')) {
    let stop = () => {}, closed = false;
    let onAbort = () => {};
    const cleanup = () => { stop(); signal?.removeEventListener('abort', onAbort); };
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        onAbort = () => { if (closed) return; closed = true; cleanup(); controller.close(); };
        if (signal?.aborted) { onAbort(); return; }
        for (const l of rows.slice(-limit)) controller.enqueue(encode(l));
        stop = subscribeLogs((l) => { if (!closed && matches(l)) controller.enqueue(encode(l)); });
        signal?.addEventListener('abort', onAbort, { once: true });
      }, cancel() { closed = true; cleanup(); },
    });
    return new Response(stream, { headers: { 'Content-Type': 'application/stream+json' } });
  }
  return new Response(rows.slice(-limit).map((l) => JSON.stringify(entry(l))).join('\n') + '\n', { headers: { 'Content-Type': 'application/stream+json' } });
}
