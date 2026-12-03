// Manifests and cluster setups of module 4. The images are those of the
// course registry, which the real cluster in the tab has too:
// trainer/web (1.0, 1.1; 2.0 exits after three seconds with
// "panic: config not found"), trainer/job (works DURATION seconds and exits
// with EXIT_CODE), trainer/hog (holds MEM_MB MiB), busybox:1.37.

import type { TerminalSetup } from '../../../core/types';
import type { K8sSetup } from '../../../engine/kube-lite/state';
import { cluster, file } from './shared';

const probe = `        readinessProbe:
          httpGet:
            path: /ready
            port: 80
          periodSeconds: 2`;

export const webDeploy = (o: { replicas?: number; image?: string; strategy?: string; extra?: string; env?: string; labels?: string; pod?: string; resources?: string } = {}) => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: ${o.replicas ?? 4}
${o.strategy ?? ''}${o.extra ?? ''}  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web${o.labels ?? ''}
    spec:
${o.pod ?? ''}      containers:
      - name: web
        image: ${o.image ?? 'trainer/web:1.0'}
${o.env ?? ''}${o.resources ?? ''}${probe}
`;

const SAFE = `  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
`;

// ── lesson 1: Deployment updates ──

export const ROLLOUT_TEMPLATE: TerminalSetup = cluster({}, [file('~/web.yaml', webDeploy())]);

export const ROLLOUT_BROKEN: TerminalSetup = cluster({ manifests: [webDeploy({ image: 'trainer/web:1.1', strategy: SAFE, extra: '  minReadySeconds: 10\n  progressDeadlineSeconds: 60\n' })], settle: 60_000 });

export const ROLLOUT_HISTORY: TerminalSetup = cluster({
  manifests: [webDeploy()],
  kubectl: ['kubectl set image deployment/web web=trainer/web:1.1', 'kubectl set env deployment/web GREETING=hello'],
  settle: 120_000,
});

// ── lesson 2: StatefulSet and DaemonSet ──

export const dbSts = (o: { replicas?: number; image?: string } = {}) => `apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector:
    app: db
  ports:
  - port: 80
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: ${o.replicas ?? 3}
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
      - name: db
        image: ${o.image ?? 'trainer/web:1.0'}
${probe}
`;

export const STS_FRESH: TerminalSetup = cluster({}, [file('~/db.yaml', dbSts())]);
export const STS_UP: TerminalSetup = cluster({ manifests: [dbSts()], settle: 90_000 });

export const AGENT_DS = `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: agent
spec:
  selector:
    matchLabels:
      app: agent
  template:
    metadata:
      labels:
        app: agent
    spec:
      containers:
      - name: agent
        image: busybox:1.37
        command: ["sleep", "infinity"]
`;
/** Two workers on the real cluster: the DaemonSet must show one pod per node. */
export const DS_LAB: TerminalSetup = cluster({ workers: 2 }, [file('~/agent.yaml', AGENT_DS)]);

// ── lesson 3: Job and CronJob ──

export const REPORT_JOB = `apiVersion: batch/v1
kind: Job
metadata:
  name: report
spec:
  completions: 3
  parallelism: 2
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: report
        image: trainer/job:1.0
        env:
        - name: DURATION
          value: "5"
`;
export const IMPORT_JOB = `apiVersion: batch/v1
kind: Job
metadata:
  name: import
spec:
  backoffLimit: 2
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: import
        image: trainer/job:1.0
        env:
        - name: DURATION
          value: "2"
        - name: EXIT_CODE
          value: "1"
`;
export const JOB_LAB: TerminalSetup = cluster({}, [file('~/report.yaml', REPORT_JOB), file('~/import.yaml', IMPORT_JOB)]);
export const CLEANUP_CRON = `apiVersion: batch/v1
kind: CronJob
metadata:
  name: cleanup
spec:
  schedule: "0 3 * * *"
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
          - name: cleanup
            image: trainer/job:1.0
            env:
            - name: DURATION
              value: "3"
`;
export const CRON_LAB: TerminalSetup = cluster({}, [file('~/cleanup.yaml', CLEANUP_CRON)]);

// ── lessons 4–6: the scheduler ──

/** cp-1 tainted as a control plane: two workers take the pods, as on the real cluster with two workers. */
const TWO_WORKERS: K8sSetup = { controlPlaneTaint: true, workers: 2 };

export const bigPod = (mem: string) => `apiVersion: v1
kind: Pod
metadata:
  name: big
spec:
  containers:
  - name: big
    image: trainer/web:1.0
    resources:
      requests:
        cpu: 100m
        memory: ${mem}
`;
export const SCHED_REQUESTS: TerminalSetup = cluster({ ...TWO_WORKERS, manifests: [bigPod('6Gi')] }, [file('~/big.yaml', bigPod('6Gi'))]);

export const ssdPod = `apiVersion: v1
kind: Pod
metadata:
  name: fast
spec:
  nodeSelector:
    disk: ssd
  containers:
  - name: fast
    image: trainer/web:1.0
`;
export const SCHED_LABELS: TerminalSetup = cluster({ ...TWO_WORKERS, manifests: [ssdPod] }, [file('~/fast.yaml', ssdPod)]);

export const gpuDeploy = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: train
spec:
  replicas: 2
  selector:
    matchLabels:
      app: train
  template:
    metadata:
      labels:
        app: train
    spec:
      containers:
      - name: train
        image: trainer/web:1.0
`;
export const SCHED_TAINTS: TerminalSetup = cluster({ ...TWO_WORKERS, manifests: [webDeploy({ replicas: 4 })], settle: 60_000 }, [file('~/train.yaml', gpuDeploy)]);

export const antiDeploy = (rule: 'required' | 'preferred') => webDeploy({
  replicas: 3,
  pod: rule === 'required'
    ? `      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
          - labelSelector:
              matchLabels:
                app: web
            topologyKey: kubernetes.io/hostname
`
    : `      affinity:
        podAntiAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
          - weight: 100
            podAffinityTerm:
              labelSelector:
                matchLabels:
                  app: web
              topologyKey: kubernetes.io/hostname
`,
});
export const SPREAD_ANTI: TerminalSetup = cluster({ ...TWO_WORKERS }, [file('~/web.yaml', antiDeploy('required')), file('~/web-soft.yaml', antiDeploy('preferred'))]);

/** Four workers in two zones on the simulator; the real cluster in the tab cannot give zones of its own nodes cheaply. */
export const ZONES: K8sSetup = {
  nodes: ['cp-1', 'worker-1', 'worker-2', 'worker-3', 'worker-4'],
  controlPlaneTaint: true,
  workers: 4,
  kubectl: [
    'kubectl label node worker-1 topology.kubernetes.io/zone=zone-a',
    'kubectl label node worker-2 topology.kubernetes.io/zone=zone-a',
    'kubectl label node worker-3 topology.kubernetes.io/zone=zone-b',
    'kubectl label node worker-4 topology.kubernetes.io/zone=zone-b',
  ],
};
export const spreadDeploy = (replicas: number) => webDeploy({
  replicas,
  pod: `      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: topology.kubernetes.io/zone
        whenUnsatisfiable: DoNotSchedule
        labelSelector:
          matchLabels:
            app: web
`,
});
export const SPREAD_ZONES: TerminalSetup = cluster({ ...ZONES }, [file('~/web.yaml', spreadDeploy(4))]);

// ── lesson 6: priority ──

const batchDeploy = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: batch
spec:
  replicas: 6
  selector:
    matchLabels:
      app: batch
  template:
    metadata:
      labels:
        app: batch
    spec:
      containers:
      - name: batch
        image: trainer/web:1.0
        resources:
          requests:
            cpu: 600m
            memory: 256Mi
`;
export const paymentsDeploy = (cls: string) => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments
spec:
  replicas: 2
  selector:
    matchLabels:
      app: payments
  template:
    metadata:
      labels:
        app: payments
    spec:
      priorityClassName: ${cls}
      containers:
      - name: payments
        image: trainer/web:1.0
        resources:
          requests:
            cpu: 600m
            memory: 256Mi
`;
export const reportsDeploy = paymentsDeploy('background').replace(/payments/g, 'reports').replace('replicas: 2', 'replicas: 1');
export const PRIORITY_LAB: TerminalSetup = cluster({ ...TWO_WORKERS, manifests: [batchDeploy], settle: 60_000 }, [file('~/payments.yaml', paymentsDeploy('critical')), file('~/reports.yaml', reportsDeploy)]);

// ── lesson 7: maintenance ──

export const spreadWeb3 = webDeploy({
  replicas: 3,
  pod: `      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: kubernetes.io/hostname
        whenUnsatisfiable: ScheduleAnyway
        labelSelector:
          matchLabels:
            app: web
`,
});
export const pdb = (field: 'minAvailable' | 'maxUnavailable', n: number) => `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web
spec:
  ${field}: ${n}
  selector:
    matchLabels:
      app: web
`;
const MAINT: K8sSetup = { workers: 3, controlPlaneTaint: true, nodes: ['cp-1', 'worker-1', 'worker-2', 'worker-3'] };
export const DRAIN_LAB: TerminalSetup = cluster({ ...MAINT, manifests: [spreadWeb3, AGENT_DS], settle: 60_000 });
export const DRAIN_STUCK: TerminalSetup = cluster({ ...MAINT, manifests: [spreadWeb3, AGENT_DS, pdb('minAvailable', 3)], settle: 60_000 });

// ── lesson 8: node pressure ──

export const hogDeploy = (mb: number, limit?: string) => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: hog
spec:
  replicas: 1
  selector:
    matchLabels:
      app: hog
  template:
    metadata:
      labels:
        app: hog
    spec:
      nodeSelector:
        kubernetes.io/hostname: worker-1
      containers:
      - name: hog
        image: trainer/hog:1.0
        env:
        - name: MEM_MB
          value: "${mb}"
        resources:
          requests:
            memory: 64Mi
${limit ? `          limits:\n            memory: ${limit}\n` : ''}`;
export const PRESSURE_LAB: TerminalSetup = cluster({ ...TWO_WORKERS, manifests: [webDeploy({ replicas: 2, pod: '      nodeSelector:\n        kubernetes.io/hostname: worker-1\n' })], settle: 60_000 }, [file('~/hog.yaml', hogDeploy(3900))]);
