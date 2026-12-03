// Presenter layer of lesson deep.cluster-dns.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const DNS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 3, note: bi('Телефонный справочник компании.', 'The company’s phone book.') },
  'try-dns': {
    minutes: 9,
    answer: bi(
      'Сервер DNS — `10.43.0.10`, суффиксы — `shop.svc.cluster.local`, `svc.cluster.local` и `cluster.local`, параметр `ndots` равен 5. Для сервиса из другого пространства имён подходит имя `api.prod`: имя `api` резолвер дополнит до `api.shop.svc.cluster.local`, а такого сервиса нет.',
      'The DNS server is `10.43.0.10`, the suffixes are `shop.svc.cluster.local`, `svc.cluster.local` and `cluster.local`, and `ndots` is 5. For the Service in another namespace the name `api.prod` works: the resolver would complete `api` to `api.shop.svc.cluster.local`, and there is no such Service.',
    ),
  },
  headless: { minutes: 2 },
  'try-headless': {
    minutes: 4,
    answer: bi(
      'Вернулись два адреса подов вида `10.42.x.x`, а не ClusterIP.',
      'Two pod addresses of the form `10.42.x.x` came back, not a ClusterIP.',
    ),
  },
  ndots: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi('Сравните на модели число запросов для имён `web` и `api.github.com`.', 'Compare on the model the number of queries for the names `web` and `api.github.com`.'),
  },
  quiz: {
    minutes: 3,
    answer: bi(
      'Восемь запросов: четыре варианта имени (три с суффиксами кластера и имя как есть), и на каждый уходят вопросы A и AAAA. Модель урока считает так же.',
      'Eight queries: four candidate names (three with the cluster suffixes and the name as it is), each with an A and an AAAA query. The lesson’s model counts the same way.',
    ),
  },
  summary: { minutes: 1 },
};
