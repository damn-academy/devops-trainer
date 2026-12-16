// @vitest-environment jsdom
// A review card runs one lab task alone on the start machine of its section
// (learner report of 16.12.2026: the card orient.places/try/prod began with
// "Now start the same program…" and did not say which program). A card must
// read without the tasks before it: later tasks of a section become cards only
// with a prompt of their own, and the card shows the section's intro.
import { beforeAll, describe, expect, it } from 'vitest';
import { loadRegistry, registry } from '../src/core/registry';
import { reviewSources } from '../src/app/review-page';

/** Words that point back at an earlier task: "now", "the same", "again", "the previous task". */
const BACK = /^(Теперь|Затем|Потом|После этого|Снова|Ещё раз)\b|(^|[\s«(])(ту же программу|тот же контейнер|тот же файл|тот же объект|тот же ключ|тот же список|того же чарта|того же пода|той же командой|с тем же флагом|ту же табличку|прошл\S* задани\S*|предыдущ\S* задани\S*)(?=[\s,.:;!?»)]|$)/;

/** Checked by hand: the words point at something the card itself names, in the prompt or in the section's intro. */
const READ_WITH_INTRO = new Set(['task:k8s-1.ingress/lab/nodeport', 'task:k8s-3.nodes/lab/workers']);

let sources: ReturnType<typeof reviewSources>;
beforeAll(async () => {
  await loadRegistry();
  sources = reviewSources();
}, 120_000);

describe('review cards from lab tasks', () => {
  it('the card of the report reads on its own and shows the lab intro', () => {
    const card = sources.get('task:orient.places/try/prod');
    expect(card?.kind).toBe('task');
    if (card?.kind !== 'task') return;
    expect(card.task.prompt.ru).toContain('`app.sh`');
    expect(card.task.prompt.ru).toContain('config/prod.conf');
    expect(card.task.prompt.ru).not.toMatch(BACK);
    expect(card.intro?.ru).toContain('app.sh');
  });

  it('a later task of a section is a card only when it stands alone', () => {
    for (const [id, s] of sources) {
      if (s.kind !== 'task') continue;
      const [lessonId, sectionId, taskId] = id.slice('task:'.length).split('/');
      const sec = registry.lessons.get(lessonId)!.sections.find((x) => x.id === sectionId)!;
      if (sec.kind !== 'terminal') throw new Error(id);
      const first = sec.tasks[0].id === taskId;
      const own = !!sec.tasks.find((t) => t.id === taskId)!.reviewPrompt;
      expect(first || own || !!sec.reviewEach, id).toBe(true);
    }
  });

  it('no card prompt points back at a task the card does not show', () => {
    const bad = [...sources].filter(([id, s]) => s.kind === 'task' && !READ_WITH_INTRO.has(id) && BACK.test(s.task.prompt.ru)).map(([id]) => id);
    expect(bad).toEqual([]);
  });
});
