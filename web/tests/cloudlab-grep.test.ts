// grep in the lab terminals as GNU grep 3.11 answers (final pass, 18.12.2026):
// as a command on files, -n numbers, -A/-B/-C context with the `--` separator,
// basic regular expressions by default and the exit codes 0, 1 and 2.
import { describe, expect, it } from 'vitest';
import { filter, grep } from '../src/engine/cloudlab/shell';

const yaml = 'a: 1\nhosts:\n- front\nb: 2\nc: 3\nhosts:\n- back\n';
const files: Record<string, string> = { 'x.yaml': yaml, 'y.yaml': 'hosts: []\n' };
const read = (n: string) => files[n];

describe('grep', () => {
  it('numbers lines and prints context groups apart', () => {
    expect(grep(['-n', 'hosts', 'x.yaml'], '', read)).toEqual({ out: '2:hosts:\n6:hosts:\n', err: '', code: 0 });
    expect(grep(['-n', '-A1', 'hosts', 'x.yaml'], '', read).out).toBe('2:hosts:\n3-- front\n--\n6:hosts:\n7-- back\n');
    expect(grep(['-C', '1', 'b:', 'x.yaml'], '', read).out).toBe('- front\nb: 2\nc: 3\n');
  });
  it('names files when there are several, counts and inverts', () => {
    expect(grep(['hosts', 'x.yaml', 'y.yaml'], '', read).out).toBe('x.yaml:hosts:\nx.yaml:hosts:\ny.yaml:hosts: []\n');
    expect(grep(['-c', 'hosts', 'x.yaml'], '', read).out).toBe('2\n');
    expect(filter(['grep', '-vc', ':'], yaml)).toBe('2\n');
  });
  it('reads a basic regular expression unless -E is given', () => {
    expect(grep(['a|b'], 'a|b\nab\n').out).toBe('a|b\n');
    expect(grep(['-E', 'a|b'], 'a|b\nc\nb\n').out).toBe('a|b\nb\n');
    expect(grep(['a\\|c'], 'a\nb\nc\n').out).toBe('a\nc\n');
  });
  it('answers with GNU grep exit codes', () => {
    expect(grep(['nothing', 'x.yaml'], '', read).code).toBe(1);
    expect(grep(['hosts', 'missing.yaml'], '', read)).toEqual({ out: '', err: 'grep: missing.yaml: No such file or directory\n', code: 2 });
  });
});
