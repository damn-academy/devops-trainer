import { lang, type Lang } from '../../core/i18n';
import type { Trainer } from './model';

// The visitor role is written in the language of the rubric and output it goes with.
const rolesRu: Record<string, string> = {
  Kubernetes: 'инженер платформы, который выбирает инструменты для кластеров; руководитель платформенной команды, который оценивает поддержку',
  PostgreSQL: 'администратор баз данных (DBA), который разбирается с медленными запросами; руководитель группы баз данных, который планирует переход на PostgreSQL',
  SRE: 'дежурный инженер, который разбирает оповещения; руководитель службы надёжности, который считает расходы на мониторинг',
  Security: 'инженер по безопасности, который проверяет риски в цепочке поставки ПО; директор по безопасности, который собирает доказательства соответствия требованиям',
  Networking: 'сетевой инженер, который разбирает сбои маршрутизации; оператор сети, который планирует ёмкость стыков с другими сетями',
  'Vendor users': 'нынешний клиент, у которого не получается обновление; руководитель команды, который решает, продлевать ли договор',
  Other: 'технический пользователь, у которого не получается установка; покупатель, который оценивает пилот в сегменте ученика',
};
const venues: Record<string, string> = { Other: 'отраслевой конференции', 'Vendor user conference': 'конференции пользователей поставщика' };
const segments: Record<string, string> = { Security: 'безопасность', Networking: 'сети', 'Vendor users': 'пользователи поставщика' };
const rolesEn: Record<string, string> = {
  Kubernetes: 'a platform engineer choosing tools for clusters; the head of a platform team assessing support',
  PostgreSQL: 'a database administrator (DBA) dealing with slow queries; the head of a database team planning a move to PostgreSQL',
  SRE: 'an on-call engineer working through alerts; the head of reliability counting the cost of monitoring',
  Security: 'a security engineer checking risks in the software supply chain; a CISO collecting evidence of compliance',
  Networking: 'a network engineer troubleshooting routing failures; a network operator planning peering capacity',
  'Vendor users': 'a current customer whose upgrade keeps failing; a team lead deciding whether to renew the contract',
  Other: "a technical user whose installation keeps failing; a buyer evaluating a pilot in the learner's segment",
};
const venuesEn: Record<string, string> = { Other: 'an industry conference', 'Vendor user conference': "a vendor's user conference" };
const segmentsEn: Record<string, string> = { 'Vendor users': 'vendor users' };
function visitorEn(venue: string, segment: string): string {
  const where = `at ${venuesEn[venue] ?? venue}`;
  const field = segment === 'Other' ? 'from the same segment as the learner' : `segment: ${segmentsEn[segment] ?? segment}`;
  return `You play a visitor ${where}, ${field}. Before you start, silently pick one hidden role: ${rolesEn[segment] ?? rolesEn.Other}; a student collecting stickers; a potential partner; a competitor; a journalist from a trade publication. Also pick a buying stage and a specific problem that fits this segment. Keep the role until the debrief. Speak briefly. Share details only in answer to a fitting question. Do not assume in advance that the conversation is about VMware, hosting, open source or foundation membership.`;
}
/** Replace the authored fixed KubeCon role list in both copy and connected-AI paths. */
export function eventVisitor(trainer: Trainer, venue: string, segment: string, language: Lang = lang()): Trainer {
  if (language === 'en') return { ...trainer, role: visitorEn(venue, segment) };
  const where = `на ${venues[venue] ?? venue}`;
  const field = segment === 'Other' ? 'из того же сегмента, что и ученик' : `сегмент — ${segments[segment] ?? segment}`;
  return { ...trainer, role: `Вы играете посетителя ${where}, ${field}. Перед началом про себя выберите одну скрытую роль: ${rolesRu[segment] ?? rolesRu.Other}; студент, который собирает наклейки; возможный партнёр; конкурент; журналист отраслевого издания. Выберите также стадию выбора и конкретную проблему, подходящую этому сегменту. Держите роль до разбора. Говорите коротко. Сведения раскрывайте только в ответ на подходящий вопрос. Не считайте заранее, что речь идёт о VMware, хостинге, открытом коде или членстве в фонде.` };
}
