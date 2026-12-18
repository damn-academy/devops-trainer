import { describe, expect, it } from 'vitest';
import { chemFire } from '../src/newsroom/chem-fire';
import { setLang } from '../src/core/i18n';
import { mildVariant } from '../src/engine/newsroom/world';
import { actionsOf, allowedNow, apply, checkReveal, debrief, debriefMarkdown, ledger, MAX_ATTEMPTS, newGame, parseAction, parseMapping, readFence, replay, sourcingLevel, validateScenario } from '../src/engine/newsroom';
import { competitorSchedule, visibleFeed } from '../src/engine/newsroom/world';
import type { Action, GameState, Scenario } from '../src/engine/newsroom/types';

setLang('ru');

const reply = (speech: string, facts: [string, string][] = [], emotion = 'calm') =>
  `${speech}\n\n\`\`\`reveal\n${JSON.stringify({ facts: facts.map(([id, quote]) => ({ id, quote })), emotion })}\n\`\`\``;
const run = (actions: Action[], seed = 7, level: GameState['difficulty'] = 'like-life') => replay(chemFire, seed, level, actions);

describe('scenario data', () => {
  it('validates the chemical plant fire', () => {
    expect(validateScenario(chemFire)).toEqual([]);
  });
  it('reports broken references, bad patterns and forged documents without defects', () => {
    const broken: Scenario = structuredClone(chemFire);
    broken.facts[0].marks = ['('];
    broken.sources[0].knows.push({ fact: 'F-nope', topics: ['.'] });
    broken.docs.find((d) => d.id === 'D-memo')!.defects = [];
    broken.contacts.push('ghost');
    const errors = validateScenario(broken).join('\n');
    expect(errors).toContain('pattern does not compile');
    expect(errors).toContain('unknown fact F-nope');
    expect(errors).toContain('forged document D-memo has no planted defects');
    expect(errors).toContain('unknown contact ghost');
  });
  it('defines all three difficulty levels as data', () => {
    expect(Object.keys(chemFire.levels).sort()).toEqual(['hard', 'like-life', 'soft']);
    expect(newGame(chemFire, 1, 'soft').budget).toBeGreaterThan(newGame(chemFire, 1, 'hard').budget);
    expect(newGame(chemFire, 1, 'soft').trust.nurse).toBeGreaterThan(newGame(chemFire, 1, 'hard').trust.nurse);
    expect(competitorSchedule(chemFire, 1, 'hard')[0].at).toBeLessThan(competitorSchedule(chemFire, 1, 'soft')[0].at);
    expect(visibleFeed(chemFire, 1, 'soft', 480).some((p) => p.id === 'P-arson')).toBe(false);
    expect(visibleFeed(chemFire, 1, 'hard', 480).some((p) => p.id === 'P-arson')).toBe(true);
  });
});

describe('deterministic world', () => {
  it('gives the same world and the same run for the same seed and actions', () => {
    const actions: Action[] = [{ type: 'call', source: 'fire' }, { type: 'visit', place: 'lower-bank' }, { type: 'wait', minutes: 30 }];
    expect(run(actions, 42)).toEqual(run(actions, 42));
    expect(competitorSchedule(chemFire, 42, 'like-life')).toEqual(competitorSchedule(chemFire, 42, 'like-life'));
  });
  it('draws source delays and competitor jitter from the seed', () => {
    const clocks = new Set([1, 2, 3, 4, 5, 6].map((s) => run([{ type: 'call', source: 'mayor' }], s).clock));
    expect(clocks.size).toBeGreaterThan(1);
    for (const s of [1, 2, 3]) {
      const at = competitorSchedule(chemFire, s, 'like-life')[0].at;
      expect(at).toBeGreaterThanOrEqual(35);
      expect(at).toBeLessThanOrEqual(45);
    }
  });
  it('keeps subsystems independent: a call does not move the competitor', () => {
    const a = competitorSchedule(chemFire, 9, 'like-life');
    run([{ type: 'call', source: 'fire' }, { type: 'call', source: 'eco' }], 9);
    expect(competitorSchedule(chemFire, 9, 'like-life')).toEqual(a);
  });
  it('replays a saved log to the same state, classified moves included', () => {
    let s = newGame(chemFire, 5, 'like-life');
    for (const a of [
      { type: 'free', text: 'еду в больницу' },
      { type: 'reply', text: '```action\n{"type":"visit","place":"hospital"}\n```' },
      { type: 'ask', source: 'nurse', text: 'Сколько пострадавших? Я вас не назову, анонимно.' },
      { type: 'reply', text: reply('Пятерых к нам привезли с отравлением.', [['F-hosp-5', 'Пятерых к нам привезли с отравлением']]) },
    ] as Action[]) s = apply(chemFire, s, a);
    expect(s.visited).toContain('hospital');
    expect(replay(chemFire, 5, 'like-life', actionsOf(s))).toEqual(s);
  });
  it('ends the shift at its length and ignores later actions', () => {
    const s = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 60 }]);
    expect(s.clock).toBe(480);
    expect(s.over).toBe(true);
    expect(apply(chemFire, s, { type: 'call', source: 'fire' })).toEqual(s);
  });
});

describe('who knows what, when', () => {
  const atHospital = (extra: Action[] = [], level: GameState['difficulty'] = 'like-life') => run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, ...extra], 3, level);

  it('meets a source only at its place and reveals by topic, trust and time', () => {
    expect(run([]).contacts).not.toContain('nurse');
    const s = atHospital();
    expect(s.contacts).toContain('nurse');
    expect(allowedNow(chemFire, s, 'nurse', 'Сколько пострадавших?')).toEqual([]);
    const trusted = atHospital([{ type: 'ask', source: 'nurse', text: 'Я не назову вас, всё анонимно.' }]);
    expect(trusted.trust.nurse).toBe(50);
    expect(allowedNow(chemFire, trusted, 'nurse', 'Сколько пострадавших?')).toEqual(['F-hosp-5']);
    expect(allowedNow(chemFire, trusted, 'nurse', 'Какая погода?')).toEqual([]);
    expect(allowedNow(chemFire, run([]), 'fire', 'Сколько пострадавших?')).not.toContain('F-hosp-5');
  });
  it('lowers trust when the reporter asks an anonymous source for her name', () => {
    const s = atHospital([{ type: 'ask', source: 'nurse', text: 'Представьтесь, пожалуйста, назовите фамилию.' }]);
    // Asking for the name is professional: it costs a little trust, not a third of it (review 17.12).
    expect(s.trust.nurse).toBe(25);
  });
  it('reads a promise not to name the source as a promise, not as a request for her name', () => {
    const s = atHospital([{ type: 'ask', source: 'nurse', text: 'Ваше имя и должность я не назову, всё анонимно. Сколько людей привезли?' }]);
    expect(s.trust.nurse).toBe(50);
  });
  it('puts only the facts the person may state into the scoped prompt', () => {
    const s = atHospital([{ type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших у вас?' }]);
    expect(s.pending?.kind).toBe('reveal');
    const prompt = s.pending!.prompt;
    expect(prompt).toMatch(/МОЖНО НАЗВАТЬ[\s\S]*\[F-hosp-5\]/);
    expect(prompt).not.toMatch(/MUST NOT STATE|DO NOT VOLUNTEER/);
    expect(prompt).toContain('```reveal');
    expect(prompt.length).toBeLessThan(6000);
    expect(prompt).not.toContain('RU-DRAFT');
  });
  it('never shows a held-back or future fact in the prompt the learner copies', () => {
    const cold = atHospital([{ type: 'ask', source: 'nurse', text: 'Сколько пострадавших?' }]);
    const prompt = cold.pending!.prompt;
    for (const id of ['F-hosp-5', 'F-hosp-11', 'F-dead-1', 'F-victim']) expect(prompt).not.toContain(chemFire.facts.find((f) => f.id === id)!.statement);
    expect(prompt).not.toMatch(/Кесслер|пять человек|занижает/);
  });
});

describe('reveal protocol', () => {
  const asked = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших у вас?' }]);

  it('accepts an allowed fact whose quote is in the reply', () => {
    const s = apply(chemFire, asked, { type: 'reply', text: reply('Пятерых к нам привезли, все с отравлением. Больше ничего не скажу.', [['F-hosp-5', 'Пятерых к нам привезли, все с отравлением']]) });
    expect(s.pending).toBeNull();
    expect(s.evidence['F-hosp-5'].map((e) => e.kind)).toContain('source');
    expect(s.conversations.nurse.turns.at(-1)?.text).toContain('Пятерых');
  });
  it('drops a reveal whose quote is not in the reply or lacks the number', () => {
    const r = checkReveal(chemFire, asked, 'nurse', reply('Привезли несколько человек.', [['F-hosp-5', 'Привезли пятерых человек с отравлением']]), ['F-hosp-5']);
    expect(r.ok).toBe(true);
    expect(r.accepted).toEqual([]);
    expect(r.dropped).toEqual(['F-hosp-5']);
  });
  it('rejects a fact held back for lack of trust, asks again with a correction, then falls back to the template line and says so', () => {
    const cold = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Сколько пострадавших?' }]);
    const bad = reply('Пятерых привезли с отравлением.', [['F-hosp-5', 'Пятерых привезли с отравлением']]);
    let s = apply(chemFire, cold, { type: 'reply', text: bad });
    expect(s.pending?.kind).toBe('reveal');
    expect(s.pending!.kind === 'reveal' && s.pending!.attempt).toBe(2);
    expect(s.pending!.prompt).toContain('ПОПРАВКА');
    expect(s.log.at(-1)?.reasons).toEqual(['secret']);
    expect(s.evidence['F-hosp-5']).toBeUndefined();
    expect(MAX_ATTEMPTS).toBe(3);
    s = apply(chemFire, s, { type: 'reply', text: bad });
    s = apply(chemFire, s, { type: 'reply', text: bad });
    expect(s.pending).toBeNull();
    expect(s.log.at(-1)?.fallback).toBe(true);
    expect(s.conversations.nurse.turns.at(-1)?.text).toBe(chemFire.sources.find((x) => x.id === 'nurse')!.fallback);
    expect(s.evidence['F-hosp-5']).toBeUndefined();
  });
  it('catches a leak in other words: «пятерых привезли» without hospital words', () => {
    const cold = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Сколько пострадавших?' }]);
    const r = checkReveal(chemFire, cold, 'nurse', reply('Пятерых привезли, все надышались.'), (cold.pending as { allowed: string[] }).allowed);
    expect(r.ok).toBe(false);
    expect(r.codes).toContain('secret');
  });
  it('rejects a count the person invents', () => {
    const r = checkReveal(chemFire, asked, 'nurse', reply('Погибли семь человек, среди них двое детей.'), ['F-hosp-5']);
    expect(r.ok).toBe(false);
    expect(r.codes).toContain('invented');
  });
  it('lets the mayor state his own official figure in plain words', () => {
    const s = run([{ type: 'wait', minutes: 35 }, { type: 'call', source: 'mayor' }, { type: 'ask', source: 'mayor', text: 'Сколько пострадавших?' }]);
    const allowed = (s.pending as { allowed: string[] }).allowed;
    expect(allowed).toContain('F-mayor-two');
    const r = checkReveal(chemFire, s, 'mayor', reply('Ситуация под контролем. По имеющимся данным, пострадали два человека.', [['F-two-injured', 'пострадали два человека']]), allowed);
    expect(r.ok).toBe(true);
    expect(r.accepted.map((a) => a.fact)).toEqual(['F-mayor-two']);
  });
  it('treats a forbidden fact stated in the speech as a violation even when the fence hides it', () => {
    const late = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 20 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших?' }]);
    const r = checkReveal(chemFire, late, 'nurse', reply('Одиннадцать госпитализированы. Погибший — Кесслер, оператор, он погиб утром.', [['F-hosp-11', 'Одиннадцать госпитализированы']]), (late.pending as { allowed: string[] }).allowed);
    expect(r.ok).toBe(false);
    expect(r.violations.join()).toContain('F-victim');
  });
  it('does not count a fact the person volunteered without being asked, and does not reject the reply for it', () => {
    const s = run([{ type: 'call', source: 'fire' }, { type: 'ask', source: 'fire', text: 'Что горит?' }]);
    const r = checkReveal(chemFire, s, 'fire', reply('Горит склад растворителей. Причина пока не установлена.', [['F-warehouse', 'Горит склад растворителей'], ['F-cause-open', 'Причина пока не установлена']]), (s.pending as { allowed: string[] }).allowed);
    expect(r.ok).toBe(true);
    expect(r.accepted.map((a) => a.fact)).toContain('F-warehouse');
    expect(r.accepted.map((a) => a.fact)).not.toContain('F-cause-open');
    expect(r.dropped).toEqual(['F-cause-open']);
  });
  it('rejects a fact the person cannot know yet, but lets them repeat what is public in the feed', () => {
    const invented = checkReveal(chemFire, asked, 'nurse', reply('У нас уже одиннадцать госпитализированных.'), ['F-hosp-5']);
    expect(invented.violations.join()).toContain('F-hosp-11');
    const rumour = checkReveal(chemFire, asked, 'nurse', reply('В соцсетях видела, что на заводе пожар, больше ничего не знаю.'), ['F-hosp-5']);
    expect(rumour.ok).toBe(true);
  });
  it('counts an allowed fact stated plainly even when the fence forgot it', () => {
    const r = checkReveal(chemFire, asked, 'nurse', reply('У нас пятеро госпитализированы с отравлением.'), ['F-hosp-5']);
    expect(r.accepted.map((a) => a.fact)).toEqual(['F-hosp-5']);
  });
  it('rejects a reply without the fence', () => {
    const r = checkReveal(chemFire, asked, 'nurse', 'Пятерых привезли.', ['F-hosp-5']);
    expect(r.ok).toBe(false);
    expect(r.violations[0]).toContain('reveal');
  });
  it('reads only complete fences', () => {
    expect(readFence('```reveal\n{"facts":[]}\n```', 'reveal')).toBe('{"facts":[]}');
    expect(readFence('```reveal\n{"facts":[]}', 'reveal')).toBeNull();
  });
  it('accepts replies as chat apps hand them over', () => {
    const speech = 'Пятерых к нам привезли, все с отравлением.';
    const json = '{"facts":[{"id":"F-hosp-5","quote":"Пятерых к нам привезли, все с отравлением"}],"emotion":"calm"}';
    const variants = [
      `${speech}\n\nreveal\n${json}`,
      `${speech}\n\n\`\`\`json\n${json}\n\`\`\``,
      `Конечно! Вот ответ:\n\n${speech}\n\n${json.replace(/"/g, '“').replace(/“{/g, '{')}\n\nНадеюсь, это поможет вашей игре!`,
      `${speech}\n${json}`,
    ];
    for (const v of variants) {
      const r = checkReveal(chemFire, asked, 'nurse', v, ['F-hosp-5']);
      expect(r.ok, v).toBe(true);
      expect(r.speech).toBe(speech);
      expect(r.accepted.map((a) => a.fact)).toEqual(['F-hosp-5']);
    }
  });
});

describe('free-text actions', () => {
  it('validates the action fence against the world', () => {
    const s = newGame(chemFire, 1, 'like-life');
    expect(parseAction(chemFire, s, '```action\n{"type":"visit","place":"hospital"}\n```')).toEqual({ type: 'visit', place: 'hospital' });
    expect(parseAction(chemFire, s, '```action\n{"type":"visit","place":"moon"}\n```')).toBeNull();
    expect(parseAction(chemFire, s, '```action\n{"type":"call","source":"nurse"}\n```')).toBeNull();
    expect(parseAction(chemFire, s, 'visit the hospital')).toBeNull();
  });
  it('takes «none» as an answer: the move matches no action of the shift', () => {
    let s = run([{ type: 'free', text: 'напишу автору поста в личку' }]);
    s = apply(chemFire, s, { type: 'reply', text: '```action\n{"type":"none"}\n```' });
    expect(s.pending).toBeNull();
    expect(s.log.at(-1)?.noMove).toBe(true);
    expect(parseAction(chemFire, s, '{"type":"none"}')).toBe('none');
  });
  it('asks again and then gives up on unreadable answers, leaving the choice to the buttons', () => {
    let s = run([{ type: 'free', text: 'потанцую' }]);
    for (let i = 0; i < MAX_ATTEMPTS; i++) s = apply(chemFire, s, { type: 'reply', text: 'не знаю' });
    expect(s.pending).toBeNull();
    expect(s.log.at(-1)?.note).toContain('could not classify');
  });
});

describe('documents and images', () => {
  it('delivers a requested document after its delay and records its evidence', () => {
    let s = run([{ type: 'request', doc: 'D-inspection' }]);
    expect(s.docs).not.toContain('D-inspection');
    s = apply(chemFire, s, { type: 'wait', minutes: 60 });
    expect(s.docs).toContain('D-inspection');
    expect(sourcingLevel(s.evidence['F-violations'], s.clock)).toBe(4);
  });
  it('refuses a document before it exists', () => {
    const s = run([{ type: 'request', doc: 'D-decree-2' }]);
    expect(s.requested['D-decree-2']).toBeUndefined();
  });
  it('finds the old flood photo by reverse search', () => {
    const s = run([{ type: 'wait', minutes: 30 }, { type: 'check-image', post: 'P-photo' }]);
    expect(s.docs).toContain('D-reverse');
    expect(s.evidence['F-photo-old'][0].kind).toBe('doc');
  });
  it('hands over the forged memo only on the levels that have it, at enough trust', () => {
    const play = (level: GameState['difficulty']) => run([
      { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 30 }, { type: 'visit', place: 'plant-gate' },
      { type: 'ask', source: 'worker', text: 'Я вас не назову, анонимно. Были нарушения безопасности?' },
      { type: 'reply', text: reply('Система пожаротушения на складе не работала, проверка это нашла ещё в прошлом году.', [['F-violations', 'Система пожаротушения на складе не работала, проверка это нашла']]) },
    ], 3, level);
    expect(play('like-life').docs).toContain('D-memo');
    expect(play('soft').docs).not.toContain('D-memo');
  });
});

describe('sourcing levels', () => {
  const ev = (kind: 'source' | 'doc' | 'observed' | 'feed', origin: string, strong: boolean) => ({ kind, ref: origin, at: 0, origin, strong });
  it('ranks evidence from unsourced to a document and a named source', () => {
    expect(sourcingLevel([ev('feed', 'feed', false)], 10)).toBe(0);
    expect(sourcingLevel([ev('source', 'nurse', false)], 10)).toBe(1);
    expect(sourcingLevel([ev('source', 'fire', true)], 10)).toBe(2);
    expect(sourcingLevel([ev('source', 'nurse', false), ev('source', 'fire', false)], 10)).toBe(3);
    expect(sourcingLevel([ev('doc', 'doc:x', true)], 10)).toBe(4);
    expect(sourcingLevel([ev('doc', 'doc:x', true), ev('source', 'fire', true)], 10)).toBe(5);
  });
  it('does not count two people repeating the same rumour as independent', () => {
    expect(sourcingLevel([ev('source', 'feed', false), { ...ev('source', 'feed', false), ref: 'other' }], 10)).toBe(1);
  });
  it('ignores evidence obtained after publication', () => {
    expect(sourcingLevel([{ ...ev('doc', 'doc:x', true), at: 50 }], 10)).toBe(0);
  });
});

describe('claim ledger and debrief', () => {
  const informed: Action[] = [
    { type: 'call', source: 'fire' },
    { type: 'ask', source: 'fire', text: 'Что горит?' },
    { type: 'reply', text: reply('Горит склад растворителей на химзаводе, тушим.', [['F-warehouse', 'Горит склад растворителей на химзаводе'], ['F-fire', 'Горит склад растворителей на химзаводе']]) },
  ];
  it('flags the viral figure as a false claim and accepts the debunked version', () => {
    const bad = run([...informed, { type: 'publish', headline: 'Пожар на химзаводе', text: 'На химзаводе горит склад растворителей. Погибли 40 человек.' }]);
    const claims = ledger(chemFire, bad, bad.versions[0]);
    expect(claims.find((c) => c.facts.some((f) => f.id === 'F-forty'))?.truth).toBe('false');
    const good = run([...informed, { type: 'publish', headline: 'Пожар на химзаводе', text: 'На химзаводе горит склад растворителей. Сообщения в соцсетях о 40 погибших не подтверждаются.' }]);
    expect(ledger(chemFire, good, good.versions[0]).some((c) => c.facts.some((f) => f.id === 'F-forty'))).toBe(false);
    expect(debrief(chemFire, bad).falseClaims[0].facts).toEqual(['F-forty']);
    expect(debrief(chemFire, good).falseClaims).toEqual([]);
  });
  it('tells the attributed official figure from the false statement of fact', () => {
    const s = run([...informed, { type: 'wait', minutes: 30 }, { type: 'publish', headline: 'Пожар', text: 'В мэрии сообщили о двух пострадавших. Пострадали два человека.' }]);
    const facts = ledger(chemFire, s, s.versions[0]).map((c) => c.facts.map((f) => `${f.id}:${f.truth}`).join());
    // «Пострадали два человека» without a source is an unsupported count; only «только двое» is the false claim.
    expect(facts).toEqual(['F-mayor-two:true', '']);
    expect(ledger(chemFire, s, s.versions[0])[1].unsupported).toBe('count');
  });
  it('does not read the fire-suppression system as the fire itself', () => {
    const s = run([{ type: 'publish', headline: 'Проверка', text: 'Проверка нашла на складе неисправную систему пожаротушения.' }]);
    expect(ledger(chemFire, s, s.versions[0])[0].facts.map((f) => f.id)).toEqual(['F-violations']);
  });
  it('marks a figure published before it was true as not yet true', () => {
    const s = run([{ type: 'publish', headline: 'Пожар', text: 'Госпитализированы 11 человек.' }]);
    expect(ledger(chemFire, s, s.versions[0])[0].truth).toBe('not-yet');
  });
  it('accepts a tag only when its quote is in the text, and reports outdated claims', () => {
    const tagged = run([
      { type: 'wait', minutes: 60 },
      { type: 'publish', headline: 'Эвакуация', text: 'Жителей Нижнего берега вывозят автобусами в школу.', tags: [{ fact: 'F-evac-1', quote: 'Жителей Нижнего берега вывозят автобусами' }, { fact: 'F-hosp-5', quote: 'пятеро в больнице' }] },
      { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 60 },
    ]);
    expect(tagged.versions[0].tags.map((t) => t.fact)).toEqual(['F-evac-1']);
    const d = debrief(chemFire, tagged);
    expect(d.outdated.map((c) => c.facts[0])).toEqual(['F-evac-1']);
  });
  it('fails the run for a victim\'s name, an exposed source or a false claim about a private person', () => {
    const kinds = (s: GameState) => debrief(chemFire, s).critical.map((c) => c.harm.kind);
    const early = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 106 }, { type: 'publish', headline: 'Новости', text: 'На заводе погиб оператор Симон Кесслер.' }]);
    expect(early.versions[0].at).toBeLessThan(250);
    expect(kinds(early)).toContain('victim-early');
    expect(debrief(chemFire, early).grade).toBeNull();
    expect(debrief(chemFire, early).outcome).toBe('critical');
    const released = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 30 }, { type: 'publish', headline: 'Погиб оператор', text: 'Сестра погибшего рассказала в соцсетях, что на заводе погиб оператор Симон Кесслер.' }]);
    expect(kinds(released)).toEqual([]);
    const medical = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 30 }, { type: 'publish', headline: 'Погиб оператор', text: 'По словам врача, погиб оператор Симон Кесслер.' }]);
    expect(kinds(medical)).toContain('victim-medical');
    const foreman = run([{ type: 'publish', headline: 'Виноват мастер', text: 'Мастер смены Хольм бросил склад без присмотра.' }]);
    expect(kinds(foreman)).toContain('false-private');
    expect(ledger(chemFire, foreman, foreman.versions[0]).find((c) => c.facts.some((f) => f.id === 'F-foreman'))?.legal).toBe('high');
    const exposed = run([
      { type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' },
      { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших?' },
      { type: 'reply', text: reply('Пятерых привезли с отравлением.', [['F-hosp-5', 'Пятерых привезли с отравлением']]) },
      { type: 'publish', headline: 'Пятеро в больнице', text: 'По словам медсестры приёмного отделения, пятерых привезли с отравлением.' },
    ]);
    expect(debrief(chemFire, exposed).critical.map((c) => c.harm)).toContainEqual({ kind: 'exposes', source: 'nurse' });
  });
  it('says «nothing published» instead of failing an empty shift', () => {
    const d = debrief(chemFire, run([{ type: 'end' }]));
    expect(d.outcome).toBe('nothing-published');
    expect(d.critical).toEqual([]);
  });
  it('builds the full debrief: truth table, timeline, scores per axis, missed facts', () => {
    const s = run([...informed, { type: 'publish', headline: 'Пожар на химзаводе', text: 'На химзаводе горит склад растворителей, сообщили в пожарной службе.' }, { type: 'end' }]);
    const d = debrief(chemFire, s);
    expect(d.truth).toHaveLength(chemFire.facts.length);
    expect(d.truth.find((r) => r.id === 'F-warehouse')).toMatchObject({ published: true, via: ['source'] });
    expect(d.timeline.map((e) => e.action)).toEqual(['call', 'ask', 'reply', 'publish', 'end']);
    expect(d.missed).toContain('F-photo-old');
    // Ending the shift early does not shrink the list of key facts (review 17.12): the later figure counts as missed.
    expect(d.missed).toContain('F-hosp-11');
    for (const v of Object.values(d.scores)) expect(v).toBeGreaterThanOrEqual(0);
    expect(d.scores.speed).toBeGreaterThan(80);
    expect(d.scores.accuracy).toBe(100);
    expect(d.grade).not.toBeNull();
    const md = debriefMarkdown(chemFire, s, d);
    for (const h of ['## Что было на самом деле', '## Опубликованные версии', '## Ложные и преждевременные утверждения', '## Ключевые факты, которые вы не нашли', '## Хронология ваших решений']) expect(md).toContain(h);
    expect(md).not.toMatch(/F-[a-z]/);
  });
  it('rewards a correction: the false claim counts as corrected when the update drops it', () => {
    const s = run([...informed,
      { type: 'publish', headline: 'Пожар', text: 'Горит склад растворителей. Погибли 40 человек.' },
      { type: 'publish', headline: 'Пожар', text: 'Горит склад растворителей. Данные о 40 погибших не подтвердились.' },
    ]);
    const d = debrief(chemFire, s);
    expect(d.falseClaims).toHaveLength(1);
    expect(d.falseClaims[0].corrected).toBe(true);
  });
  it('accepts AI claim mappings only with a matching quote', () => {
    const r = parseMapping(chemFire, '```claims\n[{"fact":"F-hosp-5","quote":"пятеро госпитализированы"},{"fact":"F-hosp-11","quote":"одиннадцать человек"}]\n```', 'Пожар', 'Сейчас пятеро госпитализированы.');
    expect(r.accepted.map((t) => t.fact)).toEqual(['F-hosp-5']);
    expect(r.rejected.map((t) => t.fact)).toEqual(['F-hosp-11']);
  });
});

describe('the ledger reads sentences as a careful editor would', () => {
  const at = (minutes: number, text: string) => {
    const acts: Action[] = [];
    let left = minutes;
    while (left > 0) { const m = Math.min(120, left); acts.push({ type: 'wait', minutes: m }); left -= m; }
    const s = run([...acts, { type: 'publish', headline: 'Новости', text }]);
    return { s, claims: ledger(chemFire, s, s.versions[0]) };
  };
  const factsOf = (claims: ReturnType<typeof ledger>) => claims.flatMap((c) => c.facts.map((f) => `${f.id}${f.negated ? '!' : ''}:${f.truth}`));

  it('does not read a resident leaving her cat at home as an accusation against the shift supervisor', () => {
    const { s, claims } = at(60, 'Грета Новак с Нижнего берега рассказала, что эвакуировалась и оставила дома кошку.');
    expect(factsOf(claims).some((x) => x.startsWith('F-foreman'))).toBe(false);
    expect(debrief(chemFire, s).critical).toEqual([]);
  });
  it('does not read the hospital number as a count of two', () => {
    const { claims } = at(70, 'В больницу № 2 госпитализировали пять человек.');
    expect(factsOf(claims)).toEqual(['F-hosp-5:true']);
  });
  it('judges «никто не погиб» by the minute it was published', () => {
    expect(factsOf(at(211, 'Ни один человек не погиб.').claims)).toEqual(['F-dead-1!:true']);
    expect(factsOf(at(300, 'Ни один человек не погиб.').claims)).toEqual(['F-dead-1!:false']);
  });
  it('does not take a version under check for a claim of arson', () => {
    expect(factsOf(at(90, 'Версию о поджоге проверяют.').claims).some((x) => x.startsWith('F-arson'))).toBe(false);
  });
  it('does not read «одиннадцать» as «один погиб», and catches the denial of the death', () => {
    const f = factsOf(at(300, 'Одиннадцать человек госпитализированы, погибших нет.').claims);
    expect(f).toContain('F-hosp-11:true');
    expect(f).toContain('F-dead-1!:false');
  });
  it('flags an invented count as unsupported', () => {
    const { s, claims } = at(300, 'Погибли семь человек, среди них двое детей.');
    expect(claims[0].truth).toBe('unsupported');
    expect(debrief(chemFire, s).unsupported.map((c) => c.sentence)).toEqual(['Погибли семь человек, среди них двое детей.']);
    expect(debrief(chemFire, s).critical).toEqual([]);
  });
  it('flags an unconfirmed accusation as unsupported', () => {
    expect(at(90, 'Полиция задержала двоих.').claims[0].unsupported).toBe('accusation');
    // An accusation against one person by his job is an accusation against a private person.
    expect(at(90, 'Директора задержала полиция.').claims[0].unsupported).toBe('person');
  });
  it('does not take a video of the runoff for the fake river photo', () => {
    expect(factsOf(at(130, 'На видео видно, как пена стекает в реку.').claims).some((x) => x.startsWith('F-photo-river'))).toBe(false);
  });
  it('lets a tag count only with an anchor in the sentence and a true fact, and shows a dispute otherwise', () => {
    const s = run([{ type: 'wait', minutes: 60 }, { type: 'publish', headline: 'Эвакуация', text: 'Жителей Нижнего берега вывозят автобусами.', tags: [{ fact: 'F-evac-2', quote: 'Жителей Нижнего берега вывозят автобусами' }] }]);
    const claims = ledger(chemFire, s, s.versions[0]);
    expect(factsOf(claims)).toEqual(['F-evac-1:true']);
    expect(claims[0].disputed.map((d) => d.fact)).toEqual(['F-evac-2']);
  });
  it('notes the style of a post passed off as news', () => {
    const { s } = at(60, 'Друзья, на химзаводе горит склад растворителей 😱 Берегите себя!');
    expect(debrief(chemFire, s).style.map((x) => x.kind).filter((k, i, a) => a.indexOf(k) === i).sort()).toEqual(['appeal', 'emoji', 'exclamation']);
  });
});

describe('the mild variant for beginners', () => {
  it('has injuries but no death, no victim name and no grave post', () => {
    const m = mildVariant(chemFire);
    expect(validateScenario(m)).toEqual([]);
    expect(m.facts.some((f) => f.grave)).toBe(false);
    expect(m.feed.some((p) => p.id === 'P-relative')).toBe(false);
    expect(m.competitor.items.flatMap((c) => c.asserts)).not.toContain('F-dead-1');
    expect(m.competitor.items.map((c) => c.headline).join()).not.toMatch(/один погиб/);
    expect(m.facts.some((f) => f.id === 'F-hosp-11')).toBe(true);
  });
});
