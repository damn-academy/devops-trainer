// The map of ideas of csintro module 23 (csintro.ideamap): the ideas stand
// in the order of time, every arrow joins two ideas of the map and appears
// in the caption of the step that draws it, every line ends with its
// summary, every dot and arrow has a card, and the question before the Baby
// is asked on the line of machines.

import { describe, expect, it } from 'vitest';
import { IDEAS, LANES, LINKS, ORDER, ideaMapScene, linkId, mapRun } from '../src/blocks/csintro/m23/models/ideamap';

describe('csintro.ideamap', () => {
  it('keeps the ideas in the order of time', () => {
    for (let i = 1; i < IDEAS.length; i++) expect(IDEAS[i].year, IDEAS[i].id).toBeGreaterThanOrEqual(IDEAS[i - 1].year);
  });

  it('joins only ideas of the map and has a card for every dot and arrow', () => {
    for (const l of LINKS) {
      expect(ORDER, linkId(l)).toContain(l.from);
      expect(ORDER, linkId(l)).toContain(l.to);
      expect(ideaMapScene.cards[linkId(l)], linkId(l)).toBeTruthy();
    }
    for (const i of IDEAS) expect(ideaMapScene.cards[i.id], i.id).toBeTruthy();
  });

  it('lights every idea of a line, draws every arrow of the line in a caption, and ends with a summary', () => {
    for (const lane of LANES) {
      const frames = mapRun({ line: lane.id });
      const own = IDEAS.filter((i) => lane.id === 'all' || i.lane === lane.id).map((i) => i.id);
      expect(frames.map((f) => f.id), lane.id).toEqual([...own.map((id) => `n-${id}`), `end-${lane.id}`]);
      const last = frames[frames.length - 1];
      for (const id of own) expect(last.state.lit, lane.id).toContain(id);
      for (const f of frames) {
        expect(f.caption.ru.length, f.id).toBeGreaterThan(40);
        expect(f.caption.en.length, f.id).toBeGreaterThan(40);
        for (const e of f.state.fresh) {
          const link = LINKS.find((l) => linkId(l) === e)!;
          expect(f.caption.ru, `${lane.id} ${f.id} ${e}`).toContain(link.what.ru);
          expect(f.caption.en, `${lane.id} ${f.id} ${e}`).toContain(link.what.en);
        }
      }
      const drawn = new Set(frames.flatMap((f) => f.state.fresh));
      for (const l of LINKS) if (own.includes(l.from) && own.includes(l.to)) expect(drawn, `${lane.id} ${linkId(l)}`).toContain(linkId(l));
    }
    // In the run of all lines every arrow is drawn once.
    const all = mapRun({ line: 'all' }).flatMap((f) => f.state.fresh);
    expect(all.sort()).toEqual(LINKS.map(linkId).sort());
  });

  it('opens on the first step of the line of machines and asks about the Baby before showing it', () => {
    const frames = mapRun({});
    expect(frames[0].id).toBe('n-babbage');
    const ask = ideaMapScene.asks![0];
    expect(frames.some((f) => ask.trigger({ kind: 'frame', id: f.id }, {}))).toBe(true);
    const before = frames[frames.findIndex((f) => f.id === 'n-baby') - 1];
    for (const id of ['z3', 'colossus', 'eniac', 'edvac']) expect(before.state.lit).toContain(id);
    expect(before.state.lit).not.toContain('baby');
  });
});
