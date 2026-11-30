// "Show what you already know" for the Networks block (03 §4.2): a bank for
// the Intermediate claim (tasks on the simulator are key) and one for the
// Experienced claim. No hints, no feedback during the check.

import { bi } from '../../core/i18n';
import type { Facts, PlacementTask, QuizItem } from '../../core/types';
import { lab } from './lessons-a';
import { quiz } from './quiz';

type NetFacts = { routes: { dst: string; gateway: string }[]; sysctl: Record<string, number> };
type Reach = Record<string, { received?: number; status?: number; answer?: string[] }>;
const net = (f: Facts) => (f.net ?? { routes: [], sysctl: {} }) as NetFacts;
const reach = (f: Facts) => (f.reach ?? {}) as Reach;
/** Routes that could carry h1's packets to 10.0.2.10. */
const toLan2 = (f: Facts) => net(f).routes.filter((r) => r.dst === 'default' || r.dst === '10.0.2.0/24');
const fileText = (f: Facts, path: string) => f.files[path]?.text ?? '';
/** The first nameserver of /etc/resolv.conf: the one clients ask first and wait for before trying the next. */
const firstNameserver = (f: Facts) => /^\s*nameserver\s+(\S+)/m.exec(fileText(f, '/etc/resolv.conf'))?.[1] ?? '';
const lastOut = (f: Facts) => f.term?.main?.[f.term.main.length - 1]?.out ?? '';

const bank = (id: string, newId: string): QuizItem => ({ ...(quiz.find((q) => q.id === id) as QuizItem), id: newId });

export const placement: PlacementTask[] = [
  // ── Intermediate ──
  { id: 'net.place.private', level: 'intermediate', key: false, concepts: ['net.private'], kind: 'quiz', item: bank('net.q.sub.private', 'net.place.q.private') },
  { id: 'net.place.hosts', level: 'intermediate', key: false, concepts: ['net.cidr', 'net.subnet'], kind: 'quiz', item: bank('net.q.sub.hosts', 'net.place.q.hosts') },
  { id: 'net.place.dora', level: 'intermediate', key: false, concepts: ['net.dhcp'], kind: 'quiz', item: bank('net.q.dhcp.order', 'net.place.q.dora') },
  { id: 'net.place.ports', level: 'intermediate', key: false, concepts: ['net.port'], kind: 'quiz', item: bank('net.q.tcp.ports', 'net.place.q.ports') },
  { id: 'net.place.redirect', level: 'intermediate', key: false, concepts: ['net.status'], kind: 'quiz', item: bank('net.q.http.redirect', 'net.place.q.redirect') },
  {
    id: 'net.place.gw',
    level: 'intermediate',
    key: true,
    concepts: ['net.gateway', 'net.route-table'],
    kind: 'task',
    setup: lab('h1', 'two-subnets', {}, [{ id: 'p', kind: 'icmp', to: '10.0.2.10', count: 3 }]),
    task: {
      id: 'gw',
      prompt: bi('У машины h1 адрес 10.0.1.10/24, а шлюза нет. Маршрутизатор подсети имеет адрес 10.0.1.1. Сделайте так, чтобы ping 10.0.2.10 проходил.', 'Host h1 has 10.0.1.10/24 and no gateway. The subnet’s router is 10.0.1.1. Make ping 10.0.2.10 work.'),
      check: {
        when: "(net.routes[dst=default].gateway='10.0.1.1' || net.routes[dst='10.0.2.0/24'].gateway='10.0.1.1') && reach.p.received>=2",
        fail: [
          { if: (f) => !toLan2(f).length, say: bi('В таблице маршрутов h1 по-прежнему нет пути к сети 10.0.2.0/24: нет ни маршрута по умолчанию, ни маршрута к этой сети. Посмотрите вывод `ip route`.', 'The routing table of h1 still has no way to 10.0.2.0/24: neither a default route nor a route to that network. Look at the output of `ip route`.') },
          { if: (f) => !toLan2(f).some((r) => r.gateway === '10.0.1.1'), say: bi('Маршрут к сети 10.0.2.0/24 есть, но ведёт через адрес, который не принадлежит маршрутизатору подсети, и пакеты до 10.0.2.10 не доходят. Сравните шлюз в выводе `ip route` с адресом из условия.', 'There is a route to 10.0.2.0/24, but it goes through an address that is not the subnet’s router, and packets do not reach 10.0.2.10. Compare the gateway in `ip route` with the address in the task.') },
          { if: (f) => (reach(f).p?.received ?? 0) < 2, say: bi('Маршрут через 10.0.1.1 на месте, но ping до 10.0.2.10 всё равно не проходит. Посмотрите командой `traceroute 10.0.2.10`, на каком шаге пакеты останавливаются.', 'The route through 10.0.1.1 is in place, but ping to 10.0.2.10 still does not get through. Use `traceroute 10.0.2.10` to see at which hop the packets stop.') },
        ],
      },
    },
  },
  {
    id: 'net.place.resolv',
    level: 'intermediate',
    key: true,
    concepts: ['net.resolver'],
    kind: 'task',
    setup: lab('laptop', 'home', { resolv: 'nameserver 192.168.1.54\n' }, [{ id: 'd', kind: 'dns', to: 'shop.example' }]),
    task: {
      id: 'resolv',
      prompt: bi('Команда curl https://shop.example/ пишет «Could not resolve host». Сервер DNS этой сети имеет адрес 192.168.1.1. Найдите причину и исправьте её.', 'curl https://shop.example/ says “Could not resolve host”. The network’s DNS server is 192.168.1.1. Find the cause and fix it.'),
      check: {
        when: (f) => (reach(f).d?.answer ?? []).includes('198.51.100.20') && firstNameserver(f) === '192.168.1.1',
        fail: [
          { if: (f) => /shop\.example/.test(fileText(f, '/etc/hosts')), say: bi('Вы записали shop.example в `/etc/hosts`, и curl на этой машине теперь найдёт адрес, но причина осталась: резолвер по-прежнему спрашивает не тот сервер DNS, и любое другое имя снова не найдётся.', 'You wrote shop.example into `/etc/hosts`, so curl on this machine will now find the address, but the cause remains: the resolver still asks the wrong DNS server, and any other name will fail again.') },
          { if: (f) => firstNameserver(f) === '192.168.1.54' && /^\s*nameserver\s+192\.168\.1\.1\s*$/m.test(fileText(f, '/etc/resolv.conf')), say: bi('Рабочий сервер 192.168.1.1 в `/etc/resolv.conf` есть, но первым по-прежнему стоит 192.168.1.54. Резолвер спрашивает серверы по порядку, поэтому каждый запрос имени сначала ждёт ответа от мёртвого сервера и проходит только после таймаута.', 'The working server 192.168.1.1 is in `/etc/resolv.conf`, but 192.168.1.54 still comes first. The resolver asks the servers in order, so every name lookup first waits for the dead server and gets through only after a timeout.') },
          { if: (f) => firstNameserver(f) === '192.168.1.54', say: bi('В `/etc/resolv.conf` по-прежнему указан сервер 192.168.1.54, который на вопросы не отвечает, и резолвер спрашивает его первым.', '`/etc/resolv.conf` still lists the server 192.168.1.54, which does not answer, and the resolver asks it first.') },
          { if: () => true, say: bi('Резолвер машины по-прежнему не получает адрес shop.example. Сравните строку nameserver в `/etc/resolv.conf` с адресом сервера DNS из условия.', 'The machine’s resolver still gets no address for shop.example. Compare the nameserver line in `/etc/resolv.conf` with the DNS server address in the task.') },
        ],
      },
    },
  },
  { id: 'net.place.trace', level: 'intermediate', key: true, concepts: ['net.icmp', 'net.ttl'], kind: 'quiz', item: bank('net.q.route.trace', 'net.place.q.trace') },

  // ── Experienced ──
  { id: 'net.place.lpm', level: 'experienced', key: true, concepts: ['net.lpm'], kind: 'quiz', item: bank('net.q.route.lpm', 'net.place.q.lpm') },
  { id: 'net.place.changes', level: 'experienced', key: true, concepts: ['net.router', 'net.ttl'], kind: 'quiz', item: bank('net.q.route.changes', 'net.place.q.changes') },
  { id: 'net.place.refused', level: 'experienced', key: true, concepts: ['net.tcp'], kind: 'quiz', item: bank('net.q.tcp.refused', 'net.place.q.refused') },
  { id: 'net.place.hooks', level: 'experienced', key: false, concepts: ['net.netfilter'], kind: 'quiz', item: bank('net.q.nat.hooks', 'net.place.q.hooks') },
  { id: 'net.place.est', level: 'experienced', key: false, concepts: ['net.conntrack'], kind: 'quiz', item: bank('net.q.nat.est', 'net.place.q.est') },
  { id: 'net.place.root', level: 'experienced', key: false, concepts: ['net.resolver'], kind: 'quiz', item: bank('net.q.dns.nx', 'net.place.q.root') },
  {
    id: 'net.place.dnat',
    level: 'experienced',
    key: false,
    concepts: ['net.nat', 'net.dnat'],
    kind: 'task',
    setup: lab('gw', 'nat', {}, [
      { id: 'out', kind: 'http', from: 'app', to: 'http://203.0.113.50/' },
      { id: 'in', kind: 'http', from: 'ext', to: 'http://203.0.113.10/' },
    ]),
    task: {
      id: 'dnat',
      prompt: bi('Вы работаете на шлюзе gw. Выпустите сеть 10.0.2.0/24 в интернет через eth1 и пробросьте порт 203.0.113.10:80 на 10.0.2.20:8080.', 'On gateway gw: let network 10.0.2.0/24 out to the internet through eth1 and forward 203.0.113.10:80 to 10.0.2.20:8080.'),
      check: {
        when: "reach.out.status=200 && reach.in.status=200 && net.sysctl['net.ipv4.ip_forward']=1",
        fail: [
          { if: (f) => net(f).sysctl['net.ipv4.ip_forward'] !== 1, say: bi('Шлюз не пересылает пакеты между интерфейсами: параметр ядра `net.ipv4.ip_forward` по-прежнему равен 0, и без него не работают ни выход в интернет, ни проброс порта.', 'The gateway does not forward packets between interfaces: the kernel parameter `net.ipv4.ip_forward` is still 0, and without it neither the way out nor the port forward works.') },
          { if: (f) => reach(f).out?.status !== 200, say: bi('Машины сети 10.0.2.0/24 до интернета не достают: для их исходящих пакетов на eth1 нет правила, которое подменяет адрес отправителя. Посмотрите `iptables -t nat -S POSTROUTING`.', 'The machines of 10.0.2.0/24 do not reach the internet: there is no rule that replaces the source address of their outgoing packets on eth1. Look at `iptables -t nat -S POSTROUTING`.') },
          { if: (f) => reach(f).in?.status !== 200, say: bi('Сеть выходит в интернет, но запрос из интернета на 203.0.113.10:80 до 10.0.2.20:8080 не доходит. Посмотрите `iptables -t nat -S PREROUTING` и сравните адрес и порт назначения с условием.', 'The network reaches the internet, but a request from outside to 203.0.113.10:80 does not get to 10.0.2.20:8080. Look at `iptables -t nat -S PREROUTING` and compare the destination address and port with the task.') },
        ],
      },
    },
  },
  { id: 'net.place.504', level: 'experienced', key: false, concepts: ['net.upstream'], kind: 'quiz', item: bank('net.q.proxy.lines', 'net.place.q.504') },
  {
    id: 'net.place.dig',
    level: 'experienced',
    key: false,
    concepts: ['net.dns'],
    kind: 'task',
    setup: lab('laptop', 'home'),
    task: {
      id: 'dig',
      prompt: bi('Покажите только секцию ANSWER ответа на запрос shop.example вместе с TTL, без строк, которые начинаются с «;;». Пригодится страница документации dig(1).', 'Show only the ANSWER section of the reply for shop.example, with the TTL — no lines starting with “;;”. Documentation: dig(1).'),
      check: {
        stdout: /^shop\.example\.\s+\d+\s+IN\s+A\s+198\.51\.100\.20\n?$/,
        fail: [
          { if: (f) => /^\s*198\.51\.100\.20\s*$/.test(lastOut(f)), say: bi('Вывод содержит только адрес, без имени, TTL и типа записи, а задание просит строку секции ANSWER целиком.', 'The output has only the address, without the name, the TTL and the record type, and the task asks for the whole line of the ANSWER section.') },
          { if: (f) => /^;/m.test(lastOut(f)), say: bi('В выводе остались служебные строки, которые начинаются с точки с запятой. Посмотрите в разделе QUERY OPTIONS страницы dig(1), какие параметры выключают отдельные секции ответа.', 'The output still has service lines that start with a semicolon. Look in the QUERY OPTIONS section of dig(1) for the options that turn off separate sections of the reply.') },
          { if: (f) => !/shop\.example/.test(lastOut(f)), say: bi('Последняя команда не напечатала ответ на запрос shop.example. Проверьте, какое имя она спрашивает у сервера DNS.', 'The last command did not print the reply for shop.example. Check which name it asks the DNS server about.') },
        ],
      },
      docRef: { page: 'man/dig.1', anchor: 'QUERY OPTIONS' },
    },
  },
];
