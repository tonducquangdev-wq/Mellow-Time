import type { MellowTimeAction, MellowTimeState, Task, TaskQueue, TaskQueueEntry } from '@/types/mellowtime';
import { addFocusInterval } from './mellowtime-analytics.ts';
import { FOCUS_CYCLE_LENGTH } from '../constants/mellowtime-theme.ts';

const minute = 60_000;
export function validTaskMinutes(focus: unknown, rest: unknown): boolean {
  return typeof focus === 'number' && Number.isInteger(focus) && focus >= 1 && focus <= 480 &&
    typeof rest === 'number' && Number.isInteger(rest) && rest >= 0 && rest <= 480;
}
export function durationsForTask(task: Task, settings: MellowTimeState['settings']) {
  return {
    focusMinutes: Number.isInteger(task.focusMinutes) && task.focusMinutes! >= 1 && task.focusMinutes! <= 480
      ? task.focusMinutes! : settings.focusMinutes,
    restMinutes: Number.isInteger(task.restMinutes) && task.restMinutes! >= 0 && task.restMinutes! <= 480
      ? task.restMinutes! : settings.shortBreakMinutes,
  };
}
function entry(task: Task, settings: MellowTimeState['settings']): TaskQueueEntry {
  const d = durationsForTask(task, settings);
  return { id: task.id, focusMs: d.focusMinutes * minute, restMs: d.restMinutes * minute, remainingMs: d.focusMinutes * minute };
}
function nextId(queue: TaskQueue) {
  return queue.entries.find(e => e.remainingMs > 0)?.id ?? null;
}
function makeQueue(state: MellowTimeState): TaskQueue {
  const entries = state.tasks.filter(task => !task.completed).map(task => entry(task, state.settings));
  const selected = entries.find(e => e.id === state.activeTaskId);
  return { entries: selected ? [selected, ...entries.filter(e => e !== selected)] : entries, currentId: selected?.id ?? entries[0]?.id ?? null };
}
function currentEntry(queue: TaskQueue | null) {
  return queue?.entries.find(e => e.id === queue.currentId && e.remainingMs > 0);
}
export function totalTaskFocusMs(state: MellowTimeState): number {
  return state.taskQueue
    ? state.taskQueue.entries.reduce((sum, e) => sum + e.remainingMs, 0)
    : state.tasks.reduce((sum, t) => sum + (t.completed ? 0 : durationsForTask(t, state.settings).focusMinutes * minute), 0);
}
export function totalTaskPlanMs(state: MellowTimeState): number {
  return state.taskQueue ? state.taskQueue.entries.reduce((sum, e) => sum + e.focusMs, 0) : totalTaskFocusMs(state);
}
export function taskRestMinutes(state: MellowTimeState): number {
  const selected = currentEntry(state.taskQueue);
  if (selected) return selected.restMs / minute;
  const task = state.tasks.find(t => t.id === state.activeTaskId && !t.completed) ?? state.tasks.find(t => !t.completed);
  return task ? durationsForTask(task, state.settings).restMinutes : 0;
}

function withQueue(state: MellowTimeState, queue: TaskQueue): MellowTimeState {
  const activeId = queue.currentId;
  return { ...state, taskQueue: queue, activeTaskId: activeId };
}
function focusPhase(state: MellowTimeState, queue: TaskQueue, startAt: number | null): MellowTimeState {
  const active = currentEntry(queue);
  return {
    ...withQueue(state, queue), mode: 'focus', suspendedFocus: null,
    remainingMs: active?.remainingMs ?? 0, phaseDurationMs: active?.focusMs ?? minute,
    endsAt: active && startAt !== null ? startAt + active.remainingMs : null,
  };
}
function changeRemaining(queue: TaskQueue, id: string, remainingMs: number): TaskQueue {
  return { ...queue, entries: queue.entries.map(e => e.id === id ? { ...e, remainingMs } : e) };
}
function restPhase(state: MellowTimeState, queue: TaskQueue, durationMs: number, startAt: number | null): MellowTimeState {
  return { ...withQueue(state, queue), mode: 'shortBreak', remainingMs: durationMs, phaseDurationMs: durationMs,
    endsAt: startAt === null ? null : startAt + durationMs };
}

/** Reconcile the finite queue against wall time. Only focus contributes to analytics. */
export function reconcileTaskQueue(state: MellowTimeState, now: number): MellowTimeState {
  let current = state;
  while (current.endsAt !== null && current.taskQueue) {
    const end = current.endsAt;
    const oldRemaining = current.remainingMs;
    const remainingMs = Math.min(oldRemaining, Math.max(0, end - now));
    const elapsed = oldRemaining - remainingMs;
    const queue: TaskQueue = current.taskQueue;
    if (current.mode === 'focus') {
      const active = currentEntry(queue);
      if (!active) return focusPhase(current, { ...queue, currentId: nextId(queue) }, null);
      const nextQueue = elapsed > 0 ? changeRemaining(queue, active.id, remainingMs) : queue;
      if (elapsed > 0) {
        current = { ...current, remainingMs, taskQueue: nextQueue,
          focusedMinutesLive: current.focusedMinutesLive + elapsed / minute,
          focusByDay: addFocusInterval(current.focusByDay, end - oldRemaining, end - remainingMs, now) };
      }
      if (remainingMs > 0) return current;
      const updatedQueue = { ...nextQueue, currentId: nextId(nextQueue) };
      current = {
        ...withQueue(current, updatedQueue),
        tasks: current.tasks.map(t => t.id === active.id ? { ...t, completed: true } : t),
        completedPhases: current.completedPhases + 1,
        completedFocusInCycle: (current.completedFocusInCycle + 1) % FOCUS_CYCLE_LENGTH,
        totalFocusSessions: current.totalFocusSessions + 1,
        suspendedFocus: null,
      };
      if (active.restMs > 0) {
        current = restPhase(current, updatedQueue, active.restMs, current.settings.autoAdvance ? end : null);
      } else {
        current = focusPhase(current, updatedQueue, current.settings.autoAdvance ? end : null);
      }
    } else {
      if (remainingMs > 0) return elapsed > 0 ? { ...current, remainingMs } : current;
      const resume = current.suspendedFocus;
      current = focusPhase({ ...current, completedPhases: current.completedPhases + 1 }, queue,
        current.settings.autoAdvance && (!resume || resume.wasRunning) ? end : null);
    }
  }
  return current;
}

function prepareQueue(state: MellowTimeState): MellowTimeState {
  if (state.taskQueue) return state;
  return focusPhase(state, makeQueue(state), null);
}
function taskMutation(state: MellowTimeState, tasks: Task[], selected = state.activeTaskId): MellowTimeState {
  const active = tasks.some(t => t.id === selected && !t.completed) ? selected : tasks.find(t => !t.completed)?.id ?? null;
  if (!state.taskQueue) return { ...state, tasks, activeTaskId: active };

  const byId = new Map(tasks.map(t => [t.id, t]));
  const old = state.taskQueue;
  const entries = old.entries.flatMap(e => {
    const t = byId.get(e.id);
    if (!t) return [];
    byId.delete(e.id);
    if (t.completed) return [{ ...e, remainingMs: 0 }];
    const d = entry(t, state.settings);
    if (e.remainingMs === 0) return [d]; // explicitly reopened
    const prior = state.tasks.find(task => task.id === t.id);
    if (prior?.focusMinutes === t.focusMinutes && prior?.restMinutes === t.restMinutes) return [e];
    const used = Math.max(0, e.focusMs - e.remainingMs);
    // Changing the duration of an unfinished task preserves elapsed focus;
    // don't silently finish it if the new duration is shorter.
    return [{ ...d, remainingMs: Math.max(1, d.focusMs - used) }];
  });
  for (const t of byId.values()) if (!t.completed) entries.push(entry(t, state.settings));
  const q: TaskQueue = {
    entries, currentId: entries.some(e => e.id === old.currentId && e.remainingMs > 0)
      ? old.currentId : entries.find(e => e.remainingMs > 0)?.id ?? null,
  };
  const changed = { ...withQueue(state, q), tasks };
  if (state.mode !== 'focus') {
    // Manual-rest checkpoint belongs to the task that was interrupted. If it
    // was removed/completed, skip the interrupted checkpoint, not the next task.
    return q.currentId !== old.currentId ? { ...changed, suspendedFocus: null } : changed;
  }
  const e = currentEntry(q);
  const prev = currentEntry(old);
  if (prev?.id === e?.id && prev?.remainingMs === e?.remainingMs && prev?.focusMs === e?.focusMs) return changed;
  const now = state.endsAt === null ? null : state.endsAt - state.remainingMs;
  return focusPhase(changed, q, now);
}

export function taskQueueReducer(state: MellowTimeState, action: MellowTimeAction): MellowTimeState | undefined {
  if (!state.taskTimerEnabled) return undefined;
  if (action.type === 'TICK') return reconcileTaskQueue(state, action.now);
  if (action.type === 'TOGGLE_RUNNING' || action.type === 'PAUSE') {
    const current = reconcileTaskQueue(state, action.now);
    if (state.endsAt !== null) return { ...current, endsAt: null }; // manual pause even if crossed a boundary
    if (action.type === 'PAUSE') return current;
    const ready = prepareQueue(current);
    return ready.remainingMs > 0 ? { ...ready, endsAt: action.now + ready.remainingMs } : ready;
  }
  if (action.type === 'START_REST') {
    const current = prepareQueue(reconcileTaskQueue(state, action.now));
    if (current.mode !== 'focus' || !current.taskQueue) return current;
    const active = currentEntry(current.taskQueue);
    if (!active || active.restMs === 0) return current;
    const checkpoint = { remainingMs: active.remainingMs, phaseDurationMs: active.focusMs, wasRunning: current.endsAt !== null };
    return restPhase({ ...current, suspendedFocus: checkpoint }, current.taskQueue, active.restMs, action.now);
  }
  if (action.type === 'SET_MODE') {
    const current = reconcileTaskQueue(state, action.now);
    if (action.mode === 'focus' && current.mode !== 'focus' && current.taskQueue) {
      return focusPhase(current, current.taskQueue, current.suspendedFocus?.wasRunning === false ? null : action.now);
    }
    if (action.mode !== 'focus' && current.mode === 'focus') return taskQueueReducer(current, { type: 'START_REST', minutes: taskRestMinutes(current), now: action.now });
    return current;
  }
  if (action.type === 'RESET') {
    const current = reconcileTaskQueue(state, action.now);
    // Only unfinished tasks are reset; completed tasks and recorded focus stay intact.
    return focusPhase(current, makeQueue(current), null);
  }
  if (action.type === 'ADD_TASK' || action.type === 'DELETE_TASK' || action.type === 'TOGGLE_TASK' ||
      action.type === 'SET_ACTIVE_TASK' || action.type === 'UPDATE_TASK_DURATION') {
    const current = reconcileTaskQueue(state, action.now ?? (state.endsAt !== null ? state.endsAt - state.remainingMs : 0));
    if (action.type === 'ADD_TASK') {
      if (current.tasks.some(t => t.id === action.task.id)) return current;
      return taskMutation(current, [...current.tasks, action.task]);
    }
    if (action.type === 'DELETE_TASK') return taskMutation(current, current.tasks.filter(t => t.id !== action.id));
    if (action.type === 'TOGGLE_TASK') return taskMutation(current, current.tasks.map(t => t.id === action.id ? { ...t, completed: !t.completed } : t));
    if (action.type === 'UPDATE_TASK_DURATION') {
      if (!validTaskMinutes(action.focusMinutes, action.restMinutes)) return current;
      return taskMutation(current, current.tasks.map(t => t.id === action.id && !t.completed
        ? { ...t, focusMinutes: action.focusMinutes, restMinutes: action.restMinutes } : t));
    }
    if (action.id === null || !current.tasks.some(t => t.id === action.id && !t.completed)) return current;
    if (!current.taskQueue) return { ...current, activeTaskId: action.id };
    if (current.taskQueue.currentId === action.id) return current;
    return focusPhase(current, { ...current.taskQueue, currentId: action.id }, current.endsAt !== null ? (action.now ?? current.endsAt - current.remainingMs) : null);
  }
  return undefined;
}

/** Queue checkpoint is authoritative for its known task completions on recovery. */
export function applyTaskQueueSnapshot(state: MellowTimeState): MellowTimeState {
  if (!state.taskTimerEnabled || !state.taskQueue) return state;
  const existing = new Set(state.tasks.map(t => t.id));
  const entries = state.taskQueue.entries.filter(e => existing.has(e.id));
  const included = new Set(entries.map(e => e.id));
  // A task added just before closing can exist in the workspace but not yet
  // in an older queue snapshot. Include it instead of silently losing it.
  for (const t of state.tasks) if (!t.completed && !included.has(t.id)) entries.push(entry(t, state.settings));
  const queue = { ...state.taskQueue, entries };
  const byId = new Map(entries.map(e => [e.id, e]));
  const tasks = state.tasks.map(t => {
    const e = byId.get(t.id);
    return e && t.completed !== (e.remainingMs === 0) ? { ...t, completed: e.remainingMs === 0 } : t;
  });
  const id = currentEntry(queue)?.id ?? nextId(queue);
  const current = { ...withQueue(state, { ...queue, currentId: id }), tasks };
  if (state.mode === 'focus' && state.taskQueue.currentId !== id) return focusPhase(current, current.taskQueue!, null);
  return current;
}

/** Migrate an old in-progress Pomodoro into the selected pending task without
 * losing its exact remaining time or double-counting previously measured focus. */
export function migrateLegacyTaskTimer(state: MellowTimeState, hadQueue: boolean, now = Date.now()): MellowTimeState {
  if (!state.taskTimerEnabled) return state;
  if (state.taskQueue) return applyTaskQueueSnapshot(state);
  if (hadQueue || (state.endsAt === null && !state.suspendedFocus && state.remainingMs >= state.phaseDurationMs)) {
    return { ...state, endsAt: null, mode: 'focus', taskQueue: null, suspendedFocus: null };
  }
  const queue = makeQueue(state);
  const active = currentEntry(queue);
  if (!active) {
    // A legacy standalone session with no pending tasks cannot enter the new
    // queue. Keep focus measured up to its current phase deadline, then stop.
    const end = state.endsAt;
    const rem = end === null ? state.remainingMs : Math.min(state.remainingMs, Math.max(0,end-now));
    const history = end !== null && state.mode === 'focus' && rem < state.remainingMs
      ? addFocusInterval(state.focusByDay,end-state.remainingMs,end-rem,now) : state.focusByDay;
    return focusPhase({ ...state, focusByDay: history }, queue, null);
  }
  const checkpoint = state.mode === 'focus' ? { phaseDurationMs: state.phaseDurationMs, remainingMs: state.remainingMs } : state.suspendedFocus;
  const q = checkpoint ? { ...queue, entries: queue.entries.map(e => e.id === active.id
    ? { ...e, focusMs: checkpoint.phaseDurationMs, remainingMs: checkpoint.remainingMs } : e) } : queue;
  return withQueue(state, q);
}
