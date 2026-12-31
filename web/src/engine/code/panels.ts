// Panels of course layers in the page (extensions.ts has the worker side).
// A panel is a tab under the editor that a layer fills from the last run,
// check or trace: complab's pass viewers, the pylab notebook, algolab's
// step profile ("Why so expensive"). The core registers none; a widget
// shows the panels its props name in `panels`.

import type { Bi } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import type { CodeRunner } from './host';
import type { CheckReport, LangId, RunResult, Trace } from './types';

export interface PanelApi {
  runner: CodeRunner;
  lang(): LangId;
  source(): string;
  /** Replace the editor's text (the notebook writes cells back, complab loads a snapshot). */
  setSource(text: string): void;
}

export interface PanelEvents {
  onRun?(r: RunResult): void;
  onCheck?(r: CheckReport): void;
  onTrace?(t: Trace): void;
}

export interface PanelReg {
  /** A slot of extensions.ts SLOTS or any id of the layer. */
  id: string;
  title: Bi;
  mount(host: HTMLElement, api: PanelApi, props: unknown): Mounted & PanelEvents;
}

const panels = new Map<string, PanelReg>();

export function registerPanel(p: PanelReg): void {
  panels.set(p.id, p);
}

export function panelOf(id: string): PanelReg | undefined {
  return panels.get(id);
}
