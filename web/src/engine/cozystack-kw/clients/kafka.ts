// Kafka console tools use the chart's unauthenticated internal plain listener.
// Kafka 4.x console output: kafka.tools.{ConsoleConsumer,TopicCommand}.
import { apiPath, type Obj } from '../client';
import { registerCommand, registerState } from '../ext';
import { lines, option, recordConnection, target } from './common';

export interface KafkaMessage { partition: number; offset: number; value: string }
export const kafkaMessages = new Map<string, KafkaMessage[]>();
const offsets = new Map<string, number>();
registerState('kafka-data', { async save() { return { messages: [...kafkaMessages], offsets: [...offsets] }; }, async load(data) { const d = data as { messages: [string, KafkaMessage[]][]; offsets: [string, number][] }; kafkaMessages.clear(); offsets.clear(); for (const [k, v] of d.messages) kafkaMessages.set(k, v); for (const [k, v] of d.offsets) offsets.set(k, v); } });

for (const command of ['kafka-console-producer.sh', 'kafka-console-consumer.sh', 'kafka-topics.sh']) registerCommand({ names: [command, command.replace(/\.sh$/, '')], async run(ctx, args, io) {
  const host = option(args, ['--bootstrap-server', '--broker-list']);
  let t; try { t = await target(ctx, host); } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
  const topics: Obj[] = ((await ctx.tab.client.get(apiPath('kafka.strimzi.io/v1', 'kafkatopics', t.ns))).items ?? []).filter((o: Obj) => o.metadata.labels?.['strimzi.io/cluster'] === t.app);
  const topic = option(args, ['--topic']), resource = topics.find((o) => (o.spec.topicName ?? o.metadata.name) === topic);
  recordConnection(t.ns, t.app, 'anonymous', 'ok');
  if (command === 'kafka-topics.sh') {
    const selected = topic ? topics.filter((o) => (o.spec.topicName ?? o.metadata.name) === topic) : topics;
    for (const o of selected) {
      const name = o.spec.topicName ?? o.metadata.name;
      if (args.includes('--describe')) {
        io.out(`Topic: ${name}\tPartitionCount: ${o.spec.partitions ?? 1}\tReplicationFactor: ${o.spec.replicas ?? 1}\tConfigs: ${Object.entries(o.spec.config ?? {}).map(([k, v]) => `${k}=${v}`).join(',')}\n`);
        for (let p = 0; p < (o.spec.partitions ?? 1); p++) io.out(`\tTopic: ${name}\tPartition: ${p}\tLeader: 0\tReplicas: ${Array.from({ length: o.spec.replicas ?? 1 }, (_, i) => i).join(',')}\tIsr: ${Array.from({ length: o.spec.replicas ?? 1 }, (_, i) => i).join(',')}\n`);
      } else io.out(`${name}\n`);
    }
    return 0;
  }
  if (!resource) { io.err(`UNKNOWN_TOPIC_OR_PARTITION: ${topic}\n`); return 1; }
  const key = `${t.ns}/${t.app}/${topic}`;
  const log = kafkaMessages.get(key) ?? []; kafkaMessages.set(key, log);
  if (command === 'kafka-console-producer.sh') {
    await lines(io, '>', async (value) => {
      const partition = log.length % (resource.spec.partitions ?? 1);
      log.push({ partition, offset: log.filter((m) => m.partition === partition).length, value }); return true;
    });
  } else {
    const group = option(args, ['--group']);
    const groupKey = `${key}/${group}`;
    const start = group && offsets.has(groupKey) ? offsets.get(groupKey)! : args.includes('--from-beginning') ? 0 : log.length;
    const max = Number(option(args, ['--max-messages'], String(log.length)));
    const entries = log.slice(start, start + max);
    for (const message of entries) io.out(`${message.value}\n`);
    if (group) offsets.set(groupKey, start + entries.length);
    io.err(`Processed a total of ${entries.length} messages\n`);
  }
  return 0;
} });
