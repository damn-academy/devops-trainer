// date(1) of GNU coreutils for the lab terminal: the learner notes the current
// time in UTC to restore a database to it (RestoreJob options.recoveryTime,
// RFC 3339). Supports -u/--utc, -I[seconds] and +FORMAT with the common
// conversions; the time is the tab's clock, the same clock the database
// commits and the backup controller use.
import { registerCommand } from '../ext';
import { bi, t } from '../../../core/i18n';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Formats a moment like date(1). The tab runs in UTC, so local time is UTC as well. */
export function formatDate(d: Date, format: string): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const parts: Record<string, () => string> = {
    Y: () => String(d.getUTCFullYear()), m: () => two(d.getUTCMonth() + 1), d: () => two(d.getUTCDate()),
    H: () => two(d.getUTCHours()), M: () => two(d.getUTCMinutes()), S: () => two(d.getUTCSeconds()),
    N: () => String(d.getUTCMilliseconds() * 1_000_000).padStart(9, '0'), s: () => String(Math.floor(d.getTime() / 1000)),
    a: () => DAYS[d.getUTCDay()], b: () => MONTHS[d.getUTCMonth()], e: () => String(d.getUTCDate()).padStart(2, ' '),
    Z: () => 'UTC', z: () => '+0000', F: () => `${parts.Y()}-${parts.m()}-${parts.d()}`, T: () => `${parts.H()}:${parts.M()}:${parts.S()}`, '%': () => '%',
  };
  return format.replace(/%([A-Za-z%])/g, (all, c: string) => parts[c]?.() ?? all);
}

registerCommand({
  names: ['date'],
  help: [['date -u +%Y-%m-%dT%H:%M:%SZ', t(bi('текущее время в UTC', 'the current time in UTC'))]],
  async run(_ctx, args, io) {
    const now = new Date();
    const format = args.find((a) => a.startsWith('+'));
    const iso = args.find((a) => /^(-I|--iso-8601)/.test(a));
    const bad = args.find((a) => a.startsWith('-') && !['-u', '--utc', '--universal'].includes(a) && !/^(-I|--iso-8601)/.test(a));
    if (bad) { io.err(`date: invalid option -- '${bad.replace(/^-+/, '')}'\nTry 'date --help' for more information.\n`); return 1; }
    if (format) io.out(`${formatDate(now, format.slice(1))}\n`);
    else if (iso) io.out(`${formatDate(now, /seconds/.test(iso) || iso === '-Iseconds' ? '%Y-%m-%dT%H:%M:%S+00:00' : '%Y-%m-%d')}\n`);
    else io.out(`${formatDate(now, '%a %b %e %H:%M:%S UTC %Y')}\n`);
    return 0;
  },
});
