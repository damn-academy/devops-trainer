// The lab terminal's `help` lists every command the labs register, so that a
// learner in the capstone, whose hints name no commands, sees git, flux, the
// Kafka clients, base64 and redirection (persona report 14-alexey, finding 9).
import { describe, expect, it } from 'vitest';
import '../src/engine/cozystack-kw/extensions';
import { extensionCommands } from '../src/engine/cozystack-kw/ext';
import { helpRows } from '../src/engine/cozystack-kw/shell';

describe('lab terminal help', () => {
  const text = helpRows().map(([c, d]) => `${c} ${d}`).join('\n');
  it('names the commands the course uses', () => {
    for (const w of ['git clone', 'flux install', 'kafka-console-producer.sh', 'kafka-console-consumer.sh', 'base64', '> <file>', 'psql', 'curl', 'redis-cli', 'mysql', 'clickhouse-client', 'rabbitmqadmin', 'amqp-publish', 'aws', 'load', 'cd, pwd'])
      expect(text, w).toContain(w);
  });
  it('has a help row for every registered command', () => {
    const rows = helpRows().map(([c]) => c).join('\n');
    for (const c of extensionCommands()) {
      const named = c.names.some((n) => rows.includes(n) || (n.startsWith('amqp-') && rows.includes('amqp-')));
      expect(named, c.names.join(',')).toBe(true);
    }
  });
});
