// The page-side contract of the Time Machine (design/k8s-time-machine,
// "Единый API страницы"): every version's control plane, whatever its era,
// is driven through TimeMachineRuntime. tm-<version>.wasm builds install
// globalThis.kubeTM; the v1.37 engine kube.wasm installs globalThis.kubeWasm;
// runtime.ts adapts both to this interface.

import type { Cli, Era } from '../../blocks/time-machine/data/versions';
import type { MemFs } from '../kube-wasm/memfs';

export type { Cli, Era };

export interface CliResult {
  stdout: string;
  stderr: string;
  code: number;
}

export interface BridgeConn {
  write(b: Uint8Array): void;
  /** Half-closes: no more data from this side. */
  end(): void;
  close(): void;
}

/** A connection a Go program accepted on a JS listener; start() once the far side is ready. */
export interface AcceptedConn extends BridgeConn {
  start(onData: (b: Uint8Array) => void, onClose: (err?: string) => void): void;
}

export interface RuntimeInfo {
  /** The CLI the sandbox offers first. */
  cli: Cli;
  /** Every CLI of the version (v0.5–v0.10 ship kubectl and kubecfg). */
  clis: Cli[];
  storage: 'etcd2' | 'etcd3';
  apiVersions: string[];
  era: Era;
  /** Plain HTTP listener of kube-apiserver inside the Go program (no authentication: acts as the admin). */
  apiserver: string;
  /** The etcd v2 client address inside the Go program (eras A–C). */
  etcd?: string;
  /** The port the apiserver dials on a node for /podInfo and /healthz (eras A–C). */
  kubeletPort: number;
}

export interface StartOptions {
  controllers?: boolean;
  scheduler?: boolean;
  /** Node names: the -machines flag of eras A–C (the apiserver and controller-manager then know them). */
  nodes?: string[];
}

export interface TimeMachineRuntime {
  /** 'v0.4', 'v1.37'. */
  version: string;
  /** Which global the Go program installed. */
  api: 'kubeTM' | 'kubeWasm';
  info(): RuntimeInfo;
  start(opts?: StartOptions): Promise<void>;
  /** Resolves when kube-apiserver answers; phase timings in ms. */
  ready(): Promise<Record<string, number>>;
  /**
   * Runs a CLI of the version: args without the program name; tool picks
   * kubectl or kubecfg where the version ships both (default: info().cli).
   */
  cli(args: string[], stdin?: string, tool?: Cli): Promise<CliResult>;
  connect(addr: string, onData: (b: Uint8Array) => void, onClose: (err?: string) => void): BridgeConn;
  /** Listens inside the Go program; returns an error text or null. */
  listen(addr: string, onConn: (c: AcceptedConn) => void): string | null;
  /** The file system the Go program sees (kubeconfigs, files for `-f`). */
  memfs: MemFs;
  /** Fetch + compile and instantiate + Go runtime init, ms. */
  timings: { compileMs: number; initMs: number };
}

/** What a tm-<version>.wasm build installs as globalThis.kubeTM (tools/time-machine harness). */
export interface KubeTMGlobal {
  version?: string;
  info?(): Partial<RuntimeInfo>;
  start(opts?: StartOptions): Promise<void>;
  ready(): Promise<Record<string, number>>;
  /** tool: 'kubectl' or 'kubecfg' for versions that ship both (v0.5–v0.10); builds with one CLI may ignore it. */
  cli(args: string[], stdin?: string, tool?: Cli): Promise<CliResult>;
  connect(addr: string, onData: (b: Uint8Array) => void, onClose: (err?: string) => void): BridgeConn;
  listen(addr: string, onConn: (c: AcceptedConn) => void): string | null;
}
