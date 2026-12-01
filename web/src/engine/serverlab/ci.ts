// The pipeline runner of a server-lab space. The pipeline itself is the
// simulator's forge model (blocks/git-cicd/ci/run.ts: which jobs, in which
// order, what their statuses are), and this module runs each job for real
// on the space's learner machine, as GitLab Runner's shell executor would:
// the job's directory is a fresh clone of the commit from the space's
// forge, its variables are its whole environment (no KUBECONFIG of the
// learner's, no home directory with one), File variables are files, and its
// lines run one after another in one shell whose variables and directory
// carry over. kubectl in a job talks to the space's kuberoot cluster with
// whatever key the job was given; docker builds and pushes to the space's
// registry (docker.sh), from which the node pulls the image.

import type { ForgeProject } from '../../blocks/git-cicd/git/forge';
import type { JobExecutor, JobHost, JobSpec } from '../../blocks/git-cicd/ci/run';
import DOCKER from './docker.sh?raw';
import { FORGE_URL, type Exec, type ServerForge } from './forge';

/** The runner's own tools on the learner machine (docker), first on the jobs' PATH. */
export const CI_BIN = '/usr/local/lib/dt-ci/bin';
/** The running job's shell state, home and pushed images. */
export const JOB = '/builds/.dt-job';

const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const enc = new TextEncoder();
const b64 = (text: string) => {
  const bytes = enc.encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0)));

/** The shell lines that write a file whatever bytes it holds. */
const writeLines = (path: string, text: string, mode?: number) =>
  `mkdir -p "$(dirname ${q(path)})" && printf %s ${q(b64(text))} | base64 -d > ${q(path)}${mode !== undefined ? ` && chmod ${mode.toString(8)} ${q(path)}` : ''}`;

export class ServerRunner implements JobExecutor {
  constructor(private exec: Exec, private forge: ServerForge) {}

  /** Puts the runner's docker on the learner machine (each exercise, so a new course version brings its own). */
  async install(): Promise<void> {
    const r = await this.exec(writeLines(`${CI_BIN}/docker`, DOCKER, 0o755));
    if (r.exit) throw new Error(`CI runner: ${r.err}`);
  }

  /** Images the scenario's registry already holds: each is its base as it is (K8sSetup.images). */
  async seed(images: { ref: string; from: string }[]): Promise<void> {
    for (const im of images) {
      const r = await this.exec(`DT_JOB_DIR=/tmp/dt-seed ${CI_BIN}/docker __seed ${q(im.from)} ${q(im.ref)}`, '', 120);
      if (r.exit) throw new Error(`image ${im.ref}: ${r.err || r.out}`);
    }
  }

  async host(job: JobSpec, forge: ForgeProject): Promise<JobHost> {
    const real = this.forge.realOf(job.sha);
    const env: Record<string, string> = {
      ...job.env,
      PATH: `${CI_BIN}:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`,
      HOME: `${JOB}/home`,
      DT_JOB_DIR: JOB,
      LANG: 'C.UTF-8',
    };
    const exports = Object.entries(env).filter(([k]) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(k)).map(([k, v]) => `export ${k}=${q(v)}`).join('\n') + '\n';
    const r = await this.exec(`rm -rf ${q(JOB)} ${q(job.dir)} ${q(`${job.dir}.tmp`)} && mkdir -p ${q(`${JOB}/home`)} && cat > ${q(`${JOB}/env`)} && echo ${q(job.dir)} > ${q(`${JOB}/cwd`)} || exit 1
git clone -q ${q(`${FORGE_URL}/${forge.project}.git`)} ${q(job.dir)} 2>&1 && git -C ${q(job.dir)} -c advice.detachedHead=false checkout -q --detach ${q(real)} 2>&1`, exports, 120);
    if (r.exit) throw new Error(`fetching ${forge.project} at ${job.sha.slice(0, 8)}: ${(r.out + r.err).trim()}`);
    const pending = new Map<string, { text: string; mode?: number }>();
    const flush = () => {
      const lines = [...pending].map(([p, f]) => writeLines(p, f.text, f.mode));
      pending.clear();
      return lines.length ? `${lines.join(' && ')} || exit 1\n` : '';
    };
    const exec = this.exec;
    return {
      write: (path, text, mode) => void pending.set(path, { text, mode }),
      read: async (path) => {
        const r = await exec(`${flush()}[ -f ${q(path)} ] && base64 -w0 < ${q(path)} || printf '\\036'`);
        return r.out.startsWith('\x1e') ? undefined : unb64(r.out);
      },
      list: async (dir) => {
        const r = await exec(`${flush()}cd ${q(dir)} 2>/dev/null && find . -path ./.git -prune -o -type f -print | sed 's|^\\./||' | sort`);
        return r.out.split('\n').filter(Boolean);
      },
      exec: async (line) => {
        const t0 = Date.now();
        // GitLab Runner's shell: errexit and pipefail; the line's variables and directory are kept for the next one.
        const inner = `set -eo pipefail; . "$J/env"; cd "$(cat "$J/cwd")"; . "$J/line" < /dev/null; rc=$?; export -p > "$J/env"; pwd > "$J/cwd"; exit $rc`;
        const r = await exec(`${flush()}J=${q(JOB)}; printf %s ${q(b64(line))} | base64 -d > "$J/line"
cd / && env -i J="$J" bash --noprofile --norc -c ${q(inner)} 2>&1
rc=$?
printf '\\036'; cat "$J/pushed" 2>/dev/null; rm -f "$J/pushed"
exit $rc`, '', 300);
        job.addTime((Date.now() - t0) / 1000);
        const cut = r.out.lastIndexOf('\x1e');
        const out = cut >= 0 ? r.out.slice(0, cut) : r.out;
        for (const l of (cut >= 0 ? r.out.slice(cut + 1) : '').split('\n')) {
          const [image, tag, from] = l.trim().split(/\s+/);
          if (image && tag) job.pushImage(image, tag, from);
        }
        return { out: out + (r.err && r.exit && !out ? r.err : ''), exit: r.exit };
      },
      dispose: () => undefined,
    };
  }
}
