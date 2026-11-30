# Terminal: the in-browser Linux simulator

English · [Русский](README.ru.md)

This directory holds the simulated Linux machine that runs in the learner's browser and the terminal that shows it. A lesson describes the starting state of a machine (files, users, packages, running programs), the learner types real commands into an xterm.js terminal, and the course checks the result by reading the machine's state as facts, not by matching the typed text. No server and no virtual machine are involved: the file system, the processes, the kernel and systemd are TypeScript models with deterministic output. The other simulators of the course (Docker, Kubernetes, the network) run inside this machine as extra commands.

## What it can do

- **A bash subset.** Quotes, variables (`$VAR`, `${VAR}`, `$?`, `$$`, `$#`, `$@`, `$1`…), command substitution `$(…)`, pipes, redirects (`>`, `>>`, `<`, `2>`, `2>&1`, `&>`, `>&2`), lists with `&&`, `||`, `;`, `&`, here-documents (`<<EOF`, `<<'EOF'`, `<<-EOF`), `{ … }` groups, `( … )` subshells and the compound commands `if/elif/else/fi`, `for … in … do/done`, `while`/`until`. Programs are found through `PATH`, and there are jobs (`jobs`, `fg`, `bg`, `wait`) and nested sessions (`su`, `sudo -i`, `unshare`, `chroot`, `ssh` to the same machine).
- **A virtual file system** with inodes, permissions and users: hard links share an inode, a directory needs `x` to be entered and `w`+`x` to create or delete entries, the sticky bit protects `/tmp`, and root bypasses read/write checks but not the `x` bit of regular files.
- **A kernel model:** the eight namespace types, cgroup v2 with `memory.max`, `pids.max` and `cpu.max`, capabilities, `/proc`, mounts and overlayfs. The same state produces the files under `/proc` and `/sys/fs/cgroup`, the output of `ps`, `lsns` and `mount`, and the facts the checks read. The kernel reports itself as `6.12.0-dt-sim`, and memory figures come from constants in `kernel.ts` (`MEM_TOTAL = 2_013_184` KiB).
- **systemd** after systemd 257 (Debian 13): unit files on disk, unit states, `Restart=` and `StartLimit*=` behaviour with the upstream defaults (`Restart=no`, `RestartSec=100ms`, `StartLimitIntervalSec=10s`, `StartLimitBurst=5`), one cgroup per service with `MemoryMax=`, `TasksMax=` and `CPUQuota=`, and the journal.
- **Packages:** `apt`, `apt-get`, `apt-cache` and `dpkg` over a small simulated archive (`nginx`, `jq`, `htop`, `cowsay` and their dependencies). `apt update` is required before a package can be found; installing a service package enables and starts its unit.
- **A virtual clock** that starts at a fixed course date (18 November 2026, 09:00 UTC), so outputs are reproducible.

The commands, by file in `commands/`:

| File | Commands |
|---|---|
| `builtins.ts` | `cd`, `export`, `unset`, `true`, `false`, `exit`, `history`, `bash` |
| `basic.ts` | `echo`, `pwd`, `ls`, `cat`, `mkdir`, `touch`, `rm`, `grep`, `clear`, `help`, `man` |
| `shellx.ts` | `set`, `shift`, `source`, `read`, `test`/`[`, `alias`, `unalias`, `type`, `which`, `command`, `exec`, `jobs`, `fg`, `bg`, `wait`, `sleep`, `env`, `printenv`, `bash` (nested interactive shells), `date` |
| `files.ts` | `cp`, `mv`, `ln`, `rmdir`, `stat`, `file`, `find`, `tree`, `chmod`, `chown`, `readlink`, `realpath`, `basename`, `dirname`, `du`, `df`, `tar`, `gzip`, `sha256sum`, `lsattr` |
| `text.ts` | `head`, `tail`, `less`, `wc`, `sort`, `uniq`, `cut`, `tr`, `sed`, `awk`, `tee`, `xargs`, `diff`, `printf`, `seq`, `nl`, `rev` |
| `users.ts` | `id`, `whoami`, `groups`, `who`, `getent`, `su`, `sudo`, `useradd`, `usermod`, `userdel`, `groupadd`, `chpasswd`, `passwd`, `umask` |
| `procs.ts` | `ps`, `pstree`, `top`, `kill`, `pgrep`, `pkill`, `killall`, `nohup`, `nice`, `yes`, plus the lab programs `memhog`, `leaky`, `threads-demo`, `burner`, `spawner`, `sigdemo`, `web-demo` and the daemons systemd starts (`cron`, `sshd`, `nginx`, `journald`) |
| `system.ts` | `uname`, `hostname`, `hostnamectl`, `uptime`, `free`, `nproc`, `lscpu`, `dmesg`, `reboot`, `lsblk`, `blkid`, `mkfs.ext4`, `mount`, `umount`, `findmnt`, `ip`, `ss`, `curl`, `ping`, `ssh-keygen`, `ssh`, `ssh-copy-id`, `crontab`, `whatis`, `apropos` |
| `sysd.ts` | `systemctl`, `journalctl`, `systemd-run`, `systemd-cgls`, `systemd-analyze`, `service` |
| `pkg.ts` | `apt`, `apt-get`, `apt-cache`, `dpkg` |
| `kernelcmds.ts` | `unshare`, `nsenter`, `lsns`, `chroot`, `capsh`, `getpcaps`, `getcap`, `setcap`, `busybox` |
| `editor.ts` | the line editor `edit` (`:p`, `:N TEXT`, `:d N`, `:w`, `:wq`, `:q!`); it is not registered here, other modules reuse it |

Behaviour and messages follow the real tools named in each file's header: GNU coreutils 9, findutils 4.10, tar 1.35, gzip 1.13, sed 4.9, gawk 5, procps-ng 4, bash 5.2, util-linux 2.41 and libcap 2.75. Help texts and man pages are condensed from the real ones and carry the man7.org address of the page they follow.

### Other simulators that are terminal commands

The trainer's other simulators are commands of this same machine, registered by their own modules:

| Command | Simulator | Where it lives |
|---|---|---|
| `docker`, `crun` | Docker engine | [`../dsim`](../dsim/README.md) |
| `kubectl`, `helm`, `cluster` | Kubernetes | [`../kube-lite`](../kube-lite/README.md) |
| `ip`, `arp`, `ss`, `sysctl`, `ping`, `traceroute`, `nc`, `curl`, `dig`, `nslookup`, `host`, `tcpdump`, `iptables`, `iptables-save`, `dhcpcd`, `nginx` | network (netlab) | [`../sim-net`](../sim-net/README.md) |
| `git` | Git (porcelain in `cli.ts`, plumbing in `repo.ts`, the remote in `forge.ts`) | `src/blocks/git-cicd/git/` |
| `glab`, `yamllint`, `edit` | GitLab CLI against the training forge, YAML linting | `src/blocks/git-cicd/ci/glab.ts`, `src/blocks/git-cicd/yaml.ts`, `src/blocks/git-cicd/shared/edit.ts` |
| `terraform` (also `tofu`), `edu` | Terraform/OpenTofu and the console of the training cloud | `src/blocks/iac/tf/command.ts`, `src/blocks/iac/tf/edu.ts` |
| `ansible`, `ansible-playbook`, `ansible-inventory`, `ansible-galaxy`, `ansible-doc` | Ansible | `src/blocks/iac/ans/command.ts` |
| `promtool`, `amtool`, `logcli` | Prometheus, Alertmanager and Loki clients against the training datasets | `src/blocks/monitoring/prom/commands.ts`, `src/blocks/monitoring/logs/command.ts` |

GitLab CI pipelines run on separate job machines with their own command registry (`src/blocks/git-cicd/ci/run.ts`); the tool models there (`npm`, `docker build` and others in `ci/models.ts`) never appear in the learner's terminal.

The terminal's own `ip`, `ss`, `curl`, `ping` and `nginx` are fallbacks: when sim-net is in the build its versions win, and the terminal's version stays reachable through `CommandSet.fallback(name)`.

### Limits

The shell implements the bash subset the course uses, not all of bash. Programs are models, not binaries: a command that no module registers does not exist, and the package archive contains only the packages listed above. The kernel model covers what the lessons show (namespaces, cgroup v2, capabilities, mounts, overlayfs) and does not run real code. SSH inside this engine reaches only the same machine; remote hosts come from sim-net presets, and full SSH authentication semantics need the v86 machine. Real Linux in the browser is a separate engine, [`../v86`](../v86/README.md), behind the same `Machine` interface.

## How it works

The main files:

- `shell.ts` holds `SimMachine`, the machine itself. It owns the VFS, the users and groups, the process table, the kernel, systemd, the session stack and the job table, and it implements the `Machine` interface from `src/core/types.ts`, so the terminal widget and the checks do not know they talk to a simulator. `createSimMachine(setup, opts)` builds a machine and applies a `TerminalSetup`.
- `parser.ts` parses one statement into words, pipelines, redirects and `&&`/`||` lists; expansion happens at run time, so `$?` sees the exit code of the previous command on the same line.
- `control.ts` splits a script into statements and builds the tree of `if`, `for`, `while` and `until` before `parser.ts` sees the simple commands.
- `vfs.ts` is the file system with inodes, modes, credentials and device files.
- `kernel.ts` models namespaces, cgroup v2, capabilities, procfs, mounts and overlayfs. Its header lists the man pages and kernel documents the rules follow.
- `systemd.ts` models units, restarts, start limits, per-service cgroups and the journal.
- `registry.ts` holds `CommandSet` (commands by name and alias, with fallbacks) and the global `terminalRegistry`, which `src/core/registry.ts` fills from every module.
- `module.ts` registers all commands of `commands/` and the `linux` setup hook.
- `bridge.ts` connects this engine to sim-net: before `curl`, `ss`, `nc`, `ping`, `netstat` or `nmap` runs, programs listening on the machine (`web-demo`, `nginx` from apt, `sshd`) are published as services of the local host in sim-net's world, so `curl localhost:8080` reaches a `web-demo` started in a Linux lesson.
- `widget.ts` mounts xterm.js on any `Machine`. The widget owns line editing (history, cursor keys, Ctrl+A/E/U/K/W/C/L, Tab completion, paste) and a less-like pager for `man`, so the machine only sees complete lines. xterm is loaded with the first terminal on the page.
- `goal-sources.ts` lets one terminal section check its goals against the machine of another section in the same lesson (`lessonGoalSources`, keyed by lesson and section).
- `feedback.ts` builds the snapshot attached to learner feedback: facts, history, the transcript, the inodes changed since the start and the engines' extension state.

The data flow of one line: the widget sends a complete line to `SimMachine.exec`; `control.ts` and `parser.ts` turn it into a tree; each simple command is looked up in the machine's local commands, then in the registry, and runs with a `CmdContext` that gives it the file system with the caller's credentials, stdin, stdout and stderr. After a command the machine emits events, and the lesson code calls `machine.facts()`, which returns `dt.facts/v1` facts: files with modes and owners, users and groups, processes, cgroups, namespaces, mounts, jobs, `dmesg`, systemd units when systemd is in use, and the scopes added by other engines' fact providers. Engine state lives in `machine.ext(key, init)`; state that implements `Snapshotable` goes into `snapshot()` and comes back with `restore()`, which is how "reset this screen" and saved progress work.

`TerminalSetup.ext.linux` is consumed by the `linux` hook in `module.ts`: `{ packages: ['nginx'], procs: [{ argv: ['burner'], user: 'learner' }] }` installs packages and starts programs in the background before the learner arrives.

### How the module plugs in

`module.ts` exports `defineModule({ commands, setup })`. Engine modules are discovered automatically by `src/core/registry.ts` (before block modules); the contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md), and the types are in `src/core/types.ts`. A second command with an existing name is an error unless it sets `override: true` or one of the two is a fallback. A command registered with `machine.addLocalCommand` exists only on that machine and wins over the global registry. The design source is `design/02-linux.md`.

## Using it on its own

Run the course locally from `web/`:

```sh
cd web
npm ci
npm run dev      # http://localhost:5173
```

The machine is available on its own page in the site's Sandbox section, [https://damn.academy/#/sandbox/terminal](https://damn.academy/#/sandbox/terminal), and in any Linux lesson, for example `http://localhost:5173/#/lesson/linux.terminal`.

To drive a machine from code (a test, a script under Vitest, another engine), build a registry with the commands you need and create a machine. This is the pattern the tests use (`ALL_COMMANDS` already contains the built-ins and the basic commands; `tests/marketing-v2-trainers.test.ts` builds its registry the same way):

```ts
import { createTerminalRegistry } from './src/engine/terminal/registry';
import { createSimMachine, stripAnsi } from './src/engine/terminal/shell';
import { ALL_COMMANDS } from './src/engine/terminal/module';

const registry = createTerminalRegistry();
for (const c of ALL_COMMANDS) registry.commands.add(c);

const m = await createSimMachine(
  { user: 'root', files: [{ path: '/srv/index.html', content: 'hi\n' }] },
  { registry },
);
const r = await m.exec('chmod 600 /srv/index.html && stat -c %a /srv/index.html');
console.log(stripAnsi(r.out));
const facts = await m.facts();          // facts.files['/srv/index.html'].mode === '0600'
const snap = await m.snapshot();        // JSON; m.restore(snap) brings the machine back
```

Without `opts.registry` the machine uses the global `terminalRegistry`, which `loadRegistry()` from `src/core/registry.ts` fills with every module of the build. To show a machine in a page, call `mountTerminal(element, { machine })` from `widget.ts`; it returns a handle with `focus`, `type`, `run`, `reset` and `dispose`.

## Tests

All of these run with `npm test` (Vitest, `tests/**/*.test.ts`); none of them is gated by an environment variable.

- `tests/parser.test.ts`: the command-line parser.
- `tests/shell.test.ts`: the simulated shell end to end.
- `tests/linux-engine.test.ts`: the parser and compound commands, PATH lookup, jobs and sessions, the kernel model, systemd with the journal, packages and cron, the text tools.
- `tests/simulator-depth.test.ts`: gaps found in reviews, including explicit goal sources, here-documents, the line editor, `ps -eL` and restoring a machine with an open SSH session.
- `tests/terminal-goal-source.test.ts`: goals checked against another section's machine (jsdom).
- `tests/linux-content.test.ts`, `tests/linux-real.test.ts`, `tests/linux-persona-fixes.test.ts`: every Linux lab and exam task is solvable by its reference solution on this simulator.
- `e2e/smoke.spec.ts` and `e2e/feedback.spec.ts` (`npm run test:e2e`, Playwright): a command runs in the terminal of `#/lesson/linux.terminal` and the task check passes; feedback carries the machine snapshot.

Most block tests (`tests/networks-*.test.ts`, `tests/containers-*.test.ts`, `tests/kubernetes-*.test.ts`, `tests/iac-*.test.ts`, `tests/git-cicd-*.test.ts`) also run on this machine.

## Contributing

The code lives in `web/src/engine/terminal/`. Before sending a change, run from `web/`:

```sh
npm run typecheck
npm test
npm run lint:explainers
```

A new command needs a help text, and a man page if the lessons point to it; its output should follow the real tool and its version, named in the file header. See [CONTRIBUTING.md](../../../../CONTRIBUTING.md) for the workflow.

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
