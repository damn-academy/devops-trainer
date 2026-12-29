// @vitest-environment jsdom
// The English school, phase 0: the languages shelf and the track kind, the
// instruction policy, the audio manifest and its rendered clips, module 2 of
// B1, the tense timeline and the scenario role-play.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { coursePage } from '../src/app/course-page';
import { trackPage } from '../src/app/track-page';
import { AUDIO, clipText } from '../src/blocks/en-b1/data';
import { LESSONS, MODULE2_EXAM } from '../src/blocks/en-b1/lessons';
import { LESSONS_M1, MODULE1_EXAM } from '../src/blocks/en-b1/lessons-m1';
import { LESSONS_M3, MODULE3_EXAM } from '../src/blocks/en-b1/lessons-m3';
import { LESSONS_M4 } from '../src/blocks/en-b1/lessons-m4';
import { LESSONS_M5 } from '../src/blocks/en-b1/lessons-m5';
import { LESSONS_M7 } from '../src/blocks/en-b1/lessons-m7';
import { LESSONS_M9 } from '../src/blocks/en-b1/lessons-m9';
import { LESSONS_M8 } from '../src/blocks/en-b1/lessons-m8';
import { LESSONS_M10 } from '../src/blocks/en-b1/lessons-m10';
import { LESSONS_M6 } from '../src/blocks/en-b1/lessons-m6';
import { DIALOGUE_M1, NEWCOMER_SCENARIO } from '../src/blocks/en-b1/data-m1';
import { TOUR_SCENARIO } from '../src/blocks/en-b1/data-m3';
import { forPhrase, nowSentence, nowTenseFor, runNow, nowlineScene, sincePhrase, startMonth } from '../src/blocks/en-b1/nowline';
import { checkGap, checkReply, gradeDictation, perfectWithFinishedTime, presentWithFor, replyText, sinceWithLength } from '../src/engine/lang/grade';
import { creditedByModuleCheck, isQuizCheck } from '../src/app/status';
import { store } from '../src/core/store';
import { run, tenseFor, timelineScene } from '../src/blocks/en-b1/timeline';
import { en, setLang, t } from '../src/core/i18n';
import { instructionPlan } from '../src/core/instruction';
import { lintRegistry } from '../src/core/lint';
import { catalogGroups, PRODUCTS, productById, productRoute, trackOf, visibleProducts } from '../src/core/products';
import { registry } from '../src/core/registry';
import { href, localHref, parseRoute } from '../src/core/router';
import type { WidgetCtx } from '../src/core/types';
import { clipHash, type Sidecar } from '../src/engine/audio/clip';
import { mountRule } from '../src/engine/lang/rule';
import { copyScenarioPrompt, debriefPrompt, parseDebrief, parsePastedDebrief, scenarioSystemPrompt, type Turn } from '../src/engine/trainers/scenario';
import { TRIP_SCENARIO } from '../src/blocks/en-b1/data';

afterEach(() => setLang('ru'));
const media = (f: string) => join(process.cwd(), 'public/media/en-b1/audio', f);
const ctx = (): WidgetCtx => ({ level: 'intermediate', complete: () => {}, record: () => {}, openDoc: () => {}, lessonId: 'x', sectionId: 'y' });

describe('the languages shelf and the track kind', () => {
  it('shows General English as a track of six levels on the languages shelf, B1 open', () => {
    const track = productById('english')!;
    expect(track).toMatchObject({ kind: 'track', category: 'languages' });
    expect(visibleProducts('track')).toContain(track);
    expect(track.levels!.map((l) => l.name)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    expect(track.levels!.filter((l) => !l.coming).map((l) => l.block)).toEqual(['en-b1']);
    expect(trackOf('en-b1')).toBe(track);
    expect(parseRoute(href(productRoute(track)))).toEqual({ name: 'track', id: 'english' });
    expect(catalogGroups(PRODUCTS).find((g) => g.products.includes(track))?.title?.en).toBe('Languages');
  });

  it.each(['ru', 'en'] as const)('renders the track page in %s with B1 linked and the rest coming', (lang) => {
    setLang(lang);
    const el = trackPage('english').el;
    expect(el.querySelectorAll('.track-level')).toHaveLength(6);
    expect(el.querySelectorAll('.track-level.coming')).toHaveLength(5);
    expect(el.querySelector('a.course-card')?.getAttribute('href')).toBe(localHref('#/course/en-b1'));
  });

  it('renders the B1 course with all ten modules', () => {
    const el = coursePage('en-b1').el;
    expect([...el.querySelectorAll('a.course-card')].filter((a) => a.getAttribute('href')?.includes('/lesson/'))).toHaveLength(LESSONS_M1.length + 9 + LESSONS_M3.length + LESSONS_M4.length + LESSONS_M5.length + LESSONS_M6.length + LESSONS_M7.length + LESSONS_M8.length + LESSONS_M9.length + LESSONS_M10.length);
    // Each module ends with its check, which counts towards the certificate.
    expect(el.querySelector('a[href*="en-b1.m1.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m2.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m3.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m4.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m5.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m6.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m7.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m8.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m9.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m10.check"]')).not.toBeNull();
    expect(el.querySelector('a[href*="en-b1.m2.check"]')?.textContent).not.toMatch(/машин|machine/);
    expect(el.querySelectorAll('.course-module.coming')).toHaveLength(0);
    expect(el.querySelector('nav.crumbs a')?.getAttribute('href')).toBe(localHref('#/track/english'));
  });
});

describe('instruction policy', () => {
  it('follows the table of RESEARCH.md 2.2 for the Russian interface', () => {
    expect(instructionPlan('A1', 'ru')).toEqual({ rules: 'ru', russian: 'full', feedback: 'ru' });
    expect(instructionPlan('A2', 'ru')).toMatchObject({ rules: 'en', russian: 'full' });
    expect(instructionPlan('B1', 'ru')).toEqual({ rules: 'en', russian: 'detail', feedback: 'en-gloss' });
    expect(instructionPlan('B2', 'ru')).toMatchObject({ russian: 'contrast' });
    expect(instructionPlan('C2', 'ru')).toMatchObject({ rules: 'en', russian: 'none' });
    for (const l of ['A1', 'B1', 'C1'] as const) expect(instructionPlan(l, 'en')).toEqual({ rules: 'en', russian: 'none', feedback: 'en' });
  });

  it('keeps target-language strings untranslated', () => {
    setLang('ru');
    expect(t(en('We were walking along the river.'))).toBe('We were walking along the river.');
  });

  it('renders a B1 rule box in English with the Russian summary under «Кратко по-русски» only in the Russian interface', () => {
    const props = { cefr: 'B1' as const, title: 'Past perfect', rule: 'Use **had** + past participle.', ru: 'Русское пояснение.', examples: ['It *had* started.'] };
    setLang('ru');
    const host = document.createElement('div');
    mountRule(host, props, ctx());
    expect(host.querySelector('.lang-rule-body')?.textContent).toContain('Use had + past participle.');
    expect(host.querySelector('details.lang-rule-more summary')?.textContent).toBe('Кратко по-русски');
    expect(host.querySelector('.lang-rule-ru')?.textContent).toContain('Русское пояснение.');
    setLang('en');
    const host2 = document.createElement('div');
    mountRule(host2, props, ctx());
    expect(host2.querySelector('details')).toBeNull();
    expect(host2.textContent).not.toContain('Русское');
  });

  it('lints the module without errors and without Russian drafts', () => {
    const issues = lintRegistry(registry);
    expect(issues.filter((i) => i.level === 'error' && i.where.includes('en-b1'))).toEqual([]);
    expect(issues.filter((i) => i.level === 'warn' && i.msg.startsWith('RU-DRAFT'))).toEqual([]);
  });
});

describe('rendered lesson audio', () => {
  it('has an Opus file and an up-to-date sidecar for every clip of the manifest', async () => {
    for (const clip of AUDIO.clips) {
      expect(existsSync(media(`${clip.id}.opus`)), clip.id).toBe(true);
      const side = JSON.parse(readFileSync(media(`${clip.id}.json`), 'utf8')) as Sidecar;
      expect(side.hash, `${clip.id}: the text changed after rendering; rerun web/scripts/tts/render.py`).toBe(await clipHash(AUDIO, clip));
      expect(side.words.length, clip.id).toBeGreaterThan(0);
      expect(side.peaks.length).toBeGreaterThan(side.duration * side.peaksPerSecond - 2);
      for (let i = 1; i < side.words.length; i++) expect(side.words[i].s, clip.id).toBeGreaterThanOrEqual(side.words[i - 1].s);
      expect(side.lines.map((l) => l.text)).toEqual(clip.lines.map((l) => l.text));
    }
  });

  it('refers only to clips that exist', () => {
    const ids = new Set(AUDIO.clips.map((c) => c.id));
    const used = new Set<string>();
    const visit = (v: unknown, key = ''): void => {
      if (typeof v === 'string' && (key === 'clip' || key === 'audio')) used.add(v);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, Array.isArray(v) ? key : k);
    };
    visit([...LESSONS_M1, ...LESSONS, ...LESSONS_M3, ...LESSONS_M4]);
    expect(used.size).toBeGreaterThan(25);
    for (const id of used) expect(ids.has(id), id).toBe(true);
  });

  it('uses only the two main narrators with open weights', () => {
    expect(Object.values(AUDIO.voices).sort()).toEqual(['bf_emma', 'bm_george']);
  });
});

describe('the tense timeline', () => {
  it('derives the tense from the shape and the place of the event', () => {
    expect(tenseFor('point', 'at')).toBe('past simple');
    expect(tenseFor('span', 'at')).toBe('past continuous');
    expect(tenseFor('point', 'before')).toBe('past perfect');
    expect(tenseFor('span', 'before')).toBe('past perfect continuous');
    expect(tenseFor('habit', 'before')).toBe('used to');
  });

  it('builds up the line, the reference point, the event and the tense', () => {
    const frames = run({ shape: 'point', place: 'before' }, new Set());
    expect(frames.map((f) => f.id)).toEqual(['line', 'ref', 'event', 'tense']);
    expect(frames.at(-1)!.state.tense).toBe('past perfect');
  });

  it('breaks the meaning when an earlier event is told in the past simple', () => {
    const frames = run({ shape: 'point', place: 'before' }, new Set(['no-perfect']));
    const last = frames.at(-1)!;
    expect(last.state).toMatchObject({ broken: true, tense: 'past simple', place: 'at' });
    expect(last.stop?.tool).toBe('When we got back, the owner locked the door.');
  });

  it('gives every drawn object a place and every draggable one a control', () => {
    for (const narrow of [false, true]) {
      const objs = timelineScene.objects!(run({ shape: 'point', place: 'at' }, new Set()).at(-1)!, { narrow, p: { shape: 'point', place: 'at' }, animate: false });
      const event = objs.find((o) => o.key === 'event')!;
      expect(event.drag?.alt).toBe('knob:place');
      expect(timelineScene.drop!('event', 'before', {})).toBe('knob:place=before');
      for (const o of objs) if (o.x !== undefined) expect(o.x).toBeLessThanOrEqual(narrow ? 390 : 800);
    }
  });
});

describe('scenario role-play', () => {
  const turns: Turn[] = [
    { who: 'character', text: 'How was the trip?' },
    { who: 'learner', text: 'It was great. We were sitting in a café when it started to rain.' },
    { who: 'learner', text: 'By the time we got back the hotel had given our room to someone else.' },
  ];

  it('keeps the hidden goal and the limits in the system prompt and varies by seed', () => {
    const p = scenarioSystemPrompt(TRIP_SCENARIO, 1);
    expect(p).toContain(TRIP_SCENARIO.goal);
    expect(p).toContain('Level B1');
    expect(scenarioSystemPrompt(TRIP_SCENARIO, 2)).not.toBe(p);
  });

  it('keeps a high score only with a quote from the learner', () => {
    const answer = JSON.stringify({
      scores: [
        { id: 'tenses', score: 3, evidence: 'We were sitting in a café when it started to rain', note: 'good' },
        { id: 'linking', score: 3, evidence: 'and then eventually we flew home', note: 'invented' },
        { id: 'unknown', score: 3, evidence: null },
      ],
      well: ['You used the past continuous for the background.'],
      next: [{ said: 'By the time we got back the hotel had given our room', better: 'By the time we got back, the hotel had given our room', why: 'comma' }, { said: 'I goed home', better: 'I went home', why: 'never said' }],
    });
    const d = parseDebrief(`Here you are: ${answer}`, TRIP_SCENARIO, turns)!;
    expect(d.scores.find((s) => s.id === 'tenses')).toMatchObject({ score: 3, verified: true });
    expect(d.scores.find((s) => s.id === 'linking')).toMatchObject({ score: 1, lowered: true });
    expect(d.scores.some((s) => s.id === 'unknown')).toBe(false);
    expect(d.next.map((n) => n.said)).toEqual(['By the time we got back the hotel had given our room']);
    expect(parseDebrief('no json', TRIP_SCENARIO, turns)).toBeNull();
  });

  it('copies a prompt that works in an ordinary chat and reads the debrief pasted back', () => {
    const p = copyScenarioPrompt(TRIP_SCENARIO, 1);
    expect(p).not.toMatch(/fenced|hidden goal/i);
    expect(p).toContain('"learner"');
    expect(p).toContain(TRIP_SCENARIO.opening);
    const pasted = `Great job! ...\n\`\`\`json\n${JSON.stringify({ learner: ['It was great. We were sitting in a café when it started to rain.'], scores: [{ id: 'tenses', score: 3, evidence: 'We were sitting in a café when it started to rain', note: 'ok' }, { id: 'linking', score: 3, evidence: 'never said this', note: 'x' }], well: ['Good background.'], next: [] })}\n\`\`\``;
    const d = parsePastedDebrief(pasted, TRIP_SCENARIO)!;
    expect(d.scores.find((x) => x.id === 'tenses')).toMatchObject({ score: 3 });
    expect(d.scores.find((x) => x.id === 'linking')).toMatchObject({ score: 1, lowered: true });
    expect(parsePastedDebrief('{"scores":[]}', TRIP_SCENARIO)).toBeNull();
  });

  it('plays a scenario through the generic role-play widget', () => {
    const w = registry.widgets.get('roleplay')!;
    const host = document.createElement('div');
    const m = w.mount(host, { scenario: TRIP_SCENARIO }, ctx());
    expect(host.querySelector('.sc-roleplay h3')?.textContent).toBe(TRIP_SCENARIO.title.ru);
    expect(host.querySelector('.sc-turn')?.textContent).toContain(TRIP_SCENARIO.opening);
    m.dispose();
  });
});

describe('module 1: life so far', () => {
  it('derives the tense from the kind of past', () => {
    expect(nowTenseFor('span', 'activity')).toBe('present perfect continuous');
    expect(nowTenseFor('span', 'state')).toBe('present perfect');
    expect(nowTenseFor('point')).toBe('present perfect');
    expect(nowTenseFor('dated')).toBe('past simple');
  });

  it('names the start of the stretch with since and its length with for', () => {
    // Now is November in the model, as in the story: Emma moved in March, eight months ago.
    expect(startMonth(8)).toBe('March');
    expect(startMonth(6)).toBe('May');
    expect(sincePhrase(6)).toBe('since May');
    expect(sincePhrase(12)).toBe('since last November');
    expect(forPhrase(6)).toBe('for six months');
    expect(forPhrase(1)).toBe('for a month');
    expect(forPhrase(12)).toBe('for a year');
    expect(nowSentence('span', 'state', 2)).toMatchObject({ sentence: 'I’ve known Ana since September.', alt: 'I’ve known Ana for two months.' });
  });

  it('builds the stretch up to now, and the Russian present moves it into the future', () => {
    const frames = runNow({ shape: 'span', verb: 'activity', ago: 4 }, new Set());
    expect(frames.map((f) => f.id)).toEqual(['line', 'start', 'span', 'tense']);
    const broken = runNow({ shape: 'span', verb: 'activity', ago: 4 }, new Set(['present-for']));
    // The mistake follows the slider and the chosen verb (persona pass of module 3, Denis).
    expect(broken.at(-1)!.stop?.tool).toBe('I’m learning Portuguese for four months.');
    expect(broken.at(-1)!.stop?.note.en).toContain('I’ve been learning Portuguese for four months.');
    expect(broken[1].caption.ru).toContain('в июле');
    const state = runNow({ shape: 'span', verb: 'state', ago: 3 }, new Set(['present-for']));
    expect(state.at(-1)!.stop?.tool).toBe('I’m in Lisbon for three months.');
    expect(state.at(-1)!.caption.ru).toContain('три месяца');
    const objs = nowlineScene.objects!(state.at(-1)!, { narrow: false, p: { shape: 'span', verb: 'state', ago: 3 }, animate: false });
    expect(objs.find((o) => o.key === 'sentence')?.label).toBe('I’m in Lisbon for three months.');
    expect(nowlineScene.drop!('since', 'm3', {})).toBe('knob:ago=3');
    for (const narrow of [false, true]) {
      const objs = nowlineScene.objects!(frames.at(-1)!, { narrow, p: { shape: 'span', verb: 'activity', ago: 12 }, animate: false });
      for (const o of objs) if (o.x !== undefined) expect(o.x, o.key).toBeGreaterThanOrEqual(0);
      expect(objs.find((o) => o.key === 'since')?.drag?.alt).toBe('knob:ago');
    }
  });

  it('flags the present simple with for or since, not the present perfect', () => {
    expect(presentWithFor('I live here for two years')).toBeTruthy();
    expect(presentWithFor('I’m working with her for two months')).toBeTruthy();
    expect(presentWithFor('I know her since school')).toBeTruthy();
    expect(presentWithFor('I’ve lived here for two years')).toBeNull();
    expect(presentWithFor('I have been working here since May')).toBeNull();
    expect(presentWithFor('I worked in a bank for five years')).toBeNull();
    // "for a bank" is not a length of time (review of 11.12.2026).
    expect(presentWithFor('I work for a bank in Lisbon')).toBeNull();
    expect(presentWithFor('I work for an IT company')).toBeNull();
    expect(presentWithFor('I live here for the last two months')).toBeTruthy();
    expect(presentWithFor('I live here for half a year')).toBeTruthy();
  });

  it('catches since with a length and the present perfect with a finished time', () => {
    expect(sinceWithLength('I’ve been working with her since two months')).toBe('since two months');
    expect(sinceWithLength('I’ve been working with her since May')).toBeNull();
    expect(perfectWithFinishedTime('I have moved here in September')).toBeTruthy();
    expect(perfectWithFinishedTime('I have found a flat last week')).toBeTruthy();
    expect(perfectWithFinishedTime('I have lived in Spain in 2019')).toBeTruthy();
    expect(perfectWithFinishedTime('I’ve been here since September')).toBeNull();
    expect(perfectWithFinishedTime('I’ve lived here for two months and I moved in May')).toBeNull();
    const line = (clip: string) => DIALOGUE_M1.find((l) => l.clip === clip)!.units!;
    expect(checkReply('Nice to meet you. I have moved here in September.', line('dlg-m1-02'), 'perfect').ok).toBe(false);
    expect(checkReply('Hi. I been here since September.', line('dlg-m1-02'), 'perfect').ok).toBe(false);
    expect(checkReply('I have worked with her for two months.', line('dlg-m1-04'), 'perfect').ok).toBe(false);
    expect(checkReply('Yes, I was in Germany for two years when I was a student.', line('dlg-m1-08'), 'perfect').ok).toBe(true);
    expect(checkReply('Thanks a lot! Do you fancy a coffee next week?', line('dlg-m1-12'), 'perfect').ok).toBe(true);
  });

  it('reads contractions typed without the apostrophe', () => {
    expect(replyText('it didnt start well')).toContain('did not');
    expect(replyText('Ive been here')).toContain('i have been');
    expect(replyText('I cant')).toContain('cannot');
  });

  it('accepts natural answers in the party dialogue and catches the Russian present', () => {
    const line = (clip: string) => DIALOGUE_M1.find((l) => l.clip === clip)!.units!;
    expect(checkReply('I’ve been working with her for two months. Before that I was a teacher.', line('dlg-m1-04'), 'perfect').ok).toBe(true);
    expect(checkReply('Since May. Before that I worked in Leeds.', line('dlg-m1-04'), 'perfect').ok).toBe(true);
    const slip = checkReply('I work with her for two months. Before that I worked in a bank.', line('dlg-m1-04'), 'perfect');
    expect(slip.ok).toBe(false);
    expect(!slip.ok && slip.presentFor).toBeTruthy();
    expect(checkReply('Yes, I’ve found a flat, but I haven’t met many people yet.', line('dlg-m1-06'), 'perfect').ok).toBe(true);
    expect(checkReply('No, I’ve never lived abroad.', line('dlg-m1-08'), 'perfect').ok).toBe(true);
    expect(checkReply('Yes, I lived in Spain for a year.', line('dlg-m1-08'), 'perfect').ok).toBe(true);
    expect(checkReply('It’s getting better. I’ve been taking lessons since October.', line('dlg-m1-10'), 'perfect').ok).toBe(true);
    expect(checkReply('Thank you! Shall we have lunch on Friday?', line('dlg-m1-12'), 'perfect').ok).toBe(true);
    // The past-story watch is off in this dialogue: "I go to the gym" is fine here.
    expect(checkReply('Thanks, that’s kind. Let’s meet next week, I go to the gym on Monday.', line('dlg-m1-12'), 'perfect').ok).toBe(true);
  });

  it('keeps the hidden goal of the party scenario in the system prompt', () => {
    expect(scenarioSystemPrompt(NEWCOMER_SCENARIO, 1)).toContain(NEWCOMER_SCENARIO.goal);
  });
});

describe('module checks of a language course', () => {
  it('are quiz checks without machines or documentation', () => {
    expect(isQuizCheck(MODULE1_EXAM)).toBe(true);
    expect(isQuizCheck(MODULE2_EXAM)).toBe(true);
    expect(isQuizCheck(MODULE3_EXAM)).toBe(true);
  });

  it('credit the lessons of the module once passed in exam mode, not in training', () => {
    const first = LESSONS_M1[0].id;
    store.record({ kind: 'exam.result', exam: MODULE1_EXAM.id, mode: 'training', score: 1, passed: false });
    expect(creditedByModuleCheck(first)).toBe(false);
    store.record({ kind: 'exam.result', exam: MODULE1_EXAM.id, mode: 'exam', score: 1, passed: true });
    expect(creditedByModuleCheck(first)).toBe(true);
    expect(creditedByModuleCheck(LESSONS[0].id)).toBe(false);
  });
});

describe('spelling by ear (persona pass of 11.12.2026)', () => {
  it('counts words written as they sound as spelling slips, not as another form', () => {
    expect(checkGap('bin', 'been')).toBe('typo');
    expect(checkGap('sins', 'since')).toBe('typo');
    expect(gradeDictation('I’ve been here.', 'Ive been here.').ops[0].kind).toBe('spelling');
    // A different form of a short verb stays a mistake of form.
    expect(checkGap('had', 'has')).toBe('wrong');
    expect(checkGap('sit', 'sat')).toBe('wrong');
    // Persona pass of module 3: another form of the verb is a grammar slip, not a spelling one.
    expect(checkGap('is pour in', 'is poured in')).toBe('wrong');
    expect(checkGap('is pored in', 'is poured in')).toBe('typo');
  });

  it('names a missed weak form in the dictation (She for She’s)', () => {
    expect(gradeDictation('She’s worked here.', 'She worked here.').ops[0].kind).toBe('contraction');
  });

  it('the nowline does not put a state verb in the -ing form', () => {
    const f = runNow({ shape: 'span', verb: 'state', ago: 6 }, new Set()).find((x) => x.id === 'span')!;
    const labels = nowlineScene.objects!(f, { narrow: false, p: { shape: 'span', verb: 'state', ago: 6 }, animate: false }).map((o) => o.label);
    expect(labels).toContain('know Ana');
    expect(labels.join(' ')).not.toMatch(/knowing/);
  });

  it('keeps the chosen speed for the next player', async () => {
    const { mountPlayer } = await import('../src/engine/audio/player');
    const a = document.createElement('div');
    const p1 = mountPlayer(a, { course: 'en-b1', clip: 'dict-m1-1', transcript: 'none', compact: true });
    const sel = a.querySelector<HTMLSelectElement>('select.au-speed')!;
    sel.value = '0.5';
    sel.dispatchEvent(new Event('change'));
    p1.dispose();
    const b = document.createElement('div');
    const p2 = mountPlayer(b, { course: 'en-b1', clip: 'dict-m1-1', transcript: 'none', compact: true });
    expect(b.querySelector<HTMLSelectElement>('select.au-speed')!.value).toBe('0.5');
    b.querySelector<HTMLSelectElement>('select.au-speed')!.value = '1';
    b.querySelector<HTMLSelectElement>('select.au-speed')!.dispatchEvent(new Event('change'));
    p2.dispose();
  });
});

describe('gap fill keeps what was typed (persona pass of 11.12.2026)', () => {
  it('restores the typed words after a reload', async () => {
    const { mountGaps } = await import('../src/engine/lang/gaps');
    const ctx = { lessonId: 'en-b1.test', sectionId: 'gaps', level: 'base', complete: () => {}, record: () => {} } as never;
    const a = document.createElement('div');
    const m1 = mountGaps(a, { text: 'She [has] lived here [for] years.' }, ctx);
    const first = a.querySelector<HTMLInputElement>('input.lang-gap')!;
    first.value = 'has';
    first.dispatchEvent(new Event('input'));
    m1.dispose?.();
    const b = document.createElement('div');
    mountGaps(b, { text: 'She [has] lived here [for] years.' }, ctx);
    expect(b.querySelector<HTMLInputElement>('input.lang-gap')!.value).toBe('has');
  });
});

describe('module check result page (persona pass of 11.12.2026)', () => {
  it('lists missed questions first and on screen, not with the class of the skip link', async () => {
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(MODULE1_EXAM.id);
    document.body.append(page.el);
    // Training: "Exam" mode does not finish without the free answer (engine fixes of 24.12.2026), and the order of the result list is the same in both.
    page.el.querySelector<HTMLButtonElement>('.row .btn.ghost')!.click();
    // Answer every question with its first option: some are right, some are not.
    for (const item of page.el.querySelectorAll('.quiz-item')) {
      item.querySelector<HTMLButtonElement>('.q-option, input[type=radio]')?.click();
      [...item.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Проверить|Check/.test(b.textContent ?? ''))?.click();
    }
    // Only the first question explains how to answer.
    expect([...page.el.querySelectorAll<HTMLElement>('.quiz-item .task-guide')].filter((g) => !g.hidden)).toHaveLength(1);
    // The free answer is left empty: the first press warns about it, the second finishes the training.
    const finish = () => [...page.el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Завершить проверку|Finish the check/.test(b.textContent ?? ''))!.click();
    finish();
    finish();
    const items = [...page.el.querySelectorAll('.ex2-results li')];
    // Ten questions, the listening question and the free answer.
    expect(items.length).toBe(12);
    expect(page.el.querySelectorAll('.ex2-results li.skip')).toHaveLength(0);
    const missed = items.filter((li) => !li.classList.contains('ok'));
    expect(missed.length).toBeGreaterThan(0);
    // Missed ones come first.
    expect(items.slice(0, missed.length)).toEqual(missed);
    page.dispose?.();
    page.el.remove();
  });
});

describe('inline markdown in rules', () => {
  it('keeps bold inside italic examples', async () => {
    const { renderInline } = await import('../src/core/markdown');
    const host = document.createElement('p');
    host.append(...renderInline('*the train **had** left* and *Yes, it **was**!* or **bold** *em*'));
    expect(host.textContent).not.toContain('*');
    expect(host.querySelector('em strong')?.textContent).toBe('had');
    expect(host.querySelectorAll('em')).toHaveLength(3);
  });
});

describe('result or activity model', () => {
  it('picks the form from what the speaker wants to say', async () => {
    const { workFormFor, workSentence, runWork, workdayScene, callsBy } = await import('../src/blocks/en-b1/workday');
    expect(workFormFor('count')).toBe('present perfect simple');
    expect(workFormFor('activity')).toBe('present perfect continuous');
    expect(callsBy(4)).toBe(40);
    expect(workSentence('count', 4).sentence).toBe('I’ve answered forty calls.');
    expect(workSentence('activity', 4).sentence).toBe('I’ve been answering calls since nine o’clock, for four hours.');
    const frames = runWork({ focus: 'activity', hours: 4 }, new Set());
    expect(frames.map((f) => f.id)).toEqual(['day', 'start', 'calls', 'form']);
    expect(runWork({ focus: 'count', hours: 4 }, new Set(['count-continuous'])).at(-1)!.stop?.tool).toBe('I’ve been answering forty calls.');
    expect(workdayScene.drop!('start', 'h3', {})).toBe('knob:hours=3');
    for (const narrow of [false, true]) for (const hours of [1, 6]) for (const focus of ['count', 'activity']) {
      const objs = workdayScene.objects!(runWork({ focus, hours }, new Set()).at(-1)!, { narrow, p: { focus, hours }, animate: false });
      for (const o of objs) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), o.key).toBeLessThanOrEqual(narrow ? 390 : 800);
      }
    }
  });
});

describe('the story timeline of modules 1 to 3 (review of 11.12.2026)', () => {
  it('sets now in November, eight months after Emma moved in March', () => {
    const line = runNow({ shape: 'span', verb: 'activity', ago: 6 }, new Set())[0];
    expect(line.caption.en).toMatch(/November/);
    expect(line.caption.ru).toMatch(/ноябрь/);
    // The broken example follows the slider: six months before November is May, eight is March.
    expect(runNow({ shape: 'span', verb: 'activity', ago: 6 }, new Set(['present-for']))[1].caption.en).toMatch(/in May/);
    expect(runNow({ shape: 'span', verb: 'activity', ago: 8 }, new Set(['present-for']))[1].caption.en).toMatch(/in March/);
    expect(clipText('story-lisbon')).toMatch(/in March.*eight months/);
  });
});

describe('the English interface does not rely on Russian (owner decision of 11.12.2026)', () => {
  const cyr = /[А-Яа-яЁё]/;
  it('names the break of the timelines a common mistake and explains it in English', () => {
    for (const scene of [nowlineScene, timelineScene]) {
      expect(scene.breakTitle!.en).toBe('A common mistake');
      expect(scene.breakTitle!.ru).toMatch(/русского/);
      for (const b of scene.breaks ?? []) expect(b.label.en).not.toMatch(/Russian/);
    }
    for (const f of [...runNow({ shape: 'span', verb: 'activity', ago: 6 }, new Set(['present-for'])), ...run({ shape: 'point', place: 'before' }, new Set(['no-perfect']))]) {
      expect(f.caption.en, f.id).not.toMatch(cyr);
      expect(f.caption.en, f.id).not.toMatch(/Russian/);
    }
  });

  it('gives English cues, not Russian sentences, in the written tasks of the English interface', () => {
    const lessons = [...LESSONS_M1, ...LESSONS, ...LESSONS_M3];
    for (const l of lessons) for (const sec of l.sections) {
      if (sec.kind !== 'widget' || sec.widget !== 'lang.gaps') continue;
      const text = (sec.props as { text: string | { ru: string; en: string } }).text;
      const en = typeof text === 'string' ? text : text.en;
      expect(en, `${l.id} ${sec.id}`).not.toMatch(cyr);
      if (typeof text !== 'string') expect(text.ru.match(/\[/g)?.length, `${l.id} ${sec.id}`).toBe(text.en.match(/\[/g)?.length);
    }
    for (const l of lessons) for (const sec of l.sections) if (sec.kind === 'text') expect(sec.body.en, `${l.id} ${sec.id}`).not.toMatch(/In Russian|Russian manages/);
  });
});

describe('choice questions keep the chosen option over a reload (persona pass of 11.12.2026)', () => {
  it('shows the counted answer as chosen and graded, and an exam restores nothing', async () => {
    const { mountQuiz } = await import('../src/engine/quiz/render');
    const section = LESSONS_M3[1].sections.find((x) => x.kind === 'quiz')!;
    const q = (section as unknown as { items: { id: string; options: { id: string; correct?: boolean }[] }[] }).items[0];
    const right = q.options.find((o) => o.correct)!.id;
    const a = document.createElement('div');
    document.body.append(a);
    mountQuiz(a, q as never, { context: 'lesson' });
    a.querySelector<HTMLInputElement>(`input[value="${right}"]`)!.click();
    a.querySelector<HTMLButtonElement>('.q-actions .btn.primary')!.click();
    await new Promise((r) => setTimeout(r, 0));
    const b = document.createElement('div');
    mountQuiz(b, q as never, { context: 'lesson' });
    // The restored answer is graded again in the next task.
    await new Promise((r) => setTimeout(r, 0));
    expect(b.querySelector<HTMLInputElement>(`input[value="${right}"]`)!.checked).toBe(true);
    expect(b.querySelector('.q-result.ok')).not.toBeNull();
    const c = document.createElement('div');
    mountQuiz(c, q as never, { context: 'exam' });
    expect(c.querySelector<HTMLInputElement>('input:checked')).toBeNull();
  });
});

describe('module 3: processes', () => {
  it('lets be carry the tense of the passive and agree with the thing', async () => {
    const { beFor, voiceSentence, runVoice, voiceScene } = await import('../src/blocks/en-b1/voice');
    expect(beFor('present', 'many')).toBe('are');
    expect(beFor('past', 'one')).toBe('was');
    expect(beFor('continuous', 'many')).toBe('are being');
    expect(beFor('perfect', 'one')).toBe('has been');
    expect(beFor('future', 'many')).toBe('will be');
    expect(voiceSentence('thing', 'past', 'many', true)).toBe('The tiles were painted by Ana.');
    expect(voiceSentence('thing', 'perfect', 'one', false)).toBe('The tile has been painted.');
    expect(voiceSentence('doer', 'continuous', 'many', true)).toBe('Ana is painting the tiles.');
    expect(runVoice({ focus: 'thing' }, new Set()).map((f) => f.id)).toEqual(['scene', 'front', 'be', 'doer', 'done']);
    expect(runVoice({ focus: 'doer' }, new Set()).map((f) => f.id)).toEqual(['scene', 'done']);
    expect(runVoice({ focus: 'thing', number: 'many' }, new Set(['no-be'])).at(-1)!.stop?.tool).toBe('The tiles painted.');
    for (const narrow of [false, true]) for (const tense of ['present', 'perfect', 'continuous', 'modal']) for (const focus of ['thing', 'doer']) {
      const p = { focus, tense, number: 'many', doer: 'matters' };
      for (const f of runVoice(p, new Set())) for (const o of voiceScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), `${o.key} ${tense}`).toBeLessThanOrEqual(narrow ? 390 : 800);
      }
    }
  });

  it('moves the stress to the syllable before -tion, -ic, -ity and -graphy and keeps it before -er, -ing, -ist', async () => {
    const { FAMILIES, stressAfter, stressed, runStress, stressScene } = await import('../src/blocks/en-b1/stress');
    expect(stressed(FAMILIES.photograph.pull)).toBe('pho·TO·gra·phy');
    expect(stressed(FAMILIES.educate.pull)).toBe('ed·u·CA·tion');
    // Interactives review of 11.12.2026: in every family the pulled stress moves, or the break would mark a right word red.
    for (const fam of Object.values(FAMILIES)) expect(fam.pull.stress, fam.pull.word).not.toBe(fam.base.stress);
    expect(stressed(FAMILIES.economy.pull)).toBe('e·co·NO·mic');
    expect(stressed(FAMILIES.science.keep)).toBe('SCI·en·tist');
    for (const fam of Object.keys(FAMILIES) as (keyof typeof FAMILIES)[]) for (const e of ['base', 'pull', 'keep'] as const) expect(stressAfter(fam, e), `${fam} ${e}`).toBe(FAMILIES[fam][e].stress);
    expect(runStress({ family: 'photograph', ending: 'pull' }, new Set(['keep-stress'])).at(-1)!.stop?.tool).toBe('PHO·to·gra·phy');
    for (const narrow of [false, true]) for (const family of Object.keys(FAMILIES)) for (const ending of ['base', 'pull', 'keep']) {
      const p = { family, ending };
      for (const f of runStress(p, new Set())) for (const o of stressScene.objects!(f, { narrow, p, animate: false })) if (o.x !== undefined) {
        expect(o.x, o.key).toBeGreaterThanOrEqual(0);
        expect(o.x + (o.w ?? 0), o.key).toBeLessThanOrEqual(narrow ? 390 : 800);
      }
    }
  });

  it('catches a passive without be and accepts natural answers in the workshop dialogue', async () => {
    const { passiveWithoutBe } = await import('../src/engine/lang/grade');
    const { DIALOGUE_M3 } = await import('../src/blocks/en-b1/data-m3');
    expect(passiveWithoutBe('They made by hand in our workshop.')).toBe('they made by');
    expect(passiveWithoutBe('It is make in Lisbon.')).toBe('is make');
    // A noun before the participle can be a shortened relative clause, which is right.
    expect(passiveWithoutBe('The lamps made here are expensive.')).toBeNull();
    expect(passiveWithoutBe('They are made by hand.')).toBeNull();
    expect(passiveWithoutBe('We made them by hand.')).toBeNull();
    const line = (clip: string) => DIALOGUE_M3.find((l) => l.clip === clip)!.units!;
    expect(checkReply('Lamps. They are all designed and made here.', line('dlg-m3-02'), 'passive').ok).toBe(true);
    const slip = checkReply('Lamps. They made by hand here.', line('dlg-m3-02'), 'passive');
    expect(slip.ok).toBe(false);
    expect(!slip.ok && slip.missingBe).toBeTruthy();
    expect(checkReply('First the metal is cut, then it’s painted.', line('dlg-m3-06'), 'passive').ok).toBe(true);
    expect(checkReply('They were returned last week, and new ones are being made now.', line('dlg-m3-10'), 'passive').ok).toBe(true);
    expect(checkReply('Sure! It will be sent to you on Monday.', line('dlg-m3-12'), 'passive').ok).toBe(true);
    expect(checkReply('Sure, I will send it on Monday.', line('dlg-m3-12'), 'passive').ok).toBe(false);
    expect(scenarioSystemPrompt(TOUR_SCENARIO, 1)).toContain(TOUR_SCENARIO.goal);
    // First pass of 11.12.2026: correct English must not be called a passive without be.
    for (const right of ['They checked every lamp before it left.', 'They tested each lamp for an hour.', 'Then they put in the wires.', 'Those made in our workshop are the best.', 'Most of them sold in a day.', 'All we do is make lamps.', 'What we do here is design and build lamps.', 'They are sort of made by hand.']) {
      expect(passiveWithoutBe(right), right).toBeNull();
    }
    expect(passiveWithoutBe('They make by hand in our workshop.')).toBe('they make by hand');
    // A contracted be and a long participle count as the passive.
    expect(checkReply('First the shade’s cut from metal.', line('dlg-m3-06'), 'passive').ok).toBe(true);
    expect(checkReply('Sure, it’s going to be delivered on Monday.', line('dlg-m3-12'), 'passive').ok).toBe(true);
    // Persona pass: be has to agree with a plural subject.
    expect(checkReply('They was sent back last week, and new ones are being made now.', line('dlg-m3-10'), 'passive').ok).toBe(false);
  });

  it('gives the role-play debrief a Russian gloss only in the Russian interface', () => {
    setLang('en');
    expect(debriefPrompt(TOUR_SCENARIO, [])).not.toContain('Russian');
    expect(copyScenarioPrompt(TOUR_SCENARIO, 1)).not.toContain('Russian');
    setLang('ru');
    expect(debriefPrompt(TOUR_SCENARIO, [])).toContain('Russian gloss');
    expect(copyScenarioPrompt(TOUR_SCENARIO, 1)).toContain('Russian gloss');
  });

  it('shows the passive in the past continuous and past perfect and names the form after can', async () => {
    const { voiceSentence, runVoice } = await import('../src/blocks/en-b1/voice');
    expect(voiceSentence('thing', 'pastcont', 'many', false)).toBe('The tiles were being painted.');
    expect(voiceSentence('thing', 'pastperf', 'one', true)).toBe('The tile had been painted by Ana.');
    setLang('en');
    const last = runVoice({ focus: 'thing', tense: 'modal', number: 'one', doer: 'no' }, new Set()).at(-1)!;
    expect(t(last.caption)).toBe('This is the passive after can: The tile can be painted.');
    setLang('ru');
  });

  it('has a module check of ten questions that credits the module lessons', () => {
    expect(MODULE3_EXAM.tasks.filter((x) => x.kind === 'quiz' && !x.listen)).toHaveLength(10);
    store.record({ kind: 'exam.result', exam: MODULE3_EXAM.id, mode: 'exam', score: 1, passed: true });
    expect(creditedByModuleCheck(LESSONS_M3[0].id)).toBe(true);
  });
});
