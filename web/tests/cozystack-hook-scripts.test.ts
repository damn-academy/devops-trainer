import { describe, expect, it } from 'vitest';
import { runHookScripts, scriptCommands, shellWords } from '../src/engine/cozystack-kw/hook-scripts';

// The Job of packages/apps/vm-disk/templates/pvc-resize-hook.yaml (Cozystack
// v1.8.0), rendered for a disk `data` grown to 20Gi in tenant-academy.
const resizeJob = `apiVersion: batch/v1
kind: Job
metadata:
  name: "data-volume-resize-hook"
  annotations:
    helm.sh/hook: pre-upgrade
spec:
  template:
    spec:
      serviceAccountName: data-volume-resize-hook
      containers:
        - name: resize
          image: docker.io/clastix/kubectl:v1.32
          env:
            - name: PVC_NAME
              value: "vm-disk-data"
            - name: STORAGE
              value: "20Gi"
            - name: PATCH
              value: "{\\"spec\\":{\\"resources\\":{\\"requests\\":{\\"storage\\":\\"20Gi\\"}}}}"
          command: ["sh", "-xec"]
          args:
            - |
              echo "Resizing PVC to $STORAGE..."
              kubectl patch pvc "$PVC_NAME" -p "$PATCH"
`;

describe('hook Job scripts', () => {
  it('splits words as sh does', () => {
    expect(shellWords(`kubectl patch pvc "$PVC_NAME" -p '$PATCH' \${X}y`, { PVC_NAME: 'a b', X: 'x' })).toEqual(['kubectl', 'patch', 'pvc', 'a b', '-p', '$PATCH', 'xy']);
    expect(shellWords('kubectl get pods | wc -l', {})).toBeUndefined();
    expect(shellWords('kubectl get "$MISSING"', {})).toBeUndefined();
  });

  it('runs only scripts made of kubectl commands', () => {
    expect(scriptCommands('set -e\necho hi\nkubectl delete service --cascade=orphan -n "$NS" vm\n', { NS: 'tenant-academy' })).toEqual({ commands: [['delete', 'service', '--cascade=orphan', '-n', 'tenant-academy', 'vm']] });
    expect(scriptCommands('group() {\n  kubectl get pvc\n}\n', {})).toHaveProperty('skipped');
  });

  it('patches the PVC of a grown disk as the hook service account', async () => {
    const calls: string[][] = [];
    const results = await runHookScripts([resizeJob], 'tenant-academy', async (args) => { calls.push(args); return { code: 0, stdout: '', stderr: '' }; });
    expect(calls).toEqual([['patch', 'pvc', 'vm-disk-data', '-p', '{"spec":{"resources":{"requests":{"storage":"20Gi"}}}}', '-n', 'tenant-academy', '--as=system:serviceaccount:tenant-academy:data-volume-resize-hook']]);
    expect(results[0].error).toBeUndefined();
  });

  it('fails the hook as helm reports a failed Job', async () => {
    const results = await runHookScripts([resizeJob], 'tenant-academy', async () => ({ code: 1, stdout: '', stderr: 'Error from server (Forbidden)' }));
    expect(results[0].error).toBe('job data-volume-resize-hook failed: BackoffLimitExceeded');
  });
});

describe('hook Jobs with a shell construct', () => {
  it('runs no container of a Job whose main container is not a kubectl list', async () => {
    const job = `apiVersion: batch/v1
kind: Job
metadata:
  name: repair
spec:
  template:
    spec:
      initContainers:
        - name: wait
          command: [sh, -ec]
          args: ["kubectl get job repair"]
      containers:
        - name: run
          command: [bash, /scripts/run.sh]
`;
    const calls: string[][] = [];
    const [result] = await runHookScripts([job], 'tenant-academy', async (args) => { calls.push(args); return { code: 0, stdout: '', stderr: '' }; });
    expect(calls).toEqual([]);
    expect(result.skipped).toMatch(/runs no shell script/);
  });
});
