# Authoring a Time Machine task

A task is one practical goal, such as keeping three copies of a web server
running, solved at every Kubernetes version where the way to solve it
changed. Each of those versions is a stop. On the task page a slider walks
through all versions from 2014 to 2026. A version between two stops shows
the method of the nearest earlier stop and runs the sandbox of the selected
version, so the learner can check that the old method still works there.

This file explains how to add a task, which checks a goal can use, and how
to record the real error that an earlier version prints.

## Where the pieces live

| File | What it holds |
|---|---|
| `../data/tasks-stops.ts` | The verified stops of every task: version, object (`kind`, `apiVersion`), command and a primary source. A task may use only the stops listed here. |
| `types.ts` | The task model: `Task`, `TaskStop`, `Goal`, `GoalCheck`, `FailsBefore`. |
| `replicas.ts` | The sample task. Copy it as a starting point. |
| `index.ts` | `TASKS`, the list of published tasks, and the version arithmetic (`stopAt`, `nearestStop`, `stepStop`). |
| `facts.ts` | How the checks read the cluster of each era. |
| `goals.ts` | How the checks are evaluated. |
| `page.ts` | The task, compare and frame pages. |
| `web/tests/time-machine-tasks.test.ts` | Unit tests; they also check every task against `tasks-stops.ts`. |
| `web/scripts/time-machine-e2e.mjs` | The browser test that solves the sample task on real builds. |

## Steps

1. Pick the stops from `data/tasks-stops.ts`. You do not have to use all of
   them: use the stops where the learner types something different. Order
   the stops by version, oldest first.
2. Create `<task-id>.ts` next to this file and export a `Task`. The `id`
   must be one of `TASK_IDS`.
3. Write the `situation`: two or three sentences about a working problem,
   in Russian and English (`bi(ru, en)`). Russian prose follows
   `web/STYLE-RU.md`; English prose follows the agent-proof English guide.
4. For every stop, fill in the following fields.
   - `title` and `explain`: what the method of this version is and why it
     looks this way. Name the object, its API group and the command.
   - `files`: manifests that the page writes into `~` of the sandbox before
     it starts. Use the format of the era: v1beta1 JSON for versions before
     v0.19, YAML from v0.19 on. The unit test checks that the manifest
     declares the `apiVersion` of the stop's verified object. Keep file
     names stable across stops, because the page compares a stop's file
     with the previous stop's file of the same name and highlights the
     changed lines.
   - `commands`: the commands the learner runs, each with an optional
     `note`. A click on a command puts it on the prompt, and Enter runs it.
     The page marks the commands that the previous stop did not have.
     `{pod:key=value,...}` in a command stands for the name of a running
     pod with these labels; the page fills it in when the chip is clicked,
     so a chip such as `kubectl delete pod {pod:app=web}` or
     `kubecfg delete pods/{pod:replicationController=web}` deletes one of
     the copies in any era. `goal` names the goal the command brings about;
     the browser test clicks the chips in the order of the goals.
   - `goals`: what must be true in the cluster when the task is solved
     (see the vocabulary below). Goal ids must be unique within a stop.
     When several stops share the same goals, the learner sees that the
     result stays the same and only the method changes.
   - `failsBefore` (optional): the same command run on an earlier version,
     where it fails. Its `version` must lie between the previous stop
     (inclusive) and this stop (exclusive). `expect` is the source of a
     regular expression that the real output of that version matches.
   - `easier`: what became easier compared with the previous stop.
   - `docs`: links to the documentation of that version, such as a
     `release-1.N` branch of kubernetes/website, a changelog, a KEP or the
     code at the tag.
5. Add the task to `TASKS` in `index.ts`. The entry page lists only the
   tasks in this array.
6. Run the unit tests and the browser test (see the last section).

## Check vocabulary

A goal's `check` is declarative. The page evaluates object checks every two
seconds and command checks after each command that the learner runs, and it
ticks a goal as soon as its check holds.

| `type` | Fields | Holds when |
|---|---|---|
| `exists` | `kind`, optional `name`, `namespace`, `labels` | At least one object of the kind matches. |
| `running` | `labels`, `count`, optional `atLeast`, `namespace` | Exactly `count` pods with these labels are in phase Running, or at least `count` with `atLeast: true`. |
| `spread` | `labels`, `nodes`, optional `namespace` | The Running pods with these labels sit on at least `nodes` distinct nodes. |
| `field` | `kind`, `name`, optional `namespace`, `path`, `equals` | The field at the dotted `path` of the object equals the value. Numbers in the path index arrays, as in `spec.template.spec.containers.0.image`. |
| `output` | `cmd`, `matches` | The output of the command, stdout and stderr together, matches the regular expression `matches`. |
| `exit` | `cmd`, `code` | The command exits with this code. |
| `recovers` | `labels`, `count`, optional `namespace` | A pod with these labels that an earlier round saw is gone or marked for deletion, and at least `count` pods with these labels run again. Once met, it stays met. |

A goal may also name another goal of the stop in `after`. Such a goal holds
only once the named goal has been met, in this round or an earlier one, and
stays met afterwards. This is how a rollback is checked: "the image is
nginx again" counts only after "the image is nginx:1.9" was seen, so the
starting state does not tick it.

`recovers` remembers the pod names it has seen between rounds, so it works
in every era without a command: the learner deletes a copy, the controller
of the era creates a replacement, and the goal ticks when the count is back.

Prefer object checks to command checks. An object check reads the API of the
version directly, so the same check works in every era that has the object.
A command check runs a command in the control plane each time the learner
runs one, so use it only for something that the API does not show, such as
the output of `kubectl rollout status`.

Labels and namespaces mean the same in every era, but field paths do not: a
v1beta1 ReplicationController keeps its replica count in
`desiredState.replicas`, while a v1 object keeps it in `spec.replicas`.
Write the path of the stop's own era.

## How the checks read the cluster

`facts.ts` reads objects with a GET request to the API server of the running
version over the page's in-memory connection, so it gets the same bytes as
the version's own CLI.

- **v1 (v0.19 and later).** The checks find a kind through discovery: first
  `/api/v1`, then `/apis` and the preferred version of each group. As a
  result, a Deployment is found in `extensions/v1beta1` on v1.6 and in
  `apps/v1` on v1.37 without the task naming the group. Objects are listed
  in all namespaces.
- **v1beta1 and v1beta3 (2014 and 2015).** These API servers have no
  reliable discovery lists, so the core kinds of that time have fixed paths,
  taken from `pkg/master` of the tags: `pods`, `replicationControllers`
  (`replicationcontrollers` in v1beta3), `services`, `endpoints`, `minions`
  (`nodes` in v1beta3) and `events`. A kind outside this table reads as an
  empty list.

Pods are normalised across eras by `engine/time-machine/nodes/shapes.ts`, so
`running` and `spread` read the phase and the node of a v1beta1 pod
(`currentState.status`, `currentState.host`) in the same way as those of a
v1 pod (`status.phase`, `spec.nodeName`).

## Recording the real error of an earlier version

The text in `failsBefore.expect` must come from a real run of that version,
not from memory. Each build of the runtime can also be built as a native
test driver, which starts the same control plane on Linux and runs each
argument as one kubectl command line (see the README of the runtime era
under `tools/time-machine/eras/`):

```bash
# In the build pod, next to the browser builds:
cd /work/tm/out
./tm-v1.6-native "create -f /tmp/web.yaml"
#  == kubectl create -f /tmp/web.yaml  (code 1, 25ms)
#  Error from server (BadRequest): error when creating "/tmp/web.yaml": Deployment in
#  version "v1" cannot be handled as a Deployment: no kind "Deployment" is registered
#  for version "apps/v1"
./tm-v1.16-native "create deployment web --image=nginx --replicas=3"
#  == kubectl create deployment web --image=nginx --replicas=3  (code 1, 6ms)
#  Error: unknown flag: --replicas
```

Copy the stable part of the message into `expect` and escape the characters
that regular expressions treat as special. Leave out file paths, names and
timings that change between runs. Then add the full line that the build
printed to the test "the recorded errors match what the builds printed" in
`web/tests/time-machine-tasks.test.ts`, so that a later edit of `expect`
cannot drift away from it.

When the native driver of a version is not built, run the command in the
browser sandbox of that version (`#/time-machine/<version>`) and copy the
terminal output. The "Run this command in vX" button on the task page makes
the same run in an iframe and reports whether the output still matches
`expect`; the browser test presses it for every version it has a build of.

## Testing a task

Run the type check and the unit tests in the web pod, never on the Mac:

```bash
cd web
npx tsc --noEmit -p .
npx vitest run tests/time-machine-tasks.test.ts
```

The browser test solves the sample task on the versions it finds: v1.37 from
the published runtime and the raw builds in `TM_DEV`.

```bash
SHOTS=/w/shots TM_DEV=/w/tm-dist ONLY=tasks TASK_VERSIONS=v1.6,v1.19,v1.37 \
  node scripts/time-machine-e2e.mjs
```

For each goal of the stop, in order, the test clicks every command chip
whose `goal` names that goal, presses Enter, and waits until the goal is
ticked; a goal without a chip is only waited for. A new task therefore needs
no solver of its own: mark the commands with `goal`. `TASKS=replicas,rollout`
chooses the tasks (default `replicas`); the unit test checks that the first
goal of every stop has a chip.
