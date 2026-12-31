// Three-dimensional models of module 16: the rigid folding of a Miura-ori
// sheet (Miura 1985; the closed form after Schenk and Guest, "Geometry of
// Miura-folded metamaterials", PNAS 2013), the Yoshimura pattern of a
// buckled cylinder (Yoshimura 1955), kirigami pop-up cards (parallelogram
// linkages) and the rotating-squares lattice (Grima and Evans 2000).

export type V3 = [number, number, number];
export interface Quad { pts: V3[]; tone: number; tag?: string }

/**
 * A Miura sheet of `cols`×`rows` parallelograms with sides a (straight
 * creases) and b (zigzag creases) and sector angle γ, folded by θ ∈ [0, π/2]
 * (0 flat, π/2 fully folded). Every face stays a rigid parallelogram.
 */
export function miura(cols: number, rows: number, theta: number, gammaDeg = 60, a = 1, b = 1): { quads: Quad[]; footprint: number; flat: number; size: [number, number, number] } {
  const g = (gammaDeg * Math.PI) / 180;
  const H = a * Math.sin(theta) * Math.sin(g);
  const k = Math.sqrt(1 + Math.cos(theta) ** 2 * Math.tan(g) ** 2);
  const S = (b * Math.cos(theta) * Math.tan(g)) / k;
  const L = a * Math.sqrt(1 - Math.sin(theta) ** 2 * Math.sin(g) ** 2);
  const V = b / k;
  const P = (i: number, j: number): V3 => [i * S, j * L + (i % 2 ? V : 0), j % 2 ? H : 0];
  const quads: Quad[] = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) quads.push({ pts: [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], tone: (i + j) % 2 });
  const xs = quads.flatMap((q) => q.pts.map((p) => p[0])), ys = quads.flatMap((q) => q.pts.map((p) => p[1]));
  const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...ys) - Math.min(...ys);
  const flatW = cols * b * Math.sin(g), flatD = rows * a + b * Math.cos(g);
  return { quads, footprint: w * d, flat: flatW * flatD, size: [w, d, H] };
}

/** Length of every edge of the Miura sheet at θ, to show that faces do not stretch. */
export function miuraEdgeLengths(theta: number, gammaDeg = 60): number[] {
  const { quads } = miura(2, 2, theta, gammaDeg);
  const d = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  return quads.flatMap((q) => q.pts.map((p, i) => d(p, q.pts[(i + 1) % 4])));
}

/**
 * A Yoshimura cylinder: `rings` rings of n-gons of circumradius R, each ring
 * turned by π/n against the one below, joined by triangles. The natural
 * ring spacing h0 keeps every triangle's slanted side at its paper length;
 * at spacing h = h0·(1 − c) the slanted sides must shorten, which paper
 * cannot do: `strain` per triangle is (l(h) − l0)/l0.
 */
export function yoshimura(n: number, rings: number, compression: number, R = 1): { tris: { pts: V3[]; strain: number }[]; h0: number; h: number } {
  const s = 2 * R * Math.sin(Math.PI / n);
  // paper triangles are equilateral: slanted side = base
  const planar2 = 2 * R * R - 2 * R * R * Math.cos(Math.PI / n);
  const h0 = Math.sqrt(Math.max(1e-9, s * s - planar2));
  const h = h0 * (1 - compression);
  const l0 = s;
  const ring = (k: number) => Array.from({ length: n }, (_, i): V3 => {
    const a = (2 * Math.PI * i) / n + (k % 2 ? Math.PI / n : 0);
    return [R * Math.cos(a), R * Math.sin(a), k * h];
  });
  const tris: { pts: V3[]; strain: number }[] = [];
  const len = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (let k = 0; k < rings; k++) {
    const A = ring(k), B = ring(k + 1);
    for (let i = 0; i < n; i++) {
      const up = k % 2 === 0;
      const bi = i;
      const t1 = [A[i], A[(i + 1) % n], B[up ? i : (i + 1) % n]] as V3[];
      tris.push({ pts: t1, strain: (len(t1[0], t1[2]) - l0) / l0 });
      const t2 = [B[bi], B[(bi + 1) % n], A[up ? (i + 1) % n : i]] as V3[];
      tris.push({ pts: t2, strain: (len(t2[0], t2[2]) - l0) / l0 });
    }
  }
  return { tris, h0, h };
}

/**
 * A pop-up card: two halves hinged at the spine, open by φ (0 closed, π
 * flat). A strip cut between two parallel slits, with its fold at depth
 * `d` from the spine, forms a parallelogram linkage: it stays parallel to
 * each half, so it stands up as a step when the card opens and lies flat
 * when it closes. Several strips make a staircase.
 */
export function popup(phi: number, steps: { d: number; x0: number; x1: number }[], width = 2, depth = 1): Quad[] {
  const base = (u: number, x: number): V3 => [x, u, 0];
  const back = (u: number, x: number): V3 => [x, -u * Math.cos(phi), u * Math.sin(phi)];
  const quads: Quad[] = [];
  // the halves, with the strips' openings cut out (drawn as separate quads around them)
  const xs = [0, ...steps.flatMap((s) => [s.x0, s.x1]), width].sort((a, b) => a - b);
  for (let k = 0; k + 1 < xs.length; k++) {
    const x0 = xs[k], x1 = xs[k + 1];
    const s = steps.find((q) => Math.abs(q.x0 - x0) < 1e-9 && Math.abs(q.x1 - x1) < 1e-9);
    const d = s ? s.d : 0;
    quads.push({ pts: [base(d, x0), base(depth, x0), base(depth, x1), base(d, x1)], tone: 0, tag: 'base' });
    quads.push({ pts: [back(d, x0), back(depth, x0), back(depth, x1), back(d, x1)], tone: 0, tag: 'back' });
    if (s) {
      // strip: from the base at depth d up parallel to the back half to C, then parallel to the base to the back half at depth d
      const A0 = base(d, x0), B0 = back(d, x0);
      const C0: V3 = [x0, A0[1] + B0[1], A0[2] + B0[2]];
      const A1 = base(d, x1), B1 = back(d, x1);
      const C1: V3 = [x1, A1[1] + B1[1], A1[2] + B1[2]];
      quads.push({ pts: [A0, C0, C1, A1], tone: 1, tag: 'riser' });
      quads.push({ pts: [C0, B0, B1, C1], tone: 1, tag: 'tread' });
    }
  }
  return quads;
}

/** A strip stops the card from closing flat when it sticks out past the edge of the card: d > depth/2 means the folded step pokes out. */
export function popupBlocks(steps: { d: number }[], depth = 1): boolean[] {
  return steps.map((s) => s.d > depth / 2 + 1e-9);
}

/**
 * The rotating-squares lattice: an n×n grid of unit squares joined at
 * corners, each turned by ±α alternately. The lattice grows in both
 * directions at once (a negative Poisson ratio): side = n·(cos α + sin α).
 */
export function rotatingSquares(n: number, alphaDeg: number): { squares: { pts: [number, number][]; sign: 1 | -1 }[]; size: number } {
  const a = (alphaDeg * Math.PI) / 180;
  const pitch = Math.cos(a) + Math.sin(a);
  const squares: { pts: [number, number][]; sign: 1 | -1 }[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const sign: 1 | -1 = (i + j) % 2 ? 1 : -1;
      const cx = i * pitch, cy = j * pitch;
      const pts: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => {
        const c = Math.cos(sign * a), s = Math.sin(sign * a);
        return [cx + x * c - y * s, cy + x * s + y * c];
      });
      squares.push({ pts, sign });
    }
  return { squares, size: n * pitch };
}
