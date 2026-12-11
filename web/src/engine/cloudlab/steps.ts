// The seven parts of "Build and break a cloud in 90 minutes": what to do,
// the goals of each part, and the checks that tick them from facts (the
// cluster's objects, the modules' facts and the commands typed). A goal,
// once reached, stays reached; some goals need the one before them, which
// is how "after the node went down" or "after the nuke" are expressed.

import { APP_NS, DB_CLUSTER } from './commands';

export interface TypedLine { line: string; at: number; exit?: number }

export interface StepFacts {
  /** Facts by provider: 'cluster' (the platform), and each module's. */
  p: Record<string, Record<string, unknown>>;
  typed: TypedLine[];
  /** When each reached goal was reached (ms). */
  done: Map<string, number>;
  now: number;
}

export interface Goal {
  id: string;
  text: string;
  hint: string;
  check(f: StepFacts): boolean;
}

export interface Part {
  id: string;
  title: string;
  minutes: string;
  /** Paragraphs; `code` spans are commands the learner can click to type them. */
  body: string[];
  goals: Goal[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const C = (f: StepFacts): Any => f.p.cluster ?? {};
const ran = (f: StepFacts, re: RegExp, after = 0) => f.typed.some((t) => t.at >= after && t.exit === 0 && re.test(t.line));
const after = (f: StepFacts, id: string) => f.done.get(id) ?? Infinity;
const appPods = (f: StepFacts): Any[] => (C(f).pods ?? []).filter((p: Any) => p.ns === APP_NS && !p.labels?.['cnpg.io/cluster'] && !p.deleting);
const dbPods = (f: StepFacts): Any[] => (C(f).pods ?? []).filter((p: Any) => p.ns === APP_NS && p.labels?.['cnpg.io/cluster'] && p.labels?.['cnpg.io/podRole'] !== 'pooler' && !p.deleting && p.phase === 'Running');
const db = (f: StepFacts): Any | undefined => (C(f).clusters ?? []).find((c: Any) => c.ns === APP_NS);
const app = (f: StepFacts): Any | undefined => (C(f).deployments ?? []).find((d: Any) => d.ns === APP_NS);
const hpa = (f: StepFacts): Any | undefined => (C(f).hpas ?? []).find((x: Any) => x.ns === APP_NS);
const primaryNode = (f: StepFacts): string | undefined => {
  const c = db(f);
  return c && (C(f).pods ?? []).find((p: Any) => p.ns === APP_NS && p.name === c.primary)?.node;
};

/** The primary's node when the learner powered it off, remembered for the failover goal. */
const memo: { killedPrimary?: string; killedNode?: string } = {};

export const PARTS: Part[] = [
  {
    id: 'cluster',
    title: 'A real cluster',
    minutes: '0–10',
    body: [
      'This tab runs a real Kubernetes control plane: kube-apiserver, etcd, the scheduler and the controller manager, compiled to WebAssembly. Three worker nodes, `srv1`, `srv2` and `srv3`, are simulated in JavaScript. Each has 2 CPUs and 4 GiB of memory and reports itself as a Talos Linux machine. Everything you type goes to the real API, and `kubectl`, `psql`, `git`, `flux` and `curl` work as usual. A few commands belong to the lab itself: `node off` and `node on` power a node down and up, `hey` and `load` send traffic, and `nuke` waits for the finale.',
      'You type in pane 1. Pane 2 lists every pod in the cluster with the node it runs on and refreshes every two seconds. Pane 3 shows the events of the cluster as they happen.',
      'In the next hour you will build a small cloud for DuckEats, a food delivery app: its database in part 2 and the app itself in part 3. Both live in a namespace called `duckeats`, a separate area of the cluster that you create in part 2. Once it exists, pane 2 shows only that namespace.',
      'Start by looking at the nodes: `kubectl get nodes`. `kubectl get nodes -o wide` adds more columns; if its lines wrap, make the text smaller with A− above the panes. Then ask for three copies of a web server: `kubectl create deployment hello --image=nginx --replicas=3`.',
      'Delete one of the hello pods with `kubectl delete pod <name>` and watch pane 2: a controller notices that three is not two and creates a new pod. That loop, compare the desired state with the real one and fix the difference, is all Kubernetes does.',
    ],
    goals: [
      { id: 'nodes', text: 'List the three nodes', hint: 'Run `kubectl get nodes`. All three should say Ready.', check: (f) => ran(f, /^(kubectl|k)\s+get\s+(nodes?|no)\b/) && (C(f).nodes ?? []).filter((n: Any) => n.ready).length >= 3 },
      { id: 'deploy', text: 'Run three replicas of a Deployment', hint: '`kubectl create deployment hello --image=nginx --replicas=3`, then `kubectl get pods -o wide` shows where the scheduler put them.', check: (f) => (C(f).deployments ?? []).some((d: Any) => d.ns === 'default' && d.replicas >= 3 && d.ready >= 3) },
      { id: 'heal', text: 'Delete a pod and see it come back', hint: 'Copy a pod name from `kubectl get pods` and run `kubectl delete pod <name>`. The ReplicaSet creates a replacement within a second.', check: (f) => (C(f).deletedPods ?? []).some((p: Any) => p.ns === 'default' && p.owner === 'ReplicaSet') && (C(f).deployments ?? []).some((d: Any) => d.ns === 'default' && d.ready >= d.replicas && d.replicas >= 1) },
    ],
  },
  {
    id: 'database',
    title: 'A managed database is an operator',
    minutes: '10–25',
    body: [
      'A cloud database is a program that watches a description of the database you want and makes it real. CloudNativePG is such a program, an operator, and it runs in this cluster. Read the manifest first: `cat db.yaml`. It asks for a PostgreSQL cluster of three instances.',
      `Create the namespace and the cluster: \`kubectl create namespace ${APP_NS}\`, then \`kubectl apply -f db.yaml\`. Follow the operator's work with \`kubectl get clusters -n ${APP_NS} -w\` and \`kubectl get pods -n ${APP_NS} -o wide\`: it initialises a primary, then clones two replicas from it, and the scheduler places each instance on a different node.`,
      `The operator also wrote the credentials into Secrets: \`kubectl get secrets -n ${APP_NS}\`. Connect with \`psql\` and look around, for example \`psql -h ${DB_CLUSTER}-rw.${APP_NS} -c "select version()"\`.`,
    ],
    goals: [
      { id: 'db-created', text: `Create the ${DB_CLUSTER} cluster`, hint: `\`kubectl create namespace ${APP_NS}\` and \`kubectl apply -f db.yaml\`.`, check: (f) => !!db(f) },
      { id: 'db-ready', text: 'Three instances are ready', hint: `\`kubectl get clusters -n ${APP_NS}\` shows READY 3 when the replicas have caught up.`, check: (f) => (db(f)?.ready ?? 0) >= 3 },
      { id: 'db-spread', text: 'One instance on each node', hint: `\`kubectl get pods -n ${APP_NS} -o wide\`: the NODE column has srv1, srv2 and srv3.`, check: (f) => new Set(dbPods(f).map((p: Any) => p.node)).size >= 3 },
      { id: 'psql', text: 'Run a query with psql', hint: `\`psql -h ${DB_CLUSTER}-rw.${APP_NS} -c "select version()"\``, check: (f) => ran(f, /^psql\b|^(kubectl|k)\s+exec\b.*psql/) },
    ],
  },
  {
    id: 'gitops',
    title: 'The app comes from git',
    minutes: '25–40',
    body: [
      'Nobody runs `kubectl apply` by hand on a production cluster. The desired state lives in a git repository, and Flux, another set of controllers, keeps the cluster equal to it. A git server runs in this tab with the DuckEats repository.',
      'Clone it and look inside: `git clone http://git.lab/duckeats.git`, `cd duckeats`, `ls`, `cat deployment.yaml`, `git log --oneline`.',
      'Install Flux and point it at the repository: `flux install`, then `flux create source git duckeats --url=http://git.lab/duckeats.git --branch=main --interval=30s` and `flux create kustomization duckeats --source=GitRepository/duckeats --path=./ --prune=true --interval=30s`. Within seconds the app appears: `kubectl get deploy,svc,pods -n duckeats`.',
      `Now change the cluster behind git's back: \`kubectl scale deployment duckeats -n ${APP_NS} --replicas=5\`. Watch the pods. At its next sync, at most 30 seconds later, Flux puts the number from git back.`,
      `Place an order: \`curl -X POST http://duckeats.${APP_NS}.svc/orders -d '{"item":"quackburger"}'\`, then list the orders with \`curl http://duckeats.${APP_NS}.svc/orders\`. The rows are in Postgres; check with psql.`,
    ],
    goals: [
      { id: 'flux', text: 'Point Flux at the repository', hint: '`flux install`, then `flux create source git …` and `flux create kustomization …` from the text above. `flux get kustomizations` shows READY True.', check: (f) => !!(f.p.gitops as Any)?.kustomizationReady || (app(f)?.ready ?? 0) >= 1 },
      { id: 'app-up', text: 'Flux deployed DuckEats', hint: `\`kubectl get pods -n ${APP_NS}\`: the app pods should be Running.`, check: (f) => (app(f)?.ready ?? 0) >= 1 },
      { id: 'drift', text: 'Scale by hand and watch Flux revert it', hint: `\`kubectl scale deployment duckeats -n ${APP_NS} --replicas=5\`, then wait for the next Flux sync or run \`flux reconcile kustomization duckeats\`.`, check: (f) => {
        if (Number((f.p.gitops as Any)?.driftCorrections ?? 0) > 0 && ran(f, /scale\b.*duckeats/)) return true;
        const s = [...f.typed].reverse().find((t) => t.exit === 0 && /scale\b.*duckeats/.test(t.line) && /--replicas[= ](\d+)/.test(t.line));
        if (!s) return false;
        const want = Number(/--replicas[= ](\d+)/.exec(s.line)![1]);
        return !!app(f) && app(f).replicas !== want;
      } },
      { id: 'order', text: 'Place an order with curl', hint: `\`curl -X POST http://duckeats.${APP_NS}.svc/orders -d '{"item":"quackburger"}'\``, check: (f) => ran(f, /^curl\b.*(-X\s*POST|-d|--data)\b.*duckeats/) },
    ],
  },
  {
    id: 'autoscaling',
    title: 'Autoscaling is a feedback loop',
    minutes: '40–55',
    body: [
      'The HorizontalPodAutoscaler reads CPU usage from the metrics API and changes the number of replicas. It is a controller like the others, with a delay and limits. See the metrics first: `kubectl top nodes` and `kubectl top pods -n duckeats`. Each node here has 2 CPUs and each DuckEats pod asks for 0.3 of a CPU, so the cluster fills up quickly.',
      'Add the autoscaler through git, not kubectl. In the `duckeats` clone, enable the HPA with `sed -i \'s/^# //\' hpa.yaml`, list it in the kustomization with `sed -i \'s/# - hpa.yaml/- hpa.yaml/\' kustomization.yaml`, and drop the fixed replica count with `sed -i \'s/replicas: 2//\' deployment.yaml`; otherwise Flux and the autoscaler would fight over it. (`edit <file>` opens a full-screen editor if you prefer.) Then `git commit -am "autoscale duckeats"`, `git push` and `flux reconcile kustomization duckeats --with-source`. A short dip to one replica while Flux applies the change is normal.',
      'Start the load: `hey -z 3m -q 25 -c 4 -m POST http://duckeats.duckeats.svc/orders` runs in the background. Run `dashboard` in the watch pane (Ctrl+C there first) to see requests per second, latency, CPU and replicas. When the nodes run out of CPU, new pods stay Pending: the scheduler has nowhere to put them. When the load stops (`load stop`), the autoscaler waits for its stabilisation window and scales down.',
    ],
    goals: [
      { id: 'top', text: 'Read the metrics with kubectl top', hint: '`kubectl top pods -n duckeats`', check: (f) => ran(f, /^(kubectl|k)\s+top\b/) },
      { id: 'hpa', text: 'Create the autoscaler through git', hint: 'Edit the clone, `git commit -am …`, `git push`, then `kubectl get hpa -n duckeats`.', check: (f) => !!hpa(f) },
      { id: 'scale-up', text: 'Load makes the replicas grow', hint: '`hey -z 3m -q 25 -c 4 -m POST http://duckeats.duckeats.svc/orders`, then watch `kubectl get hpa -n duckeats -w`.', check: (f) => { const x = hpa(f); return !!x && x.current > x.min; } },
      { id: 'pending', text: 'See a pod stuck in Pending', hint: 'Keep the load running: at 100 requests per second the autoscaler asks for more pods than the nodes can hold. `kubectl get pods -n duckeats` shows them, and `kubectl describe pod <name>` tells why.', check: (f) => appPods(f).some((p: Any) => p.phase === 'Pending') },
      { id: 'scale-down', text: 'The load stops and replicas go back down', hint: '`load stop`, then wait about a minute.', check: (f) => { const x = hpa(f); return !!x && f.done.has('scale-up') && x.current <= x.min; } },
    ],
  },
  {
    id: 'failover',
    title: 'Pull the plug',
    minutes: '55–65',
    body: [
      `Find the node of the database primary: \`kubectl get clusters -n ${APP_NS}\` names the primary pod, and \`kubectl get pods -n ${APP_NS} -o wide\` shows its node.`,
      `Keep the load running (\`hey -z 5m -q 20 http://duckeats.${APP_NS}.svc/orders\`) and power that node off: \`node off srv2\` (use your node's name). Requests start to fail. About 20 seconds later the node turns NotReady, CloudNativePG promotes a replica, and Kubernetes moves traffic away from the dead pods. Count how long the app was down.`,
      'Then power the node back on with `node on <name>`; the old primary rejoins as a replica.',
    ],
    goals: [
      { id: 'kill-primary', text: 'Power off the node of the primary', hint: `The primary's node is in \`kubectl get pods -n ${APP_NS} -o wide\`; then \`node off <node>\`.`, check: (f) => {
        const n = primaryNode(f);
        const failed: string[] = C(f).failedNodes ?? [];
        if (n && failed.includes(n)) {
          memo.killedNode = n;
          memo.killedPrimary = db(f)?.primary;
          return true;
        }
        return false;
      } },
      { id: 'failover', text: 'A replica becomes the new primary', hint: `\`kubectl get clusters -n ${APP_NS} -w\` shows the primary change.`, check: (f) => {
        const c = db(f);
        const n = primaryNode(f);
        return f.done.has('kill-primary') && !!c && c.primary !== memo.killedPrimary && !!n && !(C(f).failedNodes ?? []).includes(n);
      } },
      { id: 'recovered', text: 'The app answers again', hint: `\`curl http://duckeats.${APP_NS}/orders\``, check: (f) => ran(f, /^curl\b.*duckeats/, after(f, 'failover')) },
      { id: 'node-back', text: 'Power the node back on', hint: '`node on <node>`', check: (f) => f.done.has('kill-primary') && (C(f).failedNodes ?? []).length === 0 },
    ],
  },
  {
    id: 'state',
    title: 'Where state lives',
    minutes: '65–85',
    body: [
      'A cluster keeps its state in three places: etcd holds the objects, git holds the desired state, and backups hold the data. In the finale you delete everything and bring it back from the last two.',
      `First, send the database's backups to object storage, a MinIO server in the \`backup\` namespace. Go back home with \`cd ~\`, read \`cat backup.yaml\`, then \`kubectl apply -f backup.yaml\` and take a base backup with \`kubectl apply -f backup-now.yaml\`. \`kubectl get backups -n ${APP_NS}\` shows it completed, and \`mc ls -r minio/backups\` lists the files. Place a few more orders after it: the write-ahead log carries them to the bucket too.`,
      `Now \`nuke\`. It deletes the ${APP_NS} namespace with the app, the database and every order. Within a minute Flux puts the app back from git, but \`curl http://duckeats.${APP_NS}.svc/orders\` fails: git holds the app, not the database, so the orders exist only in the backup now.`,
      'Restore the orders. `nuke` wrote the moment just before it into `restore.yaml`: read it with `cat restore.yaml`, then `kubectl apply -f restore.yaml`. CloudNativePG creates the cluster from the base backup and replays the write-ahead log up to that moment. List the orders again.',
    ],
    goals: [
      { id: 'backup-on', text: 'Turn on backups to object storage', hint: '`kubectl apply -f backup.yaml`', check: (f) => !!db(f)?.backup },
      { id: 'backup-done', text: 'Take a base backup', hint: `\`kubectl apply -f backup-now.yaml\`, then \`kubectl get backups -n ${APP_NS}\`.`, check: (f) => (C(f).backups ?? []).some((b: Any) => b.phase === 'completed') },
      { id: 'nuke', text: 'Nuke the namespace', hint: '`nuke`', check: (f) => ran(f, /^nuke\b/) },
      { id: 'flux-back', text: 'Flux brings the app back, without orders', hint: `\`kubectl get pods -n ${APP_NS}\` and \`curl http://duckeats.${APP_NS}/orders\`.`, check: (f) => f.done.has('nuke') && (app(f)?.ready ?? 0) >= 1 },
      { id: 'restored', text: 'Restore the database to a point in time', hint: '`cat restore.yaml` shows the target time, then `kubectl apply -f restore.yaml`.', check: (f) => f.done.has('nuke') && !!db(f)?.recovery && (db(f)?.ready ?? 0) >= 1 },
      { id: 'orders-back', text: 'The orders are back', hint: `\`curl http://duckeats.${APP_NS}/orders\``, check: (f) => {
        const restored = ((f.p.cnpg as Any)?.clusters ?? []).find((c: Any) => c.namespace === APP_NS && c.recoveredFrom);
        return ran(f, /^curl\b.*duckeats.*orders/, after(f, 'restored')) && Number(restored?.orders ?? 0) > 0 && Number((f.p.app as Any)?.totalOrders ?? 0) > 0;
      } },
    ],
  },
  {
    id: 'recap',
    title: 'What you saw',
    minutes: '85–90',
    body: [
      'Every part of this cloud was a controller comparing a desired state with the real one: the ReplicaSet that recreated your pod, the operator that built and failed over Postgres, the autoscaler that followed the load, and Flux that rebuilt the app from git.',
      'State survived only where you put it on purpose. The objects lived in etcd, the app in git and the orders in backups. The nuke took the first, and the other two brought the cloud back.',
    ],
    goals: [],
  },
];

export const ALL_GOALS: Goal[] = PARTS.flatMap((p) => p.goals);
