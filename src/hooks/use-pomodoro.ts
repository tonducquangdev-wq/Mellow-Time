import {
  useMellowTimeDispatch,
  useMellowTimeSelector,
} from '@/context/mellowtime-context';
import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { FOCUS_CYCLE_LENGTH } from '@/constants/mellowtime-theme';
import { taskRestMinutes, totalTaskFocusMs, totalTaskPlanMs } from '@/context/mellowtime-task-queue';
import type { TimerMode } from '@/types/mellowtime';

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const seconds = safe % 60;
  const minutes = Math.floor(safe / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function usePomodoro() {
  const dispatch = useMellowTimeDispatch();
  const { prepareChime } = useMellowTimeAudio();
  const mode = useMellowTimeSelector((state) => state.mode);
  const remainingMs = useMellowTimeSelector((state) =>
    state.taskTimerEnabled && state.mode === 'focus' ? totalTaskFocusMs(state) : state.remainingMs);
  const phaseDurationMs = useMellowTimeSelector((state) =>
    state.taskTimerEnabled && state.mode === 'focus' ? totalTaskPlanMs(state) : state.phaseDurationMs);
  const isRunning = useMellowTimeSelector((state) => state.endsAt !== null);
  const restMinutes = useMellowTimeSelector(state => state.taskTimerEnabled ? taskRestMinutes(state) : state.settings.shortBreakMinutes);
  const completedFocusInCycle = useMellowTimeSelector((state) => state.completedFocusInCycle);
  const enabled = useMellowTimeSelector(state => state.taskTimerEnabled);
  const completed = useMellowTimeSelector(state => state.taskQueue?.entries.filter(e => e.remainingMs === 0).length ?? 0);
  const total = useMellowTimeSelector(state => state.taskQueue?.entries.length ?? state.tasks.filter(t => !t.completed).length);

  return {
    mode,
    progress: phaseDurationMs > 0 ? Math.max(0, Math.min(1, 1 - remainingMs / phaseDurationMs)) : 0,
    isRunning,
    canStart: isRunning || remainingMs > 0,
    allTasksDone: enabled && total > 0 && completed === total,
    finished: enabled && total > 0 && completed === total && mode === 'focus' && remainingMs === 0,
    restMinutes,
    canRest: mode !== 'focus' || (remainingMs > 0 && restMinutes > 0),
    clock: formatClock(Math.ceil(remainingMs / 1_000)),
    completedFocusInCycle: enabled ? completed : completedFocusInCycle,
    cycleLength: enabled ? total : FOCUS_CYCLE_LENGTH,
    toggle: () => {
      if (!isRunning && remainingMs <= 0) return;
      if (!isRunning) prepareChime();
      dispatch({ type: 'TOGGLE_RUNNING', now: Date.now() });
    },
    startRest: (minutes = restMinutes) => {
      if (minutes <= 0) return;
      prepareChime();
      dispatch({ type: 'START_REST', minutes, now: Date.now() });
    },
    reset: () => dispatch({ type: 'RESET', now: Date.now() }),
    setMode: (mode: TimerMode) => dispatch({ type: 'SET_MODE', mode, now: Date.now() }),
  };
}
