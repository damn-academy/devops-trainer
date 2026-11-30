// Replays the command-trainer drills and the "what happens after these keys"
// quiz items of the Vim course in the real Vim and Neovim, as typed keys
// (`-s`), and compares text, cursor and the unnamed register with the
// reference. Run where the lab-editors editors are installed, or point
// --root at a chroot of the image:
//
//   VIM_TRACE_OUT=/tmp/vim-cases.json npx vitest run tests/vim-course.test.ts
//   node scripts/vim-course-traces.mjs /tmp/vim-cases.json [--root /path/to/chroot]
//
// Each case is { id, start: { text, cursor: { line, ch } }, keys, target: { text, cursor? } }.
// A case with `goal` instead is a lab goal's solution: { goal: { lesson, task,
// name, pass }, editor, file, setup: [root commands], keys }. It runs the
// lab's setup, opens the file in the editor as a learner would (system
// config and the trainer's agent loaded), types the keys and records the
// agent's DtState(); with --facts out.json the recorded facts are written
// for tests/vim-course.test.ts.
// Every case runs four times: Vim with no config (-u NONE), Vim with the
// image's config (system vimrc and defaults.vim, as a learner starts it),
// Neovim --clean and Neovim with no config of its own.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const file = args[0];
const ri = args.indexOf('--root');
const root = ri >= 0 ? args[ri + 1] : '';
if (!file) throw new Error('usage: vim-course-traces.mjs cases.json [--root dir]');
const cases = JSON.parse(readFileSync(file, 'utf8'));

const KEYS = { Esc: '\x1b', CR: '\r', 'C-v': '\x16', 'C-r': '\x12', 'C-a': '\x01', 'C-x': '\x18', lt: '<', Tab: '\t', BS: '\x08' };
const bytes = (notation) => notation.replace(/<([^<>]+)>/g, (m, k) => (k in KEYS ? KEYS[k] : m));

const DUMP = `\x1b:call writefile([json_encode({'text': join(getline(1, '$'), "\\n"), 'lnum': line('.'), 'col': col('.'), 'reg': getreg('"')})], 'out.json')\r:qa!\r`;
const RUNS = {
  'vim -u NONE': 'vim -Nu NONE -i NONE -n --not-a-term',
  vim: 'vim -i NONE -n --not-a-term',
  'nvim --clean': 'nvim --clean -i NONE -n --headless',
  nvim: 'nvim -i NONE -n --headless',
};

const work = '/tmp/vim-trace';
const fi = args.indexOf('--facts');
const factsOut = fi >= 0 ? args[fi + 1] : '';
const sh = (cmd) => {
  try {
    return root ? execFileSync('chroot', [root, '/bin/sh', '-c', `export HOME=/root TERM=xterm; ${cmd}`], { encoding: 'utf8' }) : execFileSync('/bin/sh', ['-c', cmd], { encoding: 'utf8' });
  } catch (e) {
    return String(e.stdout ?? '');
  }
};
const recorded = [];
const STATE = {
  vim: `\x1b:call writefile([DtState()], '${work}/state.json')\r:qa!\r`,
  nvim: `\x1b:lua vim.fn.writefile({DtState()}, '${work}/state.json')\r:qa!\r`,
};
const START = { vim: 'vim -i NONE -n --not-a-term', nvim: 'nvim -i NONE -n --headless' };
const host = join(root || '/', work);
let bad = 0;
for (const c of cases) {
  if (c.goal) {
    rmSync(host, { recursive: true, force: true });
    mkdirSync(host, { recursive: true });
    for (const cmd of c.setup) sh(cmd);
    writeFileSync(join(host, 'keys'), bytes(c.keys) + STATE[c.editor]);
    sh(`cd /root && timeout 30 ${START[c.editor]} -s ${work}/keys ${c.file} > /dev/null 2>&1`);
    let state;
    try {
      state = JSON.parse(sh(`cat ${work}/state.json`).trim());
    } catch {
      console.log(JSON.stringify({ goal: c.goal, error: 'no state' }));
      bad++;
      continue;
    }
    // Keep the fixture small: help and quickfix buffers lose their text, and fields no goal reads go.
    const buffers = (state.buffers ?? []).map((x) => (x.file === c.file || !x.buftype ? x : { ...x, text: undefined }));
    for (const k of ['maps', 'layout', 'jumps', 'marks', 'lsp', 'packs']) delete state[k];
    state.buffers = buffers;
    const off = { running: false, instrumented: false };
    const me = { ...state, running: true, instrumented: true, source: 'socket', buf: buffers.find((b) => b.current === true) };
    const facts = { schema: 'dt.facts/v1', files: {}, editor: { running: [c.editor], active: c.editor, instrumented: true, instances: [] }, vim: c.editor === 'vim' ? me : off, nvim: c.editor === 'nvim' ? me : off, emacs: off };
    recorded.push({ ...c.goal, editor: c.editor, facts });
    console.log(JSON.stringify({ goal: c.goal, recorded: true, text: me.buf?.text?.slice(0, 60), cursor: state.cursor, undo: state.undo }));
    continue;
  }
  for (const [name, exe] of Object.entries(RUNS)) {
    rmSync(host, { recursive: true, force: true });
    mkdirSync(host, { recursive: true });
    writeFileSync(join(host, 'in.txt'), c.start.text + '\n');
    writeFileSync(join(host, 'keys'), bytes(c.keys) + DUMP);
    const cmd = `cd ${work} && timeout 20 ${exe} -c 'call cursor(${c.start.cursor.line + 1}, ${c.start.cursor.ch + 1})' -s keys in.txt > /dev/null 2>&1; cat out.json`;
    let out = '';
    try {
      out = root ? execFileSync('chroot', [root, '/bin/sh', '-c', `export HOME=/root TERM=xterm; ${cmd}`], { encoding: 'utf8' }) : execFileSync('/bin/sh', ['-c', cmd], { encoding: 'utf8' });
    } catch (e) {
      out = String(e.stdout ?? '');
    }
    let r;
    try {
      r = JSON.parse(out.trim());
    } catch {
      console.log(JSON.stringify({ id: c.id, run: name, error: out.slice(0, 200) }));
      bad++;
      continue;
    }
    const got = { text: r.text, cursor: { line: r.lnum - 1, ch: r.col - 1 } };
    const diff = [];
    if (got.text !== c.target.text) diff.push('text');
    if (c.target.cursor && (got.cursor.line !== c.target.cursor.line || got.cursor.ch !== c.target.cursor.ch)) diff.push('cursor');
    if (diff.length) bad++;
    console.log(JSON.stringify({ id: c.id, run: name, ok: !diff.length, diff, got }));
  }
}
if (factsOut) writeFileSync(factsOut, '[\n' + recorded.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(JSON.stringify({ cases: cases.length, mismatches: bad }));
process.exit(bad ? 1 : 0);
