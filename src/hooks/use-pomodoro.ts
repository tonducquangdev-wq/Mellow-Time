import {
  useMellowTimeDispatch,
  useMellowTimeSelector,
} from '@/context/mellowtime-context';
import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { FOCUS_CYCLE_LENGTH } from '@/constants/mellowtime-theme';
import type { TimerMode } from '@/types/mellowtime';

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function usePomodoro() {
  const dispatch = useMellowTimeDispatch();
  const { prepareChime } = useMellowTimeAudio();
  const mode = useMellowTimeSelector((state) => state.mode);
  const remainingMs = useMellowTimeSelector((state) => state.remainingMs);
  const phaseDurationMs = useMellowTimeSelector((state) => state.phaseDurationMs);
  const isRunning = useMellowTimeSelector((state) => state.endsAt !== null);
  const completedFocusInCycle = useMellowTimeSelector((state) => state.completedFocusInCycle);

  return {
    mode,
    progress: 1 - remainingMs / phaseDurationMs,
    isRunning,
    clock: formatClock(Math.ceil(remainingMs / 1_000)),
    completedFocusInCycle,
    cycleLength: FOCUS_CYCLE_LENGTH,
    toggle: () => {
      if (!isRunning) prepareChime();
      dispatch({ type: 'TOGGLE_RUNNING', now: Date.now() });
    },
    startRest: (minutes: number) => {
      prepareChime();
      dispatch({ type: 'START_REST', minutes, now: Date.now() });
    },
    reset: () => dispatch({ type: 'RESET', now: Date.now() }),
    setMode: (mode: TimerMode) => dispatch({ type: 'SET_MODE', mode, now: Date.now() }),
  };
}
