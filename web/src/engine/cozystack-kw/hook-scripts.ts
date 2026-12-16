// Helm hook Jobs of the Cozystack 1.8.0 charts: what their containers do.
//
// The tab runs no containers: a Job's pod is reported Succeeded by nodes.ts.
// Several hooks of the catalog charts are short `sh -c` scripts of kubectl
// commands whose effect the learner sees, for example
// packages/apps/vm-disk/templates/pvc-resize-hook.yaml (`kubectl patch pvc`
// when the disk grows) and packages/apps/vm-instance/templates/
// vm-update-hook.yaml (patches of the instance type and preference, and
// `kubectl delete service --cascade=orphan` when `external` changes). The
// chart renders only the lines it needs, so the rendered script is a list of
// kubectl commands. This module runs those commands with the Job's literal
// environment, in the Job's namespace and as its service account, before
// Helm waits for the Job. A script with any other shell construct (functions,
// conditions, loops, pipes) is not run, and the reason goes to the log.

import { parse } from 'yaml';
import type { Obj } from './client';

export type Kubectl = (args: string[], stdin?: string) => Promise<{ code: number; stdout: string; stderr: string }>;

export interface HookScriptResult {
  job: string;
  /** The kubectl commands that ran, with their arguments expanded. */
  ran: string[][];
  /** `job <name> failed: BackoffLimitExceeded`, as helm reports a failed hook Job. */
  error?: string;
  /** Why the script was not run. */
  skipped?: string;
}

const SHELLS = new Set(['sh', 'bash', '/bin/sh', '/bin/bash']);

/** The script of a `sh -c` container: command and args as Kubernetes joins them. */
export function containerScript(container: Obj): string | undefined {
  const argv: string[] = [...(container.command ?? []), ...(container.args ?? [])].map(String);
  if (!argv.length || !SHELLS.has(argv[0])) return undefined;
  const flag = argv.findIndex((a, i) => i > 0 && /^-[a-z]*c[a-z]*$/.test(a));
  return flag > 0 ? argv[flag + 1] : undefined;
}

/** POSIX words of one line: quotes, backslashes, $VAR and ${VAR}; undefined for an unknown variable. */
export function shellWords(line: string, env: Record<string, string>): string[] | undefined {
  const words: string[] = [];
  let word = '';
  let inWord = false;
  let missing = false;
  const variable = (i: number): [string, number] => {
    const braced = line[i + 1] === '{';
    const m = (braced ? /^\$\{([A-Za-z_][A-Za-z0-9_]*)\}/ : /^\$([A-Za-z_][A-Za-z0-9_]*)/).exec(line.slice(i));
    if (!m) return ['$', i + 1];
    if (!Object.hasOwn(env, m[1])) missing = true;
    return [env[m[1]] ?? '', i + m[0].length];
  };
  for (let i = 0; i < line.length;) {
    const ch = line[i];
    if (ch === ' ' || ch === '\t') {
      if (inWord) { words.push(word); word = ''; inWord = false; }
      i++;
    } else if (ch === "'") {
      const end = line.indexOf("'", i + 1);
      if (end < 0) return undefined;
      word += line.slice(i + 1, end); inWord = true; i = end + 1;
    } else if (ch === '"') {
      inWord = true; i++;
      while (i < line.length && line[i] !== '"') {
        if (line[i] === '\\' && /["\\$`]/.test(line[i + 1] ?? '')) { word += line[i + 1]; i += 2; }
        else if (line[i] === '$') { const [v, next] = variable(i); word += v; i = next; }
        else if (line[i] === '`') return undefined;
        else { word += line[i]; i++; }
      }
      if (i >= line.length) return undefined;
      i++;
    } else if (ch === '\\') {
      word += line[i + 1] ?? ''; inWord = true; i += 2;
    } else if (ch === '$') {
      if (line[i + 1] === '(') return undefined;
      const [v, next] = variable(i); word += v; inWord = true; i = next;
    } else if (/[|&;<>()`]/.test(ch)) {
      return undefined;
    } else { word += ch; inWord = true; i++; }
  }
  if (inWord) words.push(word);
  return missing ? undefined : words;
}

/** The kubectl commands of a script, or why it cannot be run as such a list. */
export function scriptCommands(script: string, env: Record<string, string>): { commands: string[][] } | { skipped: string } {
  const commands: string[][] = [];
  const lines = script.replace(/\\\n/g, ' ').split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const words = shellWords(line, env);
    if (!words) return { skipped: `shell construct in: ${line}` };
    if (!words.length || words[0] === 'echo' || words[0] === 'set' || words[0] === 'true') continue;
    if (words[0] !== 'kubectl') return { skipped: `not a kubectl command: ${line}` };
    commands.push(words.slice(1));
  }
  return { commands };
}

/** Run the kubectl scripts of the hook Jobs among `docs`, in Helm's order of the documents. */
export async function runHookScripts(docs: string[], releaseNamespace: string, kubectl: Kubectl, onLog: (s: string) => void = () => {}): Promise<HookScriptResult[]> {
  const results: HookScriptResult[] = [];
  for (const doc of docs) {
    if (!/^kind:\s*Job\s*$/m.test(doc)) continue;
    const job = parse(doc) as Obj;
    const name: string = job.metadata?.name ?? '';
    const ns: string = job.metadata?.namespace ?? releaseNamespace;
    const pod = job.spec?.template?.spec ?? {};
    const as = `system:serviceaccount:${ns}:${pod.serviceAccountName ?? 'default'}`;
    const result: HookScriptResult = { job: name, ran: [] };
    results.push(result);
    // Plan every container first: a Job runs whole or not at all, so an init
    // container's kubectl lines never run when its main container cannot.
    const plans: string[][][] = [];
    for (const container of [...(pod.initContainers ?? []), ...(pod.containers ?? [])] as Obj[]) {
      const script = containerScript(container);
      if (script === undefined) { result.skipped = `container ${container.name} runs no shell script`; break; }
      // Only literal values: a valueFrom variable stays unknown and skips the script.
      const env = Object.fromEntries(((container.env ?? []) as Obj[]).filter((e) => typeof e.value === 'string').map((e) => [e.name, e.value]));
      const plan = scriptCommands(script, env);
      if ('skipped' in plan) { result.skipped = plan.skipped; break; }
      plans.push(plan.commands);
    }
    if (!result.skipped) for (const args of plans.flat()) {
      const namespaced = args.some((a) => a === '-n' || a === '--namespace' || a.startsWith('--namespace=') || a === '-A' || a === '--all-namespaces');
      const r = await kubectl([...args, ...(namespaced ? [] : ['-n', ns]), `--as=${as}`]);
      result.ran.push(args);
      if (r.code !== 0) {
        // `sh -e`: the first failing command fails the container, and the Job after its retries.
        onLog(`hook ${ns}/${name}: kubectl ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`);
        result.error = `job ${name} failed: BackoffLimitExceeded`;
        break;
      }
    }
    if (result.skipped) onLog(`hook ${ns}/${name}: not run in the tab (${result.skipped})`);
    if (result.error) break;
  }
  return results;
}
