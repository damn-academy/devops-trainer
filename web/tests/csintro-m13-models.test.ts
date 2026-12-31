// Module 13 of csintro: change, the knapsack table, the courier routes and
// the map colouring with its formula, checked on the models' logic.
import { describe, expect, it } from 'vitest';
import { bestChange, bruteForce, clashes, clauseTrue, colouringFormula, crossings, findColouring, greedyChange, knapsackPick, knapsackTable, nearestNeighbour, routeCount, tourLength, twoOpt } from '../src/blocks/csintro/m13/models/core';
import { VAN_CAP, VAN_ITEMS, greedyLoad } from '../src/blocks/csintro/m13/models/knapsack';
import { COURIER_START } from '../src/blocks/csintro/m13/models/courier';
import { DISTRICTS, GIVEN, SMALL_MAP } from '../src/blocks/csintro/m13/models/colouring';

describe('csintro m13 models', () => {
  it('greedy change loses on 1, 3, 4 and wins on 10, 5, 2, 1', () => {
    expect(greedyChange([1, 3, 4], 6)).toEqual([4, 1, 1]);
    expect(bestChange([1, 3, 4], 6)!.length).toBe(2);
    for (let a = 1; a <= 40; a++) expect(greedyChange([10, 5, 2, 1], a)!.length).toBe(bestChange([10, 5, 2, 1], a)!.length);
    expect(bestChange([1, 7, 10, 23], 280)!.length).toBe(14);
  });

  it('the van table gives 12 with oil and dishes', () => {
    expect(VAN_CAP).toBe(8);
    const t = knapsackTable(VAN_ITEMS, VAN_CAP);
    expect(t[VAN_ITEMS.length][VAN_CAP].value).toBe(12);
    const pick = knapsackPick(VAN_ITEMS, t).map((i) => VAN_ITEMS[i].en).sort();
    expect(pick).toEqual(['dishes', 'oil']);
    expect(greedyLoad(VAN_ITEMS, VAN_CAP).reduce((s, i) => s + VAN_ITEMS[i].value, 0)).toBe(11);
  });

  it('the route counts of the lessons', () => {
    expect(routeCount(5)).toBe(12);
    expect(routeCount(9)).toBe(20160);
    expect(routeCount(12)).toBe(19958400);
    expect(routeCount(13)).toBe(239500800);
  });

  it('brute force tries every route once and is never beaten by the heuristics', () => {
    const b = bruteForce(COURIER_START);
    expect(b.tried).toBe(routeCount(COURIER_START.length));
    const nn = nearestNeighbour(COURIER_START);
    expect(crossings(COURIER_START, nn).length).toBeGreaterThan(0);
    expect(tourLength(COURIER_START, nn)).toBeGreaterThan(b.length * 1.1);
    const opt = twoOpt(COURIER_START, nn);
    expect(tourLength(COURIER_START, opt)).toBeLessThanOrEqual(tourLength(COURIER_START, nn) + 1e-9);
    expect(b.length).toBeLessThanOrEqual(tourLength(COURIER_START, opt) + 1e-9);
    expect(crossings(COURIER_START, opt)).toHaveLength(0);
  });

  it('the given colouring has a clash, the search finds a proper one', () => {
    expect(DISTRICTS.g.borders).toHaveLength(23);
    expect(clashes(DISTRICTS.g, DISTRICTS.proper)).toHaveLength(0);
    expect(clashes(DISTRICTS.g, GIVEN).length).toBeGreaterThan(0);
    const f = findColouring(DISTRICTS.g, 3);
    expect(clashes(DISTRICTS.g, f.colours!)).toHaveLength(0);
    expect(findColouring(SMALL_MAP, 2).colours).toBeNull();
  });

  it('the formula of the small map has 31 clauses and is true exactly for proper colourings', () => {
    const f = colouringFormula(SMALL_MAP, 3);
    expect(f).toHaveLength(31);
    for (let code = 0; code < 81; code++) {
      const c = [0, 1, 2, 3].map((i) => Math.floor(code / 3 ** i) % 3);
      expect(f.every((cl) => clauseTrue(cl, c))).toBe(clashes(SMALL_MAP, c).length === 0);
    }
  });
});
