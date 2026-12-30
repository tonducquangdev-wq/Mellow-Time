/** Timer and accounted focus history share one local snapshot.  An absolute
 * deadline survives browser throttling, native suspension and process restart. */
import type { FocusHistory, MellowTimeState, TimerMode, TaskQueue, TaskQueueEntry } from '@/types/mellowtime';
import { FOCUS_CYCLE_LENGTH } from '../constants/mellowtime-theme.ts';
import { restoreFocusHistory } from './mellowtime-analytics.ts';
import { migrateLegacyTaskTimer } from './mellowtime-task-queue.ts';
import { mellowtimeReducer } from './mellowtime-reducer.ts';

type TimerCheckpoint = Pick<MellowTimeState,
  'mode' | 'remainingMs' | 'phaseDurationMs' | 'endsAt' | 'suspendedFocus' | 'completedFocusInCycle'> & { taskQueue?: TaskQueue | null };

const maxDuration = 480 * 60_000;
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}
function duration(value: unknown): value is number {
  return integer(value, 60_000, maxDuration) && value % 60_000 === 0;
}
function readTaskQueue(value: unknown): TaskQueue | null {
  if (!object(value) || !Array.isArray(value.entries) || value.entries.length > 10_000 ||
      !(value.currentId === null || typeof value.currentId === 'string')) return null;
  const seen = new Set<string>();
  const entries: TaskQueueEntry[] = [];
  for (const item of value.entries) {
    if (!object(item) || typeof item.id !== 'string' || !item.id || seen.has(item.id) ||
        !duration(item.focusMs) || !integer(item.restMs, 0, maxDuration) || item.restMs % 60_000 !== 0 ||
        !integer(item.remainingMs, 0, item.focusMs)) return null;
    seen.add(item.id);
    entries.push({ id: item.id, focusMs: item.focusMs, restMs: item.restMs, remainingMs: item.remainingMs });
  }
  if (value.currentId !== null && !entries.some(e => e.id === value.currentId && e.remainingMs > 0)) return null;
  return { entries, currentId: value.currentId };
}
function readCheckpoint(value: unknown): TimerCheckpoint | null {
  if (!object(value)) return null;
  const { mode, remainingMs, phaseDurationMs, endsAt, suspendedFocus, completedFocusInCycle } = value;
  if (!(mode === 'focus' || mode === 'shortBreak' || mode === 'longBreak') ||
      !duration(phaseDurationMs) || !integer(remainingMs, endsAt === null ? 0 : 1, phaseDurationMs) ||
      !(endsAt === null || integer(endsAt, 1, 8_640_000_000_000_000)) ||
      !integer(completedFocusInCycle, 0, FOCUS_CYCLE_LENGTH - 1)) return null;
  let checkpoint: TimerCheckpoint['suspendedFocus'] = null;
  if (suspendedFocus !== null) {
    if (mode === 'focus' || !object(suspendedFocus) ||
        !duration(suspendedFocus.phaseDurationMs) ||
        !integer(suspendedFocus.remainingMs, 1, suspendedFocus.phaseDurationMs) ||
        typeof suspendedFocus.wasRunning !== 'boolean') return null;
    checkpoint = {
      remainingMs: suspendedFocus.remainingMs,
      phaseDurationMs: suspendedFocus.phaseDurationMs,
      wasRunning: suspendedFocus.wasRunning,
    };
  }
  const queue = value.taskQueue === undefined ? undefined : value.taskQueue === null ? null : readTaskQueue(value.taskQueue);
  if (value.taskQueue !== undefined && value.taskQueue !== null && !queue) return null;
  if (queue && mode === 'focus' && endsAt !== null &&
      !queue.entries.some(e => e.id === queue.currentId && e.remainingMs === remainingMs)) return null;
  // Corrupt future deadlines must not make a phase longer than its saved duration.
  return { mode: mode as TimerMode, remainingMs, phaseDurationMs, endsAt, suspendedFocus: checkpoint, completedFocusInCycle, ...(queue !== undefined ? { taskQueue: queue } : {}) };
}
export function readFocusSession(raw: string, now = Date.now()): { focusByDay: FocusHistory; timer: TimerCheckpoint | null } {
  const focusByDay = restoreFocusHistory(raw, now);
  const data: unknown = JSON.parse(raw);
  let timer = object(data) ? readCheckpoint(data.timer) : null;
  if (timer && timer.endsAt !== null && timer.endsAt - now > timer.remainingMs) {
    // A clock moved backward or an invalid future timestamp: keep the remaining
    // interval, never invent extra focus time before this device's current time.
    timer = { ...timer, endsAt: now + timer.remainingMs };
  }
  return { focusByDay, timer };
}
export function restoreFocusSession(raw: string, initial: MellowTimeState, now = Date.now()): MellowTimeState {
  const { focusByDay, timer } = readFocusSession(raw, now);
  const saved = migrateLegacyTaskTimer({ ...initial, focusByDay, ...(timer ?? {}) }, timer?.taskQueue !== undefined, now);
  const restored = timer ? mellowtimeReducer(saved, { type: 'TICK', now }) : saved;
  // The live-stat label is per app opening. Restored history still includes any
  // elapsed time while closed; do not replay old completion sounds on startup.
  return { ...restored, focusedMinutesLive: 0, completedPhases: 0, totalFocusSessions: 0 };
}
export function focusSessionChanged(before: MellowTimeState, after: MellowTimeState): boolean {
  return before.focusByDay !== after.focusByDay || before.mode !== after.mode ||
    before.remainingMs !== after.remainingMs || before.phaseDurationMs !== after.phaseDurationMs ||
    before.endsAt !== after.endsAt || before.suspendedFocus !== after.suspendedFocus ||
    before.completedFocusInCycle !== after.completedFocusInCycle || before.taskQueue !== after.taskQueue;
}
export function serializeFocusSession(state: MellowTimeState): string {
  const { mode, remainingMs, phaseDurationMs, endsAt, suspendedFocus, completedFocusInCycle, focusByDay } = state;
  const timer: TimerCheckpoint = { mode, remainingMs, phaseDurationMs, endsAt, suspendedFocus, completedFocusInCycle,
    ...(state.taskTimerEnabled ? { taskQueue: state.taskQueue } : {}) };
  // Version 1 remains readable by legacy builds and history export. The timer
  // extension is local-only and not included in portable backups.
  return JSON.stringify({ version: 1, focusByDay, timer });
}
