import { eventDepartment } from './events';
import type { ChatMessage, Lang } from '../../core/types';
import { companyGroups, companyGroupsByLang, validCompanyConfig, normalizeCompanyConfig, consistentCompanyConfig } from '../../sims/companies';
import { legends } from './legends';
import { difficultyTexts, strings } from './strings';
import type { SimOptions, SimScenario } from './types';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function diceNumbers(seed: number): number[] {
  const next = mulberry32(seed);
  return Array.from({ length: 400 }, () => 1 + Math.floor(next() * 100));
}
export function diceTable(seed: number): string {
  const numbers = diceNumbers(seed);
  return Array.from({ length: 20 }, (_, row) => `R${String(row + 1).padStart(2, '0')}: ${numbers.slice(row * 20, row * 20 + 20).map(n => String(n).padStart(2, '0')).join(' ')}`).join('\n');
}
export function randomSeed(): number {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}
export function randomCompany(seed: number): Record<string, string> {
  const next = mulberry32(seed);
  return normalizeCompanyConfig(Object.fromEntries(companyGroups.map(g => [g.key, g.options[Math.floor(next() * g.options.length)].value])));
}
const NAMES = ['Nordvia', 'Kestrel Cloud', 'Arvelo', 'Tessmark', 'Lumora', 'Brightfold', 'Quillstack', 'Veltra', 'Orsana', 'Halvik'];
/** A fictional name for a company assembled from properties, so the host and the player can refer to it. */
export function companyName(seed: number): string {
  return NAMES[(seed >>> 0) % NAMES.length];
}
/** The Lumenmesh legend names its CNCF level in a phrase that a Sandbox start rewrites. */
const stageLevel: Record<Lang, [string, string]> = { ru: ['на уровне Incubating', 'на уровне Sandbox'], en: ['at the Incubating level', 'at the Sandbox level'] };
/** The heading of the dice table in the core prompt; prompts without it get the short dice rules appended. */
export const diceHeading: Record<Lang, string> = { ru: 'Таблица случайных чисел', en: 'Random number table' };
/** The CNCF scenario keeps the project's real numbers instead of rescaling them to the company stage. */
const incubationScale: Record<Lang, [RegExp, string]> = {
  ru: [/Бюджеты, размеры команды и показатели[^\n]+/, 'Если в карточке компании указаны числа мейнтейнеров, их организаций и пользователей, берите их; если нет, берите значения из описания отдела. Не пересчитывайте эти числа под стадию компании. Записывайте те же числа в блок state и в GOVERNANCE.'],
  en: [/Budgets, team sizes and metrics[^\n]+/, 'If the company card gives the number of maintainers, their organizations and users, use those numbers; if it does not, take the values from the department description. Do not rescale these numbers to the company stage. Record the same numbers in the state block and in GOVERNANCE.'],
};
export function companyText(opts: SimOptions, lang: Lang): string {
  if (opts.companyMode === 'custom') {
    if (!validCompanyConfig(opts.companyConfig) || !consistentCompanyConfig(opts.companyConfig)) throw new Error('Invalid company configuration');
    return strings.customIntro[lang].replace('{name}', companyName(opts.seed)) + '\n\n' + companyGroupsByLang[lang].map(g => g.options.find(o => o.value === opts.companyConfig![g.key])!.text).join('\n\n');
  }
  const company = legends.find(l => l.id === opts.company);
  if (!company) throw new Error(`Unknown company: ${opts.company}`);
  return opts.cncfStart === 'sandbox' ? company.text[lang].replace(...stageLevel[lang]) : company.text[lang];
}
export function promptSize(prompt: string) { return { characters: prompt.length, tokens: Math.ceil(prompt.length / 3.5) }; }
export function compatibleCompany(scenario: SimScenario, opts: SimOptions): boolean {
  if (opts.companyMode === 'custom' && (!validCompanyConfig(opts.companyConfig) || !consistentCompanyConfig(opts.companyConfig))) return false;
  // This scenario has a fixed Incubating project; custom companies do not encode CNCF maturity.
  return scenario.id !== 'oss.incubation' || (opts.companyMode !== 'custom' && opts.company === 'lumenmesh');
}
export function buildPrompt(scenario: SimScenario, opts: SimOptions, lang: Lang): string {
  if (!compatibleCompany(scenario, opts)) throw new Error('Scenario requires the Incubating Lumenmesh legend');
  const values: Record<string, string> = {
    SEED: String(opts.seed >>> 0), DICE: diceTable(opts.seed), DIFFICULTY: difficultyTexts[opts.difficulty][lang],
    TURNS: String(opts.turns), TURN_UNIT: scenario.turnUnit[lang], COMPANY: companyText(opts, lang), WORLD: scenario.world?.[lang] ?? '', DEPARTMENT: departmentText(scenario, opts, lang), LANG_RULES: strings.langRules[lang],
  };
  const source = scenario.id === 'oss.incubation'
    ? scenario.prompt[lang].replace(...incubationScale[lang])
    : scenario.prompt[lang];
  const prompt = source.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
  if (prompt.includes('{{')) throw new Error(`Unresolved prompt placeholder in ${scenario.id}`);
  return scenario.prompt[lang].includes(diceHeading[lang]) ? prompt : `${prompt}\n\n${strings.diceRules[lang]}`;
}

/** Match complete fences only; ignore apparent fences nested inside other code. */
export function hasFence(text: string, info: 'state' | 'debrief'): boolean {
  let open: string | null = null;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (open !== null) {
      if (/^```\s*$/.test(line)) {
        if (open === info) return true;
        open = null;
      }
    } else {
      const match = /^```(\S*)\s*$/.exec(line);
      if (match) open = match[1];
    }
  }
  return false;
}

/** Preserve system instructions, the latest complete GM ledger, and a 12-message tail. */
export function trimHistory(messages: readonly ChatMessage[]): ChatMessage[] {
  const history = messages.filter(m => m.role !== 'system');
  let ledger = -1;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'assistant' && hasFence(history[i].content, 'state')) { ledger = i; break; }
  }
  const tail = Math.max(0, history.length - 12);
  return [...messages.filter(m => m.role === 'system'), ...history.filter((_, i) => i === ledger || i >= tail)];
}

function departmentText(scenario: SimScenario, opts: SimOptions, lang: Lang): string {
  if (scenario.id === 'events.kubecon') return eventDepartment(opts);
  const department = scenario.department?.[lang] ?? '';
  return scenario.id === 'oss.incubation' ? incubationDepartment(department, opts, lang) : department;
}

/** Stage-specific targets; do not relabel graduation criteria as incubation criteria. */
export function incubationDepartment(department: string, opts: SimOptions, lang: Lang = 'ru'): string {
  if (opts.cncfStart !== 'sandbox') return department;
  if (lang === 'en') return department
    .replace('The project recently moved from Sandbox to Incubating.', 'The project is at the Sandbox level.')
    .replace(/The goal for this period[^\n]+/, 'The goal for this period is to prepare the project for a future application to the Incubating level. Check the work against the Incubating application template: documented project governance that does not depend on a single company, with decisions recorded; the process by which people become maintainers and stop being maintainers, with examples; the maintainers’ current employers and enough active maintainers for the size of the project; a contributor ladder, public communication channels and contribution activity; the architecture, the roadmap and the release process; the vulnerability reporting process, roles in responding to vulnerabilities, access control, a security self-assessment and the basic OpenSSF Best Practices badge (passing); at least three independent adopters (use in development and testing also counts), a public list of adopters and integrations, a TOC review and five to seven candidates for interviews; a technical review, a governance review and a general project review. Keep required evidence separate from recommended evidence. An external security audit and maintainers from at least two organizations are not required for acceptance at this stage. Source: https://github.com/cncf/toc/blob/main/.github/ISSUE_TEMPLATE/template-incubation-application.md')
    .replace('Security audit readiness from 0 to 100; an audit through the foundation takes several months, and there is a queue for it.', 'Security self-assessment readiness from 0 to 100; track the security policy and the vulnerability reporting process.')
    .replace('including the maintainer track', 'in the formats available to the project')
    .replace('for Incubating projects', 'for Sandbox projects')
    .replace('Graduated-level criteria', 'Incubating-level criteria');
  return department
    .replace('Проект недавно перешёл с уровня Sandbox на уровень Incubating.', 'Проект находится на уровне Sandbox.')
    .replace(/Цель на этот срок[^\n]+/, 'Цель на этот срок — подготовить проект к будущей заявке на уровень Incubating. Сверяйтесь с шаблоном заявки на Incubating: задокументированное управление проектом, не зависящее от одной компании, и записанные решения; порядок, по которому люди становятся мейнтейнерами и перестают ими быть, с примерами; текущие места работы мейнтейнеров и достаточное для объёма проекта число активных мейнтейнеров; лестница участника, публичные каналы общения и активность вклада; архитектура, дорожная карта и процесс выпусков; порядок сообщения об уязвимостях, роли при ответе на них, контроль доступа, самооценка безопасности и базовый значок OpenSSF Best Practices (passing); не меньше трёх независимых пользователей (подходит и использование в разработке и тестах), публичный список пользователей и интеграций, проверка TOC и пять–семь кандидатов на интервью; техническая проверка, проверка управления и общая проверка проекта. Отделяйте обязательные свидетельства от рекомендованных. Внешний аудит безопасности и мейнтейнеры не меньше чем из двух организаций для принятия на этой стадии не требуются. Источник: https://github.com/cncf/toc/blob/main/.github/ISSUE_TEMPLATE/template-incubation-application.md')
    .replace('Готовность к аудиту безопасности от 0 до 100; аудит через фонд занимает несколько месяцев, и очередь на него есть.', 'Готовность самооценки безопасности от 0 до 100; отслеживайте политику безопасности и порядок сообщения об уязвимостях.')
    .replace('включая трек мейнтейнеров', 'с доступными проекту форматами')
    .replace('для проектов уровня Incubating', 'для проектов уровня Sandbox')
    .replace('критерии уровня Graduated', 'критерии уровня Incubating');
}
