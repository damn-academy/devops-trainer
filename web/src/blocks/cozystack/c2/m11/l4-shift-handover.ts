// Module 11, lesson 4 «Передача смены». The record of an analysis for the
// next shift and the answer to the customer: what to write and what not to
// write. Practice of blameless postmortems and effective troubleshooting
// (Google SRE book); the platform facts in the examples are those of the
// tickets of lesson ten-tickets (stand-luks-2026-12-24/06-datavolume-import-quota.txt,
// stand-c2-2026-12-24/07).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';
import { simLab } from '../sim/section';

export const HANDOVER_QUIZ: QuizItem[] = [
  // A question after the list of what the record answers (review round 29.12.2026, МЕТ-6/1, ЭКС/48).
  mcq(
    'cozy.q.c2-hand-revert',
    bi('Для загрузки диска новой машины квоту тенанта увеличили с согласия клиента. Что записать об этом изменении для следующей смены?', 'The tenant’s quota was raised with the customer’s consent so that the disk of a new machine could load. What do you record about this change for the next shift?'),
    options(
      [bi('На сколько и с чьего согласия увеличили квоту и что увеличение оставлено под машину из этого диска', 'By how much and with whose consent the quota was raised, and that the increase is kept for the machine from this disk'), bi('Машине из этого диска тоже нужна квота, поэтому возврат квоты сразу после загрузки оставил бы её без места. Размер, который понадобится машине, согласуют с клиентом.', 'The machine from this disk needs quota too, so reverting the quota right after the import would leave it no room. The size the machine will need is agreed with the customer.')],
      [bi('На сколько и с чьего согласия увеличили квоту и что её нужно вернуть, как только диск загрузится', 'By how much and with whose consent the quota was raised, and that it must be reverted once the disk has loaded'), bi('Диск заказан для новой машины, и после загрузки ей самой понадобится место в квоте.', 'The disk is ordered for a new machine, and after the import the machine itself needs room in the quota.')],
      [bi('Ничего: новое значение квоты и так видно в объекте тенанта, и следующая смена его прочитает', 'Nothing: the new quota value shows in the tenant object, and the next shift will read it there'), bi('Объект показывает новое значение, но не говорит, зачем и с чьего согласия его поменяли и нужно ли его возвращать.', 'The object shows the new value, but not why and with whose consent it was changed and whether it has to be reverted.')],
    ),
    ['cozy.shift-handover'],
  ),
  mcq(
    'cozy.q.c2-hand-next',
    bi('Смена кончается, а обращение Nordline о диске машины не закрыто: квоту увеличили, загрузка идёт. Что записать для следующей смены?', 'The shift is ending, and Nordline’s ticket about the machine’s disk is not closed: the quota was raised, the import is running. What do you record for the next shift?'),
    options(
      [bi('Что проверено и с каким итогом, что изменено и с чьего согласия, и когда обращение можно закрыть', 'What was checked and found, what was changed with whose consent, and when the ticket can be closed'), bi('Следующая смена продолжит без расспросов, если видит путь разбора, сделанные изменения и признак завершения, например DataVolume в фазе Succeeded.', 'The next shift carries on without asking around if it sees the path of the analysis, the changes made and the sign of completion, such as the DataVolume in the Succeeded phase.')],
      [bi('Одну строку «квоту подняли, ждём», чтобы следующая смена не тратила время', 'A single line, “quota raised, waiting”, so that the next shift does not lose time'), bi('Из такой записи не понять, какую квоту, на сколько, с чьего согласия и чего ждать.', 'Such a record does not say which quota, by how much, with whose consent and what to wait for.')],
      [bi('Полный вывод всех команд, которые запускали за смену, без пояснений', 'The full output of every command run during the shift, with no comments'), bi('Полный вывод прячет главное: следующей смене нужен вывод о причине и сделанном, а строки вывода — только те, что его подтверждают.', 'The full output hides the main point: the next shift needs the conclusion about the cause and what was done, and only the output lines that back it up.')],
    ),
    ['cozy.shift-handover'],
  ),
  {
    id: 'cozy.q.c2-hand-customer',
    kind: 'multi',
    prompt: bi('Что не стоит писать клиенту в ответе на обращение о пропавшем из каталога NATS?', 'What should not go into the answer to a customer about NATS missing from the catalog?'),
    options: [
      { id: 'colleague', text: bi('что NATS выключил коллега по имени Иван', 'that a colleague named Ivan switched NATS off'), correct: true, why: bi('Клиенту важна причина и исправление, а не виноватый, и имена сотрудников в ответе ни к чему.', 'The customer needs the cause and the fix, not someone to blame, and staff names do not belong in the answer.') },
      { id: 'others', text: bi('что NATS заодно пропал у трёх других клиентов, и назвать их', 'that NATS also disappeared for three other customers, naming them'), correct: true, why: bi('Сведения о других клиентах в ответ одному клиенту не попадают.', 'Information about other customers does not go into the answer to one customer.') },
      { id: 'internal', text: bi('полный вывод `kubectl` из кластера платформы с системными пространствами имён', 'the full `kubectl` output from the platform cluster with the system namespaces'), correct: true, why: bi('Внутреннее устройство платформы клиенту не нужно, а лишние подробности вызывают лишние вопросы.', 'The customer does not need the platform’s internals, and extra details raise extra questions.') },
      { id: 'cause', text: bi('что приложение NATS временно убрали из каталога платформы, а теперь вернули', 'that the NATS application was temporarily taken out of the platform catalog and has now been returned'), why: bi('Это причина и исправление простыми словами, и их клиенту написать нужно.', 'This is the cause and the fix in plain words, and the customer should get them.') },
      { id: 'check', text: bi('что его NATS всё это время работал, а теперь снова виден, и им снова можно управлять', 'that its NATS ran all along and is now visible and manageable again'), why: bi('Это ответ на главный вопрос клиента о его данных и приложении.', 'This answers the customer’s main question about its data and application.') },
    ],
    concepts: ['cozy.shift-handover'],
  },
];

export const shiftHandover: Lesson = {
  id: `${BLOCK}.shift-handover`,
  block: BLOCK,
  title: bi('Передача смены и ответ клиенту', 'The shift handover and the answer to the customer'),
  summary: bi(
    'Урок учит писать две разные записи о разборе: для следующей смены, чтобы она продолжила без расспросов, и для клиента, чтобы он понял, что случилось и что сделано, не получив лишнего о платформе и других клиентах.',
    'The lesson teaches writing two different records of an analysis: one for the next shift, so that it carries on without asking around, and one for the customer, so that it understands what happened and what was done without getting anything extra about the platform or other customers.',
  ),
  introduces: ['cozy.shift-handover'],
  uses: ['cozy.ticket-triage', 'cozy.escalation'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([OPS.postmortem, OPS.googleSre]),
  sections: [
    text(
      'hook',
      'Платформенная команда работает сменами, а обращения не заканчиваются вместе со сменой. Если запись о разборе понятна только её автору, следующая смена начинает обращение заново, а клиент получает те же вопросы второй раз. Поэтому разбор заканчивается двумя записями, одной для своих и одной для клиента.',
      'The platform team works in shifts, and tickets do not end with the shift. If the record of an analysis is clear only to its author, the next shift starts the ticket over, and the customer gets the same questions a second time. So an analysis ends with two records: one for the team and one for the customer.',
      'hook',
    ),
    text(
      'shift',
      `[[cozy.shift-handover|Запись для смены]] отвечает на вопросы, которые иначе задали бы автору:

- какое обращение, от какого клиента и с какого времени;
- что проверено и что это показало, со строкой сообщения, на которую опирается вывод;
- что изменено на платформе, на сколько и с чьего согласия, и нужно ли вернуть изменение после работ;
- что осталось сделать и по какому признаку понять, что обращение можно закрыть;
- если обращение передали администратору платформы, то с какой записью.`,
      `The [[cozy.shift-handover|record for the shift]] answers the questions that would otherwise be put to its author:

- which ticket, from which customer and since when;
- what was checked and what it showed, with the message line the conclusion rests on;
- what was changed on the platform, by how much and with whose consent, and whether the change has to be reverted after the work;
- what is left to do and which condition tells that the ticket can be closed;
- if the ticket was handed to the platform administrator, with which record.`,
    ),
    quiz('check-revert', 'cozy.q.c2-hand-revert'),
    text(
      'shift-example',
      'Например, по обращению о диске машины запись может выглядеть так: «Nordline, диск `legacy` в `nordline-dev` не загружался с 10:40. Условие DataVolume `Running=False`, причина `ErrExceededQuota`, загрузчику CDI не хватало процессора в квоте тенанта. По решению администратора клиента, владельца пула `nordline`, квота процессора `nordline-dev` увеличена с 2 до 3 в пределах квоты `nordline`. Увеличение оставлено и для машины, которую клиент запустит из этого диска; если машине понадобится больше, размер согласуем с клиентом. Закрыть, когда DataVolume дойдёт до Succeeded». Следующая смена знает из неё и причину, и то, что изменено, и то, когда обращение закрывать.',
      'For example, for the ticket about the machine’s disk the record may read: “Nordline, the disk `legacy` in `nordline-dev` has not been loading since 10:40. DataVolume condition `Running=False`, reason `ErrExceededQuota`: the CDI importer lacked CPU in the tenant’s quota. By the decision of the customer’s administrator, the owner of the pool `nordline`, the CPU quota of `nordline-dev` was raised from 2 to 3 within the quota of `nordline`. The increase is kept for the machine the customer will start from this disk as well; if the machine needs more, the size is agreed with the customer. Close when the DataVolume reaches Succeeded.” From it the next shift knows the cause, what was changed and when to close the ticket.',
    ),
    quiz('check-next', 'cozy.q.c2-hand-next'),
    text(
      'customer',
      'Клиенту пишут короче и другими словами. Ответ говорит, что случилось, простым языком, что сделано и, если требуется, что клиенту сделать самому. В нём нет внутренних имён платформы, которых клиент не видит, нет сведений о других клиентах и нет поиска виноватого среди сотрудников: клиенту важно, что причина найдена и устранена, а не кто ошибся. Обещания давать только те, которые команда может выполнить, и без сроков, которых никто не знает.',
      'The customer gets a shorter answer in different words. It says in plain language what happened, what was done and what the customer has to do itself, if anything. It contains no internal platform names the customer does not see, no information about other customers and no search for someone to blame among the staff, because the customer cares that the cause was found and removed, not who made the mistake. Promises are given only when the team can keep them, and without dates nobody knows.',
    ),
    text(
      'customer-example',
      'Для обращения о пропавшем NATS ответ клиенту может выглядеть так: «Приложение NATS было временно убрано из каталога платформы, и поэтому ваш NATS перестал отображаться в консоли и его нельзя было удалить. Сам NATS всё это время работал, данные не затронуты. Мы вернули приложение в каталог, и ваш NATS снова виден и управляется как обычно». Разбор внутри команды при этом записан подробно, вместе с тем, кто и зачем менял список пакетов, чтобы это не повторилось.',
      'For the ticket about the missing NATS such an answer may read: “The NATS application was temporarily taken out of the platform catalog, which is why your NATS stopped showing in the console and could not be deleted. NATS itself ran all along, and the data was not affected. We returned the application to the catalog, and your NATS is visible and managed as usual again.” Inside the team the analysis is recorded in detail, including who changed the package list and why, so that it does not happen again.',
    ),
    quiz('check-customer', 'cozy.q.c2-hand-customer'),
    // The learner writes an answer of their own, in English, judged by a rubric (p33 Аушра: module 11 had choices only).
    simLab('c2.customer-note'),
    summary(
      'Запись для следующей смены называет обращение, проверенное и его результат, сделанные изменения с согласием и сроком возврата, оставшиеся шаги и признак закрытия. Ответ клиенту простыми словами говорит, что случилось и что сделано, без внутренних имён платформы, без сведений о других клиентах и без поиска виноватого, а подробный разбор остаётся внутри команды.',
      'The record for the next shift names the ticket, what was checked and its result, the changes made with consent and a revert date, the remaining steps and the closing condition. The answer to the customer says in plain words what happened and what was done, without internal platform names, without information about other customers and without looking for someone to blame, while the detailed analysis stays inside the team.',
    ),
  ],
};
