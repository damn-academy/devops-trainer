// The schedule of a ScheduledBackup: six cron fields with seconds first
// (second minute hour day-of-month month day-of-week), as CloudNativePG reads
// it; a five-field schedule is read without seconds. Times are UTC.

function field(spec: string, v: number, min: number, max: number): boolean {
  return spec.split(',').some((part) => {
    const [range, stepS] = part.split('/');
    const step = stepS ? Number(stepS) : 1;
    let lo = min;
    let hi = max;
    if (range !== '*' && range !== '?') {
      const [a, b] = range.split('-').map(Number);
      lo = a;
      hi = b ?? (stepS ? max : a);
    }
    return v >= lo && v <= hi && (v - lo) % step === 0;
  });
}

export function cronMatches(schedule: string, d: Date): boolean {
  const macros: Record<string, string> = { '@hourly': '0 0 * * * *', '@daily': '0 0 0 * * *', '@midnight': '0 0 0 * * *', '@weekly': '0 0 0 * * 0', '@monthly': '0 0 0 1 * *', '@yearly': '0 0 0 1 1 *' };
  let f = (macros[schedule.trim()] ?? schedule).trim().split(/\s+/);
  if (f.length === 5) f = ['0', ...f];
  if (f.length !== 6) return false;
  const [s, m, h, dom, mon, dow] = f;
  return field(s, d.getUTCSeconds(), 0, 59) && field(m, d.getUTCMinutes(), 0, 59) && field(h, d.getUTCHours(), 0, 23)
    && field(dom, d.getUTCDate(), 1, 31) && field(mon, d.getUTCMonth() + 1, 1, 12) && field(dow, d.getUTCDay(), 0, 6);
}
