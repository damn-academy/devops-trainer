// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { checkFactcheck, checkLede, checkPyramid, ledeRubricPrompt, shuffled } from '../src/engine/newsroom/trainers';
import { DOSSIER, LEDES, PYRAMID } from '../src/newsroom/trainer-data';
import { parseGrader, verifyScores } from '../src/engine/quiz/rubric';
import { mountNewsroom } from '../src/engine/newsroom/widget';
import { mountFactcheck, mountPyramid } from '../src/engine/newsroom/trainer-widgets';
import { registerNewsScenarios } from '../src/engine/newsroom/registry';
import { chemFire } from '../src/newsroom/chem-fire';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';

const bridge = LEDES.find((l) => l.id === 'lede.bridge')!;

describe('lede trainer', () => {
  it('passes a lede with the essential facts, attribution and no opinion', () => {
    const r = checkLede(bridge, 'Северный мост закрыт для машин с 14:00 из-за трещины в опоре, сообщил городской департамент транспорта; объезд по Южному мосту займёт на 20 минут больше.', 20);
    expect(r).toMatchObject({ lengthOk: true, missing: [], rumours: [], attribution: true, opinion: [], inTime: true, passed: true });
  });
  it('fails a lede that states the rumour, misses the cause and editorialises', () => {
    const r = checkLede(bridge, 'Ужасная новость для горожан: Северный мост закрыт и вот-вот рухнет, а власти молчат и ничего не делают уже который день подряд.', 40);
    expect(r.missing).toEqual(['why']);
    expect(r.rumours).toEqual(['collapse']);
    expect(r.opinion).toContain('ужасная');
    expect(r.attribution).toBe(false);
    expect(r.passed).toBe(false);
  });
  it('gives ninety seconds and counts the time', () => {
    expect(bridge.seconds).toBe(90);
    expect(checkLede(bridge, 'Мост закрыт.', 100).inTime).toBe(false);
  });
  it('does not find «яд» inside «ряде»', () => {
    const water = LEDES.find((l) => l.id === 'lede.water')!;
    const r = checkLede(water, 'В ряде районов города с 9:00 нет холодной воды: Нижний берег, Центр и Мельничный квартал остались без воды из-за прорыва магистрали, сообщил городской водоканал.', 30);
    expect(r.rumours).toEqual([]);
    expect(r.attribution).toBe(true);
  });
  it('accepts the usual ways to name a source', () => {
    for (const a of ['по информации департамента', 'объявили в департаменте транспорта', 'в «Водоканале» говорят']) expect(checkLede(bridge, `Северный мост закрыт из-за трещины в опоре, ${a}.`, 30).attribution, a).toBe(true);
  });
  it('accepts a rumour reported as a rumour, with its source', () => {
    const r = checkLede(bridge, 'Северный мост закрыт для машин из-за трещины в опоре, сообщил департамент транспорта; в чате жителей пишут, что мост вот-вот рухнет, но это не подтверждено.', 30);
    expect(r.rumours).toEqual([]);
  });
  it('wants a rumour called unconfirmed, not only attributed to a chat', () => {
    const r = checkLede(bridge, 'Северный мост закрыт для машин из-за трещины в опоре, сообщил департамент транспорта; в чате пишут, что мост вот-вот рухнет.', 30);
    expect(r.rumours).toEqual(['collapse']);
  });
  it('counts emoji and appeals as opinion', () => {
    expect(checkLede(bridge, 'Северный мост закрыт 😱 держитесь!', 30).opinion.length).toBeGreaterThan(0);
  });
  it('checks the length window', () => {
    expect(checkLede(bridge, 'Мост закрыт из-за трещины, сообщили.', 5).lengthOk).toBe(false);
  });
  it('builds a rubric request and lowers scores whose quotes are not in the lede', () => {
    const lede = 'Северный мост закрыт для машин из-за трещины в опоре, сообщил департамент транспорта.';
    expect(ledeRubricPrompt(bridge, lede)).toContain(lede);
    expect(ledeRubricPrompt(bridge, lede)).not.toContain('RU-DRAFT');
    const g = parseGrader('{"answers":[{"q":"lede","criteria":[{"id":"main","score":3,"evidence":"Северный мост закрыт для машин"},{"id":"clarity","score":3,"evidence":"придуманная цитата которой нет"}]}]}');
    const s = verifyScores(g!.answers[0].criteria, lede);
    expect(s.find((x) => x.id === 'main')).toMatchObject({ score: 3, verified: true });
    expect(s.find((x) => x.id === 'clarity')).toMatchObject({ score: 1, lowered: true });
  });
});

describe('inverted pyramid', () => {
  const key = PYRAMID.paragraphs.map((p) => p.id);
  it('shuffles by seed and never returns the key', () => {
    expect(shuffled(PYRAMID, 1)).toEqual(shuffled(PYRAMID, 1));
    for (let s = 0; s < 20; s++) expect(shuffled(PYRAMID, s)).not.toEqual(key);
  });
  it('scores the key order fully and shows that cuts keep the essentials', () => {
    const r = checkPyramid(PYRAMID, key);
    expect(r.score).toBe(100);
    expect(r.passed).toBe(true);
    expect(r.cuts.at(-1)).toEqual({ keep: 2, survive: ['p1', 'p2'], lost: [] });
    expect(r.cuts.some((c) => c.lost.length)).toBe(false);
    expect(r.misplaced).toEqual([]);
  });
  it('says which paragraphs are out of place and which way to move them', () => {
    const r = checkPyramid(PYRAMID, ['p2', 'p1', 'p3', 'p4', 'p5', 'p6']);
    expect(r.misplaced).toEqual([{ id: 'p2', move: 'down' }, { id: 'p1', move: 'up' }]);
  });
  it('shows which essential paragraph is lost when the story is cut', () => {
    const r = checkPyramid(PYRAMID, ['p1', 'p3', 'p4', 'p5', 'p6', 'p2']);
    expect(r.essentialsOnTop).toBe(false);
    expect(r.passed).toBe(false);
    expect(r.cuts.find((c) => c.keep === 5)!.lost).toEqual(['p2']);
  });
  it('rejects an order that drops or repeats a paragraph', () => {
    expect(() => checkPyramid(PYRAMID, ['p1', 'p1', 'p2', 'p3', 'p4', 'p5'])).toThrow();
  });
});

describe('fact-check desk', () => {
  const right = [
    { claim: 'c1', verdict: 'false' as const, doc: 'd-decree', quote: 'Территория зоопарка сохраняет целевое назначение' },
    { claim: 'c2', verdict: 'true' as const, doc: 'd-decree', quote: 'Зоопарк передаётся из муниципальной собственности в областную' },
    { claim: 'c3', verdict: 'false' as const, doc: 'd-news', quote: 'Животных никуда не перевозят' },
    { claim: 'c4', verdict: 'misleading' as const, doc: 'd-decree', quote: 'Территория зоопарка сохраняет целевое назначение' },
    { claim: 'c5', verdict: 'unverifiable' as const, doc: 'd-news', quote: 'бюджет зоопарка вырастет на 30 процентов' },
  ];
  it('passes verdicts with the right documents and quotes', () => {
    expect(checkFactcheck(DOSSIER, right)).toMatchObject({ score: 100, passed: true });
  });
  it('catches the satirical-site trap', () => {
    const trap = [{ claim: 'c1', verdict: 'true' as const, doc: 'd-satire', quote: 'Мэрия продаст городской зоопарк под парковку' }, ...right.slice(1)];
    const r = checkFactcheck(DOSSIER, trap);
    expect(r.results[0]).toMatchObject({ verdictOk: false, satireTrap: true, quoteOk: true, ok: false });
    expect(r.passed).toBe(false);
  });
  it('rejects a quote that is not in the chosen document, or a single word', () => {
    expect(checkFactcheck(DOSSIER, [{ ...right[0], quote: 'зоопарк закрывают навсегда' }, ...right.slice(1)]).results[0].quoteOk).toBe(false);
    expect(checkFactcheck(DOSSIER, [{ ...right[0], quote: 'Зоопарк' }, ...right.slice(1)]).results[0].quoteOk).toBe(false);
  });
  it('uses all four verdicts and does not name the trap in the source label', () => {
    expect(new Set(DOSSIER.claims.map((c) => c.verdict))).toEqual(new Set(['true', 'false', 'misleading', 'unverifiable']));
    expect(DOSSIER.docs.find((d) => d.satire)!.outlet).not.toMatch(/выдуман|смеха|сатир/);
  });
});

describe('widgets', () => {
  const ctx = (): WidgetCtx & { done: number } => { const c = { level: 'beginner' as const, done: 0, complete() { c.done++; }, record() {}, openDoc() {} }; return c; };
  const offline = { status: { configured: false, hasKey: false, settings: null, locked: false }, stream: () => { throw new Error('no AI'); } };
  beforeAll(() => { setLang('ru'); localStorage.clear(); registerNewsScenarios([chemFire]); });

  it('plays the newsroom in copy-paste mode: the pasted answer is scored by the engine', () => {
    const el = document.createElement('div');
    const c = ctx();
    const m = mountNewsroom(el, { scenario: 'news.chem-fire' }, c, offline);
    const click = (text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent === text)!.click();
    click('Начать смену');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Связаться'))!.click();
    const q = el.querySelector('textarea[aria-label="Ваш вопрос"]') as HTMLTextAreaElement;
    q.value = 'Что горит?';
    q.dispatchEvent(new Event('input'));
    click('Спросить');
    const prompt = el.querySelector('.nr-prompt')!.textContent!;
    expect(prompt).toContain('```reveal');
    const paste = el.querySelector('.nr-paste') as HTMLTextAreaElement;
    paste.value = 'Горит склад растворителей на химзаводе.\n\n```reveal\n{"facts":[{"id":"F-warehouse","quote":"Горит склад растворителей"}],"emotion":"calm"}\n```';
    click('Принять ответ');
    expect(el.textContent).toContain('Горит склад растворителей, в нём хранится толуол');
    const body = el.querySelector('textarea[aria-label="Текст"]') as HTMLTextAreaElement;
    body.value = 'На химзаводе горит склад растворителей, сообщили в пожарной службе.';
    body.dispatchEvent(new Event('input'));
    click('Опубликовать (20\u00a0мин)');
    expect(c.done).toBe(0);
    click('Закончить смену');
    // One call and an early end do not make a shift (persona Alina, 17.12): the lesson needs 40 % of the key facts and 60 points.
    expect(c.done).toBe(0);
    expect(el.textContent).toContain('Разбор смены');
    expect(JSON.parse(localStorage.getItem('dt.newsroom.news.chem-fire.mild')!).actions.map((a: { type: string }) => a.type)).toEqual(['call', 'ask', 'reply', 'publish', 'end']);
    m.dispose();
  });

  it('completes the pyramid and the fact-check sections only on a pass', () => {
    const el = document.createElement('div');
    const c = ctx();
    mountPyramid(el, {}, c).dispose();
    const fc = document.createElement('div');
    const c2 = ctx();
    const m = mountFactcheck(fc, {}, c2);
    [...fc.querySelectorAll('button')].find((b) => b.textContent === 'Проверить')!.click();
    expect(c2.done).toBe(0);
    expect(fc.textContent).toContain('Пока не зачтено');
    expect(fc.textContent).toContain('выберите вердикт');
    expect(fc.textContent).not.toContain(DOSSIER.claims[0].explain);
    m.dispose();
  });
  it('does not complete the shift lesson without a published story', () => {
    localStorage.clear();
    const el = document.createElement('div');
    const c = ctx();
    Object.assign(c, { level: 'intermediate' });
    const m = mountNewsroom(el, { scenario: 'news.chem-fire' }, c, offline);
    const click = (text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent === text)!.click();
    click('Начать смену');
    click('Закончить смену');
    expect(c.done).toBe(0);
    expect(el.textContent).toContain('Вы ничего не опубликовали');
    m.dispose();
  });
});
