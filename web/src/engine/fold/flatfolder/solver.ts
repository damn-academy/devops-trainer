// @ts-nocheck — ported verbatim from JavaScript; the typed boundary is ./index.ts.
// Ported from Flat-Folder by Jason S. Ku, https://github.com/origamimagiro/flat-folder
// (commit d50004815fb738d009e5b87b2307fbaefa717ef0), MIT License,
// Copyright (c) 2022 Jason S. Ku. The full notice is in ./LICENSE.txt.
// Changes: ES module imports for TypeScript, logging (note.js) replaced by a
// no-op, and the fixes marked "port:".

import { M } from "./math";
import { NOTE } from "./note";
import { CON } from "./constraints";
import { X } from "./conversion";

const flip = [[0, 1, 2], [0, 2, 1]];

// port: decoded constraint lists by the variable's constraint object (see unpack_cons).
const DECODED = new WeakMap();
// port: CON.implied as arrays indexed by the configuration read as a base-3 number
// (digit i is the assignment of pair i), built once per type.
const IMPLIED = [];
const impliedTable = (type) => {
    let T = IMPLIED[type];
    if (T === undefined) {
        T = new Array(3 ** CON.valid[type][0].length).fill(undefined);
        for (const [k, v] of CON.implied[type]) {
            let code = 0;
            for (let i = k.length - 1; i >= 0; i--) { code = code * 3 + (k.charCodeAt(i) - 48); }
            T[code] = v;
        }
        IMPLIED[type] = T;
    }
    return T;
};

// port: variable indices and flips of the pairs of a constraint array (see infer).
const INFER_PAIRS = new WeakMap();

// port: transitivity triples by face pair, per overlay (keyed by its faces-to-cells array).
const TRANS = new WeakMap();

// port: failed propagations the fixed-order search may spend on one group before the dynamic
// search takes over. The models in the catalogue need at most a handful (4 on a group of 396
// variables), so this leaves room; a search that backtracks further is handed over.
const GUESS_BUDGET = (n) => 8 + Math.ceil(n / 500);

// port: variable indices by a numeric key (lo * 2^16 + hi), built once per map,
// so the hot loops do not build a string for every face pair.
const NUM = new WeakMap();
const numIndex = (BI) => {
    let N = NUM.get(BI);
    if (N === undefined) {
        N = new Map();
        let ok = true;
        for (const [k, i] of BI) {
            const P = M.decode(k);
            if (P.length != 2 || P[0] >= 0x10000 || P[1] >= 0x10000) { ok = false; break; }
            N.set(P[0] * 0x10000 + P[1], i);
        }
        if (!ok) { N = null; }
        NUM.set(BI, N);
    }
    return N;
};
const pairIndex = (BI, x, y) => {
    const N = numIndex(BI);
    if (N === null) { return BI.get(M.encode_order_pair([x, y])); }
    return (x < y) ? N.get(x * 0x10000 + y) : N.get(y * 0x10000 + x);
};

// port: the transitivity constraint of a face triple without building arrays. The pairs are read
// in the cycle (a, b), (b, c), (c, a): two that agree force the third to the other value, and
// three that agree are a conflict. Returns CON.state.conflict, CON.state.alive (nothing new) or
// an array [bi, value] of the one inferred pair.
const TRANS_OUT = [0, 0];
// port: variable indices in a dense face-by-face table (index + 1, 0 for no variable), built once
// per map for up to 2048 faces; the transitivity loop reads three of them per triple.
const DENSE = new WeakMap();
const denseIndex = (BI) => {
    let D = DENSE.get(BI);
    if (D === undefined) {
        D = null;
        let n = 0, ok = true;
        const P = [];
        for (const [k, i] of BI) {
            const p = M.decode(k);
            if (p.length != 2) { ok = false; break; }
            P.push(p[0], p[1], i);
            n = Math.max(n, p[0] + 1, p[1] + 1);
        }
        if (ok && n <= 2048) {
            const T = new Int32Array(n * n);
            for (let j = 0; j < P.length; j += 3) {
                T[P[j] * n + P[j + 1]] = P[j + 2] + 1;
                T[P[j + 1] * n + P[j]] = P[j + 2] + 1;
            }
            D = { n, T };
        }
        DENSE.set(BI, D);
    }
    return D;
};
const transIdx = (N, BI, x, y) => {
    if (N.D !== null) { const v = N.D.T[x * N.D.n + y]; return v === 0 ? undefined : v - 1; }
    return (N.N === null) ? BI.get(M.encode_order_pair([x, y])) : (x < y ? N.N.get(x * 0x10000 + y) : N.N.get(y * 0x10000 + x));
};
const TIDX = new WeakMap();
const transIndex = (BI) => {
    let t = TIDX.get(BI);
    if (t === undefined) { t = { D: denseIndex(BI), N: numIndex(BI) }; TIDX.set(BI, t); }
    return t;
};
const transInfer = (a, b, c, BI, BA, N, iab) => {
    const ibc = transIdx(N, BI, b, c), ica = transIdx(N, BI, c, a);
    const vab = flip[+(b < a)][BA[iab]], vbc = flip[+(c < b)][BA[ibc]], vca = flip[+(a < c)][BA[ica]];
    let bi = -1, want = 0, x = 0, y = 0;
    if (vab != 0 && vab == vbc) {
        if (vca == vab) { return CON.state.conflict; }
        if (vca == 0) { bi = ica; want = 3 - vab; x = c; y = a; }
    } else if (vbc != 0 && vbc == vca) {
        if (vab == 0) { bi = iab; want = 3 - vbc; x = a; y = b; }
    } else if (vca != 0 && vca == vab) {
        if (vbc == 0) { bi = ibc; want = 3 - vca; x = b; y = c; }
    }
    if (bi < 0) { return CON.state.alive; }
    TRANS_OUT[0] = bi;
    TRANS_OUT[1] = flip[+(y < x)][want];
    return TRANS_OUT;
};

export const SOLVER = {    // STATE SOLVER
    infer: (type, F, BI, BA) => {
        // In: type | constraint type
        //        F | array of constraint face indices
        //       BI | map from variable keys to indices
        //       BA | array of variable assignments
        // Out:   I | false if BA conflicts with T, else array of pairs [i, a]
        //          | where a is assignment inferred for variable at index i
        // port: the configuration is read as a base-3 number into a dense table
        // instead of a string key, and the numeric pair index is fetched once.
        if (type != CON.T.transitivity) {
            // port: the variable index and flip of each pair of a constraint, read once per
            // constraint array (they are fixed for one solve) instead of on every visit.
            let P = INFER_PAIRS.get(F);
            if (P === undefined) {
                const pairs = CON.type_F_2_pairs(type, F);
                P = { bi: pairs.map(([x, y]) => pairIndex(BI, x, y)), fl: pairs.map(([x, y]) => +(y < x)) };
                INFER_PAIRS.set(F, P);
            }
            const pb = P.bi, pf = P.fl;
            let code = 0;
            for (let i = pb.length - 1; i >= 0; i--) { code = code * 3 + flip[pf[i]][BA[pb[i]]]; }
            const I = impliedTable(type)[code];
            if (!Array.isArray(I)) { return I; }
            return I.map(([i, a]) => [pb[i], flip[pf[i]][a]]);
        }
        const pairs = CON.type_F_2_pairs(type, F);
        const N = numIndex(BI);
        let code = 0;
        for (let i = pairs.length - 1; i >= 0; i--) {
            const x = pairs[i][0], y = pairs[i][1];
            const bi = (N === null) ? BI.get(M.encode_order_pair([x, y])) : (x < y ? N.get(x * 0x10000 + y) : N.get(y * 0x10000 + x));
            code = code * 3 + flip[+(y < x)][BA[bi]];
        }
        const I = impliedTable(type)[code];
        if (!Array.isArray(I)) { return I; } // I in [0, 1, 2]
        return I.map(([i, a]) => {      // flip infered orders as necessary
            const [x, y] = pairs[i];
            const bi = pairIndex(BI, x, y);
            return [bi, flip[+(y < x)][a]];
        });
    },
    propagate: (bi, a, BI, BF, BT, BA, FC, CF, CC) => {
        // In:  bi | variable index to be assigned
        //       a | proposed assignment
        //      BI | map from variable keys to indices
        //      BF | array of variable keys
        //      BT | array of variable constraints
        //      BA | array of variable assignments
        //      FC | faces 2 cells
        //      CF | cells 2 faces
        // Out:  B | array of variable indices assigned after assigning a to i
        //         | if assigning i to a impossible, returns empty array
        const B = [bi];
        BA[bi] = a;
        let idx = 0;
        while (idx < B.length) {  // BFS
            const i = B[idx];
            const [f1, f2] = M.decode(BF[i]);
            const C = BT[i];
            for (const type of CON.types) {
                if (type == CON.T.transitivity) {
                    // port: the transitivity triples without copying them (see transInfer).
                    const L3 = SOLVER.trans_list(f1, f2, FC, CF, CC);
                    const N3 = transIndex(BI);
                    if (N3.D !== null) {
                        // port: transInfer inlined over the dense index, the same cases in the same
                        // order; (f1, f2) is assigned, so the case that infers it never applies.
                        const T = N3.D.T, nD = N3.D.n, rb = f2 * nD;
                        const vab = flip[+(f2 < f1)][BA[i]];
                        for (let ci = 0; ci < L3.length; ci++) {
                            const f3 = L3[ci];
                            const tb = T[rb + f3], tc = T[f3 * nD + f1];
                            const ibc = tb === 0 ? undefined : tb - 1, ica = tc === 0 ? undefined : tc - 1;
                            const vbc = flip[+(f3 < f2)][BA[ibc]], vca = flip[+(f1 < f3)][BA[ica]];
                            let j = -1, v = 0;
                            if (vab != 0 && vab == vbc) {
                                if (vca == vab) { for (const k of B) { BA[k] = 0; } return []; }
                                if (vca == 0) { j = ica; v = flip[+(f1 < f3)][3 - vab]; }
                            } else if (vbc != 0 && vbc == vca) {
                                if (vab == 0) { j = i; v = flip[+(f2 < f1)][3 - vbc]; }
                            } else if (vca != 0 && vca == vab) {
                                if (vbc == 0) { j = ibc; v = flip[+(f3 < f2)][3 - vca]; }
                            }
                            if (j < 0) { continue; }
                            if (BA[j] == 0) { B.push(j); BA[j] = v; }
                            else if (BA[j] != v) { for (const k of B) { BA[k] = 0; } return []; }
                        }
                        continue;
                    }
                    for (let ci = 0; ci < L3.length; ci++) {
                        const I = transInfer(f1, f2, L3[ci], BI, BA, N3, i);
                        if (I == CON.state.conflict) {
                            for (const j of B) { BA[j] = 0; }
                            return [];
                        }
                        if (I == CON.state.alive) { continue; }
                        const j = I[0], v = I[1];
                        if (BA[j] == 0) { B.push(j); BA[j] = v; }
                        else if (BA[j] != v) { for (const k of B) { BA[k] = 0; } return []; }
                    }
                    continue;
                }
                const TF = SOLVER.unpack_cons(C, type, f1, f2, FC, CF, CC);
                for (const F of TF) {
                    const I = SOLVER.infer(type, F, BI, BA);
                    if (I == CON.state.conflict) {
                        for (const j of B) { BA[j] = 0; }
                        return [];
                    }
                    if (!Array.isArray(I)) { continue; }
                    for (const [j, s] of I) {
                        if (BA[j] == 0) {
                            B.push(j);
                            BA[j] = s;
                        } else {
                            if (BA[j] != s) {   // port: the original assigned to a const here;
                                for (const k of B) { BA[k] = 0; }   // a contradiction is a conflict
                                return [];
                            }
                        }
                    }
                }
                if (type == CON.T.transitivity) { TF.length = 0; }
            }
            ++idx;
        }
        return B;
    },
    get_components: (BI, BF, BT, BA, FC, CF, CC, trans_count) => {
        const B0 = BA.map((_, i) => i).filter(i => BA[i] != 0);
        const T3 = [0, 0, 0];
        const N3 = transIndex(BI);
        const TT = impliedTable(CON.T.transitivity);
        const GB = [];
        const seen = new Set();
        NOTE.start_check("variable", BF);
        for (const [bi, a] of BA.entries()) {
            if (!seen.has(bi) && (a == 0)) {
                const stack = [bi]; // DS for connected component
                seen.add(bi);
                let si = 0;
                while (si < stack.length) {
                    const bi_ = stack[si];
                    const C = BT[bi_];
                    const [f1, f2] = M.decode(BF[bi_]);
                    for (const type of CON.types) {
                        if (type == CON.T.transitivity) {
                            // port: the triples read from trans_list into one reused array.
                            // The pairs (f1, f2), (f2, f3), (f3, f1) as in infer, read from the dense index.
                            const L3 = SOLVER.trans_list(f1, f2, FC, CF, CC, trans_count);
                            for (let ci = 0; ci < L3.length; ci++) {
                                const f3 = L3[ci];
                                T3[0] = transIdx(N3, BI, f1, f2); T3[1] = transIdx(N3, BI, f2, f3); T3[2] = transIdx(N3, BI, f3, f1);
                                const code = (flip[+(f1 < f3)][BA[T3[2]]] * 3 + flip[+(f3 < f2)][BA[T3[1]]]) * 3 + flip[+(f2 < f1)][BA[T3[0]]];
                                if (TT[code] == CON.state.dead) { continue; }
                                for (let q = 0; q < 3; q++) {
                                    const bi__ = T3[q];
                                    if (!seen.has(bi__) && (BA[bi__] == 0)) {
                                        stack.push(bi__);
                                        seen.add(bi__);
                                    }
                                }
                            }
                            continue;
                        }
                        const TF = SOLVER.unpack_cons(C, type, f1, f2,
                            FC, CF, CC, trans_count);
                        for (const F of TF) {
                            const I = SOLVER.infer(type, F, BI, BA);
                            if (I == CON.state.dead) { continue; }
                            const vars = CON.type_F_2_pairs(type, F);
                            for (const p of vars) {
                                const bi__ = pairIndex(BI, p[0], p[1]);
                                if (!seen.has(bi__) && (BA[bi__] == 0)) {
                                    stack.push(bi__);
                                    seen.add(bi__);
                                }
                                NOTE.check(seen.size);
                            }
                        }
                    }
                    ++si;
                }
                GB.push(stack);
            }
        }
        GB.sort((A, B) => A.length - B.length);
        GB.unshift(B0);
        return GB;
    },
    unpack_cons: (C, type, f1, f2, FC, CF, CC, trans_count) => {
        if (type != CON.T.transitivity) {
            // port: decoded once per constraint list, so the face arrays keep their identity
            // are not rebuilt on every visit.
            let D = DECODED.get(C);
            if (D === undefined) { D = []; DECODED.set(C, D); }
            let out = D[type];
            if (out === undefined) { out = C[type].map(k => M.decode(k)); D[type] = out; }
            return out;
        }
        // port: the transitivity triples of a face pair, as fresh arrays (callers clear the
        // returned array after reading it).
        return SOLVER.trans_list(f1, f2, FC, CF, CC, trans_count).map(f3 => [f1, f2, f3]);
    },
    // port: the third faces of the transitivity triples of a face pair, computed once per solve.
    trans_list: (f1, f2, FC, CF, CC, trans_count) => {
        let T = TRANS.get(FC);
        if (T === undefined) { T = new Map(); TRANS.set(FC, T); }
        const key = f1 * 0x10000 + f2;
        let out = T.get(key);
        if (out === undefined) {
            out = X.FC_CF_CC_Bf_2_Bt3(FC, CF, CC, [f1, f2], trans_count);
            T.set(key, out);
        }
        return out;
    },
    guess_vars: (G, BI, BF, BT, BA, FC, CF, CC, lim, pref, budget = Infinity) => {
        const first = (bi) => (pref ? (pref(bi) || 1) : 1);   // port: preferred value tried first
        const guesses = [];
        let spent = 0;   // port: failed propagations so far; past the budget the search gives up (returns null)
        const A = [];
        const sol = G.map(() => 0);
        let idx = 0;
        let backtracking = false;
        NOTE.start_check("state"); // at start of loop, idx is an index of G
        while (true) {             // if backtracking, idx after the last guess
            NOTE.check(A.length);  //            else, idx to guess next
            if (spent > budget) {
                for (const g of guesses) { for (const i of g) { BA[i] = 0; } }
                return null;
            }
            // port: removed an O(n^2) debug assertion that ran on every iteration
            if (backtracking) {
                if (guesses.length == 0) {
                    break;
                }
                const guess = guesses.pop();
                const a = BA[guess[0]];
                while (G[idx] != guess[0]) {
                    idx--;
                    if (idx < 0) { debugger; }
                }
                for (const i of guess) {
                    BA[i] = 0;
                }
                if (a == first(G[idx])) {
                    const B = SOLVER.propagate(G[idx], 3 - a, BI, BF, BT, BA, FC, CF, CC);
                    if (B.length > 0) {
                        guesses.push(B);
                        backtracking = false;
                        idx++;
                    } else {
                        ++spent;
                        guesses.push([G[idx]]);
                        BA[G[idx]] = 3 - a;
                    }
                }
            } else {
                if (idx == G.length) {
                    for (const [i, gi] of G.entries()) {
                        sol[i] = BA[gi];
                    }
                    A.push(M.bit_encode(sol));
                    if (A.length >= lim) {
                        return A;
                    }
                    backtracking = true;
                } else {
                    if (BA[G[idx]] == 0) { // variable not yet set
                        const a0 = first(G[idx]);
                        const B = SOLVER.propagate(G[idx], a0, BI, BF, BT, BA, FC, CF, CC);
                        if (B.length > 0) {
                            guesses.push(B);
                        } else {
                            ++spent;
                            guesses.push([G[idx]]);
                            BA[G[idx]] = a0;
                            backtracking = true;
                        }
                    }
                    idx++;
                }
            }
        }
        return A;
    },
    // port: an engine addition (not in Flat-Folder). Depth-first search for one solution that
    // picks, at each step, the unassigned variable with the most assigned neighbours over the
    // constraints, weighted by how often it failed (dom/wdeg); restarts with a growing limit
    // keep the failure weights. Returns [] when the group has no solution.
    guess_dynamic: (G, BI, BF, BT, BA, FC, CF, CC, pref, hint) => {
        const first = (bi) => (pref && pref(bi)) || (hint && hint(bi)) || 1;
        // port: the variables of the group by their position in G, with the neighbours of each in
        // one flat list (offsets NO, positions NL) and the counters in typed arrays; the
        // transitivity triples are read from trans_list without building an array per triple.
        // The picks, and so the solution, are the same as with sets and maps.
        const n = G.length;
        const TN = transIndex(BI);
        const loc = new Int32Array(BF.length).fill(-1);
        for (let k = 0; k < n; k++) { loc[G[k]] = k; }
        const stamp = new Int32Array(n).fill(-1);
        const NO = new Int32Array(n + 1);
        let NL = new Int32Array(Math.max(16, n * 8));
        let nl = 0;
        const add = (k, j) => {
            if (j === undefined) { return; }
            const lj = loc[j];
            if (lj < 0 || lj === k || stamp[lj] === k) { return; }
            stamp[lj] = k;
            if (nl === NL.length) { const T = new Int32Array(NL.length * 2); T.set(NL); NL = T; }
            NL[nl++] = lj;
        };
        for (let k = 0; k < n; k++) {
            const bi = G[k];
            NO[k] = nl;
            const [f1, f2] = M.decode(BF[bi]);
            const C = BT[bi];
            for (const type of CON.types) {
                if (type == CON.T.transitivity) {
                    // the pairs of the triple (f1, f2, f3) are (f1, f2) itself, (f2, f3) and (f3, f1)
                    const L3 = SOLVER.trans_list(f1, f2, FC, CF, CC);
                    for (let ci = 0; ci < L3.length; ci++) {
                        add(k, transIdx(TN, BI, f2, L3[ci]));
                        add(k, transIdx(TN, BI, L3[ci], f1));
                    }
                    continue;
                }
                for (const F of SOLVER.unpack_cons(C, type, f1, f2, FC, CF, CC)) {
                    for (const p of CON.type_F_2_pairs(type, F)) { add(k, pairIndex(BI, p[0], p[1])); }
                }
            }
        }
        NO[n] = nl;
        const nAssigned = new Int32Array(n);
        const wdeg = new Int32Array(n);
        const hasPref = new Uint8Array(n);
        if (pref) { for (let k = 0; k < n; k++) { hasPref[k] = pref(G[k]) ? 1 : 0; } }
        const mark = (B, d) => {
            for (const j of B) {
                const lj = loc[j];
                if (lj < 0) { continue; }
                for (let q = NO[lj], e = NO[lj + 1]; q < e; q++) { nAssigned[NL[q]] += d; }
            }
        };
        for (const bi of G) { if (BA[bi] != 0) { mark([bi], 1); } }
        const pick = () => {
            let best = -1, score = -1;
            for (let k = 0; k < n; k++) {
                if (BA[G[k]] != 0) { continue; }
                const sc = hasPref[k] * 1e9 + wdeg[k] * 1e3 + nAssigned[k];
                if (sc > score) { score = sc; best = G[k]; }
            }
            return best;
        };
        const fail = (bi) => { wdeg[loc[bi]]++; };
        const assign = (bi, a) => {
            const B = SOLVER.propagate(bi, a, BI, BF, BT, BA, FC, CF, CC);
            if (B.length > 0) { mark(B, 1); }
            return B;
        };
        const undo = (B) => { mark(B, -1); for (const j of B) { BA[j] = 0; } };
        let limit = 64;
        for (let restart = 0; restart < 60; restart++, limit = Math.ceil(limit * 1.5)) {
            const stack = [];   // frames [bi, value, second, B]
            let fails = 0;
            let done = false, exhausted = false;
            while (!done) {
                const v = pick();
                if (v < 0) { done = true; break; }
                const a0 = first(v);
                let B = assign(v, a0);
                if (B.length > 0) { stack.push([v, a0, false, B]); continue; }
                B = assign(v, 3 - a0);
                if (B.length > 0) { stack.push([v, 3 - a0, true, B]); continue; }
                fail(v);
                // Backtrack to the most recent frame with an untried value.
                let resumed = false;
                while (stack.length > 0) {
                    const [u, a, second, Bu] = stack.pop();
                    undo(Bu);
                    if (second) { continue; }
                    if (++fails > limit) { break; }
                    const B2 = assign(u, 3 - a);
                    if (B2.length > 0) { stack.push([u, 3 - a, true, B2]); resumed = true; break; }
                    fail(u);
                }
                if (!resumed) {
                    if (fails > limit) { for (const [, , , Bu] of stack) { undo(Bu); } stack.length = 0; break; }
                    exhausted = true;
                    break;
                }
            }
            if (done) {
                return [M.bit_encode(G.map((bi) => BA[bi]))];
            }
            if (exhausted) { return []; }
        }
        return [];
    },
    EF_EA_Ff_BF_BI_2_BA0: (EF, EA, Ff, BF, BI) => {
        const BA0 = BF.map(() => 0);
        for (const [i, a] of EA.entries()) {
            if ((a == "M") || (a == "V")) {
                const k = M.encode_order_pair(EF[i]);
                const [f1, f2] = M.decode(k);
                const o = ((!Ff[f1] && (a == "M")) ||
                            (Ff[f1] && (a == "V"))) ? 2 : 1;
                BA0[BI.get(k)] = o;
            }
        }
        return BA0;
    },
    // port: `seeds` (an engine addition) lists the variables whose constraints the first round
    // reads; without it every assigned variable is read. An incremental solve passes the pairs
    // it left free: the constraints among fixed pairs only are known to hold and are skipped.
    initial_assignment: (BA, BF, BT, BI, FC, CF, CC, trans_count, seeds) => {
        const BP = BA.map(() => undefined);
        let level = new Map(), new_level = new Map();
        for (const [i, a] of BA.entries()) {
            if (a != 0) { BP[i] = []; if (!seeds) { level.set(i, a); } }
        }
        if (seeds) { for (const i of seeds) { level.set(i, BA[i]); } }
        let count = 0, depth = 0;
        NOTE.start_check("variable", BA);
        while (level.size > 0) {
            NOTE.log(`   - ${level.size} orders assigned at depth ${depth}`);
            for (const [i, a] of level) { if (a != 0) { BA[i] = a; } }
            new_level.clear();
            for (const [i, a] of level) {
                NOTE.check(count);
                ++count;
                const [f1, f2] = M.decode(BF[i]);
                const C = BT[i];
                for (const type of CON.types) {
                    if (type == CON.T.transitivity) {
                        // port: the transitivity triples without copying them (see transInfer).
                        const L3 = SOLVER.trans_list(f1, f2, FC, CF, CC, trans_count);
                        const N3 = transIndex(BI);
                        for (let ci = 0; ci < L3.length; ci++) {
                            const I = transInfer(f1, f2, L3[ci], BI, BA, N3, i);
                            if (I == CON.state.conflict) {
                                const E = SOLVER.error_faces(type, [f1, f2, L3[ci]], BF, BT, BI, BA, BP, FC, CF, CC);
                                return [type, [f1, f2, L3[ci]], E];
                            }
                            if (I == CON.state.alive) { continue; }
                            const i_ = I[0], a_ = I[1];
                            const a__ = new_level.get(i_);
                            if (a__ == undefined) {
                                BP[i_] = [type, i, ci];
                                new_level.set(i_, a_);
                            } else if (a_ != a__) {
                                const E = SOLVER.error_faces(type, [f1, f2, L3[ci]], BF, BT, BI, BA, BP, FC, CF, CC);
                                return [type, [f1, f2, L3[ci]], E];
                            }
                        }
                        continue;
                    }
                    const TF = SOLVER.unpack_cons(C, type, f1, f2,
                        FC, CF, CC, trans_count);
                    for (const [ci, F] of TF.entries()) {
                        const I = SOLVER.infer(type, F, BI, BA);
                        if (I == CON.state.conflict) {
                            const E = SOLVER.error_faces(type, F, BF, BT, BI, BA, BP, FC, CF, CC);
                            return [type, F, E]; // constraint unsatisfiable
                        }
                        if (I == CON.state.alive) { continue; }
                        if (I == CON.state.dead) { continue; }
                        for (const [i_, a_] of I) {
                            const a__ = new_level.get(i_);
                            if (a__ == undefined) {
                                BP[i_] = [type, i, ci];
                                new_level.set(i_, a_);
                            } else if (a_ != a__) {
                                const E = SOLVER.error_faces(type, F, BF, BT, BI, BA, BP, FC, CF, CC);
                                return [type, F, E]; // constraint unsatisfiable
                            }
                        }
                    }
                    if (type == CON.T.transitivity) { TF.length = 0; }
                }
            }
            [level, new_level] = [new_level, level];
            ++depth;
        }
        return BA;
    },
    solve: (BI, BF, BT, BA, GB, FC, CF, CC, lim, pref, hint) => {
        // In:   BI | map from variable keys to indices
        //       BF | array for each variable: key
        //       BT | array for each variable: constraints
        //       BA | array for each variable: known assignment
        //       GB | array for each independent group:
        //          |   array of variables in group
        //       FC | faces 2 cells
        //       CF | cells 2 faces
        //      lim | upper limit on # solutions to return per group
        // Out:  GA | array for each independent group:
        //          |   array of valid assignments:  (max length lim)
        //          |     array for each variable in group: an assignment
        //          | returns index of an unsatisfiable group if no solutions found
        const B0 = BA.map((_, i) => i).filter(i => BA[i] != 0);
        const GA = [[M.bit_encode(B0.map(i => BA[i]))]];
        for (const [i, B] of GB.entries()) {
            if (i == 0) { continue; }
            NOTE.time(`Solving component ${i}/${GB.length - 1} with size ${B.length}`);
            // port: variables with a preference are guessed first, so that a default guess for an
            // unpreferred pair cannot force a preferred pair the wrong way through propagation.
            if (pref) {
                const has = new Map(B.map(bi => [bi, pref(bi) ? 0 : 1]));
                B.sort((a, b) => has.get(a) - has.get(b));
            }
            // port: the chronological search in a fixed order is tried first with a budget, so
            // every pattern it solves quickly keeps its result; past the budget a search that
            // picks the most constrained variable next finishes large unassigned patterns.
            let A = SOLVER.guess_vars(B, BI, BF, BT, BA, FC, CF, CC, lim, pref, GUESS_BUDGET(B.length));
            if (A === null) { A = SOLVER.guess_dynamic(B, BI, BF, BT, BA, FC, CF, CC, pref, hint); }
            NOTE.count(A.length, "assignments");
            if (A.length == 0) { return i; }
            GA.push(A);
        }
        return GA;
    },
    error_faces: (type, F, BF, BT, BI, BA, BP, FC, CF, CC) => {
        const vars = [];
        for (const pair of CON.type_F_2_pairs(type, F)) {
            vars.push(BI.get(M.encode_order_pair(pair)));
        }
        const seen = new Set();
        while (vars.length > 0) {
            const i = vars.pop();
            if (i == undefined) { continue; } // a pair that only touches has no variable
            seen.add(i);
            const a = BA[i];
            if (a != 0) {
                const par = BP[i];
                if (par != undefined && par.length > 0) {
                    const [type, bi, ci] = par;
                    const [f1, f2] = M.decode(BF[bi]);
                    const F = SOLVER.unpack_cons(BT[bi], type, f1, f2, FC, CF, CC)[ci];
                    for (const pair of CON.type_F_2_pairs(type, F)) {
                        const i_ = BI.get(M.encode_order_pair(pair));
                        if (!seen.has(i_)) {
                            vars.push(i_);
                        }
                    }
                }
            }
        }
        const E_set = new Set();
        for (const i of seen) {
            for (const f of M.decode(BF[i])) {
                E_set.add(f);
            }
        }
        const E = Array.from(E_set);
        E.sort((a, b) => (a < b) ? -1 : 1);
        return E;
    },
};
