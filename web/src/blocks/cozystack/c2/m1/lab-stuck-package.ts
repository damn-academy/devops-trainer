// Module 1, the lab lesson «Пакет, который не даёт платформе запуститься» (lab
// c2.stuck-package, built by the lab agent on the C2 engine): a platform with
// OIDC on whose keycloak HelmRelease is not ready because its database got no
// volume (no default storage class), with keycloak-operator,
// application-definition-crd, cozystack-controller, cozystack-api and every
// *-rd waiting behind it. Goals: name the root HelmRelease, find the cause in
// the events of the PVC keycloak-db-1 or in the pod's state, fix it (a default
// storage class) and see every package and HelmRelease become ready
// (C2-DESIGN «Модуль 1»; stand-c2-2026-12-24/06).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labStuckPackage: Lesson = {
  id: `${BLOCK}.lab-stuck-package`,
  block: BLOCK,
  title: bi('Лабораторная работа «Пакет, который не даёт платформе запуститься»', 'Lab: the package that keeps the platform from starting'),
  summary: bi(
    'На платформе с включённым входом через Keycloak консоль не открывается, а каталог пуст. Вы находите корневой HelmRelease цепочки, причину в событиях его пространства имён, устраняете её и дожидаетесь, пока все пакеты и HelmRelease станут готовы.',
    'On a platform with sign-in through Keycloak on, the console does not open and the catalog is empty. You find the root HelmRelease of the chain and the cause in the events of its namespace, fix it and wait until every package and HelmRelease is ready.',
  ),
  introduces: [],
  uses: ['cozy.dependencies-not-ready', 'cozy.package-helmrelease', 'cozy.package', 'cozy.cloudnative-pg', 'k8s.helm-release', 'k8s.events', 'k8s.pvc', 'k8s.storageclass'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.packageReconciler, S.fluxDependsOn, S.storageClassDefault, S.installGuide]),
  sections: [
    text(
      'why',
      'Такое обращение приходит в первый день после установки или обновления платформы, и выглядит оно как авария: десятки HelmRelease не готовы, консоль не открывается, команды не могут ничего заказать. Здесь легко потерять час, перезапуская то, что на виду, поэтому лабораторная тренирует метод из прошлого урока на настоящей цепочке.',
      'A ticket like this comes on the first day after a platform was installed or upgraded, and it looks like a disaster: dozens of HelmReleases are not ready, the console does not open, and teams cannot order anything. It is easy to lose an hour restarting whatever is in sight, so the lab trains the method of the previous lesson on a real chain.',
      'hook',
    ),
    text(
      'what',
      'Платформу «Веллума» только что установили с включённым входом через Keycloak. Через четверть часа консоль не открывается, а `kubectl get applicationdefinitions` ничего не выводит. Вы работаете в роли администратора кластера. Найдите HelmRelease, с которого начинается цепочка ожидания, и впишите его в поле шага в виде `<пространство имён>/<имя>`. Затем найдите причину в событиях его пространства имён, устраните её и дождитесь, пока все пакеты и HelmRelease станут готовы.',
      'Vellum’s platform has just been installed with sign-in through Keycloak on. A quarter of an hour later the console does not open, and `kubectl get applicationdefinitions` prints nothing. You work as the cluster administrator. Find the HelmRelease the waiting chain starts from and type it into the step field as `<namespace>/<name>`. Then find the cause in the events of its namespace, fix it and wait until every package and HelmRelease is ready.',
    ),
    lab('c2.stuck-package'),
    ...after(
      text(
        'saw',
        'Корень цепочки — HelmRelease `cozy-keycloak/keycloak`, на этой платформе единственный с сообщением о собственной ошибке. Его причина нашлась в событиях заявки на том `keycloak-db-1`: класс хранения в ней не указан, а класса по умолчанию на платформе не было. Если вы сначала перезапустили поды `cozystack-api` или вписали Keycloak в `ignoreDependencies`, вы видели, что это не помогает: `cozystack-api` ждал контроллер, а не сломался сам, а пропущенная зависимость не становится от этого готовой.',
        'The root of the chain is the `cozy-keycloak/keycloak` HelmRelease, on this platform the only one with a message about its own error. Its cause turned up in the events of the `keycloak-db-1` volume claim: the claim names no storage class, and the platform had no default class. If you first restarted the `cozystack-api` pods or put Keycloak into `ignoreDependencies`, you saw that it does not help: `cozystack-api` was waiting for the controller rather than broken itself, and a skipped dependency does not become ready because of that.',
        'review',
      ),
      text(
        'saw-order',
        'После того как появился класс хранения по умолчанию, HelmRelease стали готовыми в порядке зависимостей: сначала Keycloak и его оператор, затем `application-definition-crd`, контроллер, `cozystack-api` и консоль, а за ними HelmRelease видов каталога. На платформе Cozystack 1.8.0 на это уходит около восьми минут. В инструкции по установке классы хранения создаются на шаге 3, сразу после пакета платформы, а в этой установке этот шаг сделали поздно.',
        'Once a default storage class appeared, the HelmReleases became ready in the order of their dependencies: first Keycloak and its operator, then `application-definition-crd`, the controller, `cozystack-api` and the console, and after them the catalog-kind HelmReleases. On Cozystack 1.8.0 this takes about eight minutes. The install guide creates the storage classes in step 3, right after the platform package, and in this install that step was done late.',
        'review',
      ),
    ),
  ],
};
