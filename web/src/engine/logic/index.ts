// The logic engine: circuits of gates, flip-flops, memories, transistors
// and reversible gates in four modes (event, cycle, switch, reversible),
// chip specs and their checks, verified chips, co-simulation with an RV32
// reference, facts for the platform. See README.md.

export * from './types';
export * from './values';
export { PRIMS, transistors, partTitle, pieces, type PortSpec, type PrimInfo, type Family } from './primitives';
export { mapLibrary, EMPTY_LIBRARY, type ChipModel, type LibEntry, type Library } from './chip';
export { flatten, partPorts, findChip, type Netlist, type Cell, type FlattenOptions } from './flatten';
export { EventSim, eventSim, findCycle, type EventOptions, type TraceEntry } from './event';
export { CycleSim, cycleSim, type CycleOptions } from './cycle';
export { SwitchSim, switchSim, type SwitchOptions, type ShortCircuit, type Strength } from './switch';
export { checkReversible, REVERSIBLE_PALETTE, type ReversibleReport } from './reversible';
export type { Simulator, SettleResult, Conflict, Oscillation, DeviceState } from './sim';
export { checkChip, vectors, sequences, Reference, mismatchMessage, statsOf, selfCheck, type ChipSpec, type CheckResult, type CheckOptions, type TestPlan, type Constraints, type SliceDecl, type Mismatch, type SeqStep, type Inputs } from './spec';
export { countParts, countTransistors, criticalPath, type PathInfo } from './analysis';
export { structuralHash, isVerified, refreshMarks, promote, behaviouralResolver, replicate, replicateSpec, libraryFile, mergeLibrary } from './library';
export { cosim, Memory, CPU_INTERFACE, CPU_PORTS, type Rv32Reference, type Rv32Retire, type CosimOptions, type CosimResult, type CosimDiff } from './cosim';
export { logicFacts, logicScope, FACTS_SCHEMA, type LogicState } from './facts';
export { exportCircuit, importCircuit, emptyCircuit, saveCircuit, loadCircuit, circuitKey, saveLibraryChip, loadLibrary, libraryNames, type ImportResult } from './storage';
export { chipDef, circuit, part, ports } from './build';
export { VgaMonitor, VGA_MODES, runVga, total as vgaTotal, type VgaMode, type VgaReport, type VgaStatus, type Timing } from './vga';
