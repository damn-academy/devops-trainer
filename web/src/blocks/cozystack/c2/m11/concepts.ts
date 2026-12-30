// Concepts of module 11 «Обращения и их разбор» of course C2: the ticket
// analysis, the escalation to the administrator and the shift handover. They
// rest on the platform facts of modules 1–10 and the goldens named in
// C2-DESIGN «Лабораторная «Десять обращений»».

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M11_CONCEPTS: Concept[] = [
  c('cozy.ticket-triage', 'ticket-method', ['разбор обращения', 'ticket analysis'], [
    'Разбором обращения называют путь платформенной команды от жалобы клиента к причине: уточнить у клиента приложение и тенант, время, недавние изменения и точный текст ошибки, затем читать платформу сверху вниз, от условий приложения через HelmRelease и события пространства имён к квотам и пакетам, и записать, что прочитано, что найдено и что сделано.',
    'Ticket analysis is the platform team’s path from a customer’s complaint to its cause: ask the customer for the application, the tenant, the time, recent changes and the exact error text, then read the platform from the top down, from the application’s conditions through the HelmRelease and the namespace events to the quotas and packages, and record what was read, what was found and what was done.',
  ], { ru: ['разбора обращения', 'разбор обращения', 'разборе обращения'], en: ['working a ticket'] }),
  c('cozy.escalation', 'ticket-method', ['передача администратору платформы', 'hand-over to the platform administrator'], [
    'Обращение передают администратору платформы, который сопровождает её узлы, хранилище и сеть (этому учит курс «Администратор платформы»), когда причина лежит ниже того, что оператор платформы чинит сам: в узле, в хранилище LINSTOR, в сети Kube-OVN. Вместе с обращением оператор платформы передаёт запись о том, что он проверил и что видел, а узлы и сеть чинить не пытается.',
    'A hand-over to the platform administrator gives a ticket to the platform administrator, who runs the platform’s nodes, storage and network (the “Platform Administrator” course teaches this), when the cause lies below what the platform operator fixes alone: in a node, in the LINSTOR storage, in the Kube-OVN network. The platform operator hands it over with a record of what was checked and what was seen, and does not try to repair nodes or the network alone.',
  ], { ru: ['передачи администратору платформы', 'передачу администратору платформы', 'передача администратору платформы'], en: ['hand-overs to the platform administrator'] }),
  c('cozy.shift-handover', 'shift-handover', ['передача смены', 'shift handover'], [
    'Передача смены — запись, по которой следующая смена продолжает открытые обращения без расспросов: что за обращение, что уже проверено и с каким результатом, что изменено на платформе и что осталось сделать. Клиенту пишут отдельный короткий ответ о причине и о том, что сделано, без внутренних подробностей платформы и других клиентов.',
    'A shift handover is a record from which the next shift continues the open tickets without asking around: what the ticket is, what has been checked and with what result, what was changed on the platform and what is left to do. The customer gets a separate short answer about the cause and what was done, without the platform’s internal details or other customers.',
  ], { ru: ['передачи смены', 'передачу смены', 'передача смены'], en: ['handover'] }),
];
