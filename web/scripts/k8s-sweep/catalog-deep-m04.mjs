// Sweep steps of module 4 of Kubernetes Deep Dive (web/src/blocks/deep/m04):
// the theory lessons deep.<slug>, the module's practice deep.m04.practice
// (which repeats one terminal of every lesson), the labs deep.m04.lab-* and
// the module exam deep.exam.m04. The fields are those of catalog.mjs.

const file = (path, text) => `cat > ${path} <<'EOF'\n${text.endsWith('\n') ? text : `${text}\n`}EOF`;
const json = (o) => `'${JSON.stringify(o)}'`;

const STEPS = {
  // ── rollouts ──
  'rollout/try-template': [
    { task: 'apply', wrong: ['kubectl get pods'], do: ['kubectl apply -f web.yaml'], await: { args: ['get', 'deployment', 'web', '-o', 'jsonpath={.status.readyReplicas}'], match: '^4$' } },
    { task: 'scale', wrong: ['kubectl get rs'], do: ['kubectl scale deployment web --replicas=5'] },
    { task: 'image', wrong: ['kubectl get rs'], do: ['kubectl set image deployment/web web=trainer/web:1.1', 'kubectl rollout status deployment/web --timeout=180s'] },
  ],
  'rollout/try-broken': [
    { task: 'broken', wrong: ['kubectl get rs'], do: ['kubectl set image deployment/web web=trainer/web:2.0'] },
    { task: 'deadline', wrong: ['kubectl set image deployment/web web=trainer/web:1.1', 'kubectl rollout status deployment/web --timeout=120s'], do: ['kubectl set image deployment/web web=trainer/web:2.0'], await: { args: ['get', 'deployment', 'web', '-o', 'jsonpath={.status.conditions[?(@.type=="Progressing")].reason}'], match: 'ProgressDeadlineExceeded', s: 150 } },
    { task: 'undo', wrong: ['kubectl rollout history deployment/web'], do: ['kubectl rollout undo deployment/web', 'kubectl rollout status deployment/web --timeout=180s'] },
  ],
  'rollout/try-history': [
    { task: 'to-rev', wrong: ['kubectl rollout undo deployment/web', 'kubectl rollout status deployment/web --timeout=180s'], do: ['kubectl rollout undo deployment/web --to-revision=1', 'kubectl rollout status deployment/web --timeout=180s'] },
    { task: 'cause', wrong: ['kubectl set image deployment/web web=trainer/web:1.1', 'kubectl rollout status deployment/web --timeout=180s'], do: ['kubectl annotate deployment/web kubernetes.io/change-cause="release 1.1" --overwrite', 'kubectl rollout history deployment/web'] },
  ],

  // ── StatefulSet and DaemonSet ──
  'stateful/try-sts': [
    { task: 'ordered', wrong: ['kubectl get pods'], do: ['kubectl apply -f db.yaml'], await: { args: ['get', 'statefulset', 'db', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 180 } },
    { task: 'same-name', wrong: ['kubectl get pods'], do: ['kubectl delete pod db-1'], await: { args: ['get', 'statefulset', 'db', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 120 } },
    { task: 'scale-down', wrong: ['kubectl scale statefulset db --replicas=2'], do: ['kubectl scale statefulset db --replicas=1'] },
  ],
  'stateful/try-partition': [
    { task: 'partition', wrong: ['kubectl get pods'], do: [`kubectl patch statefulset db -p ${json({ spec: { updateStrategy: { rollingUpdate: { partition: 2 } } } })}`, 'kubectl set image statefulset/db db=trainer/web:1.1'] },
    { task: 'finish', wrong: [`kubectl patch statefulset db -p ${json({ spec: { updateStrategy: { rollingUpdate: { partition: 1 } } } })}`], do: [`kubectl patch statefulset db -p ${json({ spec: { updateStrategy: { rollingUpdate: { partition: 0 } } } })}`] },
  ],
  'stateful/try-ds': [
    { task: 'every-node', wrong: ['kubectl get ds'], do: ['kubectl apply -f agent.yaml'] },
    { task: 'selector', wrong: [`kubectl patch daemonset agent -p ${json({ spec: { template: { spec: { nodeSelector: { logs: 'on' } } } } })}`], do: ['kubectl label node worker-2 logs=on'], needs: ['multinode'] },
  ],

  // ── Job and CronJob ──
  'batch/try-job': [
    { task: 'complete', wrong: ['kubectl get jobs'], do: ['kubectl apply -f report.yaml', 'kubectl wait --for=condition=complete job/report --timeout=120s'] },
    { task: 'fail', wrong: ['kubectl get jobs'], do: ['kubectl apply -f import.yaml'], await: { args: ['get', 'job', 'import', '-o', 'jsonpath={.status.conditions[?(@.type=="Failed")].reason}'], match: 'BackoffLimitExceeded', s: 180 } },
  ],
  'batch/try-cron': [
    { task: 'every-minute', wrong: ['kubectl apply -f cleanup.yaml'], do: ["sed -i 's|0 3 \\* \\* \\*|* * * * *|' cleanup.yaml", 'kubectl apply -f cleanup.yaml'], await: { args: ['get', 'jobs', '-o', 'jsonpath={range .items[*]}{.status.succeeded}{"\\n"}{end}'], match: '1\\s+1', s: 200 } },
    { task: 'manual', wrong: [`kubectl patch cronjob cleanup -p ${json({ spec: { suspend: true } })}`], do: ['kubectl create job manual-1 --from=cronjob/cleanup', 'kubectl wait --for=condition=complete job/manual-1 --timeout=120s'] },
  ],

  // ── the scheduler ──
  'scheduling/try-requests': [
    { task: 'why', wrong: ['kubectl get pods'], do: ['kubectl describe pod big'], look: 'kubectl describe pod big' },
    { task: 'fix', wrong: ['kubectl delete pod big', "sed -i 's/6Gi/5Gi/' big.yaml", 'kubectl apply -f big.yaml'], do: ['kubectl delete pod big', "sed -i 's/5Gi/64Mi/' big.yaml", 'kubectl apply -f big.yaml', 'kubectl wait --for=condition=ready pod/big --timeout=120s'] },
  ],
  'scheduling/try-labels': [
    { task: 'label', wrong: ['kubectl label node worker-1 disk=hdd'], do: ['kubectl label node worker-2 disk=ssd', 'kubectl wait --for=condition=ready pod/fast --timeout=120s'], needs: ['multinode'] },
  ],
  'scheduling/try-taints': [
    {
      task: 'dedicate',
      wrong: ['kubectl taint node worker-2 gpu=true:NoSchedule', 'kubectl label node worker-2 gpu=true', 'kubectl apply -f train.yaml'],
      do: [`kubectl patch deployment train -p ${json({ spec: { template: { spec: { nodeSelector: { gpu: 'true' }, tolerations: [{ key: 'gpu', operator: 'Equal', value: 'true' }] } } } })}`, 'kubectl rollout status deployment/train --timeout=180s'],
      needs: ['multinode'],
    },
    { task: 'noexecute', wrong: ['kubectl get pods -o wide'], do: ['kubectl taint node worker-2 gpu=true:NoSchedule-', 'kubectl taint node worker-2 gpu=true:NoExecute', 'kubectl rollout status deployment/web --timeout=180s'], needs: ['multinode'] },
  ],

  // ── pods relative to each other ──
  'spread/try-anti': [
    { task: 'pending', wrong: ['kubectl get pods'], do: ['kubectl apply -f web.yaml'], needs: ['multinode'] },
    { task: 'preferred', wrong: ['kubectl get pods'], do: ['kubectl delete -f web.yaml', 'kubectl apply -f web-soft.yaml', 'kubectl rollout status deployment/web --timeout=180s'], needs: ['multinode'] },
  ],
  'spread/try-zones': [
    { task: 'zones', wrong: ['kubectl get nodes -L topology.kubernetes.io/zone'], do: ['kubectl apply -f web.yaml', 'kubectl rollout status deployment/web --timeout=180s'], needs: ['multinode'] },
    { task: 'stuck', wrong: ['kubectl cordon worker-3', 'kubectl cordon worker-4'], do: ['kubectl scale deployment web --replicas=6'], needs: ['multinode'] },
    { task: 'anyway', wrong: ['kubectl get pods'], do: ["sed -i 's/DoNotSchedule/ScheduleAnyway/' web.yaml", 'kubectl apply -f web.yaml', 'kubectl scale deployment web --replicas=6', 'kubectl rollout status deployment/web --timeout=240s'], needs: ['multinode'] },
  ],

  // ── priority ──
  'priority/try-priority': [
    { task: 'class', wrong: ['kubectl apply -f payments.yaml'], do: ['kubectl create priorityclass critical --value=1000000', 'kubectl delete -f payments.yaml --ignore-not-found', 'kubectl apply -f payments.yaml'], needs: ['multinode'] },
    { task: 'never', wrong: ['kubectl create priorityclass background --value=500000'], do: ['kubectl delete priorityclass background', 'kubectl create priorityclass background --value=500000 --preemption-policy=Never', 'kubectl apply -f reports.yaml'], needs: ['multinode'] },
  ],

  // ── maintenance ──
  'drain/try-drain': [
    { task: 'pdb', wrong: ['kubectl create pdb web --selector=app=nope --max-unavailable=1'], do: ['kubectl delete pdb web', 'kubectl create pdb web --selector=app=web --max-unavailable=1'] },
    { task: 'drain', wrong: ['kubectl drain worker-1'], do: ['kubectl drain worker-1 --ignore-daemonsets'], needs: ['multinode'] },
    { task: 'uncordon', wrong: ['kubectl get nodes'], do: ['kubectl uncordon worker-1'], needs: ['multinode'] },
  ],
  'drain/try-stuck': [
    { task: 'stuck', wrong: ['kubectl get pdb'], do: ['kubectl drain worker-1 --ignore-daemonsets --timeout=30s'], look: 'kubectl drain worker-1 --ignore-daemonsets --timeout=30s', needs: ['multinode'] },
    { task: 'fix', wrong: ['kubectl delete pdb web', 'kubectl create pdb web --selector=app=web --min-available=3'], do: [`kubectl patch pdb web --type=merge -p ${json({ spec: { minAvailable: null, maxUnavailable: 1 } })}`, 'kubectl drain worker-1 --ignore-daemonsets'], needs: ['multinode'] },
  ],

  // ── node pressure ──
  'pressure/try-pressure': [
    { task: 'evict', wrong: ['kubectl get pods'], do: ['kubectl apply -f hog.yaml'], await: { args: ['get', 'pods', '--field-selector=status.phase=Failed', '-o', 'name'], match: 'hog-', s: 300 }, needs: ['multinode'] },
    { task: 'read', wrong: ['kubectl get pods'], do: ['kubectl describe pods -l app=hog'], look: 'kubectl describe pods -l app=hog', needs: ['multinode'] },
    { task: 'limit', wrong: ['kubectl get pods'], do: [`kubectl patch deployment hog --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/resources/limits","value":{"memory":"256Mi"}}]'`, ], await: { args: ['get', 'pods', '-l', 'app=hog', '-o', 'jsonpath={.items[*].status.containerStatuses[*].lastState.terminated.reason}'], match: 'OOMKilled', s: 600 }, needs: ['multinode'] },
    { task: 'cleanup', wrong: ['kubectl delete pods -l app=web'], do: ['kubectl delete pods --field-selector=status.phase=Failed'] },
  ],
};

// ── homework labs (trainer only) ──

const SHOP_SAFE = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 4
  minReadySeconds: 10
  progressDeadlineSeconds: 60
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: shop
  template:
    metadata:
      labels:
        app: shop
    spec:
      containers:
      - name: shop
        image: trainer/web:1.0
        readinessProbe:
          httpGet:
            path: /ready
            port: 80
          periodSeconds: 2
`;

const HOMEWORK = {
  'deep.m04.lab-rollout/lab': [
    { task: 'safe', wrong: [`kubectl patch deployment shop -p ${json({ spec: { strategy: { rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } } } })}`], do: [file('shop.yaml', SHOP_SAFE), 'kubectl apply -f shop.yaml'], await: { args: ['get', 'deployment', 'shop', '-o', 'jsonpath={.status.replicas}/{.status.updatedReplicas}/{.status.availableReplicas}'], match: '^4/4/4$', s: 180 } },
    { task: 'stuck', wrong: ['kubectl rollout history deployment/shop'], do: ['kubectl set image deployment/shop shop=trainer/web:2.0'], await: { args: ['get', 'deployment', 'shop', '-o', 'jsonpath={.status.conditions[?(@.type=="Progressing")].reason}'], match: 'ProgressDeadlineExceeded', s: 150 } },
    { task: 'back', wrong: ['kubectl rollout undo deployment/shop', 'kubectl rollout status deployment/shop --timeout=180s'], do: ['kubectl annotate deployment/shop kubernetes.io/change-cause="rollback from 2.0" --overwrite', 'kubectl rollout history deployment/shop'] },
  ],
  'deep.m04.lab-pending/lab': [
    { task: 'api', wrong: [`kubectl patch deployment api -p ${json({ spec: { template: { spec: { containers: [{ name: 'api', resources: { requests: { cpu: '2500m' } } }] } } } })}`], do: [`kubectl patch deployment api -p ${json({ spec: { template: { spec: { containers: [{ name: 'api', resources: { requests: { cpu: '500m' } } }] } } } })}`, 'kubectl rollout status deployment/api --timeout=180s'], needs: ['multinode'] },
    { task: 'ml', wrong: ['kubectl get pods -o wide'], do: [`kubectl patch deployment ml -p ${json({ spec: { template: { spec: { tolerations: [{ key: 'gpu', operator: 'Exists' }] } } } })}`, 'kubectl rollout status deployment/ml --timeout=180s'], needs: ['multinode'] },
    { task: 'cache', wrong: ['kubectl scale deployment cache --replicas=3'], do: [`kubectl patch deployment cache --type=json -p '[{"op":"replace","path":"/spec/template/spec/affinity/podAntiAffinity","value":{"preferredDuringSchedulingIgnoredDuringExecution":[{"weight":100,"podAffinityTerm":{"labelSelector":{"matchLabels":{"app":"cache"}},"topologyKey":"kubernetes.io/hostname"}}]}},{"op":"replace","path":"/spec/strategy","value":{"type":"Recreate"}}]'`, 'kubectl rollout status deployment/cache --timeout=180s'], needs: ['multinode'] },
  ],
  'deep.m04.lab-maintenance/lab': [
    { task: 'drained', wrong: ['kubectl drain worker-1 --ignore-daemonsets --timeout=20s'], do: [`kubectl patch pdb web --type=merge -p ${json({ spec: { minAvailable: null, maxUnavailable: 1 } })}`, 'kubectl drain worker-1 --ignore-daemonsets --force'], await: { args: ['get', 'statefulset', 'db', '-o', 'jsonpath={.status.readyReplicas}'], match: '^3$', s: 180 }, needs: ['multinode'] },
    { task: 'back', wrong: ['kubectl get nodes'], do: ['kubectl uncordon worker-1'], needs: ['multinode'] },
  ],
  'deep.m04.lab-batch/lab': [
    {
      task: 'cron',
      wrong: ['kubectl create cronjob export --image=trainer/job:1.0 --schedule="30 2 * * *"'],
      do: ['kubectl delete cronjob export', file('export.yaml', `apiVersion: batch/v1
kind: CronJob
metadata:
  name: export
spec:
  schedule: "30 2 * * *"
  timeZone: Europe/Berlin
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 5
  failedJobsHistoryLimit: 2
  jobTemplate:
    spec:
      completions: 4
      parallelism: 2
      backoffLimit: 3
      activeDeadlineSeconds: 600
      ttlSecondsAfterFinished: 3600
      template:
        spec:
          restartPolicy: Never
          containers:
          - name: export
            image: trainer/job:1.0
            env:
            - name: DURATION
              value: "5"
`), 'kubectl apply -f export.yaml'],
    },
    { task: 'manual', wrong: ['kubectl get cronjobs'], do: ['kubectl create job export-now --from=cronjob/export', 'kubectl wait --for=condition=complete job/export-now --timeout=180s'] },
  ],
};

/** The sections of deep.m04.practice and the lesson terminal each one repeats. */
const PRACTICE = {
  rollout: 'rollout/try-broken',
  stateful: 'stateful/try-partition',
  job: 'batch/try-job',
  cron: 'batch/try-cron',
  taints: 'scheduling/try-taints',
  anti: 'spread/try-anti',
  priority: 'priority/try-priority',
  drain: 'drain/try-stuck',
  pressure: 'pressure/try-pressure',
};

const rollback = (name) => ({
  task: 'rollout',
  wrong: [`kubectl get deployment ${name}`],
  do: [`kubectl rollout undo deployment/${name}`, `kubectl rollout status deployment/${name} --timeout=180s`],
});

const EXAM = {
  'deep.exam.m04/rollout-a': [rollback('api')],
  'deep.exam.m04/rollout-b': [
    {
      task: 'rollout',
      wrong: ['kubectl rollout undo deployment/shop', 'kubectl rollout status deployment/shop --timeout=180s'],
      do: ['kubectl rollout undo deployment/shop --to-revision=1', 'kubectl rollout status deployment/shop --timeout=180s'],
    },
  ],
  'deep.exam.m04/placement': [
    {
      task: 'placement',
      wrong: ['kubectl taint node worker-2 accel=true:NoSchedule-'],
      do: ['kubectl taint node worker-2 accel=true:NoSchedule', `kubectl patch deployment ml -p ${json({ spec: { template: { spec: { tolerations: [{ key: 'accel', operator: 'Equal', value: 'true', effect: 'NoSchedule' }] } } } })}`, 'kubectl rollout status deployment/ml --timeout=180s'],
      needs: ['multinode'],
    },
  ],
  'deep.exam.m04/maintenance': [
    {
      task: 'maintenance',
      wrong: ['kubectl cordon worker-1'],
      do: [`kubectl patch pdb web --type=merge -p ${json({ spec: { minAvailable: 2 } })}`, 'kubectl drain worker-1 --ignore-daemonsets --timeout=180s', 'kubectl rollout status deployment/web --timeout=180s'],
    },
  ],
  // Beyond the course: Job.spec.suspend. The wrong step starts the run at once; suspending it stops its pods.
  'deep.exam.m04/hold': [
    {
      task: 'hold',
      wrong: ['kubectl create job nightly-hold --from=cronjob/nightly'],
      do: [`kubectl patch job nightly-hold -p ${json({ spec: { suspend: true } })}`],
    },
  ],
  'deep.exam.m04/cron': [
    {
      task: 'cron',
      wrong: ['kubectl create job nightly-now --from=cronjob/nightly'],
      do: [`kubectl patch cronjob nightly -p ${json({ spec: { suspend: true } })}`, 'kubectl wait --for=condition=complete job/nightly-now --timeout=180s'],
    },
  ],
};

export const CATALOG_DEEP_M04 = {
  ...Object.fromEntries(Object.entries(STEPS).flatMap(([key, steps]) => {
    const [slug, section] = key.split('/');
    return [[`deep.${slug}/${section}`, steps]];
  })),
  ...Object.fromEntries(Object.entries(PRACTICE).map(([section, key]) => [`deep.m04.practice/${section}`, STEPS[key]])),
  ...HOMEWORK,
  ...EXAM,
};
