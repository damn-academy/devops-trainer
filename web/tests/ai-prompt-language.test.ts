// Every request a trainer sends to the learner's AI reads in the language of
// the page (review round of 11.12.2026: Russian pages showed English
// requests). The machine-read parts (fence names, JSON keys, criterion and
// fact ids) stay the same in both languages, because the engine parses them.
import { describe, expect, it } from 'vitest';
import { chemFire, chemFireEn } from '../src/newsroom/chem-fire';
import { classifyPrompt, revealPrompt } from '../src/engine/newsroom/actors';
import { mappingPrompt } from '../src/engine/newsroom/claims';
import { GRADER_TEXT, rubricPrompt, STORY_RUBRIC } from '../src/engine/newsroom/drills';
import { newGame } from '../src/engine/newsroom';
import { ledeRubricPrompt, LEDE_RUBRIC } from '../src/engine/newsroom/trainers';
import { trainerData } from '../src/newsroom/trainer-data';
import { news1Writing } from '../src/newsroom/news1-writing';
import { INTERVIEW_RUBRIC, rubricLines } from '../src/engine/quiz/rubric';

/** English instruction words that must not appear in a Russian request. */
const ENGLISH = /\b(You|you|the|The|and|with|Answer|STUDENT|RUBRIC|CORRECTION|FACTS|REPORTER|DRAFT)\b/;

describe('grading requests follow the interface language', () => {
  it('the rubric request of the writing trainers', () => {
    const ru = rubricPrompt(STORY_RUBRIC, GRADER_TEXT.ru.storyWhat, [GRADER_TEXT.ru.materials, 'Пресс-релиз: мост закрыт.'], 'Мост закрыт на ремонт.', 'ru');
    const en = rubricPrompt(STORY_RUBRIC, GRADER_TEXT.en.storyWhat, [GRADER_TEXT.en.materials, 'Press release: the bridge is closed.'], 'The bridge is closed.', 'en');
    expect(ru).not.toMatch(ENGLISH);
    expect(ru).toContain('РУБРИКА');
    expect(en).toContain('RUBRIC');
    for (const p of [ru, en]) {
      expect(p).toContain('{"answers":[{"q":"text","criteria":[');
      for (const c of STORY_RUBRIC.criteria) expect(p).toContain(`"id":"${c.id}"`);
    }
    // The anchors come from the rubric in the page's language.
    expect(ru).toContain(STORY_RUBRIC.criteria[0].anchors[3].ru);
    expect(en).toContain(STORY_RUBRIC.criteria[0].anchors[3].en);
  });

  it('every writing task names its work in both languages', () => {
    const ru = Object.values(news1Writing('ru').tasks);
    const en = Object.values(news1Writing('en').tasks);
    expect(ru.length).toBeGreaterThan(5);
    for (const task of ru) expect(task.what).not.toMatch(ENGLISH);
    for (const task of en) expect(task.what).toMatch(/^an? |^three /);
  });

  it('the lede rubric request', () => {
    const ru = ledeRubricPrompt(trainerData('ru').LEDES[0], 'Мост закрыт.', 'ru');
    const en = ledeRubricPrompt(trainerData('en').LEDES[0], 'The bridge is closed.', 'en');
    expect(ru).not.toMatch(ENGLISH);
    expect(en).toContain('one sentence in English');
    for (const p of [ru, en]) for (const c of LEDE_RUBRIC.criteria) expect(p).toContain(`"id":"${c.id}"`);
  });

  it('the interview rubric lines', () => {
    expect(rubricLines(INTERVIEW_RUBRIC, 'ru').join('\n')).not.toMatch(ENGLISH);
    expect(rubricLines(INTERVIEW_RUBRIC, 'en')[0]).toMatch(/^- correctness: 0 = /);
  });
});

describe('newsroom requests follow the scenario language', () => {
  const ruState = newGame(chemFire, 1, 'like-life');
  const enState = newGame(chemFireEn, 1, 'like-life');
  const source = chemFire.contacts[0];

  it('the reply of a person keeps its fence and keys', () => {
    const ru = revealPrompt(chemFire, ruState, source, 'Что случилось?', [], 'Факта F-x нет в списке.');
    const en = revealPrompt(chemFireEn, enState, source, 'What happened?', [], 'Fact F-x is not in the list.');
    expect(ru).toContain('ПОПРАВКА');
    expect(en).toContain('CORRECTION');
    expect(ru.replace(/"emotion": "[^"]*"/, '')).not.toMatch(ENGLISH);
    for (const p of [ru, en]) {
      expect(p).toContain('```reveal');
      expect(p).toContain('"facts"');
      expect(p).toContain('"emotion": "calm|guarded|angry|scared|friendly"');
    }
  });

  it('the free-text move keeps the action types', () => {
    const ru = classifyPrompt(chemFire, ruState, 'позвонить в больницу');
    const en = classifyPrompt(chemFireEn, enState, 'call the hospital');
    expect(ru).not.toMatch(ENGLISH);
    for (const p of [ru, en]) for (const k of ['```action', '{"type":"call","source":"<id>"}', '{"type":"none"}']) expect(p).toContain(k);
  });

  it('the claim mapping keeps its fence', () => {
    const ru = mappingPrompt(chemFire, ruState, 'Пожар на заводе', 'На заводе пожар.');
    const en = mappingPrompt(chemFireEn, enState, 'Fire at the plant', 'There is a fire at the plant.');
    expect(ru).not.toMatch(ENGLISH);
    for (const p of [ru, en]) expect(p).toContain('```claims');
  });
});
