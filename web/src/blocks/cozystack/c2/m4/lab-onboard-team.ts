// Module 4, the lab lesson «Подключить команду „Аналитика“» (lab
// c2.onboard-team, built by the lab task on the C2 engine). Start: the tenant
// analytics from module 2 with its Keycloak groups, three new people in the
// realm without groups and the ticket «the lead looks, the analyst uses, the
// engineer administers»; Nordline's administrator asks access for a
// contractor only in dev. Goals: each person in the right group; each
// checked with kubectl auth can-i on ordering an app, creating a tenant and
// the VM console, matching the matrix; the contractor in
// tenant-vellum-nordline-dev-admin and refused in tenant-vellum-nordline; the
// analyst who left removed from the group and refused. Wrong paths: a
// hand-made RoleBinding (the tenant chart puts its RoleBindings back to the
// template, a Keycloak group survives it); the contractor in nordline-admin
// (he sees the customer's whole tenant). C2-DESIGN «Модуль 4»; goldens
// stand-c2-2026-12-24/02 and 09.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labOnboardTeam: Lesson = {
  id: `${BLOCK}.lab-onboard-team`,
  block: BLOCK,
  title: bi('Лабораторная работа «Подключить команду „Аналитика“»', 'Lab: onboard the Analytics team'),
  summary: bi(
    'Вы раскладываете трёх новых сотрудников «Аналитики» по группам Keycloak, проверяете каждого вопросом к API-серверу, пускаете подрядчика Nordline только в `dev` и закрываете доступ аналитику, который ушёл из компании.',
    'You put three new Analytics staff into Keycloak groups, check each of them by asking the API server, let Nordline’s contractor into `dev` only, and close access for an analyst who has left the company.',
  ),
  introduces: [],
  uses: ['cozy.tenant-groups', 'cozy.keycloak-realm-user', 'cozy.access-inheritance', 'cozy.subject-access-review', 'cozy.access-level'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.keycloakGroups, S.rbacTpl, S.keycloakOperator, S.canI]),
  sections: [
    text(
      'why',
      'Выдать доступ — одна из самых частых задач платформенной команды, и ошибка в ней не видна сразу: человек с лишними правами не жалуется. Лабораторная учит выдавать доступ через группы, проверять его вопросом к API-серверу до того, как сообщить «готово», и забирать его так же аккуратно, как выдали.',
      'Granting access is one of a platform team’s most frequent tasks, and mistakes in it do not show up right away: nobody complains about having too many permissions. The lab teaches you to grant access through groups, to check it by asking the API server before you report “done”, and to take it away as carefully as it was given.',
      'hook',
    ),
    text(
      'what',
      'В realm `cozy` уже заведены три новых сотрудника «Аналитики» без групп: руководитель `mira`, аналитик `tomas` и инженер `kai`. Обращение просит руководителю право смотреть, аналитику право пользоваться, а инженеру право администрировать. Добавьте каждого в группу его уровня и проверьте каждого: заказ приложения и создание тенанта — командой `kubectl auth can-i`, а консоль машины — объектом SubjectAccessReview, как её проверяет сама консоль. Затем выполните просьбу администратора Nordline и пустите его подрядчика только в тенант `dev`. В конце аналитик уходит из компании, и его доступ нужно закрыть так, чтобы следующий его запрос получил отказ.',
      'Three new Analytics staff are already in the `cozy` realm without groups: the lead `mira`, the analyst `tomas` and the engineer `kai`. The ticket asks for view access for the lead, use access for the analyst and admin access for the engineer. Put each into the right group and check each of them: ordering an application and creating a tenant with `kubectl auth can-i`, and opening a VM console with a SubjectAccessReview object, the way the console itself checks it. Then do what Nordline’s administrator asks and let his contractor into the tenant `dev` only. At the end the analyst leaves the company, and his access has to be closed so that his next request is refused.',
    ),
    lab('c2.onboard-team'),
    ...after(
      text(
        'saw',
        'Если вы начали с RoleBinding в пространстве имён «Аналитики», подсказка объяснила, чем он плох. Отдельный RoleBinding Helm не тронет, но он выдаёт доступ мимо групп Keycloak: его не видно в группах пользователя, он не действует в дочерних тенантах и остаётся, когда человека убирают из группы. Правку субъектов самих RoleBinding `cozy:tenant:*` Helm вернёт к шаблону чарта при следующем обновлении релиза, а группа Keycloak сохранится после любого обновления. Если вы добавили подрядчика в группу `tenant-vellum-nordline-admin`, проверка показала, что он получил уровень `admin` во всём тенанте Nordline, потому что группа действует в своём тенанте и во всех потомках.',
        'If you started with a RoleBinding in the Analytics namespace, the hint explained what is wrong with it. Helm leaves a separately created RoleBinding alone, but that RoleBinding bypasses the Keycloak groups: it does not appear among the user’s groups, it does not apply in child tenants, and it stays when the person is removed from the group. If you edit the subjects of the chart’s own RoleBindings `cozy:tenant:*`, Helm puts them back to the chart’s template at the next release upgrade, while a Keycloak group survives any upgrade. If you put the contractor into the group `tenant-vellum-nordline-admin`, the check showed that he got the `admin` level in the whole Nordline tenant, because a group applies in its own tenant and in all its descendants.',
        'review',
      ),
      text(
        'saw-next',
        'Ответы `kubectl auth can-i` и объектов SubjectAccessReview совпали с матрицей уровней: руководитель видит приложения и ничего не заказывает, аналитик открывает консоль машины, инженер заказывает приложения, но не создаёт тенанты. Удалённый из группы аналитик получил отказ, потому что права приходят с группами в токене, а не хранятся в кластере. На настоящей платформе уже выданный токен действует до конца своего срока, и отказ наступает, когда kubelogin получит новый токен без этой группы.',
        'The answers of `kubectl auth can-i` and of the SubjectAccessReview objects matched the level matrix: the lead sees applications and orders nothing, the analyst opens a VM console, the engineer orders applications but does not create tenants. The analyst removed from the group was refused, because permissions come with the groups in the token and are not stored in the cluster. On a real platform a token already issued stays valid until it expires, and the refusal comes once kubelogin gets a new token without that group.',
        'review',
      ),
    ),
  ],
};
