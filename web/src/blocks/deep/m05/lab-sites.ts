// Homework lab deep.m05.lab-sites (simulator): two sites on one Gateway by
// host name.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { src } from '../sources';
import { practiceLesson } from '../practice';
import { N } from './sources';
import { S_TWO_SITES, TWO_SITES_TASKS, sim } from './sim';

export const labSites: Lesson = practiceLesson({
  id: 'deep.m05.lab-sites',
  summary: bi('Два приложения с одинаковыми именами сервисов публикуются на одном общем шлюзе по именам сайтов.', 'Two applications whose Services have the same name are published on one shared gateway by their site names.'),
  title: bi('Лабораторная: два сайта на одном входе', 'Lab: two sites on one entrance'),
  minutes: 25,
  theory: { slug: 'gateway', title: bi('Вход снаружи: Ingress и Gateway API', 'The way in from outside: Ingress and the Gateway API') },
  intro: bi(
    'В кластере уже работает шлюз Traefik с адресом от MetalLB. Команды магазина и блога развернули свои приложения в пространствах имён `shop` и `blog`, и у обоих сервис называется `web`. Опубликуйте оба сайта на общем шлюзе: `shop.example` должен вести в магазин, а `blog.example` — в блог.',
    'A Traefik gateway with an address from MetalLB already runs in the cluster. The shop and blog teams deployed their applications in namespaces `shop` and `blog`, and both Services are called `web`. Publish both sites on the shared gateway: `shop.example` must lead to the shop and `blog.example` to the blog.',
  ),
  sources: src([N.gateway, N.gatewayApi], [N.gateway, N.gatewayApi]),
  sections: [sim.term('lab', S_TWO_SITES, { ru: 'Команда `cluster curl` отправляет запрос из сети офиса, где оба имени указывают на адрес шлюза. Манифест удобно записать в файл командой `cat > shop.yaml <<EOF`, затем строки манифеста и строка `EOF`, а применить командой `kubectl apply -f shop.yaml`.', en: 'The command `cluster curl` sends a request from the office network, where both names point at the gateway’s address. A manifest is easiest written into a file with `cat > shop.yaml <<EOF`, then the manifest’s lines and the line `EOF`, and applied with `kubectl apply -f shop.yaml`.' }, TWO_SITES_TASKS, 'practice')],
});
