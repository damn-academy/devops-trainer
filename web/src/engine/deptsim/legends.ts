import { legendsByLang } from '../../sims/companies';

export const legends = legendsByLang.ru.map((l, i) => ({ id: l.id, title: { ru: l.label, en: legendsByLang.en[i].label }, text: { ru: l.text, en: legendsByLang.en[i].text } }));
