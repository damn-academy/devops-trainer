import { observeRequests } from '../net/curl';
import { appendLog } from './logs';

// ingress-nginx controller-v1.11.6 internal/ingress/controller/config/config.go
// logFormatUpstream, as used by the Cozystack v1.11.6-cozystack.3 image.
observeRequests((req, response) => {
  const ingress = response.ingress;
  if (!ingress) return;
  const now = new Date();
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getUTCMonth()];
  const time = `${String(now.getUTCDate()).padStart(2, '0')}/${month}/${now.getUTCFullYear()}:${now.toISOString().slice(11, 19)} +0000`;
  const escape = (s: string) => s.replaceAll('\\', '\\x5C').replaceAll('"', '\\x22').replace(/[\r\n]/g, ' ');
  const length = new TextEncoder().encode(req.method === 'HEAD' ? '' : response.body).length;
  const request = `${req.method} ${escape(req.path)} HTTP/1.1`;
  const line = `10.0.0.1 - - [${time}] "${request}" ${response.status} ${length} "${escape(req.headers.referer ?? '-')}" "${escape(req.headers['user-agent'] ?? 'curl/8.0.1')}" ${request.length} 0.001 [-] [] - ${length} 0.001 ${response.status} ${crypto.randomUUID().replaceAll('-', '')}`;
  appendLog(ingress.ns, ingress.pod, 'controller', line, now.toISOString());
});
