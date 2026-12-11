import legendSourceRu from './legends.ru.md?raw';
import legendSourceEn from './legends.en.md?raw';
import configSourceRu from './company-config.ru.md?raw';
import configSourceEn from './company-config.en.md?raw';
import { parseLegends, parseCompanyConfig, type CompanyGroup } from './parser';
import type { Lang } from '../core/types';

/** Both languages must describe the same presets, groups and options in the same order. */
function sameShape<T>(ru: T[], en: T[], key: (item: T) => string, what: string): void {
  if (ru.map(key).join('\n') !== en.map(key).join('\n')) throw new Error(`English ${what} do not match the Russian ones`);
}
export const legendsByLang: Record<Lang, ReturnType<typeof parseLegends>> = { ru: parseLegends(legendSourceRu), en: parseLegends(legendSourceEn) };
sameShape(legendsByLang.ru, legendsByLang.en, l => l.id, 'company legends');
export const companyGroupsByLang: Record<Lang, CompanyGroup[]> = { ru: parseCompanyConfig(configSourceRu), en: parseCompanyConfig(configSourceEn) };
sameShape(companyGroupsByLang.ru, companyGroupsByLang.en, g => `${g.key}:${g.options.map(o => o.value).join(',')}`, 'company properties');

export const companyLegends = legendsByLang.ru;
/** Keys and values are shared by both languages; labels and prose come from companyGroupsByLang. */
export const companyGroups = companyGroupsByLang.ru;
export const defaultCompanyConfig = (): Record<string, string> => normalizeCompanyConfig(Object.fromEntries(companyGroups.map(g => [g.key, g.options[0].value])));
export function validCompanyConfig(value: unknown): value is Record<string, string> {
  return !!value && typeof value === 'object' && companyGroups.every(g => g.options.some(o => o.value === (value as Record<string, unknown>)[g.key]));
}

export function normalizeCompanyConfig(config: Record<string, string>): Record<string, string> {
  return config.code === 'proprietary' && config.business === 'open-core' ? { ...config, business: 'license' } : { ...config };
}
export function consistentCompanyConfig(config: Record<string, string>): boolean {
  return !(config.code === 'proprietary' && config.business === 'open-core');
}
