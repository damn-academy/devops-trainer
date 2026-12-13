// The explanations of "Kubernetes in 90 minutes": every command in the text,
// the hints and the answers explains each of its parts, every line of every
// annotated file has a note in both languages, and the lab-only commands are
// marked.
import { describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import { ANNOTATED, annotatedFile, HPA_ENABLED, KUSTOMIZATION_ENABLED, yamlLines } from '../src/engine/cloudlab/annotations';
import { explain, fullyExplained, LAB_ONLY } from '../src/engine/cloudlab/explain';
import { DUCKEATS_FILES } from '../src/engine/cloudlab/gitops/seed';
import { INTRO, PARTS } from '../src/engine/cloudlab/steps';
import { isWidget, type Block, type Text } from '../src/engine/workshop/types';

// The same test the stage uses to turn a `code` span into a clickable command.
const COMMAND = /^(kubectl|k|psql|git|flux|curl|hey|dashboard|node|nuke|cat|ls|cd|sed|mc|load|date|edit|watch|help)(?=\s|$)/;

const texts = (): Text[] => {
  const prose = (b: Block[]) => b.filter((x) => !isWidget(x)) as Text[];
  return [...prose(INTRO.body), ...PARTS.flatMap((p) => [...prose(p.body), ...p.goals.flatMap((g) => [g.hint, ...(g.answer ? [g.answer] : [])])])];
};

const commands = (): string[] => {
  const out = new Set<string>();
  for (const x of texts()) for (const lang of ['ru', 'en'] as const) {
    for (const m of t(x, lang).matchAll(/`([^`]+)`/g)) if (COMMAND.test(m[1]!)) out.add(m[1]!.replace(/<[^>]+>/g, '').trim());
  }
  return [...out];
};

describe('command explanations', () => {
  it('finds plenty of commands in the workshop', () => {
    expect(commands().length).toBeGreaterThan(60);
  });

  it('explains every part of every command in the text, hints and answers', () => {
    const missing = commands().filter((c) => !fullyExplained(c));
    expect(missing).toEqual([]);
  });

  it('gives every part a note in both languages', () => {
    for (const c of commands()) for (const tk of explain(c)!) {
      expect(tk.note.ru, `${c} / ${tk.text}`).toBeTruthy();
      expect(tk.note.en, `${c} / ${tk.text}`).toBeTruthy();
    }
  });

  it('splits a kubectl command into program, verb, kind, name and flags', () => {
    const tokens = explain('kubectl get deployment hello -o yaml')!;
    expect(tokens.map((x) => x.role)).toEqual(['program', 'verb', 'kind', 'name', 'flag', 'value']);
    expect(explain('kubectl logs duckeats-abc -n duckeats')!.map((x) => x.role).slice(0, 3)).toEqual(['program', 'verb', 'name']);
  });

  it('marks the lab commands and names their real equivalent', () => {
    expect(Object.keys(LAB_ONLY).sort()).toEqual(['dashboard', 'edit', 'load', 'node', 'nuke']);
    expect(t(LAB_ONLY.nuke!, 'en')).toMatch(/kubectl delete namespace/);
    // hey is a real tool, not a lab command.
    expect(LAB_ONLY.hey).toBeUndefined();
    expect(t(explain('hey -z 3m -q 25 -c 4 -m POST http://duckeats.duckeats.svc/orders')![0]!.note, 'en')).not.toMatch(/\blab\b/i);
  });
});

describe('annotated manifests', () => {
  it('covers the files of the workshop', () => {
    expect(Object.keys(ANNOTATED).sort()).toEqual(['app.yaml', 'backup-now.yaml', 'backup.yaml', 'db.yaml', 'deployment.yaml', 'hello.yaml', 'hpa.yaml', 'kustomization.yaml', 'namespace.yaml', 'restore.yaml', 'service.yaml']);
  });

  it('has a note in both languages for every line that is not blank', () => {
    const missing: string[] = [];
    for (const name of Object.keys(ANNOTATED)) {
      const f = annotatedFile(name);
      const lines = f.text.split('\n');
      f.notes.forEach((n, i) => {
        if (!lines[i]!.trim()) return;
        if (!n?.ru || !n?.en) missing.push(`${name}:${i + 1} ${lines[i]}`);
      });
    }
    expect(missing).toEqual([]);
  });

  it('also explains kustomization.yaml once hpa.yaml is listed', () => {
    const f = annotatedFile('kustomization.yaml', KUSTOMIZATION_ENABLED);
    f.text.split('\n').forEach((line, i) => { if (line.trim()) expect(f.notes[i], line).toBeTruthy(); });
  });

  it('shows hpa.yaml as sed leaves it', () => {
    const sed = DUCKEATS_FILES['hpa.yaml']!.split('\n').map((l) => l.replace(/^# /, '')).join('\n');
    expect(HPA_ENABLED).toBe(sed);
  });

  it('gives each line a path by kind, so the same field means the same everywhere', () => {
    const paths = yamlLines(ANNOTATED['app.yaml']!).map((l) => l.path);
    expect(paths).toContain('Deployment:spec.template.spec.containers[].image');
    expect(paths).toContain('Deployment:spec.template.spec.containers[].livenessProbe');
    expect(paths).toContain('separator');
  });
});
