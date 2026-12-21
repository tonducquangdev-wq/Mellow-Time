import type { FocusHistory } from '@/types/mellowtime';

const MINUTE_MS = 60_000;
const HISTORY_DAYS = 366;
const MAX_DAILY_MS = 26 * 60 * MINUTE_MS;
const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

function midnightAt(timestamp: number, offset = 0): Date {
  const local = new Date(timestamp);
  return new Date(local.getFullYear(), local.getMonth(), local.getDate() + offset);
}

export function localDay(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function oldestDay(now: number): string {
  return localDay(midnightAt(now, 1 - HISTORY_DAYS));
}

function retainRecent(history: FocusHistory, now: number): FocusHistory {
  const oldest = oldestDay(now);
  for (const day of Object.keys(history)) {
    if (day < oldest) delete history[day];
  }
  return history;
}

/** Split the half-open interval at local midnight, including variable-length DST days. */
function addMeasuredFocus(
  history: FocusHistory,
  from: number,
  to: number,
  now: number,
  focusBefore: (elapsed: number) => number,
): FocusHistory {
  // Bound work even if the system clock jumps substantially while a timer is running.
  let cursor = Math.max(from, midnightAt(now, 1 - HISTORY_DAYS).getTime());
  let updated: FocusHistory | undefined;
  while (cursor < to) {
    const end = Math.min(to, midnightAt(cursor, 1).getTime());
    if (!(end > cursor)) break;
    const elapsed = focusBefore(end - from) - focusBefore(cursor - from);
    if (elapsed > 0) {
      const day = localDay(new Date(cursor));
      updated ??= { ...history };
      if (history[day] === undefined) retainRecent(updated, now);
      updated[day] = Math.min(MAX_DAILY_MS, (updated[day] ?? 0) + elapsed);
    }
    cursor = end;
  }
  return updated ?? history;
}

export function addFocusInterval(history: FocusHistory, from: number, to: number, now = to) {
  return addMeasuredFocus(history, from, to, now, (elapsed) => elapsed);
}

export function addFocusCycles(
  history: FocusHistory,
  from: number,
  cycles: number,
  phase: { focusMs: number; shortMs: number; longMs: number; focusCount: number },
  now: number,
): FocusHistory {
  const { focusMs, shortMs, longMs, focusCount } = phase;
  const cycleMs = focusMs * focusCount + shortMs * (focusCount - 1) + longMs;
  const focusBefore = (elapsed: number) => {
    let focused = Math.floor(elapsed / cycleMs) * focusMs * focusCount;
    const remainder = elapsed % cycleMs;
    for (let i = 0; i < focusCount; i += 1) {
      focused += Math.min(focusMs, Math.max(0, remainder - i * (focusMs + shortMs)));
    }
    return focused;
  };
  return addMeasuredFocus(history, from, from + cycles * cycleMs, now, focusBefore);
}

export function restoreFocusHistory(raw: string, now = Date.now()): FocusHistory {
  const decoded: unknown = JSON.parse(raw);
  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
    throw new Error('Invalid MellowTime focus history');
  }
  const snapshot = decoded as { version?: unknown; focusByDay?: unknown };
  if (snapshot.version !== 1 || !snapshot.focusByDay || typeof snapshot.focusByDay !== 'object' ||
      Array.isArray(snapshot.focusByDay)) {
    throw new Error('Unsupported MellowTime focus history');
  }
  const history: FocusHistory = {};
  for (const [day, elapsed] of Object.entries(snapshot.focusByDay)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && typeof elapsed === 'number' &&
      Number.isSafeInteger(elapsed) && elapsed > 0 && elapsed <= MAX_DAILY_MS) {
      const [year, month, date] = day.split('-').map(Number);
      if (localDay(new Date(year, month - 1, date)) === day) history[day] = elapsed;
    }
  }
  return retainRecent(history, now);
}

export function summarizeFocus(history: FocusHistory, now = Date.now()) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = midnightAt(now, index - 6);
    const day = localDay(date);
    return { day, label: weekdays[date.getDay()], minutes: Math.floor((history[day] ?? 0) / MINUTE_MS) };
  });
  const todayMinutes = days[6].minutes;
  let streakDays = 0;
  // An unfinished current day does not break a streak that ended yesterday.
  const startOffset = todayMinutes > 0 ? 0 : -1;
  for (let offset = startOffset; offset > -HISTORY_DAYS; offset -= 1) {
    const day = localDay(midnightAt(now, offset));
    if ((history[day] ?? 0) < MINUTE_MS) break;
    streakDays += 1;
  }
  return { days, todayMinutes, streakDays };
}
