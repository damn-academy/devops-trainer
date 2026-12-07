// Homework lab deep.m05.lab-ladder (simulator): a Service that does not
// answer, four breaks on the way (CoreDNS scaled to zero, a wrong targetPort,
// a selector typo, a default-deny policy).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { src } from '../sources';
import { practiceLesson } from '../practice';
import { N } from './sources';
import { LADDER_TASKS, S_LADDER, sim } from './sim';

export const labLadder: Lesson = practiceLesson({
  id: 'deep.m05.lab-ladder',
  summary: bi('Сервис магазина не отвечает, и сломан он на каждой ступени пути запроса: имя, порт, селектор и сетевая политика.', 'The shop’s Service does not answer, and it is broken at every step of the request’s path: the name, the port, the selector and the network policy.'),
  title: bi('Лабораторная: сервис не отвечает, найдите все поломки', 'Lab: the Service does not answer, find every break'),
  minutes: 35,
  theory: { slug: 'services', title: bi('Service в кластере: EndpointSlice, kube-proxy и внешние адреса', 'Services in a cluster: EndpointSlice, kube-proxy and external addresses') },
  intro: bi(
    'Магазин в пространстве имён `shop` перестал работать: под `client` не может обратиться ни к своему сервису `web`, ни к платёжному сервису `pay` в пространстве имён `pay`. Поды при этом запущены и отвечают по своим адресам. Пройдите путь запроса от имени до пода и почините всё, что сломано. Доступ к `pay` из других пространств имён должен остаться закрытым.',
    'The shop in namespace `shop` has stopped working: pod `client` can reach neither its own Service `web` nor the payment Service `pay` in namespace `pay`. The pods are running and answer at their own addresses. Follow the request’s path from the name to the pod and fix everything that is broken. Access to `pay` from other namespaces must stay closed.',
  ),
  sources: src([N.service, N.dns, N.netpol], [N.serviceRu, N.dnsRu, N.netpolRu]),
  sections: [sim.term('lab', S_LADDER, { ru: 'Кластер из трёх узлов с пространствами имён `shop` и `pay`. Манифест удобно записать в файл командой `cat > allow.yaml <<EOF`, затем строки манифеста и строка `EOF`, а применить командой `kubectl apply -f allow.yaml`.', en: 'A three-node cluster with namespaces `shop` and `pay`. A manifest is easiest written into a file with `cat > allow.yaml <<EOF`, then the manifest’s lines and the line `EOF`, and applied with `kubectl apply -f allow.yaml`.' }, LADDER_TASKS, 'practice')],
});
