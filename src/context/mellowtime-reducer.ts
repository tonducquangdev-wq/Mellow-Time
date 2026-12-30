import { captureMix, cleanMixName, MAX_MIX_NAME_LENGTH, MAX_MIX_PRESETS, mixNameKey, withMixVolumes } from './mellowtime-mix-presets.ts';
/** Pure reducer + helpers for MellowTime state — unit-testable, no React. */

import type {
  MellowTimeAction,
  MellowTimeState,
  TimerMode,
} from '@/types/mellowtime';
import {
  DEFAULT_TIMER_SETTINGS,
  FOCUS_CYCLE_LENGTH,
  AMBIENT_SOUNDS,
  SAMPLE_TASKS,
} from '../constants/mellowtime-theme.ts';
import { reconcileTaskQueue, taskQueueReducer } from './mellowtime-task-queue.ts';
import { addFocusCycles, addFocusInterval } from './mellowtime-analytics.ts';

export function secondsForMode(
  mode: TimerMode,
  settings: MellowTimeState['settings'],
): number {
  switch (mode) {
    case 'focus':
      return settings.focusMinutes * 60;
    case 'shortBreak':
    case 'longBreak':
      return settings.shortBreakMinutes * 60;
  }
}

export const INITIAL_STATE: MellowTimeState = {
  taskTimerEnabled: false,
  taskQueue: null,
  mode: 'focus',
  remainingMs: DEFAULT_TIMER_SETTINGS.focusMinutes * 60_000,
  phaseDurationMs: DEFAULT_TIMER_SETTINGS.focusMinutes * 60_000,
  endsAt: null,
  suspendedFocus: null,
  completedPhases: 0,
  completedFocusInCycle: 0,
  totalFocusSessions: 0,
  focusedMinutesLive: 0,
  focusByDay: {},
  tasks: SAMPLE_TASKS,
  activeTaskId: SAMPLE_TASKS.find((t) => !t.completed)?.id ?? null,
  sounds: AMBIENT_SOUNDS,
  mixPresets: [],
  soundEnabled: true,
  activeModule: 'sounds',
  settings: { ...DEFAULT_TIMER_SETTINGS, keepScreenAwake: false },
};

/** New app sessions use tasks; legacy pure timing remains for old fixtures/checkpoints. */
export const TASK_TIMER_INITIAL_STATE: MellowTimeState = { ...INITIAL_STATE, taskTimerEnabled: true };

function resetPhase(state: MellowTimeState, mode: TimerMode): MellowTimeState {
  const phaseDurationMs = secondsForMode(mode, state.settings) * 1_000;
  return { ...state, mode, remainingMs: phaseDurationMs, phaseDurationMs, endsAt: null };
}

function resumeFocus(state: MellowTimeState): MellowTimeState {
  const checkpoint = state.suspendedFocus;
  if (!checkpoint) return resetPhase(state, 'focus');
  return {
    ...state, mode: 'focus', endsAt: null, suspendedFocus: null,
    phaseDurationMs: checkpoint.phaseDurationMs, remainingMs: checkpoint.remainingMs,
  };
}

function reconcileTimer(state: MellowTimeState, now: number): MellowTimeState {
  if (state.taskTimerEnabled) return reconcileTaskQueue(state, now);
  let current = state;
  while (current.endsAt !== null) {
    const endsAt = current.endsAt;
    const remainingMs = Math.min(current.remainingMs, Math.max(0, endsAt - now));
    const elapsedMs = current.remainingMs - remainingMs;
    const focusedMinutesLive = current.focusedMinutesLive +
      (current.mode === 'focus' ? elapsedMs / 60_000 : 0);
    const focusByDay = current.mode === 'focus' && elapsedMs > 0
      ? addFocusInterval(current.focusByDay, endsAt - current.remainingMs, endsAt - remainingMs, now)
      : current.focusByDay;

    if (remainingMs > 0) {
      return elapsedMs === 0 ? current : { ...current, remainingMs, focusedMinutesLive, focusByDay };
    }

    const finishedFocus = current.mode === 'focus';
    const completedFocusInCycle =
      (current.completedFocusInCycle + Number(finishedFocus)) % FOCUS_CYCLE_LENGTH;
    const nextMode = finishedFocus
      ? completedFocusInCycle === 0 ? 'longBreak' : 'shortBreak'
      : 'focus';
    const checkpoint = !finishedFocus ? current.suspendedFocus : null;
    const completed = {
      ...current,
      completedFocusInCycle,
      completedPhases: current.completedPhases + 1,
      totalFocusSessions: current.totalFocusSessions + Number(finishedFocus),
      focusedMinutesLive,
      focusByDay,
    };
    current = nextMode === 'focus' ? resumeFocus(completed) : resetPhase(completed, nextMode);

    if (!current.settings.autoAdvance || (checkpoint && !checkpoint.wasRunning)) return current;

    let startsAt = endsAt;
    if (nextMode === 'focus' && !checkpoint && completedFocusInCycle === 0) {
      // Skip whole cycles during a long suspension, then reconcile the last partial cycle.
      const { focusMinutes, shortBreakMinutes } = current.settings;
      const cycleMs = (focusMinutes + shortBreakMinutes) * FOCUS_CYCLE_LENGTH * 60_000;
      const cycles = Math.floor((now - startsAt) / cycleMs);
      if (cycles > 0) {
        current.focusByDay = addFocusCycles(current.focusByDay, startsAt, cycles, {
          focusMs: focusMinutes * 60_000,
          shortMs: shortBreakMinutes * 60_000,
          longMs: shortBreakMinutes * 60_000,
          focusCount: FOCUS_CYCLE_LENGTH,
        }, now);
      }
      startsAt += cycles * cycleMs;
      current.focusedMinutesLive += cycles * FOCUS_CYCLE_LENGTH * focusMinutes;
      current.totalFocusSessions += cycles * FOCUS_CYCLE_LENGTH;
      current.completedPhases += cycles * FOCUS_CYCLE_LENGTH * 2;
    }
    current = { ...current, endsAt: startsAt + current.remainingMs };
  }
  return current;
}

export function mellowtimeReducer(
  state: MellowTimeState,
  action: MellowTimeAction,
): MellowTimeState {
  const taskResult = taskQueueReducer(state, action);
  if (taskResult) return taskResult;
  switch (action.type) {
    case 'TICK':
      return reconcileTimer(state, action.now);
    case 'PAUSE': {
      if (state.endsAt === null) return state;
      return {
        ...reconcileTimer(state, action.now),
        endsAt: null,
      };
    }
    case 'TOGGLE_RUNNING': {
      if (state.endsAt !== null) return mellowtimeReducer(state, { type: 'PAUSE', now: action.now });
      return { ...state, endsAt: action.now + state.remainingMs };
    }
    case 'START_REST': {
      if (!Number.isInteger(action.minutes) || action.minutes < 1 || action.minutes > 480) return state;
      const current = reconcileTimer(state, action.now);
      // Switching early records only elapsed focus and freezes the remaining time.
      // If a rest is already running, do not replace the original checkpoint.
      const suspendedFocus = current.mode === 'focus'
        ? (current.endsAt !== null || current.remainingMs < current.phaseDurationMs
          ? { remainingMs: current.remainingMs, phaseDurationMs: current.phaseDurationMs, wasRunning: current.endsAt !== null }
          : null)
        : current.suspendedFocus;
      const ready = resetPhase({
        ...current,
        suspendedFocus,
        settings: { ...current.settings, shortBreakMinutes: action.minutes, longBreakMinutes: action.minutes },
      }, 'shortBreak');
      return { ...ready, endsAt: action.now + ready.phaseDurationMs };
    }
    case 'SET_MODE': {
      const current = reconcileTimer(state, action.now);
      if (current.mode === action.mode) return current;
      if (action.mode === 'focus' && current.suspendedFocus) {
        const shouldResume = current.suspendedFocus.wasRunning;
        const focus = resumeFocus(current);
        return shouldResume ? { ...focus, endsAt: action.now + focus.remainingMs } : focus;
      }
      return resetPhase(current, action.mode);
    }
    case 'RESET': {
      const current = reconcileTimer(state, action.now);
      return resetPhase(current, current.mode);
    }
    case 'SET_MODULE':
      return { ...state, activeModule: action.module };
    case 'ADD_TASK': {
      const tasks = [...state.tasks, action.task];
      return {
        ...state,
        tasks,
        activeTaskId: state.activeTaskId ?? action.task.id,
      };
    }
    case 'TOGGLE_TASK': {
      const tasks = state.tasks.map((task) =>
        task.id === action.id ? { ...task, completed: !task.completed } : task,
      );
      return {
        ...state,
        tasks,
        activeTaskId: state.activeTaskId === action.id
          ? (tasks.find((task) => !task.completed)?.id ?? null)
          : state.activeTaskId,
      };
    }
    case 'DELETE_TASK': {
      const tasks = state.tasks.filter((task) => task.id !== action.id);
      return {
        ...state,
        tasks,
        activeTaskId:
          state.activeTaskId === action.id
            ? (tasks.find((t) => !t.completed)?.id ?? null)
            : state.activeTaskId,
      };
    }
    case 'SET_ACTIVE_TASK':
      return action.id === null || state.tasks.some((task) => task.id === action.id && !task.completed)
        ? { ...state, activeTaskId: action.id }
        : state;
    case 'SET_SOUND_PLAYING': {
      const sound = state.sounds.find(({ id }) => id === action.id);
      if (!sound || sound.playing === action.playing) return state;
      return { ...state, sounds: state.sounds.map((item) =>
        item.id === action.id ? { ...item, playing: action.playing } : item,
      ) };
    }
    case 'STOP_ALL_SOUNDS':
      return state.sounds.some((sound) => sound.playing)
        ? { ...state, sounds: state.sounds.map((sound) => sound.playing ? { ...sound, playing: false } : sound) }
        : state;
    case 'SET_SOUND_VOLUME':
      return {
        ...state,
        sounds: state.sounds.map((sound) =>
          sound.id === action.id
            ? { ...sound, volume: Number.isFinite(action.volume) ? Math.max(0, Math.min(100, action.volume)) : sound.volume }
            : sound,
        ),
      };
    case 'SAVE_MIX_PRESET': {
      const name = cleanMixName(action.name);
      if (!name || name.length > MAX_MIX_NAME_LENGTH || state.mixPresets.length >= MAX_MIX_PRESETS ||
          !/^mix-[a-z0-9-]{1,76}$/.test(action.id) ||
          state.mixPresets.some((item) => item.id === action.id || mixNameKey(item.name) === mixNameKey(name))) return state;
      const levels = captureMix(state.sounds);
      return levels.length ? { ...state, mixPresets: [...state.mixPresets, { id: action.id, name, levels }] } : state;
    }
    case 'DELETE_MIX_PRESET': {
      const mixPresets = state.mixPresets.filter(({ id }) => id !== action.id);
      return mixPresets.length === state.mixPresets.length ? state : { ...state, mixPresets };
    }
    case 'SET_MIX_VOLUMES': {
      const sounds = withMixVolumes(state.sounds, action.levels);
      return sounds === state.sounds ? state : { ...state, sounds };
    }
    case 'SET_SOUND_MASTER':
      return { ...state, soundEnabled: action.enabled };
    case 'UPDATE_SETTINGS': {
      const current = reconcileTimer(state, action.now);
      const settings = { ...current.settings, ...action.settings };
      for (const key of ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes'] as const) {
        if (!Number.isInteger(settings[key]) || settings[key] < 1 || settings[key] > 480) {
          settings[key] = current.settings[key];
        }
      }
      if (settings.miniScene !== 'oasis' && settings.miniScene !== 'ocean') {
        delete settings.miniScene;
      }
      if (typeof settings.miniSceneMotion !== 'boolean') delete settings.miniSceneMotion;
      const updated = { ...current, settings };
      return !current.taskTimerEnabled && current.endsAt === null &&
        current.remainingMs === current.phaseDurationMs &&
        secondsForMode(current.mode, settings) !== secondsForMode(current.mode, current.settings)
        ? resetPhase(updated, current.mode)
        : updated;
    }
    default:
      return state;
  }
}
