// The training forge of a server-lab space (server-lab-agent --forge on the
// kuberoot media pod): https://forge.edu/<group>/<name>.git, the address the
// lessons' repositories have. The learner's terminal keeps the simulator's
// Git and forge, and each push there is carried here, so the lesson's
// pipeline jobs fetch the commit from a real Git server and Argo CD in the
// space's cluster follows a real repository.
//
// The simulator stores trees as text, so its commit and tree ids are its
// own; blobs have the ids Git gives them. Carrying a project over writes
// each object as real Git would (the same files, authors, dates and
// messages), which gives the commits other ids. This module keeps both
// names of every commit, so that what the cluster reports (an Application's
// synced revision) reads in the simulator's names, the ones the learner's
// `git log` prints.

import type { ForgeProject } from '../../blocks/git-cicd/git/forge';
import { sha1Bytes } from '../../blocks/git-cicd/git/sha1';

/** A root shell command on the space's learner machine. */
export type Exec = (cmd: string, stdin?: string, timeout?: number) => Promise<{ out: string; err: string; exit: number }>;

/** The learner machine's copy of each project, pushed to the forge from there. */
export const LOCAL = '/var/lib/dt-forge';
export const FORGE_URL = 'https://forge.edu';

const enc = new TextEncoder();
const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
const hexBytes = (hex: string) => Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16)));
const b64 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** A Git object as Git stores it before compression: "<type> <size>\0<body>". */
function stored(type: string, body: Uint8Array): Uint8Array {
  return concat(enc.encode(`${type} ${body.length}\0`), body);
}

/** zlib, as Git's loose objects are. */
async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Git's order of tree entries: by name, a tree's name taken with a trailing slash. */
const treeKey = (e: { name: string; type: string }) => (e.type === 'tree' ? `${e.name}/` : e.name);

export class ServerForge {
  /** Simulator id → real id, and back (commits, trees and tag objects; blobs are the same). */
  private real = new Map<string, string>();
  private sim = new Map<string, string>();
  /** Real objects already written on the learner machine, per project. */
  private sent = new Map<string, Set<string>>();

  constructor(private exec: Exec) {}

  /** Forgets what was written: the space was started anew. */
  reset() {
    this.sent.clear();
  }

  /** The real id of a simulator object (itself for a blob or an unknown id). */
  realOf(oid: string): string {
    return this.real.get(oid) ?? oid;
  }

  /** The simulator's id of a real commit (itself when it is not one of ours). */
  simOf(oid: string): string {
    return this.sim.get(oid) ?? oid;
  }

  /** A text with every real commit id of ours in the simulator's names. */
  mapText(text: string): string {
    if (!this.sim.size) return text;
    return text.replace(/\b[0-9a-f]{40}\b/g, (id) => this.sim.get(id) ?? id);
  }

  /**
   * Carries the project's refs and every object they reach to the space's
   * forge: the objects are written into the learner machine's copy, which
   * is then pushed to https://forge.edu/<project>.git with --mirror, so
   * the forge has exactly the refs the simulator's forge has.
   */
  async sync(forge: ForgeProject): Promise<void> {
    const repo = forge.repo;
    const sent = this.sent.get(forge.project) ?? new Set<string>();
    this.sent.set(forge.project, sent);
    const objects: { oid: string; data: Uint8Array }[] = [];
    const seen = new Set<string>();
    const put = (oid: string, type: string, body: Uint8Array) => {
      if (seen.has(oid)) return;
      seen.add(oid);
      if (!sent.has(oid)) objects.push({ oid, data: stored(type, body) });
    };
    const tree = (oid: string): string => {
      const known = this.real.get(oid);
      if (known && seen.has(known)) return known;
      const entries = repo.readTree(oid).map((e) => {
        const id = e.type === 'tree' ? tree(e.oid) : blob(e.oid);
        return { name: e.name, type: e.type, mode: e.type === 'tree' ? '40000' : e.mode, id };
      });
      entries.sort((a, b) => (treeKey(a) < treeKey(b) ? -1 : treeKey(a) > treeKey(b) ? 1 : 0));
      const body = concat(...entries.flatMap((e) => [enc.encode(`${e.mode} ${e.name}\0`), hexBytes(e.id)]));
      const id = sha1Bytes(stored('tree', body));
      this.real.set(oid, id);
      put(id, 'tree', body);
      return id;
    };
    const blob = (oid: string): string => {
      if (!seen.has(oid)) put(oid, 'blob', enc.encode(repo.readBlob(oid)));
      return oid;
    };
    const commit = (oid: string): string => {
      const known = this.real.get(oid);
      if (known && seen.has(known)) return known;
      const o = repo.readObject(oid);
      if (!o || o.type !== 'commit') throw new Error(`forge ${forge.project}: no commit ${oid}`);
      const c = repo.readCommit(oid);
      const parents = c.parents.map(commit);
      const t = tree(c.tree);
      const [head, ...rest] = o.body.split('\n\n');
      const lines = head.split('\n').filter((l) => !l.startsWith('tree ') && !l.startsWith('parent '));
      const body = enc.encode([`tree ${t}`, ...parents.map((p) => `parent ${p}`), ...lines].join('\n') + '\n\n' + rest.join('\n\n'));
      const id = sha1Bytes(stored('commit', body));
      this.real.set(oid, id);
      this.sim.set(id, oid);
      put(id, 'commit', body);
      return id;
    };
    const target = (oid: string): string => {
      const o = repo.readObject(oid);
      if (o?.type !== 'tag') return commit(oid);
      const known = this.real.get(oid);
      if (known && seen.has(known)) return known;
      const m = /^object ([0-9a-f]{40})/m.exec(o.body);
      const body = enc.encode(m ? o.body.replace(m[0], `object ${target(m[1])}`) : o.body);
      const id = sha1Bytes(stored('tag', body));
      this.real.set(oid, id);
      put(id, 'tag', body);
      return id;
    };
    const refs: string[] = [];
    for (const [name, oid] of repo.branches()) refs.push(`update refs/heads/${name} ${target(oid)}`);
    for (const [name, oid] of repo.tags()) refs.push(`update refs/tags/${name} ${target(oid)}`);
    const headBranch = repo.headRef().symbolic?.replace(/^refs\/heads\//, '') ?? forge.state().defaultBranch;

    const dir = `${LOCAL}/${forge.project}.git`;
    const init = `g=${q(dir)}; [ -f "$g/HEAD" ] || git init -q --bare -b main "$g" || exit 1`;
    // The objects, in pieces that fit the lab's request size.
    let batch: string[] = [];
    let size = 0;
    const flush = async () => {
      if (!batch.length) return;
      const r = await this.exec(`${init}
while read -r oid data; do d="$g/objects/\${oid:0:2}"; mkdir -p "$d"; [ -f "$d/\${oid:2}" ] || printf %s "$data" | base64 -d > "$d/\${oid:2}" || exit 1; done`, batch.join('\n') + '\n', 120);
      if (r.exit) throw new Error(`forge ${forge.project}: ${r.err || r.out}`);
      batch = [];
      size = 0;
    };
    for (const o of objects) {
      const line = `${o.oid} ${b64(await deflate(o.data))}`;
      if (size + line.length > 600_000) await flush();
      batch.push(line);
      size += line.length + 1;
    }
    await flush();
    const r = await this.exec(`${init}
git -C "$g" for-each-ref --format='delete %(refname)' | git -C "$g" update-ref --stdin || exit 1
${refs.length ? `printf '%s\\n' ${refs.map(q).join(' ')} | git -C "$g" update-ref --stdin || exit 1` : ':'}
git -C "$g" symbolic-ref HEAD ${q(`refs/heads/${headBranch}`)}
git -C "$g" push -q --mirror --force ${q(`${FORGE_URL}/${forge.project}.git`)} 2>&1`, '', 120);
    if (r.exit) throw new Error(`forge ${forge.project}: ${r.out}${r.err}`);
    for (const o of objects) sent.add(o.oid);
  }
}
