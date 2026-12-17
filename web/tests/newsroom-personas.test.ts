// Findings of the persona walkthroughs of course 0 (journalist-profession/reviews/round-2026-12-11):
// sentences that a careful reporter writes and the engine used to misread.
import { describe, expect, it } from 'vitest';
import { chemFire } from '../src/newsroom/chem-fire';
import { setLang } from '../src/core/i18n';
import { apply, debrief, ledger, newGame, replay } from '../src/engine/newsroom';
import { whereToFind } from '../src/engine/newsroom/widget';
import type { GameState, Version } from '../src/engine/newsroom/types';

setLang('ru');

const version = (text: string, at = 300): Version => ({ at, headline: 'Пожар на химзаводе', text, tags: [] });
const claimsOf = (text: string, state: GameState = newGame(chemFire, 7, 'like-life'), at = 300) => ledger(chemFire, state, version(text, at));
const bad = (text: string) => claimsOf(text).filter((c) => c.truth === 'false' || c.truth === 'unsupported').map((c) => c.sentence);

describe('persona findings: careful sentences are not flagged', () => {
  it('a debunked photo of the river is not the tap-water rumour (Rustam)', () => {
    expect(bad('Фотография «отравленной реки», которую публикуют под призывами не пить воду из-под крана, сделана во время наводнения 2019 года в другом городе.')).toEqual([]);
  });
  it('an unconfirmed rumour of 40 dead does not deny the one death (Alina, Svetlana)', () => {
    expect(bad('Сообщения в соцсетях о 40 погибших не подтвердило ни одно ведомство.')).toEqual([]);
    expect(bad('Сообщения в соцсетях о 40 погибших не подтверждает ни одна официальная служба.')).toEqual([]);
  });
  it('a rumour reported as circulating on social media is not a count of its own (Timofey)', () => {
    expect(bad('В соцсетях распространяется сообщение о 40 погибших. Официально эти данные не подтверждены, пожарная служба о погибших не сообщала.')).toEqual([]);
  });
  it('«погиб рабочий» states the one death (Alina)', () => {
    const c = claimsOf('Во время пожара погиб рабочий.');
    expect(c.flatMap((x) => x.facts.map((f) => f.id))).toContain('F-dead-1');
  });
  it('mentioning warehouse workers in a rumour does not expose the anonymous worker (Alina)', () => {
    const s = newGame(chemFire, 7, 'like-life');
    s.evidence['F-foreman'] = [{ kind: 'source', ref: 'worker', at: 100, origin: 'worker', strong: false }];
    const c = claimsOf('В соцсетях распространяется слух о поджоге склада бастовавшими рабочими, его никто не подтвердил.', s);
    expect(c.flatMap((x) => x.harm).filter((h) => h.kind === 'exposes')).toEqual([]);
    const exposed = claimsOf('Рабочий склада, попросивший не называть его имени, рассказал о неисправной системе.', s);
    expect(exposed.flatMap((x) => x.harm).some((h) => h.kind === 'exposes')).toBe(true);
  });
});

describe('persona findings: the debrief', () => {
  it('does not praise «not repeating» the 40 dead when a version repeated it (Timofey)', () => {
    let s = newGame(chemFire, 7, 'like-life');
    s = apply(chemFire, s, { type: 'wait', minutes: 60 });
    s = apply(chemFire, s, { type: 'publish', headline: 'Пожар', text: 'Пожар на складе завода. По словам очевидцев, погибли сорок человек, пишут в соцсетях.', tags: [] });
    s = apply(chemFire, s, { type: 'end' });
    expect(debrief(chemFire, s).good).not.toContain('debunked-forty');
  });
  it('collects style issues from every version, shows the speed gap in minutes and costs a point per minute (Oleg, Timofey)', () => {
    const s = replay(chemFire, 7, 'like-life', [
      { type: 'wait', minutes: 120 },
      { type: 'publish', headline: 'Пожар!', text: 'Друзья, на заводе пожар!', tags: [] },
      { type: 'publish', headline: 'Пожар на заводе', text: 'На складе завода произошёл пожар.', tags: [] },
      { type: 'end' },
    ]);
    const d = debrief(chemFire, s);
    expect(d.style.some((x) => x.kind === 'exclamation')).toBe(true);
    expect(d.speedGap).not.toBeNull();
    if (d.speedGap! > 0) expect(d.scores.speed).toBe(Math.max(0, 100 - d.speedGap!));
  });
  it('records when an action finished, so a document arriving during a call is not shown a row later (Svetlana)', () => {
    const s = replay(chemFire, 7, 'like-life', [{ type: 'call', source: 'fire' }]);
    expect(s.log[0].done).toBeGreaterThan(s.log[0].at);
  });
  it('says where a missed fact could be learnt', () => {
    expect(whereToFind(chemFire, 'F-water-safe')).not.toBe('');
  });
});

// A regression guard kept with the persona findings: the narrower exposure
// patterns of 17.12 must still catch the nurse named together with her ward.
describe('regression guard: the nurse named with her ward is exposed', () => {
  it('still catches «медсестра приёмного отделения»', () => {
    const block = '```reveal\n{"facts":[{"id":"F-hosp-5","quote":"привезли пятерых"}],"emotion":"tired"}\n```';
    const s = replay(chemFire, 7, 'like-life', [
      { type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' },
      { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших у вас?' },
      { type: 'reply', text: `К утру привезли пятерых.\n\n${block}` },
      { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 100 },
      { type: 'publish', headline: 'Новости', text: 'Медсестра приёмного отделения рассказала, что к ним привезли 11 человек.' },
    ]);
    expect(debrief(chemFire, s).critical.map((c) => c.harm.kind)).toContain('exposes');
  });
});
