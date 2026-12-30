/**
 * Shared domain types for MellowTime.
 * Kept platform-agnostic so business logic/types can be reused between
 * the Expo (React Native) and any future web surface without sharing UI.
 */

/** Elapsed focus milliseconds per local calendar day (YYYY-MM-DD). */
export type FocusHistory = Record<string, number>;

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export type AppModule = 'sounds' | 'tasks' | 'analytics' | 'settings';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
  focusMinutes?: number;
  restMinutes?: number;
}

export type TaskQueueEntry = { id: string; focusMs: number; restMs: number; remainingMs: number };
export type TaskQueue = { entries: TaskQueueEntry[]; currentId: string | null };

export interface AmbientSound {
  /** Untagged sounds are ambient effects; both kinds can play together. */
  category?: 'music';
  id: string;
  name: string;
  description: string;
  /** SF Symbol name rendered by expo-symbols (fallback handled by the library). */
  icon: string;
  playing: boolean;
  /** 0..100 */
  volume: number;
}

export type MixLevel = { id: string; volume: number };
export type MixPreset = { id: string; name: string; levels: MixLevel[] };

export type MiniSceneId = 'oasis' | 'ocean';

export interface TimerSettings {
  miniScene?: MiniSceneId;
  miniSceneMotion?: boolean;
  focusMinutes: number;
  /** Shared rest duration; retained under the original key for older backups. */
  shortBreakMinutes: number;
  /** Legacy preference retained for backup compatibility. */
  longBreakMinutes: number;
  /** When true, move to the next phase automatically when a phase finishes. */
  autoAdvance: boolean;
  /** Play a completion cue when a foreground timer phase finishes. */
  completionSound: boolean;
  keepScreenAwake: boolean;
}

export interface MellowTimeState {
  taskTimerEnabled: boolean;
  taskQueue: TaskQueue | null;
  mode: TimerMode;
  remainingMs: number;
  phaseDurationMs: number;
  endsAt: number | null;
  /** Local focus checkpoint while an early, manually started rest is running. */
  suspendedFocus: { remainingMs: number; phaseDurationMs: number; wasRunning: boolean } | null;
  completedPhases: number;
  /** Number of finished focus sessions modulo the cycle length. */
  completedFocusInCycle: number;
  /** Total finished focus sessions in this app run. */
  totalFocusSessions: number;
  /**
   * Minutes of focus accumulated by actually running the timer in this
   * session. Analytics displays it alongside the saved history.
   */
  focusedMinutesLive: number;
  focusByDay: FocusHistory;

  tasks: Task[];
  activeTaskId: string | null;

  sounds: AmbientSound[];
  mixPresets: MixPreset[];
  /** Master switch: mutes every ambient sound without touching the timer. */
  soundEnabled: boolean;

  activeModule: AppModule;
  settings: TimerSettings;
}

export type MellowTimeAction =
  | { type: 'TICK'; now: number }
  | { type: 'TOGGLE_RUNNING'; now: number }
  | { type: 'PAUSE'; now: number }
  | { type: 'SET_MODE'; mode: TimerMode; now: number }
  | { type: 'START_REST'; minutes: number; now: number }
  | { type: 'RESET'; now: number }
  | { type: 'SET_MODULE'; module: AppModule }
  | { type: 'ADD_TASK'; task: Task; now?: number }
  | { type: 'TOGGLE_TASK'; id: string; now?: number }
  | { type: 'DELETE_TASK'; id: string; now?: number }
  | { type: 'SET_ACTIVE_TASK'; id: string | null; now?: number }
  | { type: 'UPDATE_TASK_DURATION'; id: string; focusMinutes: number; restMinutes: number; now?: number }
  | { type: 'SET_SOUND_PLAYING'; id: string; playing: boolean }
  | { type: 'STOP_ALL_SOUNDS' }
  | { type: 'SET_SOUND_VOLUME'; id: string; volume: number }
  | { type: 'SAVE_MIX_PRESET'; id: string; name: string }
  | { type: 'DELETE_MIX_PRESET'; id: string }
  | { type: 'SET_MIX_VOLUMES'; levels: readonly MixLevel[] }
  | { type: 'SET_SOUND_MASTER'; enabled: boolean }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<TimerSettings>; now: number };

export interface TimerModeInfo {
  id: TimerMode;
  label: string;
  /** Duration key inside TimerSettings. */
  durationKey: 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes';
}

export const TIMER_MODES: TimerModeInfo[] = [
  { id: 'focus', label: 'Tập trung', durationKey: 'focusMinutes' },
  { id: 'shortBreak', label: 'Nghỉ ngắn', durationKey: 'shortBreakMinutes' },
  { id: 'longBreak', label: 'Nghỉ dài', durationKey: 'longBreakMinutes' },
];
