// The reference output of a "what will this program print?" quiz item
// (PredictOutputItem.program, engine/quiz/grade.ts): the program runs in
// the shared runner of the tab, and its output is what the learner's answer
// is compared with. When the program stops on an error, the output ends
// with the error line `Type: message`, as the last line of a traceback.
// Tests set the Node twin as the runner (setPredictRunner).

import type { RunResult } from './types';

export interface PredictProgram {
  lang: string;
  src: string;
  stdin?: string[];
}

let override: ((p: PredictProgram) => Promise<RunResult>) | null = null;

/** Replace the tab's runner (tests: the Node twin). */
export function setPredictRunner(run: ((p: PredictProgram) => Promise<RunResult>) | null): void {
  override = run;
}

/** What a run prints, as the learner would see it: the output and, after an error, its last traceback line. */
export function predictOutput(r: RunResult): string {
  const out = r.stdout;
  if (!r.error) return out;
  return `${out}${out && !out.endsWith('\n') ? '\n' : ''}${r.error.type}: ${r.error.message}\n`;
}

export async function runForPredict(p: PredictProgram): Promise<string> {
  if (override) return predictOutput(await override(p));
  const { tabRunner } = await import('./host');
  return predictOutput(await tabRunner().run({ lang: p.lang, src: p.src, stdin: p.stdin ?? [] }));
}
