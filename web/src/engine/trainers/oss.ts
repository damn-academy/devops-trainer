import sourceRu from '../../trainers/oss-trainers.ru.md?raw';
import sourceEn from '../../trainers/oss-trainers.en.md?raw';
import { lang, type Lang } from '../../core/i18n';
export type Option = 'A' | 'B';
export interface Governance {
  title: string; description: string;
  groups: { name: string; options: Record<Option, string> }[];
  facts: string[];
  checks: { group?: string; option?: Option; text: string }[];
}
/** Short group names used in the check lines, mapped to the full group headings, per language. */
export const checkGroupsByLang: Record<Lang, Record<string, string>> = {
  ru: {
    Роли: 'Роли', Номинация: 'Номинация мейнтейнера', Снятие: 'Снятие и почётный статус',
    Решения: 'Принятие решений', Безопасность: 'Безопасность', Кодекс: 'Кодекс поведения',
  },
  en: {
    Roles: 'Roles', Nomination: 'Maintainer nomination', Removal: 'Removal and emeritus status',
    Decisions: 'Decision making', Security: 'Security', Conduct: 'Code of conduct',
  },
};
export const checkGroups = checkGroupsByLang.ru;
/** The machine-read phrases of the authored file in each language. */
const syntax = {
  ru: { blocks: 'Блоки для сборки (ученик выбирает по одному варианту в каждой группе):', facts: 'Факты репозитория, с которыми сверяется файл:', checks: 'Проверки (противоречие → объяснение):', selected: /^- Выбрано «(.+) ([AB])» → (.+)$/, always: '- Всегда → ', metrics: 'Показатели:', question: /^\d+\. (.+?) Ответ: (.+)$/gm },
  en: { blocks: 'Building blocks (the learner picks one option in each group):', facts: 'Repository facts the file is checked against:', checks: 'Checks (contradiction → explanation):', selected: /^- Selected "(.+) ([AB])" → (.+)$/, always: '- Always → ', metrics: 'Metrics:', question: /^\d+\. (.+?) Answer: (.+)$/gm },
};
function block(input: string, id: string) {
  const match = [...input.matchAll(/<!-- data: ([^|]+)\| ([^>]+)-->\s*([\s\S]*?)(?=<!-- data:|$)/g)].find(m => m[1].trim() === id);
  if (!match) throw new Error(`Missing data: ${id}`);
  return { title: match[2].trim(), body: match[3].trim() };
}
export function parseGovernance(input: string, language: Lang = 'ru'): Governance {
  const { title, body } = block(input, 'oss.governance');
  const words = syntax[language], groupNames = checkGroupsByLang[language];
  const [intro, rest = ''] = body.split(words.blocks);
  const [groups, tail = ''] = rest.split(words.facts);
  const [facts, checks = ''] = tail.split(words.checks);
  return { title, description: intro.trim(),
    groups: [...groups.matchAll(/## ([^\n]+)\n- A: ([^\n]+)\n- B: ([^\n]+)/g)].map(m => ({ name: m[1].trim(), options: { A: m[2].trim(), B: m[3].trim() } })),
    facts: facts.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2)),
    checks: checks.split('\n').flatMap(l => {
      const selected = l.match(words.selected);
      if (selected) {
        const group = groupNames[selected[1]];
        if (!group) throw new Error(`Unknown check group: ${selected[1]}`);
        return [{ group, option: selected[2] as Option, text: selected[3] }];
      }
      return l.startsWith(words.always) ? [{ text: l.slice(words.always.length) }] : [];
    }),
  };
}
export const governanceRemediesByLang: Record<Lang, string[]> = {
  ru: [
    'Снять права слияния у двух неактивных аккаунтов и записать их почётными',
    'Добавить второго читателя security@ из банка-пользователя и опубликовать список',
    'Провести и записать голосование о принятии GOVERNANCE.md',
  ],
  en: [
    'Revoke merge rights from the two inactive accounts and list them as emeritus',
    'Add a second reader of security@ from the bank that uses the project and publish the list',
    'Hold a vote on adopting GOVERNANCE.md and record it',
  ],
};
export const governanceRemedies = governanceRemediesByLang.ru;
export function applicableChecks(data: Governance, choices: Record<string, Option>, fixes: Record<string, boolean> = {}) {
  return data.checks.filter(c => {
    if (c.group && choices[c.group] !== c.option) return false;
    if (!c.group) return !fixes[2];
    // Groups keep the authored order in both languages: removal is third, security fifth.
    if (c.group === data.groups[2]?.name && c.option === 'A') return !fixes[0];
    if (c.group === data.groups[4]?.name && c.option === 'A') return !fixes[1];
    return true;
  }).map(c => c.text);
}
export function governanceMarkdown(data: Governance, choices: Record<string, Option>) {
  return ['# GOVERNANCE.md', data.description, ...data.groups.map(g => `## ${g.name}\n\n${g.options[choices[g.name]]}`)].join('\n\n');
}
export function parseHealth(input: string, language: Lang = 'ru') {
  const { title, body } = block(input, 'oss.health');
  const words = syntax[language];
  return { title, description: body.split(words.metrics)[0].trim(),
    metrics: body.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2)),
    questions: [...body.matchAll(words.question)].map(m => ({ question: m[1], answer: m[2] })),
  };
}
const governanceByLang = { ru: parseGovernance(sourceRu, 'ru'), en: parseGovernance(sourceEn, 'en') };
const healthByLang = { ru: parseHealth(sourceRu, 'ru'), en: parseHealth(sourceEn, 'en') };
/** The governance trainer in the learner's language. */
export const governanceIn = (language: Lang = lang()) => governanceByLang[language];
/** The project health trainer in the learner's language. */
export const healthIn = (language: Lang = lang()) => healthByLang[language];
/** The repository remedies in the learner's language. */
export const remediesIn = (language: Lang = lang()) => governanceRemediesByLang[language];
export const governance = governanceByLang.ru;
export const health = healthByLang.ru;
