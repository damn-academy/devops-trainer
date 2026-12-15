// The answers given on this page, by quiz item, so that a learner's report
// about a question carries what the learner answered (the review page keeps no
// answers in progress, and reports of 14.12.2026 could not be reproduced).

const recent = new Map<string, unknown>();

export function rememberAnswer(item: string, answer: unknown): void {
  recent.set(item, answer);
}

export function recentAnswer(item: string | undefined): unknown {
  return item === undefined ? undefined : recent.get(item);
}
