// Offline help pages of the tm engine for the beyond tasks of the module
// exams 14 and 15 (source `damn.academy`, the engine's own help): the
// two-tape machine (exam 14) and recognizable languages (exam 15). The text
// follows engine/tm/README.md and engine/tm/format.ts and was checked by
// running the reference machines (tests/csintro-m14-machines.test.ts).

import type { DocPage } from '../../../core/types';

export const TWO_TAPES_DOC: DocPage = {
  id: 'web/damn.academy/engines/tm/two-tapes',
  source: 'damn.academy',
  title: 'Turing machine engine: machines with two tapes',
  version: '1',
  sections: [
    { id: 'SYNOPSIS', title: 'Synopsis', body: "tapes: 2\ninput: 'ab#ab'\nblank: ' '\nstart state: copy\naccept states: [yes]\ntable:\n  copy:\n    'a| ': {write: 'a|a', move: 'R|R', next: copy}" },
    { id: 'DESCRIPTION', title: 'Description', body: "A machine with the line `tapes: 2` has two tapes, each infinite in both directions, and a head on each tape. The input is written on the first tape; the second tape starts blank. Both heads start over the first cell of the input.\n\nIn one step the machine reads the two symbols under the two heads, writes a symbol on each tape, moves each head and enters the next state. So a rule is keyed by the pair of symbols under the heads, written with a vertical bar between them: the key 'a| ' means \"a under the first head, a blank under the second\". The values of a rule are written the same way: write: 'a|a' writes a on both tapes, move: 'R|N' moves the first head right and leaves the second in place. A two-tape rule always uses the explicit form {write: …, move: …, next: …}; write may be left out, and then neither tape changes.\n\nThe moves are L (left), R (right) and N (stay). As with one tape, the machine halts when no rule fits the current state and the pair of symbols. With `accept states`, it accepts the input if it halts in one of the listed states and rejects it if it halts in any other state.\n\nA symbol that the format would read otherwise, such as '#', ',' or a blank, must be quoted, and the whole key is quoted when it contains one: '#| ', ' | '." },
    { id: 'EXAMPLE', title: 'Example: copy the input to the second tape', body: "tapes: 2\ninput: '1101'\nblank: ' '\nstart state: copy\ntable:\n  copy:\n    '0| ': {write: '0|0', move: 'R|R', next: copy}\n    '1| ': {write: '1|1', move: 'R|R', next: copy}\n    ' | ': {move: 'N|N', next: done}\n  done:\n\nThe machine walks right over the input, writing each symbol it reads on the second tape under the second head, and halts in done at the first blank. A copy on the second tape can then be compared with the rest of the first tape by moving the heads in opposite or in the same directions." },
  ],
};

export const RECOGNIZABLE_DOC: DocPage = {
  id: 'web/damn.academy/engines/tm/recognizable',
  source: 'damn.academy',
  title: 'Turing machine engine: accepting, rejecting and running forever',
  version: '1',
  sections: [
    { id: 'DESCRIPTION', title: 'Description', body: "A machine with `accept states` can end a run on an input in three ways. It accepts the input when it halts in one of the accept states. It rejects the input when it halts in any other state. And it may never halt at all: then the engine stops the run at its step limit, and the input is neither accepted nor rejected.\n\nA language is a set of strings. A machine decides a language if it halts on every input, accepting the strings of the language and rejecting all others. A language is decidable if some machine decides it.\n\nA language is recognizable if some Turing machine accepts exactly its strings, halting in an accept state on each of them; on strings outside the language the machine may reject or run forever. Every decidable language is recognizable, because a deciding machine is also a recognizing one. The converse fails: a recognizing machine may never answer \"no\".\n\nExample. Let H be the set of descriptions of machines that halt on a blank tape. H is recognizable: a universal machine runs the described machine and accepts when it halts. If the described machine runs forever, the universal machine runs forever too, and so it never rejects. H is not decidable: this is the halting problem.\n\nA language is decidable exactly when both the language and its complement are recognizable: run the two recognizing machines step by step in turns, and one of them is sure to accept." },
  ],
};
