# Lab editors profile

English · [Русский](README.ru.md)

This directory holds what the `lab-editors` machine profile adds to the trainer's Alpine image: three small read-only agents that report the state of Vim, Neovim and Emacs, the Emacs start-up file that loads one of them, and the training files the editor lessons open. With these agents a lesson running in a real Linux machine in the browser can check a goal by what the editor holds in memory (the mode, registers, buffers, marks, the kill ring) instead of by the keys the learner typed, and it can do so while the fullscreen editor is still open.

## What it can do

- `dt.vim` reports Vim's state: buffers with their text, the mode, the macro being recorded, registers and their types, marks, the quickfix list, windows and layout, undo state and a set of options, plus a count of non-Latin letters typed in Normal and Visual mode (a sign of the wrong keyboard layout).
- `dt.lua` reports the same for Neovim.
- `dt-agent.el` reports Emacs's state: buffers, point, the mark, the kill ring, the major and minor modes and registers.
- `site-start.el` loads `dt-agent.el` before the learner's own init file.
- `train/` holds the training files `app.conf`, `list.txt` and `notes.txt`, installed into `/srv/train`.

None of the agents changes buffers, registers, marks, the jumplist, undo, the kill ring or options; Emacs's agent also leaves `buffer-undo-list`, `recent-keys` and the learner's own `server-start` socket alone. An editor started without plugins or site files (`vim -u NONE`, `vim --noplugin`, `vim --clean`, `nvim -u NONE`, `nvim --clean`, `nvim --noplugin`, `emacs -Q`, `emacs --no-site-file`) skips its agent; the trainer then reports it as `instrumented: false` and judges files only. `emacs -q` still loads the agent, because it skips only the user's init file. A buffer larger than 65536 characters is reported without its text.

## How it works

Each agent works in the directory `/run/dt` and uses three files named by the editor kind and process id:

- `/run/dt/<kind>.<pid>.sock` answers one fixed request. Vim starts a server on this socket through the socket backend of `+clientserver`, and the service shell asks `vim --clientserver socket --servername <sock> --remote-expr 'DtState()'`. Neovim calls `serverstart()` on it, and the shell asks `nvim --server <sock> --remote-expr 'luaeval("DtState()")'`. Emacs opens a local socket with `make-network-process` that answers the line `state` with the JSON of `dt-agent-state` and closes; nothing sent to that socket is evaluated.
- `/run/dt/<kind>.<pid>.stamp` is a small line that changes whenever something a check looks at changes. Vim and Neovim check it on `SafeState`, when the editor waits for the next key; Emacs checks it in an idle timer 0.3 s after each burst of commands and after saving.
- `/run/dt/<kind>.<pid>.json` holds the same JSON after a save, on `CursorHold`, on `:DtDone` (Vim and Neovim) or `M-x dt-check` (Emacs), and on exit. On exit it is renamed to `/run/dt/<kind>.last.json`, so the state an editor left behind can still be checked after it closes.

The page side lives in `web/src/engine/v86/editor-facts.ts`. While a command runs in the learner's terminal, the machine with `editorWatch: true` runs `editorProbeScript()` on the hidden service shell (serial port `ttyS1`): it reads `/proc` and the stamps with shell builtins only, every 400 ms while an editor runs and every 1000 ms while another command runs (`EDITOR_POLL_MS` in `machine.ts`), and emits `editor.change` when a stamp moves. Only when a goal reads the editor area does `editorStateScript()` ask each live agent's socket, with a timeout, and fall back to the agent's JSON file. The result becomes the facts `vim`, `nvim`, `emacs` and `editor`, with `source` set to `socket`, `file` or `none`. Predicates look like `vim.mode = n`, `vim.reg.a ~ 'A;'` or `emacs.killhead = 'beta\n'`.

`web/scripts/build-lab-image.mjs` installs the files through `editorsOverlay`: `dt.vim` to `/usr/share/vim/vimfiles/plugin/` (a system plugin, so the learner's vimrc never mentions it), `dt.lua` to `/usr/share/nvim/site/plugin/`, `dt-agent.el` and `site-start.el` to `/usr/share/emacs/site-lisp/`, and `train/*` to `/srv/train/`. It also writes `/etc/profile.d/editors.sh`, which sets `EDITOR=vim`, `VISUAL=vim`, `TERM=xterm-256color` and runs `stty clocal`, because Neovim and Emacs open the terminal again and without `CLOCAL` that open waits for a modem carrier the emulated serial port never raises.

The profile's packages are `lab-node`'s plus `neovim`, `neovim-doc`, `vim-tutor`, `xxd`, `emacs-nox`, `tmux`, `ripgrep` and `make`; `universal-ctags`, `shellcheck` and `yq-go` are taken when the Alpine release has them for x86. The profile is built with `repo: false`, so its packages stay out of the local repository of the other profiles and their images and boot snapshots do not change. In `web/src/engine/v86/profiles.ts` the profile has 256 MB of guest memory and the host name `editors`.

The contract for lessons (the `v86.editor` widget, the facts, behaviour probes) is in [web/CONTRACTS.md](../../CONTRACTS.md), section "Editors in a real machine (lab-editors, v86.editor)". The same image is the reference for the Vim and Emacs keyboard shortcut trainer ([web/src/engine/editor-drill](../../src/engine/editor-drill/README.md)): every drill is replayed in the real Vim and Emacs of this profile.

## Using it on its own

Build the image and start the dev server from `web/`:

```sh
npm ci
npm run fetch:v86
npm run build:lab-image                          # all profiles, lab-editors included, into public/v86/lab/
npm run build:lab-snapshots -- --only lab-editors:256   # optional: the boot snapshot of this profile only
npm run dev
```

The demo page `#/lab/editors` then runs three goals judged by the editors' memory; the editors lab belongs to the v86 engine, whose sandbox page is https://damn.academy/#/sandbox/v86. In a lesson the machine is a widget section:

```ts
{ kind: 'widget', id: 'vim-lab', widget: 'v86.editor', props: {
    editors: ['vim'],
    tasks: [{ id: 'm', prompt: bi('…', '…'), check: { when: "vim.reg.a ~ ';' && vim.recording = ''" } }],
} }
```

Inside the guest the agents can be used by hand. For example, while Vim runs, `ls /run/dt` shows its socket, stamp and JSON files, `:DtDone` writes the JSON at once, and in Emacs `M-x dt-check` does the same.

## Tests

- `tests/v86-editor-facts.test.ts` checks the parsing of the agents' output, the editor area of the facts, the editor terminal's pure parts and the demo goals, against output recorded from the real editors of the image.
- `tests/v86-editor-probes.test.ts` and `tests/v86-editor-mentor.test.ts` check behaviour probes and the tutor's view of an open editor.
- `node scripts/check-editors-lab.mjs [--memory 256] [--fixtures DIR] [--cold]` boots the real `lab-editors` machine in headless Chromium (from the published boot snapshot unless `--cold`), drives Vim, Neovim and Emacs through the learner's terminal, waits for `editor.change` and judges the three demo goals; it prints one JSON line with timings, sizes and results, and `--fixtures` saves the raw service-channel output for the unit tests. It is meant for a build host.

## Contributing

The agents live here, the page side in `web/src/engine/v86/editor-*.ts`. An agent must stay read-only and keep the output format that `editor-facts.ts` parses; when the format changes, record new fixtures with `check-editors-lab.mjs --fixtures` and update the unit tests. A change to the files installed into the image changes the image, so the `lab-editors` boot snapshot must be rebuilt. Before sending a change, `npm run typecheck` and `npm test` must pass. See [CONTRIBUTING.md](../../../CONTRIBUTING.md).

## License

Apache License 2.0 ([LICENSE](../../../LICENSE)). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
