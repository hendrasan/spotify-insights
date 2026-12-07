import type { DayStat, MetricMode } from './types';

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function fmtHours(ms: number): string {
  const hours = ms / 3600000;
  return hours >= 100 ? `${Math.round(hours).toLocaleString()}h` : `${hours.toFixed(1)}h`;
}

export function fmtHoursPrecise(ms: number): string {
  return `${(ms / 3600000).toFixed(1)}h`;
}

export function fmtMins(ms: number): string {
  return `${Math.round(ms / 60000).toLocaleString()} min`;
}

export function fmtDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function fmtMetric(ms: number, plays: number, metric: MetricMode): string {
  return metric === 'time' ? fmtDuration(ms) : `${plays.toLocaleString()} plays`;
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fmtDateNice(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

export function fmtMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function fmtMonthShort(y: number, m: number): string {
  return `${MONTH_NAMES[m]} '${String(y).slice(2)}`;
}

export function topFromMap(map: Map<string, number>): { key: string; val: number } {
  let bestK = '-';
  let bestV = -1;
  for (const [k, v] of map) {
    if (v > bestV) {
      bestV = v;
      bestK = k;
    }
  }
  return { key: bestK, val: bestV };
}

export function topStatFromMap(
  map: Map<string, DayStat>,
  metric: MetricMode,
): { key: string; ms: number; plays: number } {
  let bestK = '-';
  let bestMs = 0;
  let bestPlays = 0;
  let bestVal = -1;

  for (const [k, stat] of map) {
    const val = metric === 'time' ? stat.ms : stat.plays;
    const tie = val === bestVal && (metric === 'plays' ? stat.ms > bestMs : stat.plays > bestPlays);
    if (val > bestVal || tie) {
      bestVal = val;
      bestK = k;
      bestMs = stat.ms;
      bestPlays = stat.plays;
    }
  }

  return { key: bestK, ms: bestMs, plays: bestPlays };
}
