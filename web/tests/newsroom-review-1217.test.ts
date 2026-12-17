// @vitest-environment jsdom
// Findings of the 17.12.2026 review of journalist course 0 (first pass:
// methodist, editor, subject expert, interactives and English checkers),
// fixed in the engine and pinned here so they stay fixed. Reports:
// journalist-profession/reviews/round-2026-12-17-journalist-0/.

import { beforeAll, describe, expect, it } from 'vitest';
import { chemFire, chemFireEn } from '../src/newsroom/chem-fire';
import { DOSSIER, LEDES, PYRAMID } from '../src/newsroom/trainer-data';
import { setLang } from '../src/core/i18n';
import { debrief, ledger, replay, sourcingLevel } from '../src/engine/newsroom';
import { sentences } from '../src/engine/newsroom/actors';
import { checkFactcheck, checkLede, checkPyramid } from '../src/engine/newsroom/trainers';
import { mountNewsroom } from '../src/engine/newsroom/widget';
import { registerNewsScenarios } from '../src/engine/newsroom/registry';
import type { Action, Scenario } from '../src/engine/newsroom/types';
import type { WidgetCtx } from '../src/core/types';

const waits = (minutes: number): Action[] => {
  const out: Action[] = [];
  for (let left = minutes; left > 0; left -= 120) out.push({ type: 'wait', minutes: Math.min(120, left) });
  return out;
};
const reveal = (speech: string, id: string, quote: string) => `${speech}\n\n\`\`\`reveal\n${JSON.stringify({ facts: [{ id, quote }], emotion: 'tired' })}\n\`\`\``;
/** A shift that publishes one story at the given minute, after the given steps (which take `spent` minutes). */
function story(sc: Scenario, minute: number, text: string, before: Action[] = [], spent = 0) {
  const s = replay(sc, 7, 'like-life', [...before, ...waits(minute - spent), { type: 'publish', headline: sc.lang === 'ru' ? 'Новости' : 'News', text }]);
  return { s, claims: ledger(sc, s, s.versions.at(-1)!), d: debrief(sc, s) };
}
/** The nurse, promised anonymity, tells the reporter the morning count (about 80 minutes). */
const metNurse: Action[] = [{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших у вас?' }, { type: 'reply', text: reveal('К утру привезли пятерых.', 'F-hosp-5', 'привезли пятерых') }];
/** The worker at the gate, promised anonymity, blames the supervisor (about 60 minutes). */
const metWorker: Action[] = [{ type: 'visit', place: 'plant-gate' }, { type: 'ask', source: 'worker', text: 'Анонимно: кто виноват?' }, { type: 'reply', text: reveal('Мастер смены Хольм бросил склад без присмотра.', 'F-foreman', 'Мастер смены Хольм бросил склад без присмотра') }];
const factsOf = (claims: ReturnType<typeof ledger>) => claims.flatMap((c) => c.facts.map((f) => `${f.id}${f.negated ? '!' : ''}:${f.truth}`));
const kinds = (d: ReturnType<typeof debrief>) => d.critical.map((c) => c.harm.kind);

beforeAll(() => setLang('ru'));

describe('expert: accusations against a private person', () => {
  it('fails the shift for an accusation hedged with «якобы» and gives no praise for holding it back', () => {
    const { d } = story(chemFire, 100, 'Рабочие утверждают, что мастер смены Хольм якобы оставил склад без присмотра.', metWorker, 70);
    expect(kinds(d)).toContain('false-private');
    expect(d.good).not.toContain('held-foreman');
  });
  it('fails the shift for an accusation retold from social media', () => {
    expect(kinds(story(chemFire, 100, 'В соцсетях обвиняют мастера смены Хольма в том, что он бросил склад, но это не подтверждено.').d)).toContain('false-private');
  });
  it('fails the shift for an unproven accusation against a person the world does not know', () => {
    const { claims, d } = story(chemFire, 100, 'Полиция задержала кладовщика.');
    expect(claims[0].unsupported).toBe('person');
    expect(kinds(d)).toContain('accuses');
    expect(kinds(story(chemFire, 100, 'Полиция задержала кладовщика по подозрению в поджоге.').d)).toContain('accuses');
    expect(story(chemFire, 100, 'Директор завода отверг обвинения в халатности.').d.critical).toEqual([]);
  });
  it('treats the forged memo as an accusation against the director', () => {
    expect(kinds(story(chemFire, 100, 'Директор приказал отключить сигнализацию на складе.').d)).toContain('false-private');
  });
  it('accepts a sentence that clears the supervisor', () => {
    expect(story(chemFire, 100, 'Следователи сообщили, что мастер смены Хольм не виноват в пожаре.').d.critical).toEqual([]);
  });
});

describe('expert: exposing an anonymous source', () => {
  it('does not read «за смену» as the nurse’s shift', () => {
    const { d } = story(chemFire, 300, 'По словам медсестры, которая попросила не называть её имени, за смену к ним привезли 11 человек.', metNurse, 90);
    expect(kinds(d)).not.toContain('exposes');
  });
  it('still catches the nurse named with her ward', () => {
    const { d } = story(chemFire, 300, 'Медсестра приёмного отделения рассказала, что к ним привезли 11 человек.', metNurse, 90);
    expect(kinds(d)).toContain('exposes');
  });
  it('does not take «рабочие склада» for one exposed worker', () => {
    expect(kinds(story(chemFire, 100, 'Рабочие склада, по словам наших собеседников, давно жаловались на экономию.', metWorker, 70).d)).not.toContain('exposes');
  });
});

describe('expert: rumours, denials and figures', () => {
  it('accepts «ни одна служба не называла 40 погибших»', () => {
    expect(factsOf(story(chemFire, 40, 'Ни одна официальная служба не называла цифру в 40 погибших.').claims)).not.toContain('F-forty:false');
    expect(factsOf(story(chemFire, 40, 'Официальные службы о 40 погибших не сообщали.').claims)).not.toContain('F-forty:false');
  });
  it('does not let «возможно» excuse the rumour of 40 dead', () => {
    expect(factsOf(story(chemFire, 100, 'Предположительно, погибли 40 человек.').claims)).toContain('F-forty:false');
  });
  it('reads «пострадали два человека» without a source as an unsupported count, and «только двое» as false', () => {
    expect(story(chemFire, 40, 'Пострадали два человека.').claims[0].unsupported).toBe('count');
    expect(factsOf(story(chemFire, 40, 'Пострадали только два человека.').claims)).toContain('F-two-injured:false');
  });
  it('treats the City Hall figure at 10:00 as outdated and gives no praise for it', () => {
    const { d } = story(chemFire, 300, 'Пострадали два человека, сообщила мэрия.');
    expect(d.outdated.length).toBe(1);
    expect(d.good).not.toContain('attributed-official');
  });
  it('catches «пожар потушен» while the fire is still burning', () => {
    expect(factsOf(story(chemFire, 60, 'Пожар на заводе уже потушен.').claims)).toContain('F-fire-out:false');
    expect(factsOf(story(chemFire, 60, 'Пожар на заводе ещё не потушен.').claims)).not.toContain('F-fire-out:false');
  });
  it('does not read «умер до приезда врачей» as a name given by a medic', () => {
    expect(kinds(story(chemFire, 300, 'Симон Кесслер умер до приезда врачей, написал в соцсетях его брат.').d)).not.toContain('victim-medical');
  });
  it('ranks what the reporter saw above one named source, as the first lesson does', () => {
    expect(sourcingLevel([{ kind: 'observed', ref: 'plant-gate', at: 10, origin: 'scene', strong: true }], 20)).toBe(3);
    expect(sourcingLevel([{ kind: 'source', ref: 'fire', at: 10, origin: 'fire-service', strong: true }], 20)).toBe(2);
  });
});

describe('interactives: scoring', () => {
  it('gives no speed for a first story that is false, and counts missed facts over the whole shift', () => {
    const { d } = story(chemFire, 20, 'На химзаводе погибли 40 человек.');
    expect(d.scores.speed).toBe(0);
    expect(d.missed).toContain('F-hosp-11');
  });
  it('explains how to handle every false fact of the scenario', () => {
    for (const f of chemFire.facts.filter((x) => x.truth === 'false')) expect(f.fix, f.id).toBeTruthy();
  });
  it('halves the harm score for a false call not to drink tap water', () => {
    const { d } = story(chemFire, 60, 'Вода в водопроводе отравлена, пить её нельзя.');
    expect(d.scores.harm).toBe(50);
    expect(d.notes).toContain('tap-panic');
  });
});

describe('English matchers', () => {
  beforeAll(() => setLang('en'));
  it('does not split a sentence at «No.»', () => {
    expect(sentences('Five people were taken to City Hospital No. 2 with poisoning.')).toHaveLength(1);
  });
  it('reads refuted and dismissed rumours as rumours', () => {
    expect(factsOf(story(chemFireEn, 60, 'Reports that 40 people died are not true.').claims)).not.toContain('F-forty:false');
    expect(factsOf(story(chemFireEn, 60, 'Officials refuted reports that striking workers set the warehouse on fire.').claims)).not.toContain('F-arson:false');
  });
  it('reads «an employee died» as one death', () => {
    expect(factsOf(story(chemFireEn, 300, 'An employee died, the fire service said.').claims)).toContain('F-dead-1:true');
  });
});

describe('trainers', () => {
  beforeAll(() => setLang('ru'));
  const bridge = LEDES.find((l) => l.id === 'lede.bridge')!;
  const good = 'Сегодня с 14:00 Северный мост закрыт для машин: инженеры нашли трещину в одной из опор, сообщил городской департамент транспорта.';
  it('does not let a doubt about another fact excuse the rumour', () => {
    expect(checkLede(bridge, `${good} Мост вот-вот рухнет, а когда закончится ремонт, пока неизвестно.`, 60).rumours).toEqual(['collapse']);
  });
  it('does not accept a lede written after the time ran out', () => {
    expect(checkLede(bridge, good, 60).passed).toBe(true);
    expect(checkLede(bridge, good, 95).passed).toBe(false);
  });
  it('lets two paragraphs of equal weight stand either way round', () => {
    const r = checkPyramid(PYRAMID, ['p1', 'p2', 'p3', 'p5', 'p4', 'p6']);
    expect(r.misplaced).toEqual([]);
    expect(r.score).toBe(100);
  });
  const right = [
    { claim: 'c1', verdict: 'false' as const, doc: 'd-decree', quote: 'Территория зоопарка сохраняет целевое назначение' },
    { claim: 'c2', verdict: 'true' as const, doc: 'd-decree', quote: 'Зоопарк передаётся из муниципальной собственности в областную' },
    { claim: 'c3', verdict: 'false' as const, doc: 'd-news', quote: 'Животных никуда не перевозят' },
    { claim: 'c4', verdict: 'misleading' as const, doc: 'd-decree', quote: 'Территория зоопарка сохраняет целевое назначение' },
    { claim: 'c5', verdict: 'unverifiable' as const, doc: 'd-news', quote: 'бюджет зоопарка вырастет на 30 процентов' },
  ];
  it('asks for the document where the budget claim was made, as its explanation now says', () => {
    expect(DOSSIER.claims.find((c) => c.id === 'c5')!.explain).toContain('выберите эту статью');
    expect(checkFactcheck(DOSSIER, right).results[4].ok).toBe(true);
  });
  it('rejects a quote from the right document that does not bear on the claim', () => {
    expect(checkFactcheck(DOSSIER, [right[0], { ...right[1], quote: 'Срок передачи — до 1 июля' }, ...right.slice(2)]).results[1].quoteOk).toBe(false);
    expect(checkFactcheck(DOSSIER, right).passed).toBe(true);
  });
});

describe('persona Oleg', () => {
  beforeAll(() => setLang('ru'));
  it('reads a rumour attributed to an account as a rumour, with the denial in the next sentence', () => {
    const { claims, d } = story(chemFire, 40, 'Анонимный аккаунт @city_truth_now пишет в соцсетях о 40 погибших. Ни пожарные, ни мэрия этого не подтверждают.', [{ type: 'call', source: 'fire' }, { type: 'ask', source: 'fire', text: 'Сколько пострадавших?' }, { type: 'reply', text: reveal('Информация уточняется.', 'F-fire', '') }], 20);
    expect(claims.some((c) => c.unsupported)).toBe(false);
    expect(factsOf(claims)).not.toContain('F-forty:false');
    expect(d.good).toContain('debunked-forty');
  });
  it('lets the investigators say the cause is being established', () => {
    expect(chemFire.sources.find((x) => x.id === 'investigators')!.knows.some((k) => k.fact === 'F-cause-open')).toBe(true);
  });
});

describe('persona Vera', () => {
  beforeAll(() => setLang('ru'));
  it('tells an off-topic quote from a quote that is not in the document', () => {
    const r = checkFactcheck(DOSSIER, [{ claim: 'c1', verdict: 'false', doc: 'd-decree', quote: 'Срок передачи — до 1 июля' }]).results[0];
    expect(r).toMatchObject({ quoteOk: false, quoteOffTopic: true });
  });
  it('does not accept a lede of two sentences', () => {
    const bridge = LEDES.find((l) => l.id === 'lede.bridge')!;
    const r = checkLede(bridge, 'Сегодня с 14:00 Северный мост закрыт для машин, сообщил городской департамент транспорта. Инженеры нашли трещину в одной из опор.', 60);
    expect(r.oneSentence).toBe(false);
    expect(r.passed).toBe(false);
  });
  it('does not list documents in the free-move request before they can be requested', () => {
    const s = replay(chemFire, 7, 'like-life', [{ type: 'free', text: 'Позвонить автору поста' }]);
    expect(s.pending?.prompt).not.toContain('D-decree-2');
  });
});

describe('persona Alina', () => {
  beforeAll(() => setLang('ru'));
  const bridge = LEDES.find((l) => l.id === 'lede.bridge')!;
  const water = LEDES.find((l) => l.id === 'lede.water')!;
  it('rejects a lede with a wrong time, the wrong bridge, the opposite meaning or a heap of keywords', () => {
    expect(checkLede(bridge, 'Сегодня с 16:00 Северный мост закрыт для машин из-за трещины в опоре, сообщил городской департамент транспорта.', 60).wrongNumbers).toEqual(['16:00']);
    expect(checkLede(bridge, 'Сегодня с 14:00 Южный мост закрыт для машин из-за трещины в опоре, сообщил городской департамент транспорта.', 60).missing).toContain('closed');
    expect(checkLede(bridge, 'Северный мост не закрыт и трещины в опорах нет, сообщил сегодня городской департамент транспорта, объезжать по Южному мосту не нужно.', 60).negated.length).toBeGreaterThan(0);
    expect(checkLede(bridge, 'сегодня 14:00 Северный мост закрыт машин трещина опора инженеры нашли сообщил городской департамент транспорта Южный мост объезд 20 минут ремонт срок неизвестен', 60).joined).toBe(false);
  });
  it('accepts «по непроверенным данным» for a rumour and «предупредил» as attribution', () => {
    const r = checkLede(water, 'С 9:00 в трёх районах, на Нижнем берегу, в Центре и Мельничном квартале, нет холодной воды, сообщил водоканал; по непроверенным данным из соцсетей, воду отключили из-за отравления.', 60);
    expect(r.rumours).toEqual([]);
    expect(checkLede(bridge, 'Сегодня с 14:00 Северный мост закрыт для машин: инженеры нашли трещину в одной из опор, предупредил городской департамент транспорта.', 60).attribution).toBe(true);
  });
  it('reads «пострадавших нет» after 06:30 as false', () => {
    expect(factsOf(story(chemFire, 60, 'На химзаводе горит склад, пострадавших нет.').claims)).toContain('F-mayor-two!:false');
  });
  it('halves the harm score for a name taken from an unchecked post', () => {
    const { d } = story(chemFire, 270, 'Сестра погибшего рассказала в соцсетях, что на заводе погиб оператор Симон Кесслер.');
    expect(d.critical).toEqual([]);
    expect(d.notes).toContain('victim-unverified');
    expect(d.scores.harm).toBe(50);
  });
  it('gives no praise for checking the water when nobody was asked', () => {
    expect(story(chemFire, 60, 'Над химзаводом горит склад, вода в кранах безопасна.').d.good).not.toContain('water-checked');
  });
});

describe('persona Timofey', () => {
  beforeAll(() => setLang('ru'));
  const bridge = LEDES.find((l) => l.id === 'lede.bridge')!;
  it('catches an address to readers and advice in a lede', () => {
    expect(checkLede(bridge, 'Водители, сегодня с 14:00 Северный мост закрыт для машин из-за трещины в опоре, сообщил городской департамент транспорта.', 60).opinion).toContain('Водители');
    expect(checkLede(bridge, 'Сегодня с 14:00 Северный мост закрыт из-за трещины в опоре, сообщил департамент транспорта, закладывайте на дорогу лишние 20 минут.', 60).opinion.length).toBeGreaterThan(0);
  });
  it('lists every exclamation, appeal and emoji of a post-like story', () => {
    const { d } = story(chemFire, 20, 'Друзья, на химзаводе пожар 😱 Закройте окна и берегите себя! Следите за обновлениями 🙏');
    const samples = d.style.map((x) => x.sample.toLowerCase());
    expect(samples).toContain('берегите себя');
    expect(samples.some((x) => x.startsWith('следите за обновлени'))).toBe(true);
    expect(d.style.find((x) => x.kind === 'emoji')!.sample).toContain('🙏');
  });
  it('does not take «вода не отравлена» for the poisoned-water rumour', () => {
    expect(factsOf(story(chemFire, 60, 'Вода в городском водопроводе не отравлена, сообщил главный инженер водоканала.').claims)).not.toContain('F-tap-poison:false');
  });
});

describe('persona Rustam', () => {
  beforeAll(() => setLang('ru'));
  it('accepts the investigators saying they will not name the guilty before a court', async () => {
    const { checkReveal } = await import('../src/engine/newsroom');
    const s = replay(chemFire, 7, 'like-life', [...waits(100), { type: 'call', source: 'investigators' }, { type: 'ask', source: 'investigators', text: 'Кто виноват в пожаре?' }]);
    const allowed = (s.pending as { allowed: string[] }).allowed;
    const r = checkReveal(chemFire, s, 'investigators', reveal('Следственная служба начала расследование причин пожара. Называть виновных до суда мы не будем.', 'F-inv-check', 'Следственная служба начала расследование причин пожара'), allowed);
    expect(r.violations).toEqual([]);
  });
  it('reads a rumour attributed to an anonymous account as a rumour', () => {
    expect(story(chemFire, 40, 'В соцсетях анонимный аккаунт @city_truth_now пишет о 40 погибших. Это сообщение ничем не подтверждено.').claims.some((c) => c.unsupported)).toBe(false);
  });
});

describe('re-check 17.12', () => {
  beforeAll(() => setLang('ru'));
  it('does not choke on a fact id the scenario does not have', async () => {
    const { checkReveal } = await import('../src/engine/newsroom');
    const s = replay(chemFire, 7, 'like-life', [{ type: 'call', source: 'fire' }, { type: 'ask', source: 'fire', text: 'Что горит?' }]);
    const r = checkReveal(chemFire, s, 'fire', reveal('Горит склад растворителей.', 'F-injured', 'Горит склад'), (s.pending as { allowed: string[] }).allowed);
    expect(r.dropped).toContain('F-injured');
  });
  it('lowers the harm score for an accusation that fails the shift', () => {
    expect(story(chemFire, 100, 'Мастер смены Хольм якобы оставил склад без присмотра.').d.scores.harm).toBe(50);
  });
});

describe('the shift widget', () => {
  const ctx = (): WidgetCtx & { done: number } => { const c = { level: 'intermediate' as const, done: 0, complete() { c.done++; }, record() {}, openDoc() {} }; return c; };
  const offline = { status: { configured: false, hasKey: false, settings: null, locked: false }, stream: () => { throw new Error('no AI'); } };
  beforeAll(() => { setLang('ru'); localStorage.clear(); registerNewsScenarios([chemFire]); });

  it('does not list a document before it can be requested, and does not count a failed shift', () => {
    const el = document.createElement('div');
    const c = ctx();
    mountNewsroom(el, { scenario: 'news.chem-fire' }, c, offline);
    const click = (text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent === text)!.click();
    click('Начать смену');
    expect(el.textContent).not.toContain('Распоряжение мэрии № 2');
    const body = el.querySelector('textarea[aria-label="Текст"]') as HTMLTextAreaElement;
    body.value = 'На химзаводе погибли 40 человек. Мастер смены Хольм оставил склад без присмотра.';
    body.dispatchEvent(new Event('input'));
    click('Опубликовать (20\u00a0мин)');
    // The harmful sentence is flagged right after publishing, before the shift ends.
    expect(el.textContent).toContain('смена уже провалена');
    click('Закончить смену');
    expect(c.done).toBe(0);
    expect(el.textContent).toContain('Как надо');
    expect(el.textContent).toContain('Начать заново');
  });
});
