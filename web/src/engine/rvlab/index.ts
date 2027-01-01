// rvlab: the teaching RISC-V machine of the architecture course. See README.md.

export { Machine, toRetire } from './machine';
export type { MachineConfig, Halt, HaltReason, RunResult, StepRecord, RetireRecord, MemAccess, TrapEvent } from './machine';
export { Hart, CAUSE, PRV_M, PRV_S, PRV_U } from './hart';
export { MAP, IRQ, TICKS_PER_SECOND } from './map';
export { KEY, PIN, PALETTE, STEPPER_HALF_STEPS, STEPPER_MIN_TICKS } from './devices';
export { assemble, loadProgram } from './asm';
export type { AsmError, AsmOptions, AsmResult } from './asm';
export { disasm } from './disasm';
export { parseElf, loadElf, ElfError } from './elf';
export type { ElfImage } from './elf';
export { explainTrap, explainHalt } from './explain';
export { TRACE_FORMAT, traceEvent, traceHeader, captureTrace, traceToJsonl } from './trace';
export type { TraceEvent, TraceHeader } from './trace';
export { rvlabFacts, rvlabScope, frameHash } from './facts';
export type { MemWindow } from './facts';
export { checkProgram, casesOf, runCase } from './check';
export type { RvlabTask, RvlabCase, TaskReport, CaseReport } from './check';
export { DEMOS, demoById } from './demos';
export type { Demo } from './demos';
export { framebufferRGBA } from './screen';
export { rv32Reference, RvlabStoppedError } from './cosim';
export type { Rv32ReferenceImpl, Rv32RetireRecord } from './cosim';
