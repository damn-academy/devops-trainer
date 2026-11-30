// A simulated machine of the Sandbox: the setup's engines on a fresh
// SimMachine with a terminal, no goals and no saved state. Nothing goes to
// the progress store, so a sandbox session never counts as lesson work and
// never touches a lesson's saved machine.

import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Mounted, TerminalSetup } from '../../core/types';
import { openDoc } from '../../engine/docs/viewer';
import { createSimMachine, type SimMachine } from '../../engine/terminal/shell';
import { mountTerminal, type TerminalHandle } from '../../engine/terminal/widget';

export interface SimSandbox extends Mounted {
  /** Back to the state right after the setup. */
  reset(): Promise<void>;
}

export function mountSimSandbox(root: HTMLElement, setup: TerminalSetup): SimSandbox {
  let machine: SimMachine | null = null;
  let term: TerminalHandle | null = null;
  let start: unknown = null;
  let disposed = false;
  const box = h('div.sb-term', {}, h('p.muted.small', { role: 'status' }, t(bi('Запускаю машину…', 'Starting the machine…'))));
  root.append(box);
  void (async () => {
    const m = await createSimMachine(setup);
    if (disposed) return m.dispose();
    machine = m;
    start = await m.snapshot();
    box.replaceChildren();
    term = await mountTerminal(box, { machine: m, rows: 22, onDoc: (ref) => openDoc(ref, { mode: 'page', via: 'terminal', keepFocus: true }) });
    if (disposed) return term.dispose();
    term.focus();
  })();
  return {
    async reset() {
      if (!machine || start === null) return;
      await machine.restore(start);
      term?.reset();
      term?.focus();
    },
    dispose() {
      disposed = true;
      term?.dispose();
      machine?.dispose();
    },
  };
}
