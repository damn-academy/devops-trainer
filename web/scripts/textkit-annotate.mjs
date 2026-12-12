#!/usr/bin/env node
// Annotation pipeline of engine/textkit (README "The annotation pipeline").
// For every clean text src/engine/textkit/samples/<id>.md (or the files given
// as arguments) it applies the house typography (typograf), annotates the
// text (Az.js morphology, rule codes of punctuation, spelling and grammar
// candidates checked with Hunspell dictionary-ru) using <id>.rules.yaml
// overrides, and writes <id>.json next to it. It prints a report and exits
// with 1 when a mark has no rule code or an override anchor is wrong.
//
//   node scripts/textkit-annotate.mjs            # all samples
//   node scripts/textkit-annotate.mjs --check    # fail if a JSON is out of date
//
// Heavy (11 MB of dictionaries): run it in the build pod, not on a laptop.

import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import YAML from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));
const check = process.argv.includes('--check');
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const dir = join(root, 'src/engine/textkit/samples');

const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
let failed = false;
try {
  const { annotate } = await server.ssrLoadModule('/src/engine/textkit/pipeline/annotate.ts');
  const { loadMorphFrom } = await server.ssrLoadModule('/src/engine/textkit/morph.ts');
  const { HOUSE_DISABLED_RULES, houseDashes } = await server.ssrLoadModule('/src/engine/textkit/typography.ts');
  const Az = require('az');
  const morph = await loadMorphFrom(Az, join(dirname(require.resolve('az/package.json')), 'dicts'));
  const nspell = require('nspell');
  const { default: dict } = await import('dictionary-ru');
  const spell = nspell(dict);
  const Typograf = require('typograf');
  const typograf = new Typograf({ locale: ['ru', 'en-US'], disableRule: HOUSE_DISABLED_RULES });

  const list = files.length ? files : (await readdir(dir)).filter((f) => f.endsWith('.md')).map((f) => join(dir, f));
  for (const file of list) {
    const raw = await readFile(file, 'utf8');
    const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
    if (!m) throw new Error(`${file}: no front matter`);
    const meta = YAML.parse(m[1]);
    const body = m[2].trim().normalize('NFC');
    // A text that teaches typography keeps its own: it is the reference of the trainer.
    const text = meta.typography === 'own' ? body : body.split(/\n{2,}/).map((p) => houseDashes(typograf.execute(p))).join('\n\n');
    const changed = [];
    for (let i = 0, j = 0; i < body.length || j < text.length; i++, j++) {
      if (body[i] === text[j]) continue;
      if (/\s/u.test(body[i] ?? '') && /\s/u.test(text[j] ?? '')) continue;
      changed.push(`typograf changed "${body.slice(Math.max(0, i - 20), i + 20)}" to "${text.slice(Math.max(0, j - 20), j + 20)}"`);
      break;
    }
    const ovFile = file.replace(/\.md$/, '.rules.yaml');
    const ov = await readFile(ovFile, 'utf8').then((s) => YAML.parse(s) ?? {}, () => ({}));
    const { ann, report } = annotate({ id: meta.id, title: meta.title, sample: meta.sample, typography: meta.typography, source: meta.source, text }, ov, morph, { correct: (w) => spell.correct(w) });
    const json = serialize(ann);
    const out = file.replace(/\.md$/, '.json');
    console.log(`\n# ${basename(file)}: ${ann.words.length} words, ${ann.punct.length} marks, ${ann.candidates.length} candidates, ${ann.inserts.length} insertion sites`);
    console.log('  rules:', Object.entries(report.counts).map(([k, v]) => `${k} ${v}`).join(', '));
    for (const c of changed) console.log('  TYPOGRAPHY:', c);
    for (const u of report.unclassified) console.log('  NO RULE:', u);
    for (const b of report.badAnchors) console.log('  BAD ANCHOR:', b);
    if (report.unknownWords.length) console.log('  unknown to Hunspell and Az.js:', [...new Set(report.unknownWords)].join(', '));
    if (changed.length || report.unclassified.length || report.badAnchors.length) failed = true;
    if (check) {
      const old = await readFile(out, 'utf8').catch(() => '');
      if (old !== json) {
        console.log(`  OUT OF DATE: ${basename(out)}`);
        failed = true;
      }
    } else await writeFile(out, json);
  }
} finally {
  await server.close();
}
process.exit(failed ? 1 : 0);

/** Pretty enough to review in a diff: one line per word, mark and candidate. */
function serialize(ann) {
  const lines = (arr) => (arr.length ? `[\n${arr.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]` : '[]');
  const head = { ...ann };
  for (const k of ['words', 'punct', 'candidates', 'inserts', 'fragile']) delete head[k];
  const top = Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  const rest = ['words', 'punct', 'candidates', 'inserts', 'fragile'].map((k) => `  ${JSON.stringify(k)}: ${lines(ann[k])}`);
  return `{\n${[...top, ...rest].join(',\n')}\n}\n`;
}
