// Derivations of module 1 in the natural deduction of «forall x: Calgary»
// (CC BY 4.0), with the basic rules only (no derived rules such as MT), so
// each connective is introduced and eliminated by its own rule. Every
// problem carries correct and wrong proofs; the course test runs them through
// the engine.

import { BASIC_TFL, type FitchLine } from '../../../engine/proofsteps/fitch';
import type { ProofCase } from '../shared';

const L = (depth: number, formula: string, rule: string, cites?: string): FitchLine => ({ depth, formula, rule, ...(cites ? { cites } : {}) });
const fitch = (id: string, premises: string[], goal: string, right: FitchLine[][], wrong: FitchLine[][]): ProofCase => ({ mode: 'fitch', problem: { id, premises, goal, rules: BASIC_TFL }, right, wrong });

// ── lesson 1.5 ──

export const AND_SWAP = fitch('csmath-m01-and-swap', ['A ∧ B'], 'B ∧ A', [
  [L(0, 'A ∧ B', 'PR'), L(0, 'B', '∧E', '1'), L(0, 'A', '∧E', '1'), L(0, 'B ∧ A', '∧I', '2, 3')],
  [L(0, 'A & B', 'PR'), L(0, 'A', '&E', '1'), L(0, 'B', '&E', '1'), L(0, 'B & A', '&I', '3, 2')],
], [
  [L(0, 'A ∧ B', 'PR'), L(0, 'B ∧ A', '∧I', '1')],
  [L(0, 'A ∧ B', 'PR'), L(0, 'B', '∧E', '1'), L(0, 'B ∧ A', '∧I', '2')],
]);

export const CHAIN = fitch('csmath-m01-chain', ['A', 'A → B', 'B → C'], 'C', [
  [L(0, 'A', 'PR'), L(0, 'A → B', 'PR'), L(0, 'B → C', 'PR'), L(0, 'B', '→E', '2, 1'), L(0, 'C', '→E', '3, 4')],
], [
  [L(0, 'A', 'PR'), L(0, 'A → B', 'PR'), L(0, 'B → C', 'PR'), L(0, 'C', '→E', '3, 1')],
]);

export const HYPO = fitch('csmath-m01-hypo', ['A → B', 'B → C'], 'A → C', [
  [L(0, 'A → B', 'PR'), L(0, 'B → C', 'PR'), L(1, 'A', 'AS'), L(1, 'B', '→E', '1, 3'), L(1, 'C', '→E', '2, 4'), L(0, 'A → C', '→I', '3–5')],
], [
  // The conclusion stays inside the subproof, where the assumption A still holds.
  [L(0, 'A → B', 'PR'), L(0, 'B → C', 'PR'), L(1, 'A', 'AS'), L(1, 'B', '→E', '1, 3'), L(1, 'C', '→E', '2, 4')],
  // C is cited outside the subproof that derived it.
  [L(0, 'A → B', 'PR'), L(0, 'B → C', 'PR'), L(1, 'A', 'AS'), L(1, 'B', '→E', '1, 3'), L(1, 'C', '→E', '2, 4'), L(0, 'A → C', '→I', '3–5'), L(0, 'C', 'R', '5')],
]);

// ── the proof workshop ──

export const ASSOC = fitch('csmath-m01-assoc', ['A ∧ (B ∧ C)'], '(A ∧ B) ∧ C', [
  [L(0, 'A ∧ (B ∧ C)', 'PR'), L(0, 'A', '∧E', '1'), L(0, 'B ∧ C', '∧E', '1'), L(0, 'B', '∧E', '3'), L(0, 'C', '∧E', '3'), L(0, 'A ∧ B', '∧I', '2, 4'), L(0, '(A ∧ B) ∧ C', '∧I', '6, 5')],
], [
  [L(0, 'A ∧ (B ∧ C)', 'PR'), L(0, 'A', '∧E', '1'), L(0, 'B', '∧E', '1'), L(0, 'C', '∧E', '1'), L(0, 'A ∧ B', '∧I', '2, 3'), L(0, '(A ∧ B) ∧ C', '∧I', '5, 4')],
]);

export const DISJ = fitch('csmath-m01-disj', ['A ∨ B', '¬A'], 'B', [
  [L(0, 'A ∨ B', 'PR'), L(0, '¬A', 'PR'), L(1, 'A', 'AS'), L(1, '⊥', '¬E', '2, 3'), L(1, 'B', 'X', '4'), L(1, 'B', 'AS'), L(1, 'B', 'R', '6'), L(0, 'B', '∨E', '1, 3–5, 6–7')],
], [
  [L(0, 'A ∨ B', 'PR'), L(0, '¬A', 'PR'), L(1, 'A', 'AS'), L(1, '⊥', '¬E', '2, 3'), L(1, 'B', 'X', '4'), L(0, 'B', '∨E', '1, 3–5')],
]);

export const EXPORT = fitch('csmath-m01-export', ['A → (B → C)'], '(A ∧ B) → C', [
  [L(0, 'A → (B → C)', 'PR'), L(1, 'A ∧ B', 'AS'), L(1, 'A', '∧E', '2'), L(1, 'B', '∧E', '2'), L(1, 'B → C', '→E', '1, 3'), L(1, 'C', '→E', '5, 4'), L(0, '(A ∧ B) → C', '→I', '2–6')],
], [
  [L(0, 'A → (B → C)', 'PR'), L(1, 'A ∧ B', 'AS'), L(0, 'A', '∧E', '2'), L(0, 'B', '∧E', '2'), L(0, 'B → C', '→E', '1, 3'), L(0, 'C', '→E', '5, 4'), L(0, '(A ∧ B) → C', '→I', '2–6')],
]);

export const DEMORGAN = fitch('csmath-m01-demorgan', ['¬(A ∨ B)'], '¬A ∧ ¬B', [
  [L(0, '¬(A ∨ B)', 'PR'), L(1, 'A', 'AS'), L(1, 'A ∨ B', '∨I', '2'), L(1, '⊥', '¬E', '1, 3'), L(0, '¬A', '¬I', '2–4'), L(1, 'B', 'AS'), L(1, 'A ∨ B', '∨I', '6'), L(1, '⊥', '¬E', '1, 7'), L(0, '¬B', '¬I', '6–8'), L(0, '¬A ∧ ¬B', '∧I', '5, 9')],
], [
  [L(0, '¬(A ∨ B)', 'PR'), L(1, 'A', 'AS'), L(1, 'A ∨ B', '∨I', '2'), L(1, '⊥', '¬E', '1, 3'), L(0, '¬A', '¬I', '2–4'), L(0, '¬B', '¬I', '2–4'), L(0, '¬A ∧ ¬B', '∧I', '5, 6')],
]);

export const OR_SWAP = fitch('csmath-m01-or-swap', ['A ∨ B'], 'B ∨ A', [
  [L(0, 'A ∨ B', 'PR'), L(1, 'A', 'AS'), L(1, 'B ∨ A', '∨I', '2'), L(1, 'B', 'AS'), L(1, 'B ∨ A', '∨I', '4'), L(0, 'B ∨ A', '∨E', '1, 2–3, 4–5')],
], [
  [L(0, 'A ∨ B', 'PR'), L(0, 'A', '∨E', '1'), L(0, 'B ∨ A', '∨I', '2')],
]);

/** From P → Q to ¬Q → ¬P with the basic rules: module 2 names this equivalence. */
export const MIRROR = fitch('csmath-m01-mirror', ['A → B'], '¬B → ¬A', [
  [L(0, 'A → B', 'PR'), L(1, '¬B', 'AS'), L(2, 'A', 'AS'), L(2, 'B', '→E', '1, 3'), L(2, '⊥', '¬E', '2, 4'), L(1, '¬A', '¬I', '3–5'), L(0, '¬B → ¬A', '→I', '2–6')],
], [
  [L(0, 'A → B', 'PR'), L(1, '¬B', 'AS'), L(1, '¬A', 'MT', '1, 2'), L(0, '¬B → ¬A', '→I', '2–3')],
  [L(0, 'A → B', 'PR'), L(1, '¬B', 'AS'), L(2, 'A', 'AS'), L(2, 'B', '→E', '1, 3'), L(2, '⊥', '¬E', '2, 4'), L(1, '¬A', '¬I', '3–5'), L(0, '¬A', 'R', '6')],
]);

// ── the exam ──

export const EXAM_NEG = fitch('csmath-m01-exam-neg', ['A → B', '¬B'], '¬A', [
  [L(0, 'A → B', 'PR'), L(0, '¬B', 'PR'), L(1, 'A', 'AS'), L(1, 'B', '→E', '1, 3'), L(1, '⊥', '¬E', '2, 4'), L(0, '¬A', '¬I', '3–5')],
], [
  [L(0, 'A → B', 'PR'), L(0, '¬B', 'PR'), L(0, '¬A', 'MT', '1, 2')],
]);

export const EXAM_WEAKEN = fitch('csmath-m01-exam-weaken', ['(A ∨ B) → C'], 'A → C', [
  [L(0, '(A ∨ B) → C', 'PR'), L(1, 'A', 'AS'), L(1, 'A ∨ B', '∨I', '2'), L(1, 'C', '→E', '1, 3'), L(0, 'A → C', '→I', '2–4')],
], [
  [L(0, '(A ∨ B) → C', 'PR'), L(1, 'A', 'AS'), L(1, 'C', '→E', '1, 2'), L(0, 'A → C', '→I', '2–3')],
]);

export const M01_PROOFS: ProofCase[] = [AND_SWAP, CHAIN, HYPO, ASSOC, DISJ, EXPORT, DEMORGAN, OR_SWAP, MIRROR, EXAM_NEG, EXAM_WEAKEN];
