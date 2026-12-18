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

describe('lab terminal help in the language of the page', () => {
  it('describes the commands in Russian on the Russian site and in English on the English one', async () => {
    const { setLang } = await import('../src/core/i18n');
    setLang('ru');
    const ru = helpRows().map(([, d]) => d).join('\n');
    expect(ru).toContain('файлы домашней папки');
    expect(ru).not.toContain('the files in your home directory');
    setLang('en');
    const en = helpRows().map(([, d]) => d).join('\n');
    expect(en).toContain('the files in your home directory');
  });
});
