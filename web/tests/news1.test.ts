// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { checkCard, checkDrill, checkHeadline, checkQuote, checkStory, parseNumber, sentencesOf, STORY_RUBRIC, validateDrill } from '../src/engine/newsroom/drills';
import { news1Data } from '../src/newsroom/news1-data';
import { trainerData } from '../src/newsroom/trainer-data';
import { checkLede, checkPyramid } from '../src/engine/newsroom/trainers';
import { mountDrill, mountStory } from '../src/engine/newsroom/drill-widgets';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';

const RU = news1Data('ru');
const EN = news1Data('en');

describe('drill sets', () => {
  it('are valid in both languages and have the same cards and answers', () => {
    for (const d of [RU, EN]) for (const s of Object.values(d.drills)) expect(validateDrill(s), s.id).toEqual([]);
    for (const [k, s] of Object.entries(RU.drills)) {
      const e = EN.drills[k as keyof typeof EN.drills];
      expect(e.cards.map((c) => [c.id, c.kind === 'choice' ? c.answer : c.answer])).toEqual(s.cards.map((c) => [c.id, c.kind === 'choice' ? c.answer : c.answer]));
    }
  });
  it('reads numbers the way people type them', () => {
    expect(parseNumber('12,5 %')).toBe(12.5);
    expect(parseNumber('в 1,4 раза')).toBe(1.4);
    expect(parseNumber('1 200')).toBe(1200);
    expect(parseNumber('−3')).toBe(-3);
    expect(parseNumber('нет')).toBeNull();
  });
  it('checks number cards with their tolerance', () => {
    const fare = RU.drills.numbers.cards.find((c) => c.id === 'fare-pct')!;
    expect(checkCard(fare, '12')).toBe(true);
    expect(checkCard(fare, '12 %')).toBe(true);
    expect(checkCard(fare, '6')).toBe(false);
    const times = RU.drills.numbers.cards.find((c) => c.id === 'times')!;
    expect(checkCard(times, '1,4')).toBe(true);
    expect(checkCard(times, '1.5')).toBe(false);
  });
  it('passes only when every card is answered and enough are right', () => {
    const s = RU.drills.triage;
    const all = Object.fromEntries(s.cards.map((c) => [c.id, c.kind === 'choice' ? c.answer : String(c.answer)]));
    expect(checkDrill(s, all).passed).toBe(true);
    const { bus: _b, ...missingOne } = all;
    expect(checkDrill(s, missingOne).passed).toBe(false);
    const wrong = { ...all, bus: 'skip', trash: 'news', bakery: 'news' };
    expect(checkDrill(s, wrong).passed).toBe(false);
  });
});

describe('lede and pyramid items of course 1', () => {
  it('passes a fare lede and catches the rumour of doubling', () => {
    const fare = trainerData('ru').LEDES.find((l) => l.id === 'lede.fare')!;
    expect(checkLede(fare, 'С 1 марта проезд в городских автобусах подорожает на 12 %, до 56 нордов, решил в среду городской совет; льготы для школьников и пенсионеров сохранятся.', 40).passed).toBe(true);
    expect(checkLede(fare, 'С 1 марта проезд в автобусах подорожает на 12 %, а к лету вдвое, решил в среду городской совет, и это затронет всех горожан без исключения.', 40).rumours).toEqual(['double']);
    const en = trainerData('en').LEDES.find((l) => l.id === 'lede.fare')!;
    expect(checkLede(en, 'Bus fares in the city will rise by 12% to 56 nords from 1 March, the city council decided on Wednesday, while discounts for pupils and pensioners stay.', 40).passed).toBe(true);
  });
  it('passes a rink lede', () => {
    const rink = trainerData('ru').LEDES.find((l) => l.id === 'lede.rink')!;
    expect(checkLede(rink, 'Каток в Центральном парке закрыт с утра четверга, после того как вечером в среду лёд у бортика треснул под двумя подростками, сообщила администрация парка; никто не пострадал.', 40).passed).toBe(true);
  });
  it('the fare pyramid key order passes', () => {
    for (const l of ['ru', 'en'] as const) {
      const p = trainerData(l).PYRAMIDS.find((x) => x.id === 'pyramid.fare')!;
      expect(checkPyramid(p, p.paragraphs.map((x) => x.id)).passed).toBe(true);
    }
  });
});

describe('headline desk', () => {
  const pool = RU.HEADLINES.find((h) => h.id === 'hl.pool')!;
  it('passes an accurate headline', () => {
    expect(checkHeadline(pool, 'Городской бассейн закроют на ремонт с 1 февраля до конца лета')).toMatchObject({ passed: true });
  });
  it('fails bait, a question, a rumour and an exclamation', () => {
    expect(checkHeadline(pool, 'Вы не поверите, что случится с бассейном на Речной').bait.length).toBeGreaterThan(0);
    expect(checkHeadline(pool, 'Городской бассейн закрывают на ремонт навсегда?').question).toBe(true);
    expect(checkHeadline(pool, 'Городской бассейн на Речной закрывают навсегда').wrong).toEqual(['forever']);
    expect(checkHeadline(pool, 'Городской бассейн закроют на ремонт до конца лета!').passed).toBe(false);
  });
  it('works in English', () => {
    const en = EN.HEADLINES.find((h) => h.id === 'hl.pool')!;
    expect(checkHeadline(en, 'City pool to close for repairs from 1 February until late summer').passed).toBe(true);
    expect(checkHeadline(en, 'City pool on River Street closing for good').wrong).toEqual(['forever']);
  });
});

describe('quote desk', () => {
  const q = RU.QUOTE;
  const good = 'Ремонт Северного моста не закончат к сентябрю, сообщила директор компании «Мостострой» Ева Ланг. «Трещина в опоре оказалась глубже, чем показала первая проверка», — сказала она. По её словам, если город оплатит ночную смену, мост откроют к ноябрю, а если нет, к концу января.';
  it('passes an exact quote with the condition and a neutral verb', () => {
    expect(checkQuote(q, good)).toMatchObject({ invented: [], distorted: [], loaded: [], missing: [], speakerNamed: true, passed: true });
  });
  it('catches an invented quote, a cut-off promise and a loaded verb', () => {
    const bad = 'Ева Ланг призналась, что мост не откроют к сентябрю. «Мы закончим к ноябрю», — пообещала директор «Мостостроя». «Трещина оказалась ужасной», — добавила она, хотя срок уже сорван и горожанам снова придётся ждать.';
    const r = checkQuote(q, bad);
    expect(r.loaded).toContain('призналась');
    expect(r.distorted.length).toBe(1);
    expect(r.invented).toContain('Трещина оказалась ужасной');
    expect(r.passed).toBe(false);
  });
  it('works in English', () => {
    const en = 'The North Bridge will not reopen by September, said Eva Lang, head of Bridgeworks. “The crack in the pier turned out to be deeper than the first inspection showed,” she said. If the city pays for an extra night shift, the work will be done by November, and if not, by the end of January.';
    expect(checkQuote(EN.QUOTE, en).passed).toBe(true);
    expect(checkQuote(EN.QUOTE, `${en} Lang admitted the delay.`).loaded).toContain('admitted');
  });
});

const GOOD_RU = {
  headline: 'Школу № 14 закроют на ремонт с 1 февраля на полгода',
  text: [
    'Школа № 14 на Садовой улице закроется на капитальный ремонт с 1 февраля на шесть месяцев, сообщило управление образования Нордвика.',
    'На время ремонта 620 учеников будут учиться в школах № 3 и № 9, и до них будет ходить бесплатный школьный автобус. Он будет забирать детей от школы № 14 в 7:30.',
    'Решение приняли после обследования здания: в нём прогнили деревянные балки перекрытий, и с конца ноября два кабинета второго этажа закрыты. Ремонт обойдётся в 84 млн нордов, то есть на 40 % дороже первоначальной сметы 2025 года.',
    '«Я понимаю тревогу родителей, но учиться в здании, где закрыты кабинеты, опаснее, чем полгода ездить на автобусе», — сказала директор школы Марта Ли.',
    'В родительском чате пишут, что школу закрывают навсегда и снесут, а управление год скрывало акт обследования. Начальник управления образования Игорь Сато ответил, что акт поступил 18 ноября, а родителей известили 2 декабря на общем собрании. По его словам, решения о сносе нет, и 1 сентября школа вернётся в своё здание.',
  ].join('\n\n'),
};

describe('test assignment', () => {
  it('passes a complete, fair story', () => {
    const r = checkStory(RU.STORY, GOOD_RU.headline, GOOD_RU.text);
    expect(r, JSON.stringify(r)).toMatchObject({ lengthOk: true, ledeMissing: [], ledeAttributed: true, missing: [], wrong: [], invented: [], noReply: [], style: [], passed: true });
  });
  it('splits sentences after quotes and numbers', () => {
    expect(sentencesOf(GOOD_RU.text).length).toBeGreaterThan(6);
  });
  it('catches a wrong percentage, the rumour, an unanswered accusation and a made-up quote', () => {
    const bad = GOOD_RU.text
      .replace('то есть на 40 % дороже', 'то есть в полтора раза дороже')
      .replace(/В родительском чате[\s\S]*$/, 'Управление год скрывало акт обследования от родителей. Здание после ремонта снесут. «Мы ничего не скрывали», — сказал Игорь Сато.');
    const r = checkStory(RU.STORY, GOOD_RU.headline, bad);
    expect(r.wrong.map((w) => w.id).sort()).toEqual(['demolish', 'hid-year', 'pct-wrong']);
    expect(r.noReply).toEqual(['accuse', 'demolish-told']);
    expect(r.invented).toEqual(['Мы ничего не скрывали']);
    expect(r.passed).toBe(false);
  });
  it('catches a post-style story', () => {
    const r = checkStory(RU.STORY, 'Шок! Школу закрывают', `Друзья, ${GOOD_RU.text} Берегите себя!`);
    expect(r.style.map((s) => s.kind)).toEqual(expect.arrayContaining(['exclamation', 'appeal']));
    expect(r.headline.bait.length).toBeGreaterThan(0);
  });
  it('wants the news and its source in the first sentence', () => {
    const r = checkStory(RU.STORY, GOOD_RU.headline, `Ученики школы № 14 давно жаловались на холод.\n\n${GOOD_RU.text}`);
    expect(r.ledeMissing).toEqual(['close']);
    expect(r.ledeAttributed).toBe(false);
  });
  it('passes a complete English story', () => {
    const text = [
      'School No. 14 on Garden Street will close for major repairs for six months from 1 February, the Nordwick education department said.',
      'During the repairs its 620 pupils will study at Schools No. 3 and No. 9, with a free school bus to take them there. The bus will pick the children up at 7:30.',
      'The decision followed an inspection of the building, which found that the wooden floor beams had rotted; two classrooms have been closed since October. The repairs will cost 84 million nords, 40% more than the original 2025 estimate.',
      '“I understand the parents’ worries, but studying in a building with closed classrooms is more dangerous than taking a bus for half a year,” said Marta Lee, head of the school.',
      'A message in the parents’ chat claims the school is closing for good and the department hid the inspection report for a year. Igor Sato, head of the education department, said the report arrived on 18 November and parents were informed at a meeting on 2 December. There is no decision to demolish the building, he said, and the school will return to it on 1 September.',
    ].join('\n\n');
    const r = checkStory(EN.STORY, 'School No. 14 to close for six months of repairs from 1 February', text);
    expect(r, JSON.stringify(r)).toMatchObject({ passed: true });
  });
});

const ctx = (): WidgetCtx & { done: number } => {
  const c = { done: 0, level: 'intermediate', complete() { c.done++; } } as unknown as WidgetCtx & { done: number };
  return c;
};

describe('widgets', () => {
  it('a drill shows the explanation after an answer and completes when passed', () => {
    setLang('ru');
    localStorage.clear();
    const el = document.createElement('div');
    const c = ctx();
    mountDrill(el, { set: 'news1.corrections' }, c);
    const set = RU.drills.corrections;
    for (const card of set.cards) {
      if (card.kind !== 'choice') continue;
      const label = set.options!.find((o) => o.id === card.answer)!.text;
      const box = [...el.querySelectorAll('.dr-card')].find((b) => b.textContent!.includes(card.text.slice(0, 30)))!;
      const btn = [...box.querySelectorAll('button')].find((b) => b.textContent === label)! as HTMLButtonElement;
      btn.click();
    }
    expect(el.querySelectorAll('.dr-why').length).toBe(set.cards.length);
    expect(c.done).toBe(1);
    expect(el.textContent).toContain('Зачтено');
  });
  it('the story desk keeps a draft and completes on a passing story', () => {
    setLang('ru');
    localStorage.clear();
    const el = document.createElement('div');
    const c = ctx();
    mountStory(el, {}, c, { status: { configured: false }, stream: () => { throw new Error('no'); } } as never);
    const hl = el.querySelector('input') as HTMLInputElement;
    const ta = el.querySelector('textarea') as HTMLTextAreaElement;
    hl.value = GOOD_RU.headline;
    hl.dispatchEvent(new Event('input'));
    ta.value = GOOD_RU.text;
    ta.dispatchEvent(new Event('input'));
    const again = document.createElement('div');
    mountStory(again, {}, ctx(), { status: { configured: false }, stream: () => { throw new Error('no'); } } as never);
    expect((again.querySelector('textarea') as HTMLTextAreaElement).value).toBe(GOOD_RU.text);
    ([...el.querySelectorAll('button')].find((b) => b.textContent === 'Сдать редактору') as HTMLButtonElement).click();
    expect(c.done).toBe(0);
    // The lesson counts once the learner's AI grades the story by the rubric, with quotes from it.
    const paste = el.querySelector('.nr-paste') as HTMLTextAreaElement;
    paste.value = JSON.stringify({ answers: [{ q: '1', criteria: STORY_RUBRIC.criteria.map((x) => ({ id: x.id, score: 3, evidence: GOOD_RU.text.slice(0, 40) })) }] });
    ([...el.querySelectorAll('button')].find((b) => b.textContent === 'Принять ответ') as HTMLButtonElement).click();
    expect(c.done).toBe(1);
  });
});
