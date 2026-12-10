import type { Kube } from '../cozystack-kw/client';
import type { NodeSim } from '../cozystack-kw/nodes';
export interface CmdIO {
  out(s: string): void; err(s: string): void; stdin?: string; signal: AbortSignal; cols: number; rows: number;
  // raw terminal input while the command runs (full-screen programs); both deliver every chunk until the returned function is called; Ctrl-C still aborts signal
  onKey?(fn: (key: string) => void): () => void;
  keys?(onData: (data: string) => void): () => void;
}
export type Command = (args: string[], io: CmdIO, lab: Lab) => Promise<number>;
export interface ServiceHandler { (req: Request): Promise<Response> }
export interface Lab {
  kube: Kube;                         // cluster-admin client
  nodes: NodeSim;                     // three virtual nodes
  log(s: string): void;               // goes to the events/log pane
  command(name: string, fn: Command, help: string): void;     // register a terminal command
  facts(name: string, fn: () => Promise<Record<string, unknown>>): void; // fact provider for step checks
  // in-tab service network: Services/ClusterIPs and pod IPs are routed to registered handlers
  serve(match: { namespace: string; service?: string; podLabel?: Record<string, string> }, fn: ServiceHandler): () => void;
  fetch(url: string, init?: RequestInit): Promise<Response>; // what `curl` uses; resolves svc DNS names and ClusterIPs
  // aggregated API: register a JS handler as an APIService backend (e.g. metrics.k8s.io/v1beta1)
  apiService(group: string, version: string, fn: ServiceHandler): Promise<void>;
  clock(): number;                    // ms, lab time
}
export interface LabModule { name: string; start(lab: Lab): Promise<void>; }
