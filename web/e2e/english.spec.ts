// Smoke of the English school, phase 0: the track, the B1 course page and
// the module's trainers in a real browser, on a desktop and a phone width.
// Screenshots go to SHOT_DIR (default /tmp/english-phase0). The microphone
// is Chromium's fake device; FAKE_AUDIO may name a WAV file it plays (a
// recording of a shadowing phrase), otherwise it plays a beep.
import { expect, test, type Page } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR ?? '/tmp/english-phase0';
const fakeAudio = process.env.FAKE_AUDIO;

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', ...(fakeAudio ? [`--use-file-for-fake-audio-capture=${fakeAudio}`] : [])] },
  permissions: ['microphone'],
});

const shot = async (page: Page, name: string, full = true) => {
  await page.addStyleTag({ content: '.top { position: static !important }' });
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });
};

for (const [label, width, lang] of [['desktop', 1366, 'ru'], ['phone', 390, 'ru']] as const) {
  test.describe(`${label}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
      await page.setViewportSize({ width, height: label === 'phone' ? 844 : 900 });
    });

    test('the languages shelf, the track and the B1 course', async ({ page }) => {
      await page.goto('/#/');
      const shelf = page.locator('.catalog-languages');
      await expect(shelf).toBeVisible();
      await shelf.scrollIntoViewIfNeeded();
      await shelf.screenshot({ path: `${SHOTS}/${label}-01-shelf.png` });
      await shelf.locator('a.catalog-tile').first().click();
      await expect(page).toHaveURL(/\/(?:ru|en)\/track\/english$/);
      await expect(page.locator('.track-level')).toHaveCount(6);
      await expect(page.locator('.track-level.coming')).toHaveCount(5);
      await shot(page, `${label}-02-track`);
      await page.locator('a.course-card[href$="/course/en-b1"]').click();
      await expect(page.locator('.course-module:not(.coming) a.course-card[href*="/lesson/"]')).toHaveCount(92);
      await shot(page, `${label}-03-course-b1`);
    });

    test('the story player with karaoke, loop and speed, then the vocabulary card', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.porto');
      const player = page.locator('.au-player').first();
      await expect(player.locator('canvas.au-wave')).toBeVisible();
      await player.getByRole('button', { name: 'Показать текст' }).click();
      await expect(player.locator('.au-word')).toHaveCount(161);
      await player.locator('.au-speed').selectOption('0.75');
      await player.locator('.au-play').click();
      await expect.poll(() => player.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime), { timeout: 15_000 }).toBeGreaterThan(1.2);
      await expect(player.locator('.au-word.au-on')).toHaveCount(1);
      expect(await player.locator('audio').evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([0.75, true]);
      // A–B loop from the keyboard.
      await player.focus();
      await page.keyboard.press('a');
      await page.waitForTimeout(1200);
      await page.keyboard.press('b');
      await expect(player.locator('.au-loop')).toHaveAttribute('aria-pressed', 'true');
      await player.scrollIntoViewIfNeeded();
      await player.screenshot({ path: `${SHOTS}/${label}-04-player.png` });
      await page.keyboard.press('Space');

      const vocab = page.locator('.lang-vocab-card');
      await vocab.scrollIntoViewIfNeeded();
      await expect(vocab.locator('.lang-word')).toBeVisible();
      await vocab.locator('.q-option').first().click();
      await expect(vocab.locator('.lang-feedback')).not.toBeEmpty();
      await vocab.screenshot({ path: `${SHOTS}/${label}-05-vocab.png` });
    });

    test('the rule box and the tense timeline', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.past-perfect');
      const rule = page.locator('.lang-rule').first();
      await expect(rule).toContainText('Past perfect');
      await rule.locator('summary').click();
      await expect(rule.locator('.lang-rule-ru')).toBeVisible();
      await rule.screenshot({ path: `${SHOTS}/${label}-06-rule.png` });
      const ex = page.locator('section.dx').first();
      await ex.scrollIntoViewIfNeeded();
      const next = ex.getByRole('button', { name: 'Шаг вперёд' });
      const ask = ex.locator('.dx-ask-opts button', { hasText: 'past perfect' });
      for (let i = 0; i < 6; i++) {
        if (await ask.count()) { await ask.click(); continue; }
        if (await next.isEnabled()) await next.click();
        await page.waitForTimeout(400);
      }
      await expect(ex.locator('.dx-verdict')).toBeVisible();
      await page.waitForTimeout(1500);
      await ex.screenshot({ path: `${SHOTS}/${label}-07-timeline.png` });
    });

    test('dictation and listening gaps', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.dictation');
      const dict = page.locator('.lang-trainer').first();
      await dict.locator('textarea').fill('I was waitting on the platfrom when I hear the anouncement');
      await dict.getByRole('button', { name: 'Проверить' }).click();
      await expect(dict.locator('.lang-diff .lang-err').first()).toBeVisible();
      await dict.screenshot({ path: `${SHOTS}/${label}-08-dictation.png` });
      const gaps = page.locator('.lang-gaps').first();
      const inputs = gaps.locator('input');
      await expect(inputs).toHaveCount(8);
      for (const [i, v] of ['had', 'was', 'had', 'to', 'was', 'a', 'and', 'were'].entries()) await inputs.nth(i).fill(v);
      const trainer = page.locator('.lang-trainer').nth(1);
      await trainer.getByRole('button', { name: 'Проверить' }).click();
      await expect(trainer.locator('.lang-gap-err')).toHaveCount(1);
      await trainer.screenshot({ path: `${SHOTS}/${label}-09-gaps.png` });
    });

    test('shadowing: record with the fake microphone and get the rule-layer feedback', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.shadowing');
      const tr = page.locator('.lang-trainer').first();
      const rec = tr.locator('.au-rec');
      await rec.click();
      await expect(tr.locator('.au-meter')).toBeVisible();
      await page.waitForTimeout(4500);
      await rec.click();
      await expect(tr.locator('.lang-report, .lang-comments, p.err').first()).toBeVisible({ timeout: 20_000 });
      await expect(tr.locator('audio.au-take')).toBeVisible();
      await tr.screenshot({ path: `${SHOTS}/${label}-10-shadowing.png` });
    });

    test('phrasal verbs by particle', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.phrasal');
      const ph = page.locator('.ph').first();
      await ph.locator('.ph-chip', { hasText: 'set off' }).click();
      await ph.locator('.ph-meaning[data-id="off-depart"]').click();
      await expect(ph.locator('.ph-placed', { hasText: 'set off' })).toBeVisible();
      await ph.locator('.ph-chip', { hasText: 'run out of' }).click();
      await ph.locator('.ph-meaning[data-id="out-leave"]').click();
      await expect(ph.locator('.lang-feedback.lang-bad')).toBeVisible();
      await ph.screenshot({ path: `${SHOTS}/${label}-11-phrasal.png` });
    });

    test('the dialogue drill and the role-play', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.trip-dialogue');
      const dl = page.locator('.lang-dialogue');
      await expect(dl.locator('.lang-dl-line')).toHaveCount(12);
      await dl.getByRole('button', { name: /Перейти к ответам/ }).click();
      const first = dl.locator('.lang-dl-turn').first();
      await first.locator('textarea').fill('It was great, although it started badly.');
      await first.getByRole('button', { name: 'Проверить' }).click();
      await expect(first.locator('.lang-feedback.lang-good')).toBeVisible();
      await dl.locator('.lang-step').nth(1).screenshot({ path: `${SHOTS}/${label}-12-dialogue-drill.png` });
    });

    test('the role-play scenario without a connected model', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.trip-dialogue');
      // Jump the drill to its last step, as after three rounds.
      await page.evaluate(() => localStorage.setItem('dt.draft.lang.dialogue.en-b1.trip-dialogue.dialogue', JSON.stringify({ step: 3, round: 2, solved: [] })));
      await page.reload();
      const sc = page.locator('.sc-roleplay');
      await expect(sc.locator('.sc-turn').first()).toContainText('How was the trip?');
      await sc.scrollIntoViewIfNeeded();
      await sc.screenshot({ path: `${SHOTS}/${label}-13-roleplay.png` });
    });

    test('module 3: the passive model and a choice question kept over a reload', async ({ page }) => {
      await page.goto('/#/lesson/en-b1.passive');
      const ex = page.locator('section.dx').first();
      await ex.scrollIntoViewIfNeeded();
      const next = ex.getByRole('button', { name: 'Шаг вперёд' });
      const ask = ex.locator('.dx-ask-opts button', { hasText: 'are станет were' });
      for (let i = 0; i < 7; i++) {
        if (await ask.count()) { await ask.click(); break; }
        if (await next.isEnabled()) await next.click();
        await page.waitForTimeout(400);
      }
      await expect(ex.locator('.dx-verdict')).toBeVisible();
      await ex.screenshot({ path: `${SHOTS}/${label}-15-voice.png` });
      const q = page.locator('.quiz-item').first();
      await q.scrollIntoViewIfNeeded();
      await q.locator('.q-option', { hasText: 'are made' }).click();
      await q.getByRole('button', { name: 'Проверить' }).click();
      await expect(q.locator('.q-result.ok')).toBeVisible();
      await page.reload();
      const again = page.locator('.quiz-item').first();
      await expect(again.locator('.q-option', { hasText: 'are made' }).locator('input')).toBeChecked();
      await expect(again.locator('.q-result.ok')).toBeVisible();
    });
  });
}

test('the speech benchmark page opens without loading models', async ({ page }) => {
  await page.goto('/#/lab/speech-bench');
  await expect(page.locator('.bench h1')).toBeVisible();
  await expect(page.locator('.bench button')).toHaveCount(6);
  await page.screenshot({ path: `${SHOTS}/desktop-14-bench.png`, fullPage: true });
});

// Module 4 findings of the review round of 13.12.2026, kept as browser checks.
test.describe('module 4 review findings', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('a tapped word opens its card in the story transcript', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.choices');
    const player = page.locator('.au-player').first();
    await player.getByRole('button', { name: 'Показать текст' }).click();
    await player.locator('.au-word', { hasText: /^London/ }).first().click();
    await expect(page.locator('.lg-head').first()).toContainText('London');
    await page.keyboard.press('Escape');
    await expect(page.locator('.lg-head')).toHaveCount(0);
  });

  test('the writing lesson flags would after if and counts only after a rubric grade', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m4');
    const write = page.locator('.lang-write');
    await write.locator('textarea.lw-text').fill('If I would live anywhere, I would live in Japan for a year because I love the food, the old temples and the quiet gardens there. I would walk a lot, learn some Japanese and take photos every day. I would miss my friends and my family very much, and I wish I had more holidays in my normal life. If I have time next month, I will start a Japanese course online.');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).toContainText('would стоит в части с if');
  });

  test('the check explains how the free answer is graded before the start', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m4.check');
    await expect(page.locator('.ex2-honesty-write')).toContainText('не больше половины');
  });
});

// Module 5 and the platform items of the round of 14.12.2026, kept as browser checks.
test.describe('module 5 and platform items', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('a module check ends with a listening question that has no transcript and a play limit', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m5.check');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    const how = page.locator('.ex2-listen-how');
    await expect(how).toHaveCount(2);
    await expect(how.first()).toContainText('всего 2 раза');
    const player = page.locator('.au-player').first();
    await expect(player.locator('.au-plays')).toBeVisible();
    await expect(player.getByRole('button', { name: 'Показать текст' })).toHaveCount(0);
  });

  test('the player labels the loop buttons with what they do', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.messages');
    const player = page.locator('.au-player').first();
    await expect(player.getByRole('button', { name: /A: начало отрезка/ })).toBeVisible();
    await expect(player.getByRole('button', { name: /B: конец отрезка/ })).toBeVisible();
    await expect(player.getByRole('button', { name: /Повторять отрезок/ })).toBeVisible();
  });
});

// Module 4, review round of 17.12.2026: confirmed findings of the reviewers and the persona agents, kept as browser checks.
test.describe('module 4, round of 17.12.2026', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('the two worlds model hides wish before its lesson and keeps the fact in the real world', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.second-conditional');
    await expect(page.getByText('Как сказать', { exact: true })).toHaveCount(0);
    await page.locator('[data-dx-key="fwd"]').first().click();
    await expect(page.locator('.dx-caption').first()).toContainText('В настоящем мире всё остаётся как есть');
    await page.locator('[data-dx-key="fwd"]').first().click();
    await expect(page.getByText('Перевёрнутый факт появился в воображаемом мире')).toBeVisible();
  });

  test('the module check keeps a given answer over a reload and warns about the rest', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m4.check');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    const card = page.locator('li.ex2-card').nth(1);
    await card.getByText('would get', { exact: true }).click();
    await card.locator('.q-actions button').click();
    await expect(card).toContainText('Ответ записан');
    await page.reload();
    await expect(page.locator('.ex2-resume')).toContainText('записано ответов: 1');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await expect(page.locator('li.ex2-card').nth(1)).toContainText('Ответ записан');
    await page.getByRole('button', { name: 'Завершить проверку' }).click();
    // The free answer is required: the attempt stays open and says why (engine fixes of 24.12.2026).
    await expect(page.locator('.ex2-required')).toContainText('Свободный ответ пока не засчитан');
    await expect(page.locator('.ex2-results')).toHaveCount(0);
  });

  test('a lesson of the module points to the module check', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.real-or-imagined');
    await expect(page.locator('.lesson-check-hint a')).toHaveAttribute('href', /exam\/en-b1\.m4\.check/);
  });

  test('a real condition with a noun subject passes the writing check', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m4');
    const write = page.locator('.lang-write');
    await write.locator('textarea.lw-text').fill('If I could live anywhere for a year, I would live in Lisbon because I love the light, the river and the old streets. I would walk a lot, learn Portuguese and work from a small café every morning. I would miss my friends and my family, and I wish I had more holidays in my normal life. If my boss agrees, I will work from Lisbon for one week next spring.');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).not.toContainText('will стоит в части с if');
  });
});

// Module 10, "Discussion": the tone model, the slips of the writing check and the module check.
test.describe('module 10', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('the tone model asks where the reply lands on the scale before it moves', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.agree');
    await page.locator('[data-dx-key="fwd"]').first().click();
    await expect(page.locator('.dx-ask').first()).toBeVisible();
  });

  test('the writing check names I am agree', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m10');
    const write = page.locator('#s-write .lang-write');
    await write.locator('textarea.lw-text').fill('In my opinion, working from home two days a week is a really good idea for our team. The main reason is that I spend almost two hours on the bus every day. For example, last month I was late four times because of the traffic. Of course, some people think it depends on the job, and I am agree that new people need the office. However, the company could try it for three months and then decide. So, to sum up, I think a trial would be fair for everyone.');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).toContainText('I am agree');
  });

  test('the module check has two listening questions without a transcript', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m10.check');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await expect(page.locator('.ex2-listen-how')).toHaveCount(2);
    await expect(page.locator('.au-player').first().getByRole('button', { name: 'Показать текст' })).toHaveCount(0);
  });
});

// Module 9, "Articles in depth": the two-heads model, the gap note for an article and the writing check.
test.describe('module 9', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('the two-heads model starts with the speaker and asks which article goes before a new thing', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.a-or-the');
    const dx = page.locator('section.dx').first();
    await dx.scrollIntoViewIfNeeded();
    await dx.locator('[data-dx-key="play"]').click();
    const ask = dx.locator('.dx-ask');
    await expect(ask).toBeVisible({ timeout: 60_000 });
    await expect(ask).toContainText('a');
  });

  test('the gap note says when only the article is wrong', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.a-or-the');
    const box = page.locator('.lang-trainer').filter({ has: page.locator('.lang-gaps') }).first();
    await box.scrollIntoViewIfNeeded();
    await box.locator('input.lang-gap').first().fill('the');
    await box.getByRole('button', { name: 'Проверить', exact: true }).click();
    await expect(box).toContainText('нужен другой артикль');
    await expect(box).toContainText('Сэм ещё не знает об этой лампе');
  });

  test('the writing check names a missing article in the corrected note', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m9');
    const write = page.locator('.lang-write');
    await write.locator('textarea.lw-text').fill('Welcome to Brightside! Our office is on the third floor of an old building near the station. Most of us come to work by bike, and there is a bike rack behind the building. The kitchen is next to the meeting room. The coffee there is free, but please wash your cup. Lunch is at one, and on Fridays we eat together in the park across the road. If you have a question, ask Sam at reception. He is a very friendly person and he knows everything. We have got new printer, and it is by the window.');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).toContainText('нет артикля');
  });

  test('the module check has two listening questions without a transcript', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m9.check');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await expect(page.locator('.ex2-listen-how')).toHaveCount(2);
    await expect(page.locator('.au-player').first().getByRole('button', { name: 'Показать текст' })).toHaveCount(0);
  });
});

// Module 8, "Verb patterns": the aim model, the slips of the writing check and the module check.
test.describe('module 8', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('the aim model asks where the second action lands before it moves', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.enjoy-want');
    await page.locator('[data-dx-key="fwd"]').first().click();
    await expect(page.locator('.dx-ask').first()).toBeVisible();
  });

  test('the writing check names enjoy to and want that', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m8');
    const write = page.locator('.lang-write');
    await write.locator('textarea.lw-text').fill('Hi, I am Alex. I work in a small shop, and in my free time I enjoy to cook for my friends and walk in the park with my dog. I am interested in learning Spanish, because my sister lives in Madrid. Next year I want to start a course, and I hope to visit her in the summer. My boss wants that I work on Saturdays, but I am looking forward to having more free time soon.');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).toContainText('enjoy to cook');
  });

  test('the module check has two listening questions without a transcript', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m8.check');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await expect(page.locator('.ex2-listen-how')).toHaveCount(2);
    await expect(page.locator('.au-player').first().getByRole('button', { name: 'Показать текст' })).toHaveCount(0);
  });
});

// Module 7, "Guessing": the certainty scale, the slips of the writing check and the module check.
test.describe('module 7', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('the certainty scale starts with the question and hides the time switch in the lesson about now', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.must-might-cant');
    await expect(page.getByText('О каком времени догадка', { exact: true })).toHaveCount(0);
    await page.locator('[data-dx-key="fwd"]').first().click();
    await expect(page.locator('.dx-caption').first()).toContainText('Вы заметили первую улику');
  });

  test('the writing check names mustn’t in a guess', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m7');
    const write = page.locator('.lang-write');
    await write.locator('textarea.lw-text').fill('Hi Kim! There’s a small box with a red ribbon on my desk and a note from “A.” It mustn’t be from Alex, because he only fixed my laptop and I already said thank you. It must be from Anna. She left the company on Friday, and she sat next to me all year. She might have left it on Friday evening, when everybody had gone home. I bet there are chocolates inside! See you, Sam');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).toContainText('mustn’t означает запрет');
  });

  test('the module check has two listening questions without a transcript', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m7.check');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await expect(page.locator('.ex2-listen-how')).toHaveCount(2);
    await expect(page.locator('.au-player').first().getByRole('button', { name: 'Показать текст' })).toHaveCount(0);
  });
});

// Module 6, "Defining things": the which-one model, the writing check and the module check.
test.describe('module 6', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  test('the dictation fails a missing comma and keeps a finished sentence after a reload', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.dictation-m6');
    const card = page.locator('.lang-trainer .lang-card').first();
    await card.locator('textarea').fill('The woman, who called this morning, is our new client.');
    await card.getByRole('button', { name: 'Проверить' }).click();
    await expect(card.locator('.lang-result')).toContainText('запятая');
    await card.getByRole('button', { name: 'Ещё раз' }).click();
    await card.locator('textarea').fill('The woman who called this morning is our new client.');
    await card.getByRole('button', { name: 'Проверить' }).click();
    await expect(card.getByRole('button', { name: 'Дальше' })).toBeVisible();
    await page.reload();
    const again = page.locator('.lang-trainer .lang-card').first();
    await expect(again.locator('textarea')).toHaveValue('The woman who called this morning is our new client.');
    await expect(again.getByRole('button', { name: 'Дальше' })).toBeVisible();
  });

  test('the which-one model starts with three candidates and narrows them to one with the clause', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.defining');
    await expect(page.locator('.dx-caption').first()).toContainText('слушатель видит перед собой три коллеги');
    // Before the relative word appears, the model asks which word joins the clause.
    await page.locator('[data-dx-key="fwd"]').first().click();
    await page.locator('[data-dx-key="ask-who"]').first().click();
    await expect(page.locator('.dx-verdict.ok').first()).toBeVisible();
    // After the answer the model shows the word; one more step, and the clause filters the group.
    await expect(page.locator('.dx-caption').first()).toContainText('Чтобы сказать, какой именно');
    await page.locator('[data-dx-key="fwd"]').first().click();
    await expect(page.locator('.dx-caption').first()).toContainText('работает как сито');
  });

  test('the writing lesson flags that after a comma', async ({ page }) => {
    await page.goto('/#/lesson/en-b1.writing-m6');
    const write = page.locator('.lang-write');
    await write.locator('textarea.lw-text').fill('Hi Tom! Here are a few things you need this week. Marta, that signs the orders, is our manager. Ines is the colleague whose office is next to the kitchen. She fixes the computers. The spare keys are in the grey cupboard by the door. The blue folder has the invoices that we must pay by Friday. Thanks a lot, and see you soon! Sam');
    await write.getByRole('button', { name: 'Проверить текст' }).click();
    await expect(write.locator('.lw-checks')).toContainText('Marta, that signs');
  });

  test('the module check has two listening questions and a required free answer', async ({ page }) => {
    await page.goto('/#/exam/en-b1.m6.check');
    await expect(page.locator('.ex2-honesty-write')).toBeVisible();
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await expect(page.locator('.ex2-listen-how')).toHaveCount(2);
  });
});

// Engine fixes of 24.12.2026 for every module: the required free answer, the result of a check
// after a reload, Play after a prediction, the step bar on a phone, repeating without a recording.
test.describe('engine fixes of 24.12.2026', () => {
  for (const [label, width, lang] of [['desktop ru', 1366, 'ru'], ['phone en', 390, 'en']] as const) {
    test.describe(label, () => {
      test.beforeEach(async ({ page }) => {
        await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
        await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
      });

      test('module 1 check: "Exam" does not finish without the free answer; a training result survives a reload', async ({ page }) => {
        const exam = lang === 'ru' ? 'Экзамен' : 'Exam';
        const finish = lang === 'ru' ? 'Завершить проверку' : 'Finish the check';
        await page.goto(`/${lang}/exam/en-b1.m1.check`);
        await page.getByRole('button', { name: exam, exact: true }).click();
        await expect(page.locator('.ex2-card')).toHaveCount(12);
        await page.getByRole('button', { name: finish }).click();
        await page.getByRole('button', { name: finish }).click();
        await expect(page.locator('.ex2-required')).toBeVisible();
        await expect(page.locator('.ex2-results')).toHaveCount(0);
        await page.goto(`/${lang}/exam/en-b1.m2.check`);
        await page.getByRole('button', { name: lang === 'ru' ? 'Тренировка' : 'Training', exact: true }).click();
        await page.getByRole('button', { name: finish }).click();
        await page.getByRole('button', { name: finish }).click();
        await expect(page.locator('.ex2-results')).toBeVisible();
        await page.reload();
        await expect(page.locator('.ex2-replay')).toBeVisible();
        await expect(page.locator('.ex2-results')).toBeVisible();
        await shot(page, `engine-check-replay-${width}`, false);
        await page.locator('.ex2-again').click();
        await expect(page.getByRole('button', { name: exam, exact: true })).toBeVisible();
      });

      test('the certainty scale goes on playing after its prediction is answered', async ({ page }) => {
        test.setTimeout(120_000);
        await page.goto(`/${lang}/lesson/en-b1.must-might-cant`);
        const dx = page.locator('section.dx').first();
        await dx.scrollIntoViewIfNeeded();
        await dx.locator('[data-dx-key="play"]').click();
        const ask = dx.locator('.dx-ask');
        await expect(ask).toBeVisible({ timeout: 60_000 });
        const at = await dx.locator('.dx-count').textContent();
        await ask.locator('.btn.option').first().click();
        await expect(dx.locator('.dx-count')).not.toHaveText(at ?? '', { timeout: 40_000 });
      });

      test('repeating without a recording opens only after the phrase was heard', async ({ page }) => {
        await page.goto(`/${lang}/lesson/en-b1.say-m7`);
        const box = page.locator('.lang-trainer').filter({ has: page.locator('.lang-dots') }).first();
        await box.scrollIntoViewIfNeeded();
        const noRec = box.getByRole('button', { name: lang === 'ru' ? 'Фраза повторена вслух, без записи' : 'I repeated the phrase aloud without recording' });
        await expect(noRec).toBeDisabled();
        await box.locator('audio').first().evaluate((a: HTMLAudioElement) => a.dispatchEvent(new Event('ended')));
        await expect(noRec).toBeEnabled();
      });
    });
  }

  test('on a phone the stuck step bar keeps a short caption and the top of the drawing in view', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'en'));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/en/lesson/en-b1.must-might-cant');
    const dx = page.locator('section.dx').first();
    await dx.scrollIntoViewIfNeeded();
    const bar = dx.locator('.dx-bar');
    // Scroll until the bar sticks to the top.
    await page.evaluate(() => { const b = document.querySelector('section.dx .dx-bar')!; window.scrollBy(0, b.getBoundingClientRect().top + 200); });
    await expect(bar).toHaveClass(/dx-stuck/);
    const lines = await bar.locator('.dx-caption').evaluate((c) => Math.round(c.getBoundingClientRect().height / parseFloat(getComputedStyle(c).lineHeight)));
    expect(lines).toBeLessThanOrEqual(3);
    await bar.locator('[data-dx-key="fwd"]').click();
    const gap = await page.evaluate(() => { const b = document.querySelector('section.dx .dx-bar')!.getBoundingClientRect(); const d = document.querySelector('section.dx .dx-stage')!.getBoundingClientRect(); return d.top - b.bottom; });
    expect(gap).toBeGreaterThanOrEqual(-1);
    await shot(page, 'engine-phone-stuck-bar', false);
  });
});

// Engine fixes of the rounds of modules 8 and 9 (25.12.2026), in the Russian interface on a desktop and the English one on a phone.
for (const [label, width, lang] of [['desktop', 1366, 'ru'], ['phone', 390, 'en']] as const) {
  test.describe(`engine round 2, ${label}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
      await page.setViewportSize({ width, height: label === 'phone' ? 844 : 900 });
    });

    test('without an AI the role-play partner answers from the script and asks again after an off-topic reply', async ({ page }) => {
      await page.goto(`/${lang}/lesson/en-b1.talk-m9`);
      const rp = page.locator('.sc-roleplay').last();
      await rp.scrollIntoViewIfNeeded();
      await expect(rp.locator('.sc-noai')).toContainText(lang === 'ru' ? 'отвечает по сценарию' : 'answers from a script');
      const input = rp.getByLabel(lang === 'ru' ? 'Ваша реплика по-английски' : 'Your turn, in English');
      const send = rp.getByRole('button', { name: lang === 'ru' ? 'Отправить' : 'Send', exact: true });
      await input.fill('My cat sleeps all day.');
      await send.click();
      await expect(rp.locator('.sc-character').last()).toContainText('Sorry, I’m not sure I follow.');
      await input.fill('Max broke his arm, so he is in the hospital since Monday.');
      await send.click();
      await expect(rp.locator('.sc-character').last()).toContainText('Is he still in hospital?');
      await shot(page, `engine2-${label}-scripted`, false);
    });

    test('the prediction opens under the step bar and on screen', async ({ page }) => {
      await page.goto(`/${lang}/lesson/en-b1.a-or-the`);
      const dx = page.locator('section.dx').first();
      await dx.scrollIntoViewIfNeeded();
      await dx.locator('[data-dx-key="play"]').click();
      const ask = dx.locator('.dx-ask');
      await expect(ask).toBeVisible({ timeout: 60_000 });
      const pos = await page.evaluate(() => {
        const a = document.querySelector('section.dx .dx-ask')!.getBoundingClientRect();
        const b = document.querySelector('section.dx .dx-bar')!.getBoundingClientRect();
        return { top: a.top, barBottom: b.bottom, h: window.innerHeight };
      });
      expect(pos.top).toBeGreaterThanOrEqual(pos.barBottom - 1);
      expect(pos.top).toBeLessThan(pos.h);
      await shot(page, `engine2-${label}-prediction`, false);
    });

    test('the A–B repeat says that it is on', async ({ page }) => {
      await page.goto(`/${lang}/lesson/en-b1.messages`);
      const player = page.locator('.au-player').first();
      await player.scrollIntoViewIfNeeded();
      // A and B at two points of the recording, as if marked while it plays.
      const audio = player.locator('audio');
      await audio.evaluate((a: HTMLAudioElement) => new Promise<void>((ok) => { if (a.readyState >= 1) ok(); else { a.addEventListener('loadedmetadata', () => ok(), { once: true }); a.load(); } }));
      await audio.evaluate((a: HTMLAudioElement) => { a.currentTime = 1; });
      await player.locator('.au-mark').first().click();
      await expect(player.locator('.au-loop-state')).toContainText(lang === 'ru' ? 'Начало отрезка' : 'The part starts at');
      await audio.evaluate((a: HTMLAudioElement) => { a.currentTime = 3; });
      await player.locator('.au-mark').nth(1).click();
      await expect(player.locator('.au-loop')).toHaveAttribute('aria-pressed', 'true');
      await expect(player.locator('.au-loop')).toContainText(lang === 'ru' ? 'Повтор включён' : 'Repeat is on');
    });

    test('empty gap fields of a text have one width', async ({ page }) => {
      await page.goto(`/${lang}/lesson/en-b1.a-or-the`);
      const box = page.locator('.lang-trainer').filter({ has: page.locator('.lang-gaps') }).first();
      await box.scrollIntoViewIfNeeded();
      const widths = await box.locator('input.lang-gap').evaluateAll((xs) => xs.map((x) => Math.round(x.getBoundingClientRect().width)));
      expect(new Set(widths).size).toBe(1);
    });
  });
}
