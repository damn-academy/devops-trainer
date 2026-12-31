// No two catalogue models may be the same modular body: the same unit, the
// same number of units and the same assembled shape. Two packages once shipped
// the Sonobe cube, octahedron star and icosahedron ball twice, and the
// «triakis tetrahedron» of six Sonobe units, whose right-angled pyramids on
// the tetrahedron close up into the same cube. The shape is compared without
// folding anything: the assembly map places every unit, and the signature is
// the sorted distances between the outermost unit corners, scaled by their
// distance from the centroid, so a turned or resized copy matches as well.
// Different colourings of one body are one model, not two.

import { expect, it } from 'vitest';
import { loadAllModels } from '../src/engine/fold/models';
import { assemblyMap, type Vec3 } from '../src/engine/fold/polyhedra';

function signature(points: Vec3[]): string {
  const distinct: Vec3[] = [];
  for (const p of points) if (!distinct.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6)) distinct.push(p);
  const c = distinct.reduce<Vec3>((s, p) => [s[0] + p[0] / distinct.length, s[1] + p[1] / distinct.length, s[2] + p[2] / distinct.length], [0, 0, 0]);
  const r = (p: Vec3) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
  const max = Math.max(...distinct.map(r)) || 1;
  // The outermost corners carry the shape: tabs tucked into pockets lie inside the body and differ between schemes.
  const outer = distinct.filter((p) => r(p) > 0.98 * max);
  const d: string[] = [];
  for (let i = 0; i < outer.length; i++)
    for (let j = i + 1; j < outer.length; j++) d.push((Math.hypot(outer[i][0] - outer[j][0], outer[i][1] - outer[j][1], outer[i][2] - outer[j][2]) / max).toFixed(2));
  return `${outer.length}:${d.sort().join(',')}`;
}

it('has no two modular models with the same unit, unit count and assembled body', async () => {
  const models = await loadAllModels();
  const seen = new Map<string, string>();
  const clashes: string[] = [];
  let checked = 0;
  for (const m of models) {
    if (!m.units || m.catalog.hidden || m.catalog.category === 'demo' || m.catalog.category === 'exam') continue;
    const map = assemblyMap(m.units.assembly);
    const corners = map.slots.flatMap((s) => s.tris.flat());
    const key = `${m.units.unit}|${map.slots.length}|${signature(corners)}`;
    checked++;
    const other = seen.get(key);
    if (other) clashes.push(`${m.id} is the same body as ${other}`);
    else seen.set(key, m.id);
  }
  expect(checked).toBeGreaterThan(10);
  expect(clashes).toEqual([]);
});
