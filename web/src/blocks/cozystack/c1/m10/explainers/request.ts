// cozy.x.request-path — «Путь запроса». A tester's request to the frontend of
// cluster front travels as an envelope along eight stations: curl, the DNS of
// sslip.io (the address is written in the name itself), the MetalLB address
// of the ingress controller tenant academy publishes through (tenant-root's,
// label namespace.cozystack.io/ingress, golden 02-tenants.txt), that
// controller, which passes the TLS stream by SNI without decrypting it
// (ssl-passthrough rule kubernetes-front-ingress-nginx of the kubernetes
// chart, templates/ingress.yaml), the Service kubernetes-front-ingress-nginx
// to NodePort 30001 of the workers with the role ingress-nginx, the
// ingress-nginx of cluster front, which decrypts with the certificate the
// team issued in its cluster, the Ingress web and Service web, and a pod of
// Deployment web. The envelope is sealed while it is encrypted (only the SNI
// name shows) and opens in cluster front. Four breaks stop the request where
// the real system stops it: no ready pods (503 from ingress-nginx of front),
// no certificate in front (curl refuses the controller's built-in Fake
// Certificate), the host missing from addons.ingressNginx.hosts (no rule in
// the tenant's ingress, 404), and exposeMethod LoadBalancer (the chart drops
// the passthrough rule, the KubeVirt cloud controller asks MetalLB for an
// address of its own, while the name still leads to the tenant's ingress).
// With the scheme http the tenant's ingress reads the Host header, and the
// ingress-nginx of front redirects with 308 to https (ssl-redirect, on by
// default for an Ingress with tls), after which the run continues over https.

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, envelope, line, mover, path, rect, text, wrap, type Frame, type Params, type Pt, type Scene } from '../../../../deep/explainers/kit';
import { NAMES } from '../shared';

export type Station = 'browser' | 'dns' | 'metallb' | 'tingress' | 'proxy' | 'fingress' | 'route' | 'pods';
export const STATIONS: Station[] = ['browser', 'dns', 'metallb', 'tingress', 'proxy', 'fingress', 'route', 'pods'];

/** Pod names of Deployment web in cluster front, as `kubectl get pods` would list them. */
export const PODS = ['web-6f8d9c7b5-k2x4m', 'web-6f8d9c7b5-q7vzn', 'web-6f8d9c7b5-t9hwd'];
const HOST = NAMES.frontHost;
const SHORT = 'front.academy…';
const CURL = (scheme: string, k = false, follow = false) => `$ curl ${follow ? '-L ' : ''}${k ? '-k ' : ''}-sS -o /dev/null -w '%{http_code}\\n' ${scheme}://${HOST}/`;
/** curl without -k when the server shows a certificate it signed itself (the controller's Fake Certificate). */
const CURL_TLS = [`$ curl -sS https://${HOST}/`, 'curl: (60) SSL certificate problem: self-signed certificate'];

export interface ReqState {
  /** Stations the request has passed: drawn lit. */
  reached: Station[];
  /** The station where the request stopped: drawn red. */
  stop?: Station;
  at: Station | null;
  from?: Station;
  env?: { lines: string[]; sealed: boolean };
  /** The passthrough rule exists in the tenant's ingress. */
  rule: boolean;
  /** Cluster front is exposed with exposeMethod LoadBalancer. */
  lb: boolean;
  /** Ready pods behind Service web. */
  pods: number;
  /** The pod that answered. */
  answered?: number;
  cert: boolean;
  /** The lines `curl` printed so far. */
  curl: string[];
  /** The final HTTP code, or 'tls' when curl refused the certificate. */
  code?: string;
  /** What curl without -k ends with: 'tls' when a certificate for another name stops it first. */
  plainCode?: string;
}

const cap = (ru: string, en: string): Bi => bi(ru, en);

export function requestRun(p: Params, broken: Set<string>): Frame<ReqState>[] {
  const scheme = String(p.scheme) === 'http' ? 'http' : 'https';
  const lb = broken.has('lbmode');
  const wrong = broken.has('wronghost');
  const cert = !broken.has('nocert');
  const pods = broken.has('nopods') ? 0 : Math.max(1, Math.min(3, Number(p.replicas) || 1));
  const rule = !lb && !wrong;
  const out: Frame<ReqState>[] = [];
  const base: ReqState = { reached: [], at: null, rule, lb, pods, cert, curl: [] };
  const push = (id: string, caption: Bi, focus: Station, patch: Partial<ReqState> = {}, stop?: Frame<ReqState>['stop']) => {
    const prev = out.length ? out[out.length - 1].state : base;
    const reached = prev.reached.includes(focus) ? prev.reached : [...prev.reached, focus];
    out.push({ id, caption, focus, state: { ...prev, at: null, from: undefined, env: undefined, reached, ...patch }, ...(stop ? { stop } : {}) });
  };
  const sealed = ['TLS · SNI', SHORT];
  const open = ['GET /', `Host: ${SHORT}`];

  if (lb) {
    push('lb-switch', cap(
      `Команда перевела кластер front в режим LoadBalancer. Чарт убрал из ingress тенанта правило для имени фронтенда, а облачный контроллер KubeVirt создал в \`tenant-academy\` Service типа LoadBalancer, и MetalLB выдал ему адрес ${NAMES.lbIp}.`,
      `The team switched the front cluster to LoadBalancer mode. The chart removed the frontend’s rule from the tenant’s ingress, and the KubeVirt cloud controller created a LoadBalancer Service in \`tenant-academy\`, to which MetalLB gave the address ${NAMES.lbIp}.`,
    ), 'proxy', { reached: [] });
  }

  push('start', cap(
    `По адресу ${scheme}://${SHORT} тестировщик проверяет фронтенд командой curl. Прежде чем что-то отправить, curl должен узнать, какой IP-адрес стоит за этим именем, и спрашивает DNS.`,
    `At ${scheme}://${SHORT} a tester checks the frontend with curl. Before sending anything, curl has to learn which IP address this name points to, so it asks DNS.`,
  ), 'browser', { at: 'browser', env: { lines: [`${scheme.toUpperCase()} ${SHORT}`], sealed: false }, ...(lb ? { reached: ['browser'] } : {}) });

  push('dns', cap(
    `Имя кончается на ${NAMES.rootHost}, а сервис sslip.io отвечает тем адресом, который записан в самом имени. Поэтому имя фронтенда превращается в ${NAMES.ingressIp}, адрес контроллера ingress, через который публикует сайты тенант academy.`,
    `The name ends in ${NAMES.rootHost}, and sslip.io responds with the address written in the name itself. So the frontend’s name turns into ${NAMES.ingressIp}, the address of the ingress controller through which the academy tenant publishes its sites.`,
  ), 'dns', { at: 'dns', from: 'browser', env: { lines: ['A?', SHORT, `→ ${NAMES.ingressIp}`], sealed: false } });

  // Over https without a passthrough rule the tenant's ingress ends TLS itself with its default certificate, issued
  // for no tenant name (the built-in Fake Certificate unless the platform sets a wildcard secret,
  // packages/extra/ingress/tests/default_ssl_certificate_test.yaml): curl stops there without -k, and gets 404 with -k.
  const stopNoRule = (id: string, why: Bi, note: Bi) => {
    const lines = scheme === 'https' ? [...CURL_TLS, CURL('https', true), '404'] : [CURL('http'), '404'];
    push(id, why, 'tingress', { at: 'tingress', from: 'metallb', env: { lines: ['404', 'default backend'], sealed: false }, stop: 'tingress', code: '404', plainCode: scheme === 'https' ? 'tls' : '404', curl: lines }, {
      tool: lines.join('\n'),
      note,
    });
  };

  // ── plain HTTP: the tenant's ingress reads Host, front redirects to https ──
  if (scheme === 'http') {
    push('metallb-http', cap(
      `curl открывает соединение с ${NAMES.ingressIp} на порту 80 и отправляет запрос открытым текстом. Адрес контроллеру выдал MetalLB из пула платформы, и в режиме L2 на него отвечает узел srv1.`,
      `curl opens a connection to ${NAMES.ingressIp} on port 80 and sends the request in plain text. MetalLB gave the controller this address from the platform’s pool, and in L2 mode node srv1 responds for it.`,
    ), 'metallb', { at: 'metallb', from: 'browser', env: { lines: open, sealed: false } });
    if (!rule) {
      stopNoRule('no-rule', lb
        ? cap('Контроллер ingress тенанта читает заголовок Host, но правила для этого имени у него больше нет: в режиме LoadBalancer чарт его не создаёт. Контроллер отвечает сам кодом 404.', 'The tenant’s ingress controller reads the Host header, but it no longer has a rule for this name: in LoadBalancer mode the chart does not create one. The controller itself responds with a 404.')
        : cap('Контроллер ingress тенанта читает заголовок Host и ищет правило для этого имени. Имени нет в списке `addons.ingressNginx.hosts` кластера front, поэтому правила тоже нет, и контроллер отвечает сам кодом 404.', 'The tenant’s ingress controller reads the Host header and looks for a rule for this name. The name is not in the list `addons.ingressNginx.hosts` of the front cluster, so there is no rule either, and the controller itself responds with a 404.'),
      lb
        ? cap(`Запрос остановился в ingress тенанта. Имя нужно направить на новый адрес ${NAMES.lbIp}.`, `The request stopped in the tenant’s ingress. The name has to point to the new address ${NAMES.lbIp}.`)
        : cap('Запрос остановился в ingress тенанта, и имя фронтенда нужно добавить в `addons.ingressNginx.hosts`.', 'The request stopped in the tenant’s ingress, and the frontend’s name has to be added to `addons.ingressNginx.hosts`.'));
      return out;
    }
    push('http-rule', cap(
      'Запрос не зашифрован, и контроллер ingress тенанта читает заголовок Host. Для имени фронтенда чарт кластера front создал правило, которое отправляет запросы по HTTP на порт 80 Service `kubernetes-front-ingress-nginx`.',
      'The request is not encrypted, so the tenant’s ingress controller reads the Host header. For the frontend’s name the chart of the front cluster created a rule that sends HTTP requests to port 80 of the `kubernetes-front-ingress-nginx` Service.',
    ), 'tingress', { at: 'tingress', from: 'metallb', env: { lines: open, sealed: false } });
    push('proxy-http', cap(
      'Service `kubernetes-front-ingress-nginx` в пространстве имён `tenant-academy` ведёт на порт 30000 рабочих узлов кластера front с ролью ingress-nginx. Эти узлы — виртуальные машины тенанта, поэтому запрос не покидает сеть платформы.',
      'The `kubernetes-front-ingress-nginx` Service in the `tenant-academy` namespace points to port 30000 of the workers of the front cluster that have the role ingress-nginx. These workers are the tenant’s virtual machines, so the request stays inside the platform’s network.',
    ), 'proxy', { at: 'proxy', from: 'tingress', env: { lines: open, sealed: false } });
    push('redirect', cap(
      'ingress-nginx кластера front находит Ingress `web` и видит у него раздел `tls`. По умолчанию такой Ingress не обслуживает запросы по HTTP, и контроллер отвечает кодом 308 с адресом той же страницы по HTTPS.',
      'The ingress-nginx of the front cluster finds the `web` Ingress and sees its `tls` section. By default such an Ingress does not serve HTTP requests, so the controller responds with 308 and the address of the same page over HTTPS.',
    ), 'fingress', { at: 'fingress', from: 'proxy', env: { lines: ['308', 'Location: https://…'], sealed: false }, curl: [CURL('http'), '308'] });
    push('follow', cap(
      'curl печатает код 308 и на этом останавливается. Браузер на его месте сразу повторил бы запрос по HTTPS, а curl делает так же с ключом -L, поэтому дальше схема показывает повторный запрос по HTTPS. Адрес имени клиент уже знает и второй раз в DNS не обращается.',
      'curl prints 308 and stops there. A browser would repeat the request over HTTPS at once, and curl does the same with -L, so from here the diagram shows the repeated request over HTTPS. The client already knows the name’s address and does not ask DNS again.',
    ), 'browser', { at: 'browser', from: 'fingress', env: { lines: ['308', '→ https://…'], sealed: false } });
  }

  // ── HTTPS ──
  push('metallb', cap(
    `curl открывает соединение TLS с ${NAMES.ingressIp} на порту 443. Этот адрес контроллеру выдал MetalLB из пула платформы, и в режиме L2 на него отвечает узел srv1. Запрос уже зашифрован, и открытым остаётся только имя сайта в поле \`SNI\`.`,
    `curl opens a TLS connection to ${NAMES.ingressIp} on port 443. MetalLB gave the controller this address from the platform’s pool, and in L2 mode node srv1 responds for it. The request is already encrypted, and only the site’s name in the SNI field stays readable.`,
  ), 'metallb', { at: 'metallb', from: 'browser', env: { lines: sealed, sealed: true } });

  if (!rule) {
    stopNoRule('no-rule', lb
      ? cap('Контроллер ingress тенанта читает SNI, но правила для имени фронтенда у него больше нет: в режиме LoadBalancer чарт его не создаёт. Контроллер предъявляет свой сертификат, который curl без ключа -k отвергает, а с ключом -k контроллер расшифровывает запрос сам и отвечает кодом 404.', 'The tenant’s ingress controller reads the SNI, but it no longer has a rule for the frontend’s name: in LoadBalancer mode the chart does not create one. The controller shows a certificate of its own, which curl rejects without the -k flag, and with -k the controller decrypts the request itself and responds with 404.')
      : cap('Контроллер ingress тенанта читает SNI и ищет правило для этого имени. Имени нет в списке `addons.ingressNginx.hosts` кластера front, поэтому правила тоже нет. Контроллер предъявляет свой сертификат, который curl без ключа -k отвергает, а с ключом -k контроллер расшифровывает запрос сам и отвечает кодом 404.', 'The tenant’s ingress controller reads the SNI and looks for a rule for this name. The name is not in the list `addons.ingressNginx.hosts` of the front cluster, so there is no rule either. The controller shows a certificate of its own, which curl rejects without the -k flag, and with -k the controller decrypts the request itself and responds with 404.'),
    lb
      ? cap(`Запрос остановился в ingress тенанта, потому что имя по-прежнему ведёт к ${NAMES.ingressIp}. Нужна запись DNS на ${NAMES.lbIp} или имя front.${NAMES.lbIp.replace(/\./g, '-')}.sslip.io. Ключ -k нужен, потому что контроллер тенанта предъявляет сертификат не на это имя.`, `The request stopped in the tenant’s ingress, because the name still points to ${NAMES.ingressIp}. It needs a DNS record for ${NAMES.lbIp} or the name front.${NAMES.lbIp.replace(/\./g, '-')}.sslip.io. The -k flag is needed because the tenant’s controller shows a certificate for another name.`)
      : cap('Запрос остановился в ingress тенанта, и имя фронтенда нужно добавить в `addons.ingressNginx.hosts`. Ключ -k нужен, потому что контроллер тенанта предъявляет сертификат не на это имя.', 'The request stopped in the tenant’s ingress, and the frontend’s name has to be added to `addons.ingressNginx.hosts`. The -k flag is needed because the tenant’s controller shows a certificate for another name.'));
    return out;
  }

  push('sni', cap(
    'Контроллер ingress тенанта читает SNI и находит правило `kubernetes-front-ingress-nginx`, которое чарт кластера front создал для имени фронтенда. Правило велит не расшифровывать поток, и контроллер передаёт его дальше как есть.',
    'The tenant’s ingress controller reads the SNI and finds the `kubernetes-front-ingress-nginx` rule, which the chart of the front cluster created for the frontend’s name. The rule says not to decrypt the stream, so the controller passes it on as it is.',
  ), 'tingress', { at: 'tingress', from: 'metallb', env: { lines: sealed, sealed: true } });

  push('proxy', cap(
    'Service `kubernetes-front-ingress-nginx` в пространстве имён `tenant-academy` ведёт на порт 30001 рабочих узлов кластера front с ролью ingress-nginx. Эти узлы — виртуальные машины тенанта, поэтому поток не покидает сеть платформы.',
    'The `kubernetes-front-ingress-nginx` Service in the `tenant-academy` namespace points to port 30001 of the workers of the front cluster that have the role ingress-nginx. These workers are the tenant’s virtual machines, so the stream stays inside the platform’s network.',
  ), 'proxy', { at: 'proxy', from: 'tingress', env: { lines: sealed, sealed: true } });

  if (!cert) {
    push('tls-fail', cap(
      'В кластере front нет секрета `front-tls`, и ingress-nginx предъявляет свой встроенный сертификат Kubernetes Ingress Controller Fake Certificate. Этот сертификат подписан самим контроллером и выписан не на имя фронтенда, поэтому curl разрывает соединение.',
      'The front cluster has no `front-tls` secret, so ingress-nginx shows its built-in Kubernetes Ingress Controller Fake Certificate. The controller signed this certificate itself, and it is not issued for the frontend’s name, so curl drops the connection.',
    ), 'fingress', { at: 'fingress', from: 'proxy', env: { lines: ['Fake Certificate', 'self-signed'], sealed: true }, stop: 'fingress', code: 'tls', plainCode: 'tls', curl: [...CURL_TLS, CURL('https', true), '200'] }, {
      tool: [...CURL_TLS, CURL('https', true), '200'].join('\n'),
      note: cap('Запрос остановился в кластере front, на расшифровке. С ключом -k curl принимает чужой сертификат и получает страницу с кодом 200, а без имени в `hosts` получил бы 404, поэтому -k различает эти два сбоя. Платформа передаёт поток, не заглядывая внутрь, и сертификат для имени фронтенда команда выдаёт сама в своём кластере.', 'The request stopped in the front cluster, at decryption. With -k curl accepts the wrong certificate and gets the page with 200, while without the name in `hosts` it would get 404, so -k tells these two failures apart. The platform passes the stream without looking inside, and the team issues the certificate for the frontend’s name itself, in its own cluster.'),
    });
    return out;
  }

  push('tls', cap(
    'ingress-nginx кластера front принимает поток на порту 30001 и расшифровывает его сертификатом из секрета `front-tls`, который выпустил cert-manager в этом же кластере. Теперь виден сам запрос: GET / с заголовком Host, в котором стоит имя фронтенда.',
    'The ingress-nginx of the front cluster takes the stream on port 30001 and decrypts it with the certificate from the `front-tls` secret, which cert-manager issued in this cluster. Now the request itself is visible: GET / with the frontend’s name in the Host header.',
  ), 'fingress', { at: 'fingress', from: 'proxy', env: { lines: open, sealed: false } });

  if (pods === 0) {
    push('no-pods', cap(
      'Ingress `web` отправляет запрос в Service `web`, но у Service нет ни одного готового пода: Deployment `web` уменьшили до нуля. Отправить запрос некуда, и ingress-nginx кластера front отвечает сам кодом 503.',
      'The `web` Ingress sends the request to the `web` Service, but the Service has no ready pod: The `web` Deployment was scaled down to zero. There is nowhere to send the request, so the ingress-nginx of the front cluster itself responds with a 503.',
    ), 'route', { at: 'route', from: 'fingress', env: { lines: ['503', 'Service Unavailable'], sealed: false }, stop: 'route', code: '503', curl: [CURL('https'), '503'] }, {
      tool: `${CURL('https')}\n503`,
      note: cap('Запрос прошёл платформу и кластер front и остановился у Service без подов. Код 503 говорит, что контроллер работает, а приложения за ним нет.', 'The request passed the platform and the front cluster and stopped at a Service with no pods. The 503 response says the controller is running while no application is running behind it.'),
    });
    return out;
  }

  const k = 0;
  push('route', cap(
    `По заголовку Host контроллер находит Ingress \`web\`: всё, что приходит на это имя, идёт в Service \`web\` на порт 80. Готовых подов у Service ${pods}, и контроллер отправляет запрос одному из них, ${PODS[k]}.`,
    `By the Host header the controller finds the \`web\` Ingress: everything for this name goes to the \`web\` Service on port 80. The Service has ${pods} ready pod${pods === 1 ? '' : 's'}, and the controller sends the request to one of them, ${PODS[k]}.`,
  ), 'route', { at: 'route', from: 'fingress', env: { lines: open, sealed: false } });

  push('pod', cap(
    `Под ${PODS[k]} отвечает страницей фронтенда с кодом 200. Остальные поды Deployment \`web\` в этот раз не участвовали, а следующий запрос контроллер может отправить любому из них.`,
    `Pod ${PODS[k]} responds with the frontend’s page and the code 200. The other pods of Deployment \`web\` took no part this time, and the controller may send the next request to any of them.`,
  ), 'pods', { at: 'pods', from: 'route', env: { lines: ['200 OK', PODS[k].slice(0, 15) + '…'], sealed: false }, answered: k });

  push('back', cap(
    'Ответ возвращается тем же путём. ingress-nginx кластера front шифрует его, контроллер тенанта передаёт поток обратно, не заглядывая внутрь, и curl печатает код 200.',
    'The response goes back the same way. The ingress-nginx of the front cluster encrypts it, the tenant’s controller passes the stream back without looking inside, and curl prints the code 200.',
  ), 'browser', { at: 'browser', from: 'pods', env: { lines: ['200 OK', 'TLS'], sealed: true }, code: '200', plainCode: '200', curl: scheme === 'http' ? [CURL('http'), '308', CURL('http', false, true), '200'] : [CURL('https'), '200'] });
  return out;
}

// ── drawing ─────────────────────────────────────────────────────────────

interface Box { x: number; y: number; w: number; h: number }
interface Layout { size: { w: number; h: number }; box: Record<Station, Box>; env: Record<Station, Pt>; envW: number; wrapAt: number }

const wide = (): Layout => {
  const top = 16, bot = 212, th = 112, bh = 176;
  const box: Record<Station, Box> = {
    browser: { x: 16, y: top, w: 170, h: th }, dns: { x: 212, y: top, w: 170, h: th }, metallb: { x: 408, y: top, w: 170, h: th }, tingress: { x: 604, y: top, w: 180, h: th },
    proxy: { x: 604, y: bot, w: 180, h: bh }, fingress: { x: 408, y: bot, w: 170, h: bh }, route: { x: 212, y: bot, w: 170, h: bh }, pods: { x: 16, y: bot, w: 170, h: bh },
  };
  const env = Object.fromEntries(STATIONS.map((s) => [s, [box[s].x + box[s].w / 2, 172] as Pt])) as Record<Station, Pt>;
  return { size: { w: 800, h: 404 }, box, env, envW: 168, wrapAt: 23 };
};

const narrowL = (): Layout => {
  // The envelope travels in the column right of the blocks and stays inside the drawing: its right edge is at 360.
  // The Service block wraps `kubernetes-front-ingress-nginx` onto a second line in this width,
  // so it is taller than the others (re-check round 24.12.2026, Н-3: its last line ran 24 px
  // below the frame onto the next block's label).
  const heights = STATIONS.map((s) => (s === 'pods' ? 150 : s === 'proxy' ? 144 : 98));
  const ys = heights.map((_h, i) => 10 + heights.slice(0, i).reduce((a, b) => a + b + 14, 0));
  const box = Object.fromEntries(STATIONS.map((s, i) => [s, { x: 12, y: ys[i], w: 204, h: heights[i] }])) as Record<Station, Box>;
  const env = Object.fromEntries(STATIONS.map((s) => [s, [290, box[s].y + 50] as Pt])) as Record<Station, Pt>;
  return { size: { w: 372, h: ys[ys.length - 1] + heights[heights.length - 1] + 10 }, box, env, envW: 136, wrapAt: 30 };
};

const LAYOUTS = { wide: wide(), narrow: narrowL() };
const layoutOf = (narrow: boolean) => (narrow ? LAYOUTS.narrow : LAYOUTS.wide);

/** The lines a station shows: a small tag (where it runs), a title and details. */
function content(s: Station, st: ReqState, p: Params): { tag: Bi; title: string; lines: string[] } {
  const scheme = String(p.scheme) === 'http' ? 'http' : 'https';
  switch (s) {
    case 'browser': return { tag: bi('интернет', 'internet'), title: t(bi('curl тестировщика', 'tester’s curl')), lines: [`${scheme}://${HOST}/`] };
    case 'dns': return { tag: bi('DNS', 'DNS'), title: 'sslip.io', lines: [`${SHORT}`, `→ ${NAMES.ingressIp}`] };
    case 'metallb': return { tag: bi('кластер платформы', 'platform cluster'), title: t(bi('адрес MetalLB', 'MetalLB address')), lines: [NAMES.ingressIp, t(bi('отвечает srv1 (L2)', 'srv1 answers (L2)'))] };
    case 'tingress': return { tag: bi('кластер платформы', 'platform cluster'), title: t(bi('ingress тенанта', 'tenant ingress')), lines: [t(bi('контроллер tenant-root', 'tenant-root controller')), st.rule ? `${SHORT} → passthrough` : t(bi('правила для front нет', 'no rule for front'))] };
    case 'proxy': return st.lb
      ? { tag: bi('кластер платформы · tenant-academy', 'platform cluster · tenant-academy'), title: 'Service LoadBalancer', lines: [NAMES.lbIp, t(bi('→ ingress-nginx кластера front', '→ ingress-nginx of front'))] }
      : { tag: bi('кластер платформы · tenant-academy', 'platform cluster · tenant-academy'), title: 'Service', lines: ['kubernetes-front-ingress-nginx', String(p.scheme) === 'http' ? ':80 → :30000' : ':443 → :30001', t(bi('узлы front с ролью ingress-nginx', 'front workers, role ingress-nginx'))] };
    case 'fingress': return { tag: bi('кластер front', 'the front cluster'), title: 'ingress-nginx', lines: [st.cert ? t(bi('сертификат front-tls', 'certificate front-tls')) : 'Fake Certificate', t(bi('DaemonSet на узлах ingress-nginx', 'DaemonSet on ingress-nginx nodes'))] };
    case 'route': return { tag: bi('кластер front', 'the front cluster'), title: 'Ingress web', lines: [`host: ${SHORT}`, '→ Service web:80', t(bi(`готовых подов: ${st.pods}`, `ready pods: ${st.pods}`))] };
    case 'pods': return { tag: bi('кластер front', 'the front cluster'), title: 'Deployment web', lines: st.pods ? [] : [t(bi('подов: 0', 'pods: 0'))] };
  }
}

function draw(g: SVGGElement, f: Frame<ReqState>, v: { animate: boolean; p: Params; narrow?: boolean }) {
  const s = f.state;
  const Lo = layoutOf(!!v.narrow);
  const B = Lo.box;
  const add = (...xs: SVGElement[]) => xs.forEach((x) => g.append(x));
  const lit = (st: Station) => s.reached.includes(st);
  const cx = (b: Box) => b.x + b.w / 2;
  const cy = (b: Box) => b.y + b.h / 2;
  // wires along the path, solid where the request went, dashed elsewhere
  const wire = (a: Station, b: Station) => (lit(a) && lit(b) ? (s.stop === b ? 'wire-err' : 'wire') : 'wire-dash');
  if (v.narrow) {
    for (let i = 0; i < STATIONS.length - 1; i++) {
      const a = B[STATIONS[i]], b = B[STATIONS[i + 1]];
      add(line([a.x + 30, a.y + a.h], [b.x + 30, b.y], wire(STATIONS[i], STATIONS[i + 1])));
    }
  } else {
    add(line([B.browser.x + B.browser.w, cy(B.browser)], [B.dns.x, cy(B.dns)], lit('dns') ? 'wire-thin' : 'wire-dash'));
    add(path(`M${cx(B.browser)} ${B.browser.y + B.browser.h} V140 H${cx(B.metallb)} V${B.metallb.y + B.metallb.h}`, wire('browser', 'metallb')));
    add(line([B.metallb.x + B.metallb.w, cy(B.metallb)], [B.tingress.x, cy(B.tingress)], wire('metallb', 'tingress')));
    add(line([cx(B.tingress) + 60, B.tingress.y + B.tingress.h], [cx(B.proxy) + 60, B.proxy.y], wire('tingress', 'proxy')));
    add(line([B.proxy.x, cy(B.proxy)], [B.fingress.x + B.fingress.w, cy(B.fingress)], wire('proxy', 'fingress')));
    add(line([B.fingress.x, cy(B.fingress)], [B.route.x + B.route.w, cy(B.route)], wire('fingress', 'route')));
    add(line([B.route.x, cy(B.route)], [B.pods.x + B.pods.w, cy(B.pods)], wire('route', 'pods')));
    // The label stands between the bottom of the DNS block and the line it names.
    add(text(cx(B.dns), 137, t(bi('соединение с адресом из DNS', 'connection to the address from DNS')), 'dx-small dx-muted dx-halo', 0, 'middle'));
  }
  for (const st of STATIONS) {
    const b = B[st];
    const c = content(st, s, v.p);
    const cls = s.stop === st ? 'box box-err' : lit(st) ? 'box box-ok' : 'box';
    const front = st === 'fingress' || st === 'route' || st === 'pods';
    // Long tags wrap at a space; long names without spaces (an address, a Service) are cut into pieces that fit the block.
    const tagLines = wrap(t(c.tag), Math.floor((b.w - 20) / 5.6));
    const kids: SVGElement[] = [
      rect(b.x, b.y, b.w, b.h, front && !lit(st) ? 'box box-proc' : cls),
      text(b.x + 10, b.y + 16, tagLines.join('\n'), 'dx-small dx-muted', 0, 'start', 13),
    ];
    let y = b.y + 34 + (tagLines.length - 1) * 13;
    kids.push(text(b.x + 10, y, c.title, 'dx-small'));
    y += 18;
    for (const l of c.lines) {
      const parts = wrap(l, Lo.wrapAt).flatMap((w) => (w.length > Lo.wrapAt ? w.match(new RegExp(`.{1,${Lo.wrapAt}}`, 'g')) ?? [w] : [w]));
      kids.push(text(b.x + 10, y, parts.join('\n'), 'dx-mono dx-small', 0, 'start', 14));
      y += 14 * parts.length;
    }
    g.append(el(st, scene, lit(st) || s.stop === st ? '' : 'pale', ...kids));
  }
  // the pods of Deployment web
  const pb = B.pods;
  for (let i = 0; i < s.pods; i++) {
    const [px, py, pw] = v.narrow ? [pb.x + 10, pb.y + 46 + i * 32, pb.w - 20] : [pb.x + 10, pb.y + 46 + i * 40, pb.w - 20];
    const answered = s.answered === i;
    g.append(el(`pod-${i}`, scene, '', rect(px, py, pw, v.narrow ? 28 : 34, answered ? 'box box-ok' : 'chip', 4),
      text(px + 8, py + (v.narrow ? 18 : 21), PODS[i], 'dx-mono dx-small')));
  }
  // the envelope: sealed while the stream is encrypted
  if (s.at && s.env) {
    const from = s.from ? Lo.env[s.from] : undefined;
    const lines = s.env.sealed ? [`🔒 ${s.env.lines[0]}`, ...s.env.lines.slice(1)] : s.env.lines;
    g.append(mover(from, Lo.env[s.at], { narrow: !!v.narrow, p: v.p, animate: v.animate }, envelope(lines, s.stop ? 'kill' : '', Lo.envW)));
  }
}

const card = (title: Bi | string, what: [string, string], who: [string, string], see?: string) => ({ title, what: bi(what[0], what[1]), who: bi(who[0], who[1]), ...(see ? { see } : {}) });

export const requestScene: Scene<ReqState> = {
  id: 'cozy.x.request-path',
  title: bi('Путь запроса', 'The request path'),
  summary: bi(
    'Запрос тестировщика к фронтенду кластера front идёт конвертом через восемь остановок: DNS, адрес MetalLB, ingress тенанта, Service в пространстве имён тенанта, ingress-nginx кластера front, Ingress и Service `web` и под. Конверт с замком зашифрован, и в нём видно только имя сайта; в кластере front конверт открывается. Зелёная рамка отмечает пройденную остановку, красная — ту, где запрос остановился, бледные блоки запрос не прошёл.',
    'A tester’s request to the frontend of the front cluster travels as an envelope through eight stops: DNS, the MetalLB address, the tenant’s ingress, a Service in the tenant’s namespace, the ingress-nginx of the front cluster, Ingress and the `web` Service, and a pod. An envelope with a lock is encrypted, and only the site’s name shows on it; it opens in the front cluster. A green frame marks a stop the request passed, a red one the stop where it stopped, and pale blocks were not reached.',
  ),
  legend: [
    { cls: 'sw-env', text: bi('Конверт: запрос или ответ, с замком — зашифрованный поток', 'Envelope: a request or a response; with a lock, an encrypted stream') },
    { cls: 'sw-ok', text: bi('Зелёная рамка: запрос прошёл эту остановку', 'Green frame: the request passed this stop') },
    { cls: 'sw-err', text: bi('Красная рамка: здесь запрос остановился', 'Red frame: the request stopped here') },
    { cls: 'sw-pale', text: bi('Бледный блок: запрос до него не дошёл', 'Pale block: the request did not reach it') },
  ],
  knobs: [
    { id: 'scheme', label: bi('С чего начинается адрес, который открывает тестировщик', 'How the address the tester opens starts'), kind: 'choice', default: 'https', group: bi('Запрос', 'The request'), options: [{ id: 'https', label: bi('https://', 'https://') }, { id: 'http', label: bi('http://', 'http://') }] },
    { id: 'replicas', label: bi('Сколько подов у Deployment web', 'How many pods Deployment web has'), kind: 'range', default: 2, min: 1, max: 3, step: 1, group: bi('Кластер front', 'The front cluster') },
  ],
  breaks: [
    { id: 'nopods', label: bi('Deployment web уменьшили до нуля подов', 'Deployment web was scaled down to zero pods') },
    { id: 'nocert', label: bi('В кластере front не выпущен сертификат для имени фронтенда', 'No certificate was issued in the front cluster for the frontend’s name') },
    { id: 'wronghost', label: bi('Имени фронтенда нет в списке addons.ingressNginx.hosts кластера front', 'The frontend’s name is missing from addons.ingressNginx.hosts of the front cluster') },
    { id: 'lbmode', label: bi('Кластер front переведён в режим LoadBalancer, а имя осталось прежним', 'The front cluster was switched to LoadBalancer mode, and the name stayed the same') },
  ],
  exclusiveBreaks: bi('Всё работает', 'Everything works'),
  breaksAfter: 'back',
  breaksLocked: bi('Поломки откроются, когда запрос впервые дойдёт до пода и вернётся.', 'The failure scenarios unlock once the request has reached a pod and come back for the first time.'),
  asks: [
    {
      id: 'nocert',
      prompt: bi('В кластере front не выпущен сертификат для имени фронтенда, всё остальное осталось как было. Что напечатает curl без ключа -k?', 'No certificate was issued in the front cluster for the frontend’s name, and nothing else changed. What will curl print without -k?'),
      options: [
        { id: 'tls', text: bi('Ошибку сертификата: curl не примет сертификат, выписанный не на это имя', 'A certificate error: curl does not accept a certificate issued for another name') },
        { id: '404', text: bi('Код 404: ответит ingress тенанта', 'The code 404: the tenant’s ingress responds') },
        { id: '503', text: bi('Код 503: ответит ingress-nginx кластера front', 'The 503 response: the ingress-nginx of the front cluster responds') },
        { id: '200', text: bi('Страницу с кодом 200: платформа подставит свой сертификат', 'The page with 200: the platform puts in its own certificate') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'nocert' && c.on,
      resolve: (frames) => String(frames[frames.length - 1].state.plainCode),
      why: bi('Расшифровывает поток ingress-nginx кластера front, и без секрета `front-tls` он предъявляет встроенный Fake Certificate, который curl без -k не принимает. Так же выглядит сбой, когда имени нет в `hosts`. Различает их ключ -k, ведь без сертификата curl с -k получит страницу с кодом 200, а без имени в списке получит 404 от ingress тенанта.', 'The ingress-nginx of the front cluster decrypts the stream, and without the `front-tls` secret it shows its built-in Fake Certificate, which curl does not accept without -k. A missing name in `hosts` looks the same. The -k flag tells them apart, because without a certificate curl with -k gets the page with 200, while without the name in the list it gets 404 from the tenant’s ingress.'),
    },
    {
      id: 'wronghost',
      prompt: bi('Имени фронтенда нет в списке `addons.ingressNginx.hosts` кластера front, всё остальное осталось как было. Что напечатает curl без ключа -k?', 'The frontend’s name is missing from `addons.ingressNginx.hosts` of the front cluster, and nothing else changed. What will curl print without -k?'),
      options: [
        { id: 'tls', text: bi('Ошибку сертификата', 'A certificate error') },
        { id: '404', text: bi('Код 404 от ingress тенанта', 'The code 404 from the tenant’s ingress') },
        { id: '503', text: bi('Код 503 от ingress-nginx кластера front', 'The 503 response from the ingress-nginx of the front cluster') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'wronghost' && c.on && String(p.scheme) !== 'http',
      resolve: (frames) => String(frames[frames.length - 1].state.plainCode),
      why: bi('Правила passthrough для имени нет, поэтому ingress тенанта сам завершает TLS и предъявляет свой сертификат по умолчанию, выписанный не на это имя. curl без -k останавливается на нём, а код 404 этот контроллер вернёт только запросу с -k. Без -k этот сбой не отличить от сертификата, не выпущенного в кластере front, а с -k он даёт 404 там, где тот дал бы 200.', 'There is no passthrough rule for the name, so the tenant’s ingress ends TLS itself and shows its default certificate, issued for another name. curl without -k stops there, and this controller returns 404 only to a request with -k. Without -k this failure cannot be told from a certificate never issued in the front cluster, and with -k it gives 404 where that one would give 200.'),
    },
    {
      id: 'nopods',
      prompt: bi('Deployment web в кластере front уменьшили до нуля подов, всё остальное осталось как было. Что напечатает curl по адресу фронтенда?', 'Deployment web in the front cluster was scaled down to zero pods, and nothing else changed. What will curl print for the frontend’s address?'),
      options: [
        { id: '503', text: bi('Код 503: ответит ingress-nginx кластера front', 'The 503 response: the ingress-nginx of the front cluster responds') },
        { id: '404', text: bi('Код 404: ответит ingress тенанта', 'The code 404: the tenant’s ingress responds') },
        { id: 'tls', text: bi('Ошибку сертификата: расшифровывать запрос будет некому', 'A certificate error: nobody will decrypt the request') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'nopods' && c.on,
      resolve: (frames) => String(frames[frames.length - 1].state.code),
      why: bi('Поды Deployment `web` за TLS не отвечают: расшифровывает запрос ingress-nginx кластера front, и он работает. Он находит правило Ingress `web`, но у Service нет готовых подов, поэтому отвечает сам кодом 503.', 'The pods of Deployment `web` do not handle TLS: the ingress-nginx of the front cluster decrypts the request, and it works. It finds the rule of Ingress `web`, but the Service has no ready pods, so the controller responds with a 503 itself.'),
    },
    {
      id: 'lbmode',
      prompt: bi(`Кластер front перевели из режима Proxied в LoadBalancer, а тестировщик открывает прежнее имя ${HOST}. Что получит curl с ключом -k?`, `The front cluster was switched from Proxied to LoadBalancer mode, and the tester opens the same name ${HOST}. What will curl with -k get?`),
      options: [
        { id: '404', text: bi('Код 404 от ingress тенанта', 'The code 404 from the tenant’s ingress') },
        { id: '200', text: bi('Страницу фронтенда с кодом 200 через новый адрес', 'The frontend’s page with 200 through the new address') },
        { id: '503', text: bi('Код 503 от ingress-nginx кластера front', 'The 503 response from the ingress-nginx of the front cluster') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'lbmode' && c.on,
      resolve: (frames) => String(frames[frames.length - 1].state.code),
      why: bi(`Имя в sslip.io содержит адрес ${NAMES.ingressIp}, поэтому запрос по-прежнему приходит в ingress тенанта. В режиме LoadBalancer чарт не создаёт там правила для кластера front, и контроллер отвечает 404. Новый адрес ${NAMES.lbIp} нужно связать с именем отдельно.`, `The sslip.io name holds the address ${NAMES.ingressIp}, so the request still arrives at the tenant’s ingress. In LoadBalancer mode the chart creates no rule for the front cluster there, so the controller returns 404. The new address ${NAMES.lbIp} has to be tied to a name separately.`),
    },
  ],
  cards: {
    browser: card(bi('curl тестировщика', 'The tester’s curl'), ['Клиент, который открывает фронтенд по имени. curl сначала спрашивает DNS, потом открывает соединение с полученным адресом и проверяет сертификат сервера.', 'The client that opens the frontend by name. curl first asks DNS, then opens a connection to the address it got and checks the server’s certificate.'], ['Этим клиентом пользуется тестировщик или посетитель сайта.', 'A tester or a visitor of the site uses this client.'], `curl -v https://${HOST}/`),
    dns: card('sslip.io', ['Сервис DNS, который отвечает адресом, записанным в самом имени: любое имя внутри 192-168-100-201.sslip.io превращается в 192.168.100.201. Так устроены имена тенантов на учебной платформе, а в рабочей установке вместо sslip.io стоит своя зона DNS.', 'A DNS service that responds with the address written in the name: any name inside 192-168-100-201.sslip.io turns into 192.168.100.201. That is how tenant names work on the training platform; a production install uses a DNS zone of its own instead.'], ['Платформа задаёт корневое имя, тенант получает поддомен.', 'The platform sets the root name, and a tenant gets a subdomain.'], `dig +short ${HOST}`),
    metallb: card(bi('Адрес MetalLB', 'MetalLB address'), ['Внешний адрес контроллера ingress, который MetalLB выдал из пула платформы. В режиме L2 на запросы ARP за этот адрес отвечает один узел, и при его отказе адрес переходит к другому узлу.', 'The external address of the ingress controller that MetalLB gave from the platform’s pool. In L2 mode one node responds to ARP requests for this address, and when that node fails, the address moves to another node.'], ['Администратор платформы задаёт пул адресов MetalLB.', 'The platform administrator sets MetalLB’s address pool.'], 'kubectl get svc -n tenant-root root-ingress-controller'),
    tingress: card(bi('Контроллер ingress тенанта', 'Tenant ingress controller'), ['Контроллер ingress-nginx, через который тенант academy публикует сайты; своего у academy нет, поэтому работает контроллер tenant-root. Для кластера front в режиме Proxied у него есть правило `kubernetes-front-ingress-nginx` с ssl-passthrough: поток на имена из `hosts` идёт дальше нерасшифрованным.', 'The ingress-nginx controller through which the academy tenant publishes its sites; academy has none of its own, so tenant-root’s controller handles the request. For the front cluster in Proxied mode it holds the `kubernetes-front-ingress-nginx` rule with ssl-passthrough: the stream for the names in `hosts` goes on undecrypted.'], ['Контроллер ставит платформа, а правило для кластера front создаёт чарт приложения Kubernetes.', 'The platform installs the controller, and the Kubernetes application’s chart creates the rule for the front cluster.'], 'kubectl get ingress -n tenant-academy'),
    proxy: card('kubernetes-front-ingress-nginx', ['Service в пространстве имён `tenant-academy`, который ведёт на порты 30000 (HTTP) и 30001 (HTTPS) рабочих узлов кластера front с меткой `node-role.kubernetes.io/ingress-nginx`. В режиме LoadBalancer вместо него работает Service типа LoadBalancer со своим адресом из пула.', 'A Service in the `tenant-academy` namespace that points to ports 30000 (HTTP) and 30001 (HTTPS) of the workers of the front cluster labeled `node-role.kubernetes.io/ingress-nginx`. In LoadBalancer mode a LoadBalancer Service with its own address from the pool works instead.'], ['Этот Service создаёт чарт приложения Kubernetes, когда у кластера включено дополнение ingress-nginx.', 'The Kubernetes application’s chart creates this Service when the cluster’s ingress-nginx addon is on.'], 'kubectl get svc -n tenant-academy kubernetes-front-ingress-nginx'),
    fingress: card(bi('ingress-nginx кластера front', 'ingress-nginx of the front cluster'), ['Контроллер ingress внутри кластера тенанта. Он работает как DaemonSet на узлах с ролью ingress-nginx, расшифровывает поток сертификатом из секрета, указанного в Ingress, и направляет запросы по правилам Ingress.', 'The ingress controller inside the tenant cluster. It runs as a DaemonSet on the nodes with the role ingress-nginx, decrypts the stream with the certificate from the secret the Ingress names, and routes requests by the Ingress rules.'], ['Контроллер ставит дополнение `addons.ingressNginx` кластера, а сертификат выдаёт cert-manager, который ставит дополнение `addons.certManager`.', 'The cluster’s addon `addons.ingressNginx` installs the controller, and cert-manager, installed by the addon `addons.certManager`, issues the certificate.'], 'kubectl --context front get pods -n cozy-ingress-nginx'),
    route: card('Ingress web', ['Правило в кластере front: запросы к имени фронтенда идут в Service `web` на порт 80, а раздел `tls` называет секрет с сертификатом. Если у Service нет готовых подов, контроллер отвечает 503.', 'A rule in the front cluster: requests for the frontend’s name go to the `web` Service on port 80, and the `tls` section names the secret with the certificate. When the Service has no ready pods, the controller returns 503.'], ['Это правило пишет команда «Заказы» в своём кластере.', 'The Orders team writes this rule in its own cluster.'], 'kubectl --context front get ingress,svc,endpointslices'),
    pods: card('Deployment web', ['Фронтенд команды «Заказы». Каждый под отдаёт страницу, а Service `web` распределяет запросы между готовыми подами.', 'The frontend of the Orders team. Each pod serves the page, and the `web` Service spreads requests over the ready pods.'], ['Этот Deployment создаёт и масштабирует команда «Заказы».', 'The Orders team creates and scales this Deployment.'], 'kubectl --context front get pods -l app=web'),
    'pod-0': card(PODS[0], ['Под Deployment `web`, который в этом прогоне ответил на запрос.', 'The pod of Deployment `web` that responded to the request in this run.'], ['Этот под создал контроллер ReplicaSet кластера front.', 'The ReplicaSet controller of the front cluster created this pod.'], 'kubectl --context front get pods -l app=web'),
    'pod-1': card(PODS[1], ['Ещё один под Deployment `web`, готовый принимать запросы.', 'Another pod of Deployment `web`, ready to take requests.'], ['Этот под создал контроллер ReplicaSet кластера front.', 'The ReplicaSet controller of the front cluster created this pod.'], 'kubectl --context front get pods -l app=web'),
    'pod-2': card(PODS[2], ['Третий под Deployment `web`, готовый принимать запросы.', 'The third pod of Deployment `web`, ready to take requests.'], ['Этот под создал контроллер ReplicaSet кластера front.', 'The ReplicaSet controller of the front cluster created this pod.'], 'kubectl --context front get pods -l app=web'),
  },
  size: (narrow) => layoutOf(narrow).size,
  // A break shows the step where the request stopped; a knob shows its effect.
  jump(c, frames) {
    if (c.kind === 'break' && c.on) {
      const i = frames.findIndex((f) => f.stop);
      return i >= 0 ? i : undefined;
    }
    if (c.kind === 'param' && c.id === 'replicas') return frames.findIndex((f) => f.id === 'route');
    if (c.kind === 'param' && c.id === 'scheme') return c.value === 'http' ? frames.findIndex((f) => f.id === 'redirect' || f.id === 'no-rule') : undefined;
    return undefined;
  },
  done: bi('Запрос дошёл до пода и вернулся. Теперь начните адрес с http:// или включите по очереди поломки в разделе «Сломать».', 'The request reached a pod and came back. Now start the address with http:// or switch on the failure scenarios one by one under “Break it”.'),
  // The completion line names where the request stopped and what curl printed there.
  doneFor(frames) {
    const s = frames[frames.length - 1].state;
    if (!s.stop) return null;
    if (s.code === '503') return { ok: false, text: bi('Запрос остановился у Service `web` без подов, и ingress-nginx кластера front ответил кодом 503. Верните поды, и запрос снова дойдёт до пода.', 'The request stopped at the `web` Service with no pods, and the ingress-nginx of the front cluster returned 503. Bring the pods back, and the request reaches a pod again.') };
    if (s.code === 'tls') return { ok: false, text: bi('Запрос остановился на расшифровке в кластере front: без секрета `front-tls` curl без ключа -k получает ошибку сертификата, а с ключом -k получает 200.', 'The request stopped at decryption in the front cluster: without the `front-tls` secret curl without -k gets a certificate error, and with -k it gets 200.') };
    if (s.lb) return { ok: false, text: bi(`Запрос остановился в ingress тенанта, потому что имя по-прежнему ведёт к ${NAMES.ingressIp}, а правила для кластера front там больше нет. Новый адрес ${NAMES.lbIp} нужно связать с именем.`, `The request stopped in the tenant’s ingress, because the name still points to ${NAMES.ingressIp}, and there is no rule for the front cluster there any more. The new address ${NAMES.lbIp} has to be tied to a name.`) };
    return { ok: false, text: bi('Запрос остановился в ingress тенанта: curl без ключа -k получил ошибку сертификата, а с ключом -k получил 404. Добавьте имя фронтенда в `addons.ingressNginx.hosts`.', 'The request stopped in the tenant’s ingress: curl without -k got a certificate error, and with -k it got 404. Add the frontend’s name to `addons.ingressNginx.hosts`.') };
  },
  cardUnderStage: true,
  compactPhone: true,
  scrollOnPhone: true,
  run: requestRun,
  draw: (g, f, v) => draw(g, f, v),
  below(f) {
    const s = f.state;
    // On a stop the block «Остановилось» already prints what curl printed.
    if (!s.curl.length || f.stop) return null;
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что напечатает curl', 'What curl prints'))), h('pre.dx-term.dx-wrap', {}, s.curl.join('\n')));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'replicas') return bi(`Теперь у Service \`web\` ${last.pods} ${last.pods === 1 ? 'готовый под' : 'готовых пода'}, а путь запроса не изменился: контроллер выбирает один под из готовых.`, `The \`web\` Service now has ${last.pods} ready pod${last.pods === 1 ? '' : 's'}, and the request path did not change: the controller picks one of the ready pods.`);
    // With a break on, the request may stop before cluster front: then the line says where it stopped, as the last frame does.
    if (c.kind === 'param' && c.id === 'scheme' && last.stop === 'tingress') return c.value === 'http'
      ? bi(`Запрос по HTTP идёт открытым текстом, но до кластера front не доходит, и curl получает ${last.code === 'tls' ? 'ошибку сертификата' : `код ${last.code}`}.`, `An HTTP request goes in plain text but does not reach the front cluster, and curl gets ${last.code === 'tls' ? 'a certificate error' : `the code ${last.code}`}.`)
      : bi('Запрос снова идёт по HTTPS, но останавливается там же, где и раньше.', 'The request goes over HTTPS again but stops where it stopped before.');
    if (c.kind === 'param' && c.id === 'scheme') return c.value === 'http'
      ? bi('Запрос по HTTP идёт открытым текстом, и кластер front отвечает на него кодом 308, после чего curl с ключом -L, как и браузер, повторяет запрос по HTTPS.', 'An HTTP request goes in plain text, and the front cluster responds with 308, after which curl with -L, like a browser, repeats the request over HTTPS.')
      : bi('Запрос снова идёт по HTTPS: зашифрованным от curl до ingress-nginx кластера front.', 'The request goes over HTTPS again: encrypted from curl to the ingress-nginx of the front cluster.');
    if (c.kind === 'break' && c.on) {
      const code = last.code === 'tls' ? bi('ошибку сертификата', 'a certificate error') : bi(`код ${last.code}`, `the code ${last.code}`);
      if (last.plainCode === 'tls' && last.code !== 'tls') return bi(`Запрос теперь останавливается раньше: curl без ключа -k получает ошибку сертификата, а с ключом -k — ${code.ru}.`, `The request now stops earlier: curl without -k gets a certificate error, and with -k ${code.en}.`);
      return bi(`Запрос теперь останавливается раньше, и curl получает ${code.ru}.`, `The request now stops earlier, and curl gets ${code.en}.`);
    }
    return null;
  },
};

// `draw` needs the scene for its cards; keep one reference.
const scene = requestScene;
