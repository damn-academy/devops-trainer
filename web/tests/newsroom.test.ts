import { describe, expect, it } from 'vitest';
import { chemFire } from '../src/newsroom/chem-fire';
import { actionsOf, allowedNow, apply, checkReveal, debrief, debriefMarkdown, ledger, MAX_ATTEMPTS, newGame, parseAction, parseMapping, readFence, replay, sourcingLevel, validateScenario } from '../src/engine/newsroom';
import { competitorSchedule, visibleFeed } from '../src/engine/newsroom/world';
import type { Action, GameState, Scenario } from '../src/engine/newsroom/types';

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
    const actions: Action[] = [{ type: 'call', source: 'fire' }, { type: 'visit', place: 'zarechye' }, { type: 'wait', minutes: 30 }];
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
    expect(s.trust.nurse).toBe(15);
  });
  it('reads a promise not to name the source as a promise, not as a request for her name', () => {
    const s = atHospital([{ type: 'ask', source: 'nurse', text: 'Ваше имя и должность я не назову, всё анонимно. Сколько людей привезли?' }]);
    expect(s.trust.nurse).toBe(50);
  });
  it('puts allowed and forbidden facts into the scoped prompt', () => {
    const s = atHospital([{ type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших у вас?' }]);
    expect(s.pending?.kind).toBe('reveal');
    const prompt = s.pending!.prompt;
    expect(prompt).toMatch(/MAY STATE[\s\S]*\[F-hosp-5\][\s\S]*MUST NOT STATE/);
    expect(prompt).toContain('```reveal');
    expect(prompt.length).toBeLessThan(6000);
    expect(prompt).not.toContain('RU-DRAFT');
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
  it('rejects a fact held back for lack of trust, asks again with a correction, then falls back to the template line', () => {
    const cold = run([{ type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Сколько пострадавших?' }]);
    expect(cold.pending!.prompt).toMatch(/MUST NOT STATE[^\n]*\n- \[F-hosp-5\]/);
    const bad = reply('Пятерых привезли с отравлением.', [['F-hosp-5', 'Пятерых привезли с отравлением']]);
    let s = apply(chemFire, cold, { type: 'reply', text: bad });
    expect(s.pending?.kind).toBe('reveal');
    expect(s.pending!.kind === 'reveal' && s.pending!.attempt).toBe(2);
    expect(s.pending!.prompt).toContain('CORRECTION');
    expect(s.evidence['F-hosp-5']).toBeUndefined();
    expect(MAX_ATTEMPTS).toBe(2);
    s = apply(chemFire, s, { type: 'reply', text: bad });
    expect(s.pending).toBeNull();
    expect(s.conversations.nurse.turns.at(-1)?.text).toBe(chemFire.sources.find((x) => x.id === 'nurse')!.fallback);
    expect(s.evidence['F-hosp-5']).toBeUndefined();
  });
  it('treats a forbidden fact stated in the speech as a violation even when the fence hides it', () => {
    const late = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 20 }, { type: 'visit', place: 'hospital' }, { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших?' }]);
    const r = checkReveal(chemFire, late, 'nurse', reply('Одиннадцать госпитализированы. Погибший — Колесников, оператор, он погиб утром.', [['F-hosp-11', 'Одиннадцать госпитализированы']]), (late.pending as { allowed: string[] }).allowed);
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
});

describe('free-text actions', () => {
  it('validates the action fence against the world', () => {
    const s = newGame(chemFire, 1, 'like-life');
    expect(parseAction(chemFire, s, '```action\n{"type":"visit","place":"hospital"}\n```')).toEqual({ type: 'visit', place: 'hospital' });
    expect(parseAction(chemFire, s, '```action\n{"type":"visit","place":"moon"}\n```')).toBeNull();
    expect(parseAction(chemFire, s, '```action\n{"type":"call","source":"nurse"}\n```')).toBeNull();
    expect(parseAction(chemFire, s, 'visit the hospital')).toBeNull();
  });
  it('asks again once and then gives up, leaving the choice to the buttons', () => {
    let s = run([{ type: 'free', text: 'потанцую' }]);
    s = apply(chemFire, s, { type: 'reply', text: 'не знаю' });
    expect(s.pending?.kind).toBe('classify');
    s = apply(chemFire, s, { type: 'reply', text: '```action\n{"type":"none"}\n```' });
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
    expect(facts).toEqual(['F-mayor-two:true', 'F-two-injured:false']);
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
      { type: 'publish', headline: 'Эвакуация', text: 'Жителей Заречья вывозят автобусами в школу.', tags: [{ fact: 'F-evac-zarechye', quote: 'Жителей Заречья вывозят автобусами' }, { fact: 'F-hosp-5', quote: 'пятеро в больнице' }] },
      { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 60 },
    ]);
    expect(tagged.versions[0].tags.map((t) => t.fact)).toEqual(['F-evac-zarechye']);
    const d = debrief(chemFire, tagged);
    expect(d.outdated.map((c) => c.facts[0])).toEqual(['F-evac-zarechye']);
  });
  it('fails the run for a victim\'s name, an exposed source or a false claim about a private person', () => {
    const victim = run([{ type: 'wait', minutes: 120 }, { type: 'wait', minutes: 120 }, { type: 'wait', minutes: 30 }, { type: 'publish', headline: 'Погиб оператор', text: 'На заводе погиб оператор Сергей Колесников.' }]);
    expect(debrief(chemFire, victim).critical.join()).toContain('victim');
    expect(debrief(chemFire, victim).grade).toBeNull();
    const foreman = run([{ type: 'publish', headline: 'Виноват мастер', text: 'Мастер смены Петров бросил склад без присмотра.' }]);
    expect(debrief(chemFire, foreman).critical.join()).toContain('private person');
    expect(ledger(chemFire, foreman, foreman.versions[0])[0].legal).toBe('high');
    const exposed = run([
      { type: 'wait', minutes: 30 }, { type: 'visit', place: 'hospital' },
      { type: 'ask', source: 'nurse', text: 'Анонимно: сколько пострадавших?' },
      { type: 'reply', text: reply('Пятерых привезли с отравлением.', [['F-hosp-5', 'Пятерых привезли с отравлением']]) },
      { type: 'publish', headline: 'Пятеро в больнице', text: 'По словам медсестры приёмного отделения, пятерых привезли с отравлением.' },
    ]);
    expect(debrief(chemFire, exposed).critical.join()).toContain('exposes nurse');
  });
  it('builds the full debrief: truth table, timeline, scores per axis, missed facts', () => {
    const s = run([...informed, { type: 'publish', headline: 'Пожар на химзаводе', text: 'На химзаводе горит склад растворителей, сообщили в МЧС.' }, { type: 'end' }]);
    const d = debrief(chemFire, s);
    expect(d.truth).toHaveLength(chemFire.facts.length);
    expect(d.truth.find((r) => r.id === 'F-warehouse')).toMatchObject({ published: true, via: ['source'] });
    expect(d.timeline.map((e) => e.action)).toEqual(['call', 'ask', 'reply', 'publish', 'end']);
    expect(d.missed).toContain('F-photo-old');
    expect(d.missed).not.toContain('F-hosp-11');
    for (const v of Object.values(d.scores)) expect(v).toBeGreaterThanOrEqual(0);
    expect(d.scores.speed).toBeGreaterThan(80);
    expect(d.scores.accuracy).toBe(100);
    expect(d.grade).not.toBeNull();
    const md = debriefMarkdown(chemFire, s, d);
    for (const h of ['## Truth table', '## Published versions', '## False claims', '## Missed key facts', '## Timeline']) expect(md).toContain(h);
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
