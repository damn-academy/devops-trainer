// Local adapter with E2 obs/logs.ts signatures. Namespace is prefixed with
// cluster identity, so identically named pods from separate APIs never mix.
export interface LogLine { ns: string; pod: string; container: string; line: string; at: string }
const logs: LogLine[] = [];
export function appendLog(ns: string, pod: string, container: string, line: string, at = new Date().toISOString()): void {
  logs.push({ ns, pod, container, line, at });
  if (logs.length > 1024) logs.splice(0, logs.length - 1024);
}
export function readLogs(ns: string, pod?: string, container?: string): LogLine[] {
  return logs.filter((l) => l.ns === ns && (!pod || l.pod === pod) && (!container || l.container === container));
}
