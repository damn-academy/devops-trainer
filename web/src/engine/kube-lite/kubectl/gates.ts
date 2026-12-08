// Checks an engine runs before kubectl reaches the API server: module 9's
// node state answers with the TLS errors of expired certificates, the way
// a real kubectl fails before any request is made. A gate returns the
// error text, or null to let the command through.

import type { SimMachineApi } from '../../../core/types';
import type { Cluster } from '../cluster';
import type { Obj } from '../util';

export interface KubectlGateInput {
  /** The parsed kubeconfig and the user of the current (or --context) context. */
  kubeconfig: Obj;
  user: string;
  sub: string;
}

export const KUBECTL_GATES: ((m: SimMachineApi, c: Cluster, k: KubectlGateInput) => string | null)[] = [];

/** The server version an engine reports instead of the nodes' (kubeadm's control plane). */
export const SERVER_VERSION: ((m: SimMachineApi) => string | null)[] = [];
