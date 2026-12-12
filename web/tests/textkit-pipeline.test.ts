// The annotation pipeline with the real dictionaries: Az.js with OpenCorpora
// and Hunspell dictionary-ru. Every committed sample annotation must be what
// the pipeline produces from the .md source and the .rules.yaml overrides,
// so a JSON cannot drift from its source or be edited by hand.

import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { annotate, resolveAnchor, type Speller } from '../src/engine/textkit/pipeline/annotate';
import { loadMorphFrom, type AzLike, type Morph } from '../src/engine/textkit/morph';
import { HOUSE_DISABLED_RULES, houseDashes } from '../src/engine/textkit/typography';
import { SAMPLE_TEXTS, TOPIC_TEXTS } from '../src/engine/textkit/samples';

const require = createRequire(import.meta.url);
const SAMPLES = join(dirname(new URL(import.meta.url).pathname), '../src/engine/textkit/samples');
let morph: Morph;
let speller: Speller;
let typograf: { execute(s: string): string };

beforeAll(async () => {
  const az = require('az') as AzLike;
  morph = await loadMorphFrom(az, join(dirname(require.resolve('az/package.json')), 'dicts'));
  const nspell = require('nspell');
  const { default: dict } = await import('dictionary-ru');
  const spell = nspell(dict);
  speller = { correct: (w: string) => spell.correct(w) };
  const Typograf = require('typograf');
  typograf = new Typograf({ locale: ['ru', 'en-US'], disableRule: HOUSE_DISABLED_RULES });
}, 60_000);

describe('morphology', () => {
  it('parses words with lemma and grammemes and tells dictionary words from guesses', () => {
    const [p] = morph.parse('подёрнутые');
    expect(p.lemma).toBe('подёрнуть');
    expect(p.pos).toBe('PRTF');
    expect(p.gr).toContain('plur');
    expect(morph.isKnown('течение')).toBe(true);
    expect(morph.isKnown('Течение')).toBe(true);
    expect(morph.isKnown('преехал')).toBe(false);
    expect(morph.isKnown('длиным')).toBe(false);
    expect(morph.inflect('доме', 'дом', 'NOUN', ['datv'])).toBe('дому');
  });
});

describe('anchors', () => {
  it('resolve carets to offsets only when the anchor text is unique', () => {
    expect(resolveAnchor('ab, cd, ab', 'cd‸,')).toEqual([6]);
    expect(resolveAnchor('ab, cd, ab', 'ab‸')).toBeNull();
    expect(resolveAnchor('один два три', '‸два‸')).toEqual([5, 8]);
  });
});

describe('pipeline', () => {
  it('reproduces every committed sample annotation from its source', async () => {
    for (const a of [...SAMPLE_TEXTS, ...TOPIC_TEXTS]) {
      const raw = await readFile(join(SAMPLES, `${a.id}.md`), 'utf8');
      const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)!;
      const meta = YAML.parse(m[1]);
      const body = m[2].trim().normalize('NFC');
      const text = meta.typography === 'own' ? body : body.split(/\n{2,}/).map((p) => houseDashes(typograf.execute(p))).join('\n\n');
      const ov = YAML.parse(await readFile(join(SAMPLES, `${a.id}.rules.yaml`), 'utf8'));
      const { ann, report } = annotate({ id: meta.id, title: meta.title, sample: meta.sample, typography: meta.typography, source: meta.source, text }, ov, morph, speller);
      expect(report.unclassified).toEqual([]);
      expect(report.badAnchors).toEqual([]);
      expect(ann).toEqual(a);
    }
  }, 60_000);

  it('reports a mark it cannot classify and checks wrong forms against the dictionaries', () => {
    const { ann, report } = annotate(
      { id: 't', title: 't', source: { author: 'x', work: 'x', license: 'own' }, text: 'Он видел длинную дорогу, лес.' },
      {},
      morph,
      speller,
    );
    expect(report.unclassified.length + ann.punct.filter((p) => p.rule === 'punct.homogeneous').length).toBeGreaterThan(0);
    const nn = ann.candidates.find((c) => c.rule === 'orth.nn')!;
    expect(ann.text.slice(nn.s, nn.e)).toBe('длинную');
    expect(nn.wrong).toEqual(['длиную']);
    expect(ann.inserts.some((i) => i.rule === 'punct.extra.subject-predicate' && ann.text.slice(0, i.at) === 'Он')).toBe(true);
  });
});
