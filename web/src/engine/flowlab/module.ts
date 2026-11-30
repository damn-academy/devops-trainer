// flowlab engine module: the board widget, the CFD live model (flowlab.cfd),
// the `flow` terminal command with its facts (facts.flow) and setup hook
// (TerminalSetup.ext.flow), and the man page of `flow` in the documentation corpus (generated from the command).

import { defineModule } from '../../core/define';
import { mountBoard } from './board';
import { mountCfdModel } from './cfd-live';
import { flowCommand, flowFacts, flowSetup } from './cli';

export default defineModule({
  widgets: [
    { id: 'flowlab.board', mount: mountBoard },
    { id: 'flowlab.cfd', mount: mountCfdModel },
  ],
  commands: [flowCommand],
  facts: [flowFacts],
  setup: [flowSetup],
});
