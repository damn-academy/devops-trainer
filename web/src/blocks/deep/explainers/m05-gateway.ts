// deep.gateway — «Розетки Gateway». The platform team installs a panel of
// sockets (a Gateway with its listener) made by one manufacturer (the
// GatewayClass and its controller); application teams plug their routes into
// it from their own namespaces. A plug works only if the socket lets plugs
// from that namespace in (allowedRoutes → Accepted) and if its cord reaches a
// real Service (backendRefs → ResolvedRefs). A request envelope with a Host
// header then travels from the browser through the socket and the matching
// plug to a pod. Three breaks: no controller for the class, a route pointing
// at a wrong gateway, a backend that does not exist.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import { el, envelope, line, mover, rect, text, type Frame, type Params, type Pt, type Scene } from './kit';

export const GW_IP = '192.168.56.240';
type Team = 'shop' | 'blog';
type Spot = 'browser' | 'gw' | 'shop' | 'blog' | 'svc-shop' | 'svc-blog';

export interface RouteState {
  accepted: boolean;
  resolved: boolean;
  why: string;
}

export interface GState {
  programmed: boolean;
  routes: Record<Team, RouteState>;
  at: Spot | null;
  from?: Spot;
  /** The route that matched the request, once the proxy compared the Host. */
  hit: Team | null;
  status: number | null;
  answer: string;
}

const HOSTS: Record<Team, string> = { shop: 'shop.example', blog: 'blog.example' };

/** Conditions of both routes and the Gateway, as the controller would write them. */
export function gatewayStatus(p: Params, broken: Set<string>): { programmed: boolean; routes: Record<Team, RouteState> } {
  const programmed = !broken.has('noclass');
  const route = (team: Team): RouteState => {
    if (!programmed) return { accepted: false, resolved: false, why: 'Pending' };
    if (team === 'shop' && broken.has('parent')) return { accepted: false, resolved: false, why: 'NoParent' };
    const allowed = p.allowed === 'All' || (p.allowed === 'shop' && team === 'shop');
    if (!allowed) return { accepted: false, resolved: team !== 'shop' || !broken.has('backend'), why: 'NotAllowedByListeners' };
    if (team === 'shop' && broken.has('backend')) return { accepted: true, resolved: false, why: 'BackendNotFound' };
    return { accepted: true, resolved: true, why: 'Accepted' };
  };
  return { programmed, routes: { shop: route('shop'), blog: route('blog') } };
}

const cap = (ru: string, en: string): Bi => bi(ru, en);

export function gatewayRun(p: Params, broken: Set<string>): Frame<GState>[] {
  const st = gatewayStatus(p, broken);
  const host = String(p.host);
  const team: Team | null = host === HOSTS.shop ? 'shop' : host === HOSTS.blog ? 'blog' : null;
  const base: GState = { ...st, at: null, hit: null, status: null, answer: '' };
  const out: Frame<GState>[] = [];
  const push = (id: string, caption: Bi, focus: string, patch: Partial<GState> = {}, stop?: Frame<GState>['stop']) =>
    out.push({ id, caption, focus, state: { ...base, ...(out.length ? out[out.length - 1].state : {}), ...patch }, ...(stop ? { stop } : {}) });

  if (!st.programmed) {
    push('class', cap(
      'Класс шлюзов `traefik` называет контроллер `traefik.io/gateway-controller`, но такой программы в кластере нет. Класс никто не принял, и розетки по нему никто не собрал.',
      'The gateway class `traefik` names the controller `traefik.io/gateway-controller`, but no such program runs in the cluster. Nobody accepted the class, and nobody built sockets from it.',
    ), 'class');
    push('gw', cap(
      'Gateway остаётся без адреса: условие `Programmed` не выставлено, и браузеру некуда отправить запрос.',
      'The Gateway stays without an address: the condition `Programmed` is not set, and the browser has nowhere to send the request.',
    ), 'gw', {}, { tool: `$ kubectl get gateway -n traefik\nNAME              CLASS     ADDRESS   PROGRAMMED   AGE\ntraefik-gateway   traefik             Unknown      2m`, note: cap('Контроллер класса не установлен: Gateway не получил адреса.', 'The class’s controller is not installed: the Gateway got no address.') });
    return out;
  }
  push('class', cap(
    'Класс шлюзов `traefik` — производитель розеток: он называет контроллер `traefik.io/gateway-controller`, и контроллер принял класс. Класс ставит администратор кластера вместе с самим контроллером.',
    'The gateway class `traefik` is the socket manufacturer: it names the controller `traefik.io/gateway-controller`, and the controller accepted the class. The cluster administrator installs the class together with the controller itself.',
  ), 'class');
  push('gw', cap(
    `Команда платформы поставила Gateway \`traefik-gateway\` в пространстве имён \`traefik\`. Его слушатель — розетка на порту 80, а адрес \`${GW_IP}\` выдал MetalLB. Контроллер настроил прокси и выставил \`Programmed=True\`.`,
    `The platform team set up Gateway \`traefik-gateway\` in namespace \`traefik\`. Its listener is a socket on port 80, and MetalLB gave the address \`${GW_IP}\`. The controller configured the proxy and set \`Programmed=True\`.`,
  ), 'listener');
  const r = st.routes.shop;
  push('plug', r.why === 'NoParent'
    ? cap('Маршрут `shop` в `parentRefs` называет шлюз `traefik-gw`, которого нет. Вилка висит в воздухе: ни один шлюз не взял маршрут, и в его `status` пусто.', 'Route `shop` names gateway `traefik-gw` in its `parentRefs`, and there is no such gateway. The plug hangs in the air: no gateway took the route, and its `status` is empty.')
    : r.accepted
      ? cap(`Команда магазина вставила маршрут \`shop\` из своего пространства имён: \`parentRefs\` называет \`traefik-gateway\`, а слушатель пускает маршруты из ${p.allowed === 'All' ? 'всех пространств имён' : 'пространства имён `shop`'}. Шлюз выставил маршруту \`Accepted=True\`.`, `The shop team plugged in route \`shop\` from its own namespace: \`parentRefs\` names \`traefik-gateway\`, and the listener lets in routes from ${p.allowed === 'All' ? 'all namespaces' : 'namespace `shop`'}. The gateway set \`Accepted=True\` on the route.`)
      : cap('Маршрут `shop` называет `traefik-gateway`, но слушатель пускает маршруты только из своего пространства имён `traefik`. Розетка не приняла вилку: `Accepted=False`, причина `NotAllowedByListeners`.', 'Route `shop` names `traefik-gateway`, but the listener lets in routes only from its own namespace `traefik`. The socket refused the plug: `Accepted=False`, reason `NotAllowedByListeners`.'),
  'route-shop');
  push('refs', r.why === 'BackendNotFound'
    ? cap('Шнур маршрута `shop` ведёт к сервису `shop-web`, а в пространстве имён `shop` есть только `web`. Шлюз выставил `ResolvedRefs=False` с причиной `BackendNotFound`.', 'The cord of route `shop` leads to Service `shop-web`, while namespace `shop` has only `web`. The gateway set `ResolvedRefs=False` with reason `BackendNotFound`.')
    : cap('Шнур маршрута `shop` ведёт к сервису `web` в том же пространстве имён, и сервис существует: `ResolvedRefs=True`. Маршрут `blog` устроен так же для блога.', 'The cord of route `shop` leads to Service `web` in the same namespace, and the Service exists: `ResolvedRefs=True`. Route `blog` is built the same way for the blog.'),
  'svc-shop');
  push('req', cap(
    `Браузер отправляет запрос на \`${GW_IP}:80\` с заголовком \`Host: ${host}\`. Адрес у всех сайтов один, а различает их только имя в заголовке.`,
    `The browser sends a request to \`${GW_IP}:80\` with the header \`Host: ${host}\`. All sites share one address, and only the name in the header tells them apart.`,
  ), 'browser', { at: 'gw', from: 'browser' });
  const usable = team && st.routes[team].accepted;
  if (!usable) {
    push('match', team
      ? cap(`Прокси сравнивает \`${host}\` с именами принятых маршрутов. Маршрут для этого имени есть, но шлюз его не принял, поэтому прокси о нём не знает и отвечает 404.`, `The proxy compares \`${host}\` with the names of the accepted routes. A route for this name exists, but the gateway did not accept it, so the proxy knows nothing about it and answers 404.`)
      : cap(`Прокси сравнивает \`${host}\` с именами принятых маршрутов и не находит такого имени. Запрос не подходит ни к одной вилке, ответ 404.`, `The proxy compares \`${host}\` with the names of the accepted routes and finds no such name. The request fits no plug; the answer is 404.`),
    'gw', { status: 404, answer: '404 page not found' }, { tool: `$ curl -s -o /dev/null -w '%{http_code}\\n' -H 'Host: ${host}' http://${GW_IP}/\n404`, note: cap('Ни один принятый маршрут не подходит к имени из заголовка Host.', 'No accepted route fits the name from the Host header.') });
    return out;
  }
  push('match', cap(
    `Прокси нашёл принятый маршрут \`${team}\` с именем \`${host}\` и передаёт запрос по его шнуру к сервису \`web\` в пространстве имён \`${team}\`.`,
    `The proxy found the accepted route \`${team}\` with the name \`${host}\` and passes the request along its cord to Service \`web\` in namespace \`${team}\`.`,
  ), `route-${team}`, { at: team!, from: 'gw', hit: team });
  if (!st.routes[team!].resolved) {
    push('backend', cap('Маршрут принят, но шнур никуда не ведёт: сервиса `shop-web` нет. Прокси отвечает ошибкой 500, а в `status` маршрута ответ уже был: `ResolvedRefs=False`.', 'The route is accepted, but its cord leads nowhere: there is no Service `shop-web`. The proxy answers with error 500, and the route’s `status` had already said so: `ResolvedRefs=False`.'),
      'route-shop', { status: 500, answer: 'Internal Server Error' }, { tool: `$ curl -s -o /dev/null -w '%{http_code}\\n' -H 'Host: ${host}' http://${GW_IP}/\n500`, note: cap('Маршрут ссылается на сервис, которого нет.', 'The route refers to a Service that does not exist.') });
    return out;
  }
  push('pod', cap(
    `Прокси не обращается к ClusterIP сервиса \`web\`: он берёт адреса подов из EndpointSlice этого сервиса и отправляет запрос прямо одному из подов. Под ответил: \`200\`, \`Hello from web-…\`. ${team === 'blog' ? 'Версия 1.1: это блог, а не магазин.' : 'Версия 1.0: это магазин.'}`,
    `The proxy does not go to the ClusterIP of Service \`web\`: it takes the pod addresses from this Service’s EndpointSlice and sends the request straight to one of the pods. The pod answered: \`200\`, \`Hello from web-…\`. ${team === 'blog' ? 'Version 1.1: this is the blog, not the shop.' : 'Version 1.0: this is the shop.'}`,
  ), `svc-${team}`, { at: `svc-${team}` as Spot, from: team!, status: 200, answer: `Hello from web-… version ${team === 'blog' ? '1.1' : '1.0'}` });
  return out;
}

// ── drawing ─────────────────────────────────────────────────────────────

const POS: Record<Spot, Pt> = { browser: [80, 230], gw: [270, 230], shop: [505, 135], blog: [505, 285], 'svc-shop': [680, 135], 'svc-blog': [680, 285] };
const SOCKET: Pt = [345, 230];

function draw(g: SVGGElement, f: Frame<GState>, v: { animate: boolean; p: Params }) {
  const s = f.state;
  const add = (...xs: SVGElement[]) => xs.forEach((x) => g.append(x));
  // roles
  add(text(270, 112, t(bi('команда платформы', 'platform team')), 'dx-small dx-muted', 0, 'middle'));
  add(text(590, 28, t(bi('команды приложений', 'application teams')), 'dx-small dx-muted', 0, 'middle'));
  // class
  g.append(el('class', scene, '', rect(20, 20, 220, 56, s.programmed ? 'box box-ok' : 'box box-err'),
    text(130, 42, 'GatewayClass traefik', 'dx-mono dx-small', 0, 'middle'),
    text(130, 60, s.programmed ? 'ACCEPTED True' : t(bi('контроллера нет', 'no controller')), s.programmed ? 'dx-small dx-okt' : 'dx-small dx-errt', 0, 'middle')));
  add(line([130, 76], [270, 120], 'wire-dash'));
  // browser
  g.append(el('browser', scene, '', rect(20, 200, 120, 60, 'box'), text(80, 224, t(bi('браузер', 'browser')), 'dx-small', 0, 'middle'), text(80, 242, `Host: ${v.p.host}`, 'dx-mono dx-small dx-muted', 0, 'middle')));
  // gateway with the socket
  g.append(el('gw', scene, '', rect(195, 125, 155, 210, s.programmed ? 'box box-ns' : 'box box-err'),
    text(272, 145, 'Gateway', 'dx-small', 0, 'middle'), text(272, 160, 'traefik-gateway', 'dx-mono dx-small', 0, 'middle'),
    text(272, 320, s.programmed ? GW_IP : t(bi('нет адреса', 'no address')), s.programmed ? 'dx-mono dx-small' : 'dx-small dx-errt', 0, 'middle')));
  const allowed = String(v.p.allowed);
  g.append(el('listener', scene, '', rect(220, 185, 125, 90, 'chip'),
    text(282, 203, 'listener http :80', 'dx-mono dx-small', 0, 'middle'),
    text(282, 221, 'allowedRoutes:', 'dx-mono dx-small dx-muted', 0, 'middle'),
    text(282, 237, allowed === 'All' ? 'from: All' : allowed === 'shop' ? 'from: Selector shop' : 'from: Same', 'dx-mono dx-small', 0, 'middle'),
    s.programmed && text(282, 262, t(bi('розетка', 'socket')), 'dx-small dx-muted', 0, 'middle')));
  add(line([140, 230], [195, 230], 'wire'));
  // routes (plugs) and their services (cords)
  for (const team of ['shop', 'blog'] as Team[]) {
    const [x, y] = POS[team];
    const r = s.routes[team];
    const cls = !s.programmed ? 'box pale' : r.accepted && r.resolved ? 'box box-ok' : r.accepted ? 'box box-warn' : 'box box-err';
    add(line(SOCKET, [x - 75, y], r.accepted ? 'wire' : 'wire-err'));
    g.append(el(`route-${team}`, scene, '', rect(x - 75, y - 40, 150, 80, cls),
      text(x, y - 22, `HTTPRoute ${team}`, 'dx-mono dx-small', 0, 'middle'),
      text(x, y - 6, `ns ${team} · ${HOSTS[team]}`, 'dx-mono dx-small dx-muted', 0, 'middle'),
      text(x, y + 12, `Accepted ${r.accepted ? 'True' : 'False'}`, r.accepted ? 'dx-mono dx-small dx-okt' : 'dx-mono dx-small dx-errt', 0, 'middle'),
      text(x, y + 28, `ResolvedRefs ${r.resolved ? 'True' : 'False'}`, r.resolved ? 'dx-mono dx-small dx-okt' : 'dx-mono dx-small dx-errt', 0, 'middle')));
    const [sx, sy] = POS[`svc-${team}` as Spot];
    const missing = team === 'shop' && r.why === 'BackendNotFound';
    add(line([x + 75, y], [sx - 55, sy], missing ? 'wire-err' : 'wire-thin'));
    g.append(el(`svc-${team}`, scene, '', rect(sx - 55, sy - 30, 110, 60, missing ? 'box box-err' : 'box'),
      text(sx, sy - 8, missing ? 'shop-web ?' : 'Service web', 'dx-mono dx-small', 0, 'middle'),
      text(sx, sy + 10, team === 'blog' ? 'v1.1' : 'v1.0', 'dx-mono dx-small dx-muted', 0, 'middle')));
  }
  // the request envelope
  if (s.at) {
    const to: Pt = s.at === 'gw' ? [272, 290] : [POS[s.at][0], POS[s.at][1] + (s.at.startsWith('svc') ? 52 : 58)];
    const from = s.from ? ([POS[s.from][0], POS[s.from][1] + 50] as Pt) : undefined;
    g.append(mover(from, to, { narrow: false, p: v.p, animate: v.animate }, envelope([`Host: ${v.p.host}`, s.status ? `→ ${s.status}` : `→ ${GW_IP}:80`], s.status === 200 ? 'ok' : s.status ? 'kill' : '', 128)));
  }
}

export const gatewayScene: Scene<GState> = {
  id: 'deep.gateway',
  title: bi('Розетки Gateway', 'Gateway sockets'),
  summary: bi(
    'Шлюз — щиток с розетками, который ставит команда платформы. Команды приложений вставляют в него свои маршруты из своих пространств имён. Вилка работает, если розетка пускает маршруты из этого пространства имён и если шнур ведёт к существующему сервису.',
    'A gateway is a panel of sockets the platform team installs. Application teams plug their routes into it from their own namespaces. A plug works if the socket lets in routes from that namespace and if its cord leads to an existing Service.',
  ),
  legend: [
    { cls: 'sw-ns', text: bi('Gateway и его слушатель: розетка, которую держит команда платформы', 'The Gateway and its listener: the socket the platform team owns') },
    { cls: 'sw-env', text: bi('Запрос браузера с заголовком Host', 'The browser’s request with its Host header') },
    { cls: 'sw-kill', text: bi('Красная рамка: условие в status ложно', 'Red frame: a condition in status is false') },
  ],
  knobs: [
    {
      id: 'host',
      label: bi('Какое имя браузер пишет в заголовке Host', 'The name the browser writes in the Host header'),
      kind: 'choice',
      default: 'shop.example',
      group: bi('Запрос', 'The request'),
      options: [
        { id: 'shop.example', label: bi('shop.example, магазин', 'shop.example, the shop') },
        { id: 'blog.example', label: bi('blog.example, блог', 'blog.example, the blog') },
        { id: 'other.example', label: bi('other.example, такого сайта нет', 'other.example, no such site') },
      ],
    },
    {
      id: 'allowed',
      label: bi('Из каких пространств имён слушатель пускает маршруты (allowedRoutes)', 'Which namespaces the listener lets routes in from (allowedRoutes)'),
      kind: 'choice',
      default: 'All',
      group: bi('Gateway', 'The Gateway'),
      options: [
        { id: 'All', label: bi('из всех, так открывают общий шлюз', 'all, the way a shared gateway is opened') },
        { id: 'shop', label: bi('только из shop', 'only shop') },
        { id: 'Same', label: bi('только из своего, traefik (по умолчанию)', 'only its own, traefik (the default)') },
      ],
    },
  ],
  breaks: [
    { id: 'noclass', label: bi('Контроллер класса traefik не установлен', 'The controller of class traefik is not installed') },
    { id: 'parent', label: bi('Маршрут shop ссылается на шлюз traefik-gw, которого нет', 'Route shop refers to gateway traefik-gw, which does not exist') },
    { id: 'backend', label: bi('Маршрут shop ведёт к сервису shop-web, которого нет', 'Route shop leads to Service shop-web, which does not exist') },
  ],
  asks: [
    {
      id: 'same',
      prompt: bi('Слушатель будет пускать маршруты только из своего пространства имён `traefik`. Что станет с маршрутом `shop` из пространства имён `shop`?', 'The listener will let in routes only from its own namespace `traefik`. What happens to route `shop` from namespace `shop`?'),
      options: [
        { id: 'kept', text: bi('Останется принятым: он ведь называет этот шлюз в parentRefs', 'It stays accepted: it names this gateway in parentRefs') },
        { id: 'refused', text: bi('Шлюз его не примет, и магазин начнёт отвечать 404', 'The gateway refuses it, and the shop starts answering 404') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'allowed' && c.value === 'Same',
      resolve: (frames) => (frames[frames.length - 1].state.routes.shop.accepted ? 'kept' : 'refused'),
      why: bi('Подключение двустороннее: маршрут называет шлюз, а шлюз решает, пускать ли маршруты из этого пространства имён. Так команда платформы ограничивает, кто может публиковать сайты на её адресе.', 'The attachment works both ways: the route names the gateway, and the gateway decides whether to let in routes from that namespace. This way the platform team limits who may publish sites on its address.'),
    },
  ],
  cards: {
    class: { title: 'GatewayClass', what: bi('Класс шлюзов называет контроллер, который будет собирать шлюзы этого класса. Это производитель розеток: Traefik, Envoy Gateway, Cilium и другие ставят свой класс.', 'A gateway class names the controller that builds gateways of this class. It is the socket manufacturer: Traefik, Envoy Gateway, Cilium and others install their own class.'), who: bi('Администратор кластера вместе с контроллером.', 'The cluster administrator, together with the controller.'), see: 'kubectl get gatewayclass' },
    gw: { title: 'Gateway', what: bi('Шлюз — точка входа с адресом и слушателями. Контроллер настраивает по нему прокси и выставляет условие `Programmed`, когда прокси готов.', 'A gateway is an entry point with an address and listeners. The controller configures a proxy from it and sets the condition `Programmed` when the proxy is ready.'), who: bi('Команда платформы.', 'The platform team.'), see: 'kubectl get gateway -A' },
    listener: { title: bi('Слушатель', 'Listener'), what: bi('Слушатель — розетка шлюза: протокол, порт и, при желании, имя хоста. Поле `allowedRoutes` говорит, из каких пространств имён можно вставлять в него маршруты. По умолчанию это `from: Same`, то есть только своё пространство имён шлюза, поэтому общий шлюз открывают для других команд явно.', 'A listener is the gateway’s socket: protocol, port and optionally a host name. The field `allowedRoutes` says from which namespaces routes may be plugged into it. The default is `from: Same`, only the gateway’s own namespace, so a shared gateway is opened to other teams explicitly.'), who: bi('Команда платформы, в описании Gateway.', 'The platform team, in the Gateway’s spec.'), see: 'kubectl -n traefik get gateway traefik-gateway -o yaml' },
    browser: { title: bi('Браузер', 'Browser'), what: bi('Клиент вне кластера. Он знает адрес шлюза и пишет имя сайта в заголовок `Host`.', 'A client outside the cluster. It knows the gateway’s address and writes the site’s name into the `Host` header.'), who: bi('Пользователь.', 'The user.'), see: `curl -H 'Host: shop.example' http://${GW_IP}/` },
    'route-shop': { title: 'HTTPRoute shop', what: bi('Маршрут магазина: имя `shop.example`, шлюз в `parentRefs` и сервис в `backendRefs`. Шлюз пишет в его `status` условия `Accepted` и `ResolvedRefs`.', 'The shop’s route: the name `shop.example`, the gateway in `parentRefs` and the Service in `backendRefs`. The gateway writes the conditions `Accepted` and `ResolvedRefs` into its `status`.'), who: bi('Команда магазина, в своём пространстве имён.', 'The shop team, in its own namespace.'), see: 'kubectl -n shop describe httproute shop' },
    'route-blog': { title: 'HTTPRoute blog', what: bi('Маршрут блога на том же шлюзе: имя `blog.example`, сервис `web` в пространстве имён `blog`.', 'The blog’s route on the same gateway: the name `blog.example`, Service `web` in namespace `blog`.'), who: bi('Команда блога.', 'The blog team.'), see: 'kubectl -n blog describe httproute blog' },
    'svc-shop': { title: bi('Сервис магазина', 'The shop’s Service'), what: bi('Обычный сервис `web` в пространстве имён `shop`. Прокси шлюза не ходит на его ClusterIP: он читает адреса подов из EndpointSlice сервиса и отправляет запрос прямо одному из подов.', 'An ordinary Service `web` in namespace `shop`. The gateway’s proxy does not go to its ClusterIP: it reads the pod addresses from the Service’s EndpointSlice and sends the request straight to one of the pods.'), who: bi('Команда магазина.', 'The shop team.'), see: 'kubectl -n shop get svc,endpointslices' },
    'svc-blog': { title: bi('Сервис блога', 'The blog’s Service'), what: bi('Сервис `web` в пространстве имён `blog`, версия 1.1. Имя то же, что у магазина, но пространство имён другое.', 'Service `web` in namespace `blog`, version 1.1. The name is the shop’s, but the namespace is different.'), who: bi('Команда блога.', 'The blog team.'), see: 'kubectl -n blog get svc' },
  },
  size: () => ({ w: 760, h: 360 }),
  run: gatewayRun,
  draw: (g, f, v) => draw(g, f, v),
  below(f) {
    const r = f.state.routes;
    const row = (team: Team) => `${team.padEnd(6)} ${team.padEnd(6)} ${HOSTS[team].padEnd(14)} ${String(r[team].accepted).padEnd(9)} ${r[team].resolved}`;
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))),
      h('pre.dx-term', {}, `$ kubectl get httproute -A -o custom-columns=…\nNS     NAME   HOSTNAME       ACCEPTED  RESOLVED\n${row('shop')}\n${row('blog')}${f.state.status ? `\n\n$ curl -H 'Host: …' http://${GW_IP}/\n${f.state.answer}` : ''}`));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'allowed') return bi(`Маршрут магазина ${last.routes.shop.accepted ? 'принят' : 'не принят'}, маршрут блога ${last.routes.blog.accepted ? 'принят' : 'не принят'}: шлюз сверяет пространство имён маршрута со своим списком.`, `The shop’s route is ${last.routes.shop.accepted ? 'accepted' : 'not accepted'}, the blog’s route is ${last.routes.blog.accepted ? 'accepted' : 'not accepted'}: the gateway checks the route’s namespace against its list.`);
    if (c.kind === 'param' && c.id === 'host') return bi(`Адрес тот же, сменилось только имя в заголовке, и ответ теперь ${last.status ?? '—'}.`, `The address is the same, only the name in the header changed, and the answer is now ${last.status ?? '—'}.`);
    return null;
  },
};

// `draw` needs the scene for its cards; keep one reference.
const scene = gatewayScene;
