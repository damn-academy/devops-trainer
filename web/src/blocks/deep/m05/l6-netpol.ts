// Module 5, lesson 6 «Сетевые политики: по умолчанию открыто всё». The core
// idea first, as access cards in an office where every door starts open: the
// first card reader on a door locks it for everyone not on its list. Then
// default-deny and an allow by namespace in the simulator.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { NETPOL_TASKS, S_NETPOL, sim } from './sim';
import { mcq, options, quiz, text } from '../shared';
import { src } from '../sources';
import { N } from './sources';

export const NETPOL_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-netpol-cni',
    bi(
      'В кластере с плагином сети flannel без дополнений применили политику запрета по умолчанию, но поды из других пространств имён по-прежнему достают до защищённых подов. Почему?',
      'In a cluster with plain flannel as its network plugin, someone applied a default-deny policy, but pods from other namespaces still reach the protected pods. Why?',
    ),
    options(
      [bi('Политики исполняет плагин сети, а flannel их не поддерживает: объект лежит в API, но правил по нему никто не пишет.', 'The network plugin enforces policies, and flannel does not support them: the object sits in the API, but nobody writes rules from it.'), bi('Нужен плагин с поддержкой политик, например Calico или Cilium, или отдельный исполнитель политик.', 'A plugin that supports policies is needed, Calico or Cilium for example, or a separate policy enforcer.')],
      [bi('Политика действует только на поды, созданные после неё.', 'A policy applies only to pods created after it.'), bi('Политика действует на все поды, которые выбирает её `podSelector`, и на старые тоже.', 'A policy applies to all pods its `podSelector` selects, old ones too.')],
      [bi('Запрет по умолчанию закрывает только исходящий трафик.', 'A default deny closes only outgoing traffic.'), bi('Тип `Ingress` закрывает входящий трафик; исходящий закрывает тип `Egress`.', 'The type `Ingress` closes incoming traffic; the type `Egress` closes outgoing.')],
    ),
    ['deep.network-policy'],
  ),
];

export const netpolLesson: Lesson = {
  id: 'deep.netpol',
  block: 'deep',
  title: bi('Сетевые политики: по умолчанию открыто всё', 'Network policies: everything is open by default'),
  summary: bi(
    'По сетевой модели любой под достаёт до любого. NetworkPolicy закрывает выбранные поды: как только хотя бы одна политика выбрала под, к нему проходит только то, что разрешено хотя бы одной из политик. Исполняет политики плагин сети, а не Kubernetes.',
    'By the network model any pod reaches any other. A NetworkPolicy closes the pods it selects: as soon as at least one policy has selected a pod, only what at least one of the policies allows gets through to it. The network plugin enforces policies, not Kubernetes.',
  ),
  introduces: ['deep.network-policy', 'deep.default-deny'],
  uses: ['deep.network-model', 'deep.service', 'deep.cni-plugin', 'deep.dnat', 'deep.coredns', 'deep.k8s-namespace'],
  tier: 'core',
  minutes: 25,
  sources: src([N.netpol], [N.netpolRu, N.netpol]),
  sections: [
    text(
      'hook',
      'Сетевая модель обещает, что любой под достанет до любого другого. Для отладки это удобно, а для безопасности плохо: взломанный под в тестовом [[deep.k8s-namespace|пространстве имён]] может обратиться к базе платёжной системы так же, как её законный клиент.',
      'The network model promises that any pod reaches any other. For debugging this is handy, and for security it is bad: a compromised pod in a test [[deep.k8s-namespace|namespace]] can reach the payment system’s database just like its legitimate client.',
      'hook',
    ),
    text(
      'idea',
      'Представьте офис, где сначала все двери открыты. Когда на дверь вешают считыватель карт, она закрывается для всех, кого нет в его списке, и больше ничего не меняется: соседние двери по-прежнему открыты. Если на одной двери два считывателя, проходит тот, кого пускает хотя бы один из них.\n\n[[deep.network-policy|NetworkPolicy]] — такой считыватель. Поле `podSelector` выбирает двери, то есть поды, а правила `ingress` перечисляют, кого пускать: поды по меткам, пространства имён по меткам, диапазоны адресов. Политика без единого правила не пускает никого, и с пустым `podSelector: {}` она закрывает все поды пространства имён. Это [[deep.default-deny|запрет по умолчанию]], с которого обычно начинают.',
      'Picture an office where all doors start open. When a card reader is put on a door, that door closes for everyone not on its list, and nothing else changes: the neighbouring doors stay open. If a door has two readers, a person gets through if at least one of them lets them in.\n\nA [[deep.network-policy|NetworkPolicy]] is such a reader. The field `podSelector` chooses the doors, that is, the pods, and the `ingress` rules list whom to let in: pods by labels, namespaces by labels, address ranges. A policy without a single rule lets in nobody, and with an empty `podSelector: {}` it closes every pod of the namespace. That is the [[deep.default-deny|default deny]] people usually start with.',
    ),
    sim.term(
      'try-netpol',
      S_NETPOL,
      {
        ru: 'В пространстве имён `pay` работает сервис `pay` на двух подах, в `dev` — сервис `web`. В пространствах имён `shop`, `dev` и `pay` есть по поду `client` с меткой `role: frontend` и с `curl`. Политик в кластере нет. Манифест удобно записать в файл командой `cat > deny.yaml <<EOF`, затем строки манифеста и строка `EOF`, а применить командой `kubectl apply -f deny.yaml`.',
        en: 'In namespace `pay` Service `pay` runs on two pods, in `dev` Service `web`. Namespaces `shop`, `dev` and `pay` each have a pod `client` labelled `role: frontend` and with `curl`. The cluster has no policies. A manifest is easiest written into a file with `cat > deny.yaml <<EOF`, then the manifest’s lines and the line `EOF`, and applied with `kubectl apply -f deny.yaml`.',
      },
      NETPOL_TASKS,
    ),
    text(
      'rules',
      'Два вида разрешений легко спутать. В правиле `ingress` список `from` перечисляет, кого пускать, и каждый его элемент — отдельный пропуск. Если в одном элементе стоят и `namespaceSelector`, и `podSelector`, нужны оба условия сразу: под с такой меткой из такого пространства имён. Если это два элемента списка, каждый со своим дефисом, хватает любого из условий, и проходит каждый под с этой меткой из любого пространства имён. Разница в одном дефисе, а доступ открыт совсем разному кругу клиентов.\n\nПространства имён выбирают по их меткам, и одна метка есть у каждого: Kubernetes сам ставит метку `kubernetes.io/metadata.name` с именем пространства. Поэтому `namespaceSelector` с условием `kubernetes.io/metadata.name: shop` выбирает только пространство имён `shop`.\n\nЗапрет с типом `Ingress` закрывает только входящий трафик, а исходящий остаётся открытым. Тип `Egress` закрывает исходящий, и вместе с ним путь к CoreDNS: имена перестают находиться, пока отдельное правило не разрешит поды `kube-dns` на порту 53 по UDP и TCP. И последнее: политики сравнивают адреса подов, а не сервисов. Когда пакет доходит до проверки политики, правила DNAT уже переписали ClusterIP на адрес пода, поэтому разрешать нужно поды и порт контейнера, а не адрес и порт сервиса.',
      'Two kinds of allowance are easy to confuse. In an `ingress` rule the list `from` names whom to let in, and each element of it is a separate pass. If one element holds both `namespaceSelector` and `podSelector`, both conditions are needed at once: a pod with that label from that namespace. If they are two elements of the list, each with its own dash, either condition is enough, and every pod with that label from any namespace gets through. The difference is one dash, and the access opens to a very different circle of clients.\n\nNamespaces are selected by their labels, and every namespace has one label: Kubernetes itself sets `kubernetes.io/metadata.name` to the namespace’s name. So a `namespaceSelector` with `kubernetes.io/metadata.name: shop` selects only namespace `shop`.\n\nA deny of type `Ingress` closes only incoming traffic, and outgoing traffic stays open. The type `Egress` closes outgoing traffic, and with it the way to CoreDNS: names stop resolving until a separate rule allows the `kube-dns` pods on port 53 over UDP and TCP. And last: policies compare pod addresses, not Service addresses. By the time a packet reaches the policy check, the DNAT rules have already rewritten the ClusterIP to a pod’s address, so what has to be allowed is the pods and the container port, not the Service’s address and port.',
    ),
    text(
      'who',
      'Объект NetworkPolicy сам по себе ничего не закрывает: правила по нему пишет плагин сети на каждом узле, и не каждый плагин это умеет. В k3s политики исполняет встроенный kube-router, Calico и Cilium поддерживают их сами, а flannel без дополнений их не исполняет и ничего об этом не сообщает. Схема ниже позволяет сравнить политики и плагины на одном примере.',
      'A NetworkPolicy object closes nothing by itself: the network plugin on every node writes rules from it, and not every plugin can. In k3s the built-in kube-router enforces policies, Calico and Cilium support them themselves, and plain flannel silently ignores them. The diagram below lets you compare policies and plugins on one example.',
    ),
    { id: 'look-intro', kind: 'text', step: 'look', body: bi(
      'На схеме три клиента пробуют достучаться до `pay`. Начните без политики, затем выберите запрет по умолчанию. После этого сравните два варианта разрешения: одно правило с двумя условиями, где нужны и пространство имён `shop`, и метка `role=frontend`, и два отдельных правила, где хватает любого из условий. Последним смените плагин сети на flannel.',
      'In the diagram three clients try to reach `pay`. Start without a policy, then choose the default deny. After that compare two ways of allowing: one rule with two conditions, where both namespace `shop` and the label `role=frontend` are needed, and two separate rules, where either condition is enough. Finally switch the network plugin to flannel.',
    ) },
    {
      id: 'look',
      kind: 'explainer',
      step: 'look',
      explainer: 'k8s.netpol',
      howto: bi(
        'Кнопка ▶ отправляет следующую пробу; на двери `pay` видно, какое правило пропустило или остановило клиента. В «Параметрах» выбираются политика, ограничение исходящего трафика, разрешение DNS и плагин сети. Переключатели «Сломать» вносят опечатку в `namespaceSelector` или неверный порт.',
        'The ▶ button sends the next probe; the `pay` door shows which rule let the client through or stopped it. In “Parameters” you choose the policy, the egress restriction, the DNS allowance and the network plugin. The “Break it” switches put a typo into `namespaceSelector` or a wrong port.',
      ),
    },
    quiz('quiz', 'deep.q.m05-netpol-cni'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Без политик сеть кластера открыта. Политика с пустым `podSelector` и без правил закрывает всё пространство имён, а отдельные политики рядом с ней открывают то, что нужно. Разрешения складываются: под пропускает трафик, если его разрешила хотя бы одна политика. Исполняет всё это плагин сети, и плагин без поддержки политик их не замечает.',
        'Without policies the cluster network is open. A policy with an empty `podSelector` and no rules closes the whole namespace, and separate policies next to it open what is needed. Allowances add up: a pod lets traffic in if at least one policy allows it. The network plugin enforces all this, and a plugin without policy support does not notice them.',
      ),
    },
  ],
};
