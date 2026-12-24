// Kafka console tools use the chart's unauthenticated internal plain listener.
// Kafka 4.x console output: kafka.tools.{ConsoleConsumer,TopicCommand}.
import { apiPath, type Obj } from '../client';
import { registerCommand, registerState } from '../ext';
import { application, lines, option, recordAttempt, target } from './common';

export interface KafkaMessage { partition: number; offset: number; value: string; key?: string }
export const kafkaMessages = new Map<string, KafkaMessage[]>();
const offsets = new Map<string, number>();
/** Topics a client created with kafka-topics --create: they live in Kafka without a KafkaTopic of the order. */
export const clientTopics = new Map<string, { name: string; partitions: number; replicas: number; config?: Record<string, unknown> }[]>();
registerState('kafka-data', { async save() { return { messages: [...kafkaMessages], offsets: [...offsets], topics: [...clientTopics] }; }, async load(data) { const d = data as { messages: [string, KafkaMessage[]][]; offsets: [string, number][]; topics?: [string, { name: string; partitions: number; replicas: number }[]][] }; kafkaMessages.clear(); offsets.clear(); clientTopics.clear(); for (const [k, v] of d.messages) kafkaMessages.set(k, v); for (const [k, v] of d.offsets) offsets.set(k, v); for (const [k, v] of d.topics ?? []) clientTopics.set(k, v); } });
/** --property key=value of the console tools (kafka.tools.ConsoleProducer/ConsoleConsumer). */
function properties(args: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) if (args[i] === '--property' && args[i + 1]?.includes('=')) { const at = args[i + 1].indexOf('='); out[args[i + 1].slice(0, at)] = args[i + 1].slice(at + 1); }
  return out;
}

for (const command of ['kafka-console-producer.sh', 'kafka-console-consumer.sh', 'kafka-topics.sh']) registerCommand({ names: [command, command.replace(/\.sh$/, '')], async run(ctx, args, io) {
  const host = option(args, ['--bootstrap-server', '--broker-list']);
  let t; try { t = await target(ctx, host); } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
  const created = clientTopics.get(`${t.ns}/${t.app}`) ?? [];
  // Strimzi creates a topic in Kafka once its KafkaTopic is Ready; until then Kafka does not know it.
  const managed: Obj[] = ((await ctx.tab.client.get(apiPath('kafka.strimzi.io/v1', 'kafkatopics', t.ns))).items ?? []).filter((o: Obj) => o.metadata.labels?.['strimzi.io/cluster'] === t.app && (o.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True'));
  // A KafkaTopic for a topic a client created adopts it: Kafka has one topic of that name.
  const topics: Obj[] = [...managed, ...created.filter((c) => !managed.some((o) => (o.spec.topicName ?? o.metadata.name) === c.name))
    .map((c) => ({ metadata: { name: c.name }, spec: { topicName: c.name, partitions: c.partitions, replicas: c.replicas, ...(c.config ? { config: c.config } : {}) } }))];
  const topic = option(args, ['--topic']); let resource = topics.find((o) => (o.spec.topicName ?? o.metadata.name) === topic);
  recordAttempt(t.ns, t.app, 'ANONYMOUS', 'ok');
  if (command === 'kafka-topics.sh' && args.includes('--create')) {
    // kafka.admin.TopicCommand: the plain listener has no ACLs, so any client may create a topic.
    if (!topic) { io.err('Missing required argument "[topic]"\n'); return 1; }
    if (topics.some((o) => (o.spec.topicName ?? o.metadata.name) === topic)) { io.err(`Error while executing topic command : Topic '${topic}' already exists.\n`); return 1; }
    clientTopics.set(`${t.ns}/${t.app}`, [...created, { name: topic, partitions: Number(option(args, ['--partitions'], '1')), replicas: Number(option(args, ['--replication-factor'], '1')) }]);
    io.out(`Created topic ${topic}.\n`); return 0;
  }
  if (command === 'kafka-topics.sh') {
    // The group coordinator creates the internal topic __consumer_offsets when a consumer group is first
    // used (offsets.topic.num.partitions 50, replication factor 3 as Strimzi sets it); --list shows it, and
    // TopicCommand prints the names sorted (live run 04-kafka.txt).
    const internal = [...offsets.keys()].some((k) => k.startsWith(`${t.ns}/${t.app}/`))
      ? [{ metadata: { name: '__consumer_offsets' }, spec: { topicName: '__consumer_offsets', partitions: 50, replicas: 3, config: { 'cleanup.policy': 'compact' } } }] : [];
    const listed = [...topics, ...internal].sort((a, b) => { const x = String(a.spec.topicName ?? a.metadata.name), y = String(b.spec.topicName ?? b.metadata.name); return x < y ? -1 : x > y ? 1 : 0; });
    const selected = topic ? listed.filter((o) => (o.spec.topicName ?? o.metadata.name) === topic) : listed;
    for (const o of selected) {
      const name = o.spec.topicName ?? o.metadata.name;
      if (args.includes('--describe')) {
        io.out(`Topic: ${name}\tPartitionCount: ${o.spec.partitions ?? 1}\tReplicationFactor: ${o.spec.replicas ?? 1}\tConfigs: ${Object.entries(o.spec.config ?? {}).map(([k, v]) => `${k}=${v}`).join(',')}\n`);
        for (let p = 0; p < (o.spec.partitions ?? 1); p++) io.out(`\tTopic: ${name}\tPartition: ${p}\tLeader: 0\tReplicas: ${Array.from({ length: o.spec.replicas ?? 1 }, (_, i) => i).join(',')}\tIsr: ${Array.from({ length: o.spec.replicas ?? 1 }, (_, i) => i).join(',')}\n`);
      } else io.out(`${name}\n`);
    }
    return 0;
  }
  // Kafka 4.x ConsoleProducer: --property still works but is deprecated (live run 04-kafka-topic-typo.txt).
  if (command === 'kafka-console-producer.sh' && args.includes('--property')) io.err('Warning: --property is deprecated and will be removed in a future version. Use --reader-property instead.\n');
  if (!resource && command === 'kafka-console-producer.sh' && topic) {
    // The Kafka chart of Cozystack v1.8.0 leaves auto.create.topics.enable at Kafka's default, true: the
    // producer's first metadata request reports UNKNOWN_TOPIC_OR_PARTITION once, the broker creates the topic
    // with num.partitions=1 and the chart's default.replication.factor, and the message is written. Strimzi's
    // topic operator makes no KafkaTopic for it (goldens 1.8.0 workshop-labs-2026-12-24/04-kafka-topic-typo.txt).
    const replicas = Number((await application(ctx, t).catch(() => undefined))?.spec?.values?.kafka?.replicas ?? 3);
    const factor = Math.min(Math.max(replicas, 1), 3);
    io.err(`[${new Date().toISOString().replace('T', ' ').replace('Z', '').replace('.', ',')}] WARN [Producer clientId=console-producer] The metadata response from the cluster reported a recoverable issue with correlation id 1 : {${topic}=UNKNOWN_TOPIC_OR_PARTITION} (org.apache.kafka.clients.NetworkClient)\n`);
    const auto = { name: topic, partitions: 1, replicas: factor, config: { 'min.insync.replicas': factor === 1 ? 1 : 2 } };
    clientTopics.set(`${t.ns}/${t.app}`, [...created, auto]);
    resource = { metadata: { name: topic }, spec: { topicName: topic, partitions: 1, replicas: factor, config: auto.config } };
  }
  if (!resource) { io.err(`UNKNOWN_TOPIC_OR_PARTITION: ${topic}\n`); return 1; }
  const key = `${t.ns}/${t.app}/${topic}`;
  const log = kafkaMessages.get(key) ?? []; kafkaMessages.set(key, log);
  if (command === 'kafka-console-producer.sh') {
    const props = properties(args), separator = props['key.separator'] ?? '\t';
    await lines(io, '>', async (line) => {
      let value = line, key: string | undefined;
      if (props['parse.key'] === 'true') {
        const at = line.indexOf(separator);
        // ConsoleProducer LineMessageReader: a line without the separator is an error.
        if (at < 0) { io.err(`org.apache.kafka.common.KafkaException: No key separator found on line number 1: '${line}'\n`); return false; }
        key = line.slice(0, at); value = line.slice(at + separator.length);
      }
      const partition = log.length % (resource.spec.partitions ?? 1);
      log.push({ partition, offset: log.filter((m) => m.partition === partition).length, value, ...(key !== undefined ? { key } : {}) }); return true;
    });
  } else {
    const group = option(args, ['--group']);
    const groupKey = `${key}/${group}`;
    const start = group && offsets.has(groupKey) ? offsets.get(groupKey)! : args.includes('--from-beginning') ? 0 : log.length;
    // Kafka 4.3.1 (packages/apps/kafka/files/versions.yaml "v4.3": "4.3.1"),
    // tools/src/main/java/org/apache/kafka/tools/consumer/ConsoleConsumer.java:
    //   105-106 process() reads while messageCount < maxMessages (or without a limit);
    //   210-217 receive() polls and throws TimeoutException once --timeout-ms passed with no record;
    //   114-117 that is logged as LOG.error("Error processing message, terminating consumer process: ", t);
    //   91-93 Ctrl+C runs the shutdown hook, which wakes the consumer up (108-112: return quietly);
    //   84 and 138-139 either way run() ends with System.err "Processed a total of N messages".
    // config/tools-log4j2.yaml: pattern "[%d] %p %m (%c)%n" to stderr; the logger is ConsoleConsumer.class (line 54).
    // The stack frames that follow the exception's name are not reproduced.
    const maxArg = option(args, ['--max-messages']) || undefined;
    const max = maxArg === undefined ? Infinity : Number(maxArg);
    const timeoutArg = option(args, ['--timeout-ms']) || undefined;
    const timeoutMs = timeoutArg === undefined ? undefined : Number(timeoutArg);
    const props = properties(args);
    let at = start, count = 0;
    const drain = () => {
      while (at < log.length && count < max) {
        const message = log[at++]; count++;
        io.out(`${props['print.key'] === 'true' ? `${message.key ?? 'null'}${props['key.separator'] ?? '\t'}` : ''}${message.value}\n`);
      }
      if (group) offsets.set(groupKey, at);
    };
    drain();
    // A caller without a keyboard (a script, a test) cannot press Ctrl+C: the consumer stops once it has read the topic.
    const keys = io.stdin === undefined ? io.keys ?? io.onKey : undefined;
    let stopped: 'max' | 'timeout' | 'interrupt' = 'max';
    if (count < max && keys) {
      stopped = await new Promise<'timeout' | 'interrupt' | 'max'>((resolve) => {
        let last = Date.now();
        const done = (why: 'timeout' | 'interrupt' | 'max') => { clearInterval(timer); off(); io.signal.removeEventListener('abort', onAbort); resolve(why); };
        const onAbort = () => done('interrupt');
        // Ctrl+C; Ctrl+] is how the one-line Sandbox terminal ends a program that would hold the line.
        const off = keys((d) => { if (d.includes('\x03') || d.includes('\x1d')) done('interrupt'); });
        const timer = setInterval(() => {
          const before = count; drain();
          if (count > before) last = Date.now();
          if (count >= max) done('max');
          else if (timeoutMs !== undefined && Date.now() - last >= timeoutMs) done('timeout');
        }, 250);
        if (io.signal.aborted) onAbort(); else io.signal.addEventListener('abort', onAbort, { once: true });
      });
    }
    if (stopped === 'timeout') io.err(`[${new Date().toISOString().replace('T', ' ').replace('Z', '').replace('.', ',')}] ERROR Error processing message, terminating consumer process:  (org.apache.kafka.tools.consumer.ConsoleConsumer)\norg.apache.kafka.common.errors.TimeoutException\n`);
    io.err(`Processed a total of ${count} messages\n`);
    if (stopped === 'interrupt') return 130;
  }
  return 0;
} });
