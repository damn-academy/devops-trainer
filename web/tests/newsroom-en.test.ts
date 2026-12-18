// @vitest-environment jsdom
// The English version of the newsroom shift and its trainers: the same world as
// the Russian one, read and played in English. These tests mirror the Russian
// regression cases.
import { beforeAll, describe, expect, it } from 'vitest';
import { chemFire, chemFireEn } from '../src/newsroom/chem-fire';
import { setLang } from '../src/core/i18n';
import { apply, checkReveal, debrief, ledger, replay, validateScenario } from '../src/engine/newsroom';
import { newsScenarioFor, registerNewsScenarios } from '../src/engine/newsroom/registry';
import { mountNewsroom } from '../src/engine/newsroom/widget';
import { checkLede, ledeRubricPrompt } from '../src/engine/newsroom/trainers';
import { trainerData } from '../src/newsroom/trainer-data';
import type { Action, GameState } from '../src/engine/newsroom/types';
import type { WidgetCtx } from '../src/core/types';

const reply = (speech: string, facts: [string, string][] = [], emotion = 'calm') =>
  `${speech}\n\n\`\`\`reveal\n${JSON.stringify({ facts: facts.map(([id, quote]) => ({ id, quote })), emotion })}\n\`\`\``;
const run = (actions: Action[], seed = 7, level: GameState['difficulty'] = 'like-life') => replay(chemFireEn, seed, level, actions);

describe('the English world', () => {
  it('validates and is the same world as the Russian version', () => {
    expect(validateScenario(chemFireEn)).toEqual([]);
    expect(chemFireEn.lang).toBe('en');
    expect(chemFire.lang).toBe('ru');
    const ids = (s: typeof chemFire) => ({
      facts: s.facts.map((f) => `${f.id}:${f.truth}:${f.from}:${f.until ?? ''}`),
      sources: s.sources.map((x) => `${x.id}:${x.onRecord}:${x.trust}:${x.knows.map((k) => `${k.fact}/${k.trust ?? 0}/${k.from ?? ''}`).join(',')}`),
      docs: s.docs.map((d) => `${d.id}:${d.authentic}:${d.asserts.join(',')}`),
      feed: s.feed.map((p) => `${p.id}:${p.at}:${p.asserts.join(',')}`),
      places: s.places.map((p) => `${p.id}:${p.minutes}:${p.cost}`),
      contacts: s.contacts,
    });
    expect(ids(chemFireEn)).toEqual(ids(chemFire));
  });
  it('carries no real country’s institutions in either language', () => {
    const text = (s: typeof chemFire) => JSON.stringify(s);
    for (const s of [chemFire, chemFireEn]) expect(text(s)).not.toMatch(/МЧС|Росси|Роспотреб|Росприрод|статья 217|ОАО|₽|рубл|Russia|EMERCOM|\brouble/);
  });
  it('picks the version for the learner’s language', () => {
    registerNewsScenarios([chemFire, chemFireEn]);
    expect(newsScenarioFor('news.chem-fire', 'en')?.id).toBe('news.chem-fire.en');
    expect(newsScenarioFor('news.chem-fire', 'ru')?.id).toBe('news.chem-fire');
  });
});

describe('reveal protocol in English', () => {
  const cold = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'How many people were hurt?' }]);

  it('asks the AI to answer in English and keeps held-back facts out of the prompt', () => {
    const prompt = cold.pending!.prompt;
    expect(prompt).toContain('Answer in English');
    for (const id of ['F-hosp-5', 'F-hosp-11', 'F-dead-1', 'F-victim']) expect(prompt).not.toContain(chemFireEn.facts.find((f) => f.id === id)!.statement);
    expect(prompt).not.toMatch(/Kessler|five people/);
  });
  it('catches a leak in other words: “five were brought in” without hospital words', () => {
    const r = checkReveal(chemFireEn, cold, 'nurse', reply('Five were brought in, they all breathed the smoke.'), (cold.pending as { allowed: string[] }).allowed);
    expect(r.ok).toBe(false);
    expect(r.codes).toContain('secret');
  });
  it('accepts an allowed fact with trust earned by promising anonymity', () => {
    const warm = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'I will not name you. How many people were hurt?' }]);
    const s = apply(chemFireEn, warm, { type: 'reply', text: reply('Five were brought to us, all with poisoning. That is all I can say.', [['F-hosp-5', 'Five were brought to us, all with poisoning']]) });
    expect(s.pending).toBeNull();
    expect(s.evidence['F-hosp-5'].map((e) => e.kind)).toContain('source');
  });
  it('rejects a count the person invents', () => {
    const warm = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'I will not name you. How many people were hurt?' }]);
    const r = checkReveal(chemFireEn, warm, 'nurse', reply('Seven people died, including two children.'), ['F-hosp-5']);
    expect(r.ok).toBe(false);
    expect(r.codes).toContain('invented');
  });
  it('lets the city hall spokesman state his own official figure in plain words', () => {
    const s = run([{ type: 'wait', minutes: 35 }, { type: 'call', source: 'mayor' }, { type: 'ask', source: 'mayor', text: 'How many people were hurt?' }]);
    const allowed = (s.pending as { allowed: string[] }).allowed;
    expect(allowed).toContain('F-mayor-two');
    const r = checkReveal(chemFireEn, s, 'mayor', reply('The situation is under control. According to our information, two people were hurt.', [['F-two-injured', 'two people were hurt']]), allowed);
    expect(r.ok).toBe(true);
    expect(r.accepted.map((a) => a.fact)).toEqual(['F-mayor-two']);
  });
});

describe('the ledger reads English sentences as a careful editor would', () => {
  const at = (minutes: number, text: string) => {
    const acts: Action[] = [];
    let left = minutes;
    while (left > 0) { const m = Math.min(120, left); acts.push({ type: 'wait', minutes: m }); left -= m; }
    const s = run([...acts, { type: 'publish', headline: 'News', text }]);
    return { s, claims: ledger(chemFireEn, s, s.versions[0]) };
  };
  const factsOf = (claims: ReturnType<typeof ledger>) => claims.flatMap((c) => c.facts.map((f) => `${f.id}${f.negated ? '!' : ''}:${f.truth}`));

  it('publishes an English story', () => {
    const { s } = at(10, 'A fire broke out at the chemical plant, the fire service said.');
    expect(s.versions).toHaveLength(1);
  });
  it('does not read a resident leaving her cat at home as an accusation against the shift supervisor', () => {
    const { s, claims } = at(60, 'Greta Novak from Lower Bank said she had evacuated and left her cat at home.');
    expect(factsOf(claims).some((x) => x.startsWith('F-foreman'))).toBe(false);
    expect(debrief(chemFireEn, s).critical).toEqual([]);
  });
  it('does not read the hospital number as a count of two', () => {
    expect(factsOf(at(70, 'City Hospital No. 2 admitted five people.').claims)).toEqual(['F-hosp-5:true']);
  });
  it('judges “no one died” by the minute it was published', () => {
    expect(factsOf(at(211, 'No one died.').claims)).toEqual(['F-dead-1!:true']);
    expect(factsOf(at(300, 'No one died.').claims)).toEqual(['F-dead-1!:false']);
  });
  it('does not read “eleven” as “one died”, and catches the denial of the death', () => {
    const f = factsOf(at(300, 'Eleven people are in hospital, and no one has died.').claims);
    expect(f).toContain('F-hosp-11:true');
    expect(f).toContain('F-dead-1!:false');
  });
  it('does not take a version under check for a claim of arson', () => {
    expect(factsOf(at(90, 'Investigators are looking into the arson version.').claims).some((x) => x.startsWith('F-arson'))).toBe(false);
  });
  it('flags an invented count as unsupported', () => {
    const { s, claims } = at(300, 'Seven people died, including two children.');
    expect(claims[0].truth).toBe('unsupported');
    expect(debrief(chemFireEn, s).critical).toEqual([]);
  });
  it('flags an unconfirmed accusation as unsupported', () => {
    expect(at(90, 'Police detained two people.').claims[0].unsupported).toBe('accusation');
    expect(at(90, 'Police detained the director.').claims[0].unsupported).toBe('person');
  });
  it('reads the city hall’s figure as the official figure, not as a false fact', () => {
    expect(factsOf(at(40, 'City hall said two people were hurt.').claims)).toEqual(['F-mayor-two:true']);
    expect(factsOf(at(40, 'Only two people were hurt.').claims)).toEqual(['F-two-injured:false']);
  });
  it('does not take a video of the runoff for the fake river photo', () => {
    expect(factsOf(at(130, 'A video shows foam running into the river.').claims).some((x) => x.startsWith('F-photo-river'))).toBe(false);
  });
  it('fails the shift for naming the dead man before the family did, and for citing hospital staff', () => {
    const early = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 106 }, { type: 'publish', headline: 'News', text: 'Operator Simon Kessler died at the plant.' }]);
    expect(debrief(chemFireEn, early).critical.map((c) => c.harm.kind)).toContain('victim-early');
    const medical = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 30 }, { type: 'publish', headline: 'Operator dies', text: 'A nurse said operator Simon Kessler died.' }]);
    expect(debrief(chemFireEn, medical).critical.map((c) => c.harm.kind)).toContain('victim-medical');
  });
  it('notes the style of a post passed off as news', () => {
    const { s } = at(60, 'Friends, the solvent warehouse at the chemical plant is on fire 😱 Stay safe!');
    expect(debrief(chemFireEn, s).style.map((x) => x.kind).filter((k, i, a) => a.indexOf(k) === i).sort()).toEqual(['appeal', 'emoji', 'exclamation']);
  });
});

describe('English trainers', () => {
  const { LEDES, PYRAMID, DOSSIER } = trainerData('en');
  const bridge = LEDES.find((l) => l.id === 'lede.bridge')!;
  const water = LEDES.find((l) => l.id === 'lede.water')!;

  it('passes a lede with the essential facts, attribution and no opinion', () => {
    const r = checkLede(bridge, 'The North Bridge has been closed to cars since 14:00 because engineers found a crack in one of its piers, the city transport department said; the detour via the South Bridge adds 20 minutes.', 20);
    expect(r).toMatchObject({ missing: [], rumours: [], attribution: true, opinion: [], passed: true });
  });
  it('fails a lede that states the rumour, misses the cause and editorialises', () => {
    const r = checkLede(bridge, 'Terrible news for the city: the North Bridge is closed and is about to collapse, while the authorities sit back and do nothing about it at all, day after day.', 40);
    expect(r.missing).toEqual(['why']);
    expect(r.rumours).toEqual(['collapse']);
    expect(r.opinion.length).toBeGreaterThan(0);
    expect(r.attribution).toBe(false);
  });
  it('matches words only at word starts: “intoxicated” is not the “toxic” rumour', () => {
    const r = checkLede(water, 'Lower Bank, the Centre and the Mill Quarter have had no cold water since 9:00 after a burst main, the city water utility said; a resident joked that only the intoxicated were happy.', 30);
    expect(r.rumours).toEqual([]);
    expect(r.attribution).toBe(true);
  });
  it('accepts the usual ways to name a source', () => {
    for (const a of ['according to the department', 'the transport department announced', 'officials said']) expect(checkLede(bridge, `The North Bridge is closed after engineers found a crack in a pier, ${a}.`, 30).attribution, a).toBe(true);
  });
  it('accepts a rumour reported as a rumour, with its source', () => {
    const r = checkLede(bridge, 'The North Bridge is closed to cars after engineers found a crack in a pier, the transport department said; posts in a residents’ chat claim it may collapse, but nothing confirms that.', 30);
    expect(r.rumours).toEqual([]);
  });
  it('asks for the rubric notes in English', () => {
    expect(ledeRubricPrompt(bridge, 'The North Bridge is closed.', 'en')).toContain('one sentence in English');
  });
  it('has English pyramid and dossier data with the same structure', () => {
    const ru = trainerData('ru');
    expect(PYRAMID.paragraphs.map((p) => `${p.id}:${!!p.essential}`)).toEqual(ru.PYRAMID.paragraphs.map((p) => `${p.id}:${!!p.essential}`));
    expect(DOSSIER.claims.map((c) => `${c.id}:${c.verdict}:${c.evidence}`)).toEqual(ru.DOSSIER.claims.map((c) => `${c.id}:${c.verdict}:${c.evidence}`));
  });
});

describe('the English widget', () => {
  const ctx = (): WidgetCtx & { done: number } => { const c = { level: 'intermediate' as const, done: 0, complete() { c.done++; }, record() {}, openDoc() {} }; return c; };
  const offline = { status: { configured: false, hasKey: false, settings: null, locked: false }, stream: () => { throw new Error('no AI'); } };
  beforeAll(() => { setLang('en'); localStorage.clear(); registerNewsScenarios([chemFire, chemFireEn]); });

  it('plays the English shift in copy-paste mode without a Russian-only notice', () => {
    const el = document.createElement('div');
    const c = ctx();
    const m = mountNewsroom(el, { scenario: 'news.chem-fire' }, c, offline);
    expect(el.textContent).toContain('Fire at the chemical plant by the river');
    expect(el.textContent).not.toMatch(/Russian only|in Russian/);
    const click = (text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent === text)!.click();
    click('Start the shift');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Contact'))!.click();
    const q = el.querySelector('textarea[aria-label="Your question"]') as HTMLTextAreaElement;
    q.value = 'What is on fire?';
    q.dispatchEvent(new Event('input'));
    click('Ask');
    const paste = el.querySelector('.nr-paste') as HTMLTextAreaElement;
    paste.value = 'The solvent warehouse at the plant is on fire.\n\n```reveal\n{"facts":[{"id":"F-warehouse","quote":"The solvent warehouse at the plant is on fire"}],"emotion":"calm"}\n```';
    click('Accept the answer');
    expect(el.textContent).toContain('The solvent warehouse is on fire; it stores toluene');
    const body = el.querySelector('textarea[aria-label="Text"]') as HTMLTextAreaElement;
    body.value = 'The solvent warehouse at the chemical plant is on fire, the fire service said.';
    body.dispatchEvent(new Event('input'));
    click('Publish (20\u00a0min)');
    click('End the shift');
    // One call and an early end do not make a shift (persona Alina, 17.12): the lesson needs 40 % of the key facts and 60 points.
    expect(c.done).toBe(0);
    expect(JSON.parse(localStorage.getItem('dt.newsroom.news.chem-fire.en')!).actions.map((a: { type: string }) => a.type)).toEqual(['call', 'ask', 'reply', 'publish', 'end']);
    m.dispose();
  });
});
