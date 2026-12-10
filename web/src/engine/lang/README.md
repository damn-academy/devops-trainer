# Language trainers

English · [Русский](README.ru.md)

The language engine holds the trainers of the language school: a rule box that follows the level's instruction policy, dictation, listening gaps, shadowing with feedback on pace and pauses, a vocabulary review on spaced repetition, phrasal verbs sorted by the direction of their particle, and a situational dialogue drill that ends in a role-play with an AI. It also holds the hidden speech benchmark page. Every widget's code loads on its first mount; `module.ts` only registers them.

## Two layers of a language lesson

A language lesson keeps the language being learnt apart from the explanations. Target-language material (examples, dialogues, exercises, answers) is never translated by the interface switch; it is plain strings in widget props or an `En` value (`core/i18n.ts`, `en('…')`), which the linter checks only for being non-empty. Explanations are a `Bi`, and the course's CEFR level (`Block.cefr`) decides through `instructionPlan` (`core/instruction.ts`) how much of them the learner with the Russian interface reads in Russian: at A1 everything, at A2 a full Russian explanation next to an English rule box, at B1 an English rule with a Russian summary under «Подробнее», at B2 Russian only in glossary and contrast notes, from C1 nothing. The learner with the English interface always reads graded English. The linter warns about every string that starts with `RU-DRAFT:`, which marks Russian text that still has to be written in final form.

## Widgets

| Widget | Props | What it does and how it is checked |
|---|---|---|
| `lang.rule` | `{ cefr, title, rule, ru, examples? }` | A rule box: the English rule in Markdown, the Russian text as the level's policy says, target-language examples. Done when seen. |
| `lang.dictation` | `{ course, plays, items: [{ clip, text }] }` | Sentence by sentence with a limit on plays. The typed text is aligned with the reference word by word, and each difference is classified as spelling, wrong form, another word, missing word, extra word or punctuation (`gradeDictation`). |
| `lang.gaps` | `{ course?, clip?, text }` | A text with gaps marked `[answer|variant]`. With a clip it is a listening task, usually on weak forms; without one it is a written production task (build the form from the verb in brackets, or complete an English sentence that translates a Russian one). Every wrong gap says why under it. Exact match with variants; a typo is flagged as almost right. |
| `lang.shadowing` | `{ course, cefr, items: [{ clip }] }` | Listen with waveform, transcript and loop, record, get the rule-layer feedback of the audio engine: pace, words stretched or rushed, pauses at or away from the phrase boundaries. Without a microphone the learner confirms the repetition by hand. |
| `lang.vocab` | `{ course, items: LexItem[], max? }` | Adds the lesson's words to the learner's dictionary and reviews the cards due today: recognition (pick the meaning), then production (type the word from its meaning and a gapped example), then listening (type the word from its clip). |
| `lang.phrasal` | `{ meanings, verbs, sentences }` | Each particle meaning is a small moving model of a direction. The learner sorts the verbs into the meanings, then puts each verb into a sentence in the right form. |
| `lang.dialogue` | `{ course, speakers, learner, lines, scenario }` | Three steps: listen and repeat the whole dialogue (each of the learner's lines can be recorded), answer the partner's lines with prompts that fade over three rounds (key words, first letters, nothing), checked by meaning units written as grammar patterns (`checkReply`; a reply that misses one unit is shown as near, and the learner may mark an answer as right), then a free role-play that opens after the first round or straight away with “Go to the free conversation” of the scenario with the learner's AI (`engine/trainers` scenario role-play). |
| `lab:speech-bench` | — | The page `#/lab/speech-bench`: Whisper base and small through transformers.js on WebGPU and WebAssembly on the current device, with load time, real-time factor, word error rate on nine course clips and the JS heap; results are copied as JSON. transformers.js is imported from a pinned CDN URL on this page only. |

## Vocabulary on spaced repetition

`lexicon.ts` reuses the scheduler, retention and rating rules of the concept review (`engine/quiz/fsrs.ts`), but its cards are lexical: one per word and direction. As in the concept review, the cards are a replay of the event log: `x.lex.add` puts a word into the dictionary and `x.lex.grade` moves one card. A direction is locked until the previous one was answered right once, and a session shows one direction per word. A typo in a typed answer counts as right but is rated Hard, so the word comes back sooner. Export to CSV and Anki comes with the school's dictionary page in phase 1.

## Files

- `grade.ts`: the graders (dictation, gaps, replies, typed answers, fading prompts).
- `lexicon.ts`: lexical cards and their schedule.
- `bench-model.ts`: word error rate and the run summary of the benchmark.
- `rule.ts`, `dictation.ts`, `gaps.ts`, `shadowing.ts`, `vocab.ts`, `phrasal.ts`, `dialogue.ts`, `bench.ts`: the widgets; `strings.ts`: interface strings; `lang.css`: their styles.

## Tests

`web/tests/lang-grade.test.ts` covers the graders and the benchmark maths, `web/tests/lang-lexicon.test.ts` the lexical cards (directions, unlocking, lapses, the session cap, ratings, gapped examples), `web/tests/english-school.test.ts` the rule box under the policy, the course and its audio, and `web/e2e/english.spec.ts` every widget in Chromium on a desktop and a phone width.
