// Module 2, lesson 7 «Как это выглядит у вас»: two or three questions about
// the tree of the learner's own company or customers (C2-DESIGN «Модуль 2»),
// asked as scenario items with reasons, then a reflective text. The facts the
// items rest on are those of lessons 1, 2 and 5 of this module
// (stand-c2-2026-12-24/01, 12; packages/apps/tenant/templates/namespace.yaml).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, options, quiz, S, src, summary, text } from '../shared';

export const YOUR_TREE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-your-envs',
    bi('В вашей компании три отдела, и у каждого есть окружение разработки и рабочее окружение. Рабочие окружения разных отделов не должны видеть друг друга, а квоту отделу выдаёт финансовый отдел раз в квартал. Какое дерево подойдёт?', 'Your company has three departments, each with a development and a production environment. The production environments of different departments must not see each other, and the finance department gives each department its quota once a quarter. Which tree fits?'),
    options(
      [bi('Тенант на отдел, а под ним тенанты `dev` и `prod`', 'A tenant per department, with `dev` and `prod` tenants under it'), bi('Квота выдаётся отделу целиком, и его администратор сам делит её между окружениями. Окружения разных отделов разделены границей тенанта отдела.', 'The quota is given to the department as a whole, and its administrator shares it out between the environments. The environments of different departments are separated by the department tenant’s boundary.')],
      [bi('Тенанты `dev` и `prod` в корне, а под ними тенанты отделов', '`dev` and `prod` tenants at the root, with the department tenants under them'), bi('Тогда квоту отдела пришлось бы выдавать дважды, в двух ветках, и финансовому отделу некого было бы назвать владельцем квоты.', 'Then a department’s quota would have to be given twice, in two branches, and the finance department would have nobody to name as the quota’s owner.')],
      [bi('Один тенант на всю компанию, а окружения разделить метками', 'One tenant for the whole company, with the environments separated by labels'), bi('Метки не делят ни доступ, ни квоту: все в одном тенанте видят приложения друг друга.', 'Labels separate neither access nor quota: everyone in one tenant sees each other’s applications.')],
    ),
    ['cozy.tenant', 'cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.c2-your-customer',
    bi('Вы провайдер, и новый клиент просит свой домен, свою Grafana и право самому заводить проекты. Что ему дать?', 'You are a provider, and a new customer asks for its own domain, its own Grafana and the right to create projects itself. What do you give it?'),
    options(
      [bi('Свой тенант с `host`, включённым `monitoring`, квотой с запасом на мониторинг и `super-admin` для администратора', 'A tenant of its own with `host`, `monitoring` on, a quota with room for monitoring and `super-admin` for the customer’s administrator'), bi('Поле `host` называет домен клиента, а записи DNS на адрес публикации заводит владелец домена. Свой мониторинг ставится в его пространство имён и занимает его квоту, а `super-admin` создаёт дочерние тенанты.', 'The `host` field names the customer’s domain, while the DNS records pointing at the publishing address are created by the domain’s owner. Its own monitoring is installed in its namespace and takes its quota, and `super-admin` creates child tenants.')],
      [bi('Уровень `admin` в общем тенанте провайдера, где уже работают другие клиенты', 'The `admin` level in the provider’s shared tenant, where other customers already run'), bi('В общем тенанте клиент увидит чужие приложения, а `admin` не создаёт дочерних тенантов.', 'In a shared tenant the customer sees other customers’ applications, and `admin` does not create child tenants.')],
      [bi('Свой тенант без своих сервисов, а Grafana провайдера — в общий доступ для всех клиентов', 'A tenant of its own without services of its own, and the provider’s Grafana shared with every customer'), bi('В общей Grafana клиенту видны метрики всех, кого обслуживает мониторинг провайдера.', 'In a shared Grafana the customer sees the metrics of everyone the provider’s monitoring serves.')],
    ),
    ['cozy.tenant-host', 'cozy.inherited-service', 'cozy.access-level'],
  ),
  mcq(
    'cozy.q.c2-your-contract',
    bi('По договору вы обязаны хранить копии данных клиента 90 дней после окончания договора. Как это совместить с отключением?', 'By contract you have to keep backups of a customer’s data for 90 days after the contract ends. How does that fit with offboarding?'),
    options(
      [bi('Выгрузить нужные копии за пределы тенанта клиента до его удаления', 'Export the needed backups outside the customer’s tenant before it is deleted'), bi('Объекты Backup и копии машин в Velero удаляются вместе с тенантом, поэтому всё, что нужно хранить, выводят из него заранее.', 'The Backup objects and the machines’ backups in Velero are deleted together with the tenant, so whatever has to be kept is taken out of it beforehand.')],
      [bi('Удалить тенант, а копии останутся в `cozy-velero` на 90 дней', 'Delete the tenant: the backups stay in `cozy-velero` for 90 days'), bi('Копии машин в Velero удаляются вместе с объектами Backup, срока хранения после удаления тенанта у них нет.', 'The machines’ backups in Velero are deleted together with the Backup objects; they have no retention period after the tenant is deleted.')],
      [bi('Поставить на тенант метку `platform.cozystack.io/no-delete=true` на 90 дней', 'Put the label `platform.cozystack.io/no-delete=true` on the tenant for 90 days'), bi('Метка не даст удалить тенант, но и клиент продолжит занимать квоту, а договор требует хранить копии, а не тенант.', 'The label keeps the tenant from being deleted, but the customer keeps taking quota, while the contract asks to keep the backups, not the tenant.')],
    ),
    ['cozy.offboarding'],
  ),
];

export const yourTree: Lesson = {
  id: `${BLOCK}.your-tree`,
  block: BLOCK,
  title: bi('Как дерево тенантов выглядит у вас', 'What the tenant tree looks like for you'),
  summary: bi(
    'Три вопроса помогают применить модуль к вашей компании или вашим клиентам: как разложить отделы и окружения, что выдать клиенту, который хочет свой домен и Grafana, и как совместить отключение с договорными сроками хранения копий.',
    'Three questions help you apply the module to your company or your customers: how to lay out departments and environments, what to give a customer who wants its own domain and Grafana, and how to fit offboarding with the contractual retention of backups.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.tenant-host', 'cozy.inherited-service', 'cozy.offboarding', 'cozy.hierarchical-quota', 'cozy.access-level'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantValues, S.tenantNamespace, S.noDelete]),
  sections: [
    text(
      'intro',
      'Дерево «Веллума» с командами и клиентом Nordline — пример, а у вас будет своё. Прежде чем строить его на настоящей платформе, ответьте на три вопроса о похожих случаях. Каждый ответ объясняет, к чему приведёт выбор, и опирается на то, что вы видели в уроках модуля.',
      'Vellum’s tree with its teams and the customer Nordline is an example, and you will have your own. Before building it on a real platform, answer three questions about similar cases. Each answer explains where the choice leads and rests on what you saw in the lessons of the module.',
      'hook',
    ),
    quiz('check-company', 'cozy.q.c2-your-envs'),
    text(
      'provider',
      'Провайдеру приходится думать ещё и о том, что клиент получает в своё отдельное пользование, а чем пользуется вместе с провайдером и другими клиентами. Свой домен, своя Grafana и право заводить свои проекты — три разных настройки тенанта, и у каждой своя цена в квоте клиента.',
      'A provider also has to think about what the customer gets for its own use and what it shares with the provider and the other customers. Its own domain, its own Grafana and the right to create its own projects are three different tenant settings, and each has its price in the customer’s quota.',
    ),
    quiz('check-provider', 'cozy.q.c2-your-customer', 'cozy.q.c2-your-contract'),
    text(
      'transfer',
      'Теперь нарисуйте дерево своей платформы на бумаге. Кто его корень и кто владеет квотой каждой ветки? Где проходят границы доступа, которые нельзя нарушить, и кому нужны свои сервисы? Что вы обязаны хранить после ухода клиента или закрытия проекта и куда будете это выгружать?',
      'Now draw the tree of your platform on paper. Who is its root, and who owns the quota of each branch? Where do the access boundaries that must not be crossed run, and who needs services of their own? What do you have to keep after a customer leaves or a project closes, and where will you export it?',
      'review',
    ),
    summary(
      'Дерево режут там, где проходят границы доступа и денег, а сервисы и домены включают тем, кому они нужны, закладывая их в квоту. Всё, что нужно хранить после отключения, выводят из тенанта до его удаления.',
      'The tree is cut where the boundaries of access and money run, and services and domains are switched on for those who need them, with room in their quota. Whatever has to be kept after offboarding is taken out of the tenant before it is deleted.',
    ),
  ],
};
