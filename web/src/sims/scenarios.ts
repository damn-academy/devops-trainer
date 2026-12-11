import core from './core.ru.md?raw';
import world from './world.ru.md?raw';
import { registerScenarios } from '../engine/deptsim/registry';
import type { SimScenario } from '../engine/deptsim/types';
import department0 from './marketing-quarter.ru.md?raw';
import department0En from './marketing-quarter.en.md?raw';
import department1 from './marketing-blog.ru.md?raw';
import department1En from './marketing-blog.en.md?raw';
import department2 from './pr-crisis.ru.md?raw';
import department2En from './pr-crisis.en.md?raw';
import department3 from './product-quarter.ru.md?raw';
import department3En from './product-quarter.en.md?raw';
import department4 from './sales-dream.ru.md?raw';
import department4En from './sales-dream.en.md?raw';
import department5 from './events-kubecon.ru.md?raw';
import department5En from './events-kubecon.en.md?raw';
import department6 from './oss-incubation.ru.md?raw';
import department6En from './oss-incubation.en.md?raw';

// TODO(en-prompts): Use Russian GM prose until English content is supplied.
const premise = (text: string) => text.split(/\n\s*\n/)[0].match(/[^.!?]+[.!?]/g)!.slice(0, 2).join('').trim();
export const scenarios: SimScenario[] = [
  { id: "marketing.quarter", dept: "marketing", title: { ru: "Квартал в отделе маркетинга", en: "A quarter in the marketing department" },
    premise: { ru: premise(department0), en: premise(department0En) },
    turns: { min: 6, max: 8, default: 6 }, turnUnit: { ru: "две недели", en: "two weeks" },
    prompt: { ru: core, en: core }, world, department: { ru: department0, en: department0En }, russianPrompt: true },
  { id: "marketing.blog", dept: "marketing", title: { ru: "Технический блог до тысячи подписчиков", en: "Growing a technical blog to a thousand subscribers" },
    premise: { ru: premise(department1), en: premise(department1En) },
    turns: { min: 8, max: 12, default: 12 }, turnUnit: { ru: "две недели", en: "two weeks" },
    prompt: { ru: core, en: core }, world, department: { ru: department1, en: department1En }, russianPrompt: true },
  { id: "pr.crisis", dept: "pr", title: { ru: "Неделя кризиса", en: "A week of crisis" },
    premise: { ru: premise(department2), en: premise(department2En) },
    turns: { min: 6, max: 12, default: 10 }, turnUnit: { ru: "полдня, затем день и неделя", en: "half a day, then a day and a week" },
    prompt: { ru: core, en: core }, world, department: { ru: department2, en: department2En }, russianPrompt: true },
  { id: "product.quarter", dept: "product", title: { ru: "Продуктовый квартал", en: "A product quarter" },
    premise: { ru: premise(department3), en: premise(department3En) },
    turns: { min: 4, max: 8, default: 6 }, turnUnit: { ru: "две недели", en: "two weeks" },
    prompt: { ru: core, en: core }, world, department: { ru: department3, en: department3En }, russianPrompt: true },
  { id: "sales.dream100", dept: "sales", title: { ru: "Dream 100: основатель переезжает в США", en: "Dream 100: the founder moves to the US" },
    premise: { ru: premise(department4), en: premise(department4En) },
    turns: { min: 12, max: 26, default: 16 }, turnUnit: { ru: "неделя", en: "one week" },
    prompt: { ru: core, en: core }, world, department: { ru: department4, en: department4En }, russianPrompt: true },
  { id: "events.kubecon", dept: "mixed", title: { ru: "KubeCon через восемь недель", en: "KubeCon in eight weeks" },
    premise: { ru: premise(department5), en: premise(department5En) },
    turns: { min: 10, max: 14, default: 12 }, turnUnit: { ru: "неделя, на конференции полдня", en: "one week, half a day at the conference" },
    prompt: { ru: core, en: core }, world, department: { ru: department5, en: department5En }, russianPrompt: true },
  { id: "oss.incubation", dept: "mixed", title: { ru: "Год проекта в инкубаторе CNCF", en: "A year in CNCF incubation" },
    premise: { ru: premise(department6), en: premise(department6En) },
    turns: { min: 6, max: 12, default: 12 }, turnUnit: { ru: "месяц", en: "one month" },
    prompt: { ru: core, en: core }, world, department: { ru: department6, en: department6En }, russianPrompt: true },
];
let registered = false;
export function registerDepartmentScenarios(): void {
  if (registered) return;
  registerScenarios(scenarios);
  registered = true;
}
