import { validTaskMinutes } from './mellowtime-task-queue.ts';
import { serializeFocusSession } from './mellowtime-timer-session.ts';
import { parseMixPresets } from './mellowtime-mix-presets.ts';
import type { MellowTimeState, Task, TimerSettings } from '@/types/mellowtime';

export const WORKSPACE_STORAGE_KEY = 'mellowtime.workspace';
export const FOCUS_STORAGE_KEY = 'mellowtime.focus-history';

type Workspace = Pick<MellowTimeState, 'tasks' | 'activeTaskId' | 'settings' | 'sounds' | 'mixPresets'>;
type StorageWriter = { setItem(key: string, value: string): Promise<void> };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readTask(value: unknown): Task | null {
  if (!record(value)) return null;
  const { id, title, completed, createdAt } = value;
  return typeof id === 'string' && id.length > 0 &&
    typeof title === 'string' && title.trim().length > 0 &&
    typeof completed === 'boolean' && typeof createdAt === 'number' && Number.isFinite(createdAt)
    ? { id, title, completed, createdAt,
      ...(validTaskMinutes(value.focusMinutes, value.restMinutes)
        ? { focusMinutes: value.focusMinutes as number, restMinutes: value.restMinutes as number } : {}) }
    : null;
}

export function restoreWorkspace(raw: string, initial: MellowTimeState): MellowTimeState {
  const data: unknown = JSON.parse(raw);
  if (!record(data) || data.version !== 1 || !Array.isArray(data.tasks) || !record(data.settings)) {
    // Do not silently replace an unreadable snapshot or a newer schema.
    throw new Error('Unsupported MellowTime workspace snapshot');
  }

  const tasks: Task[] = [];
  const ids = new Set<string>();
  for (const entry of data.tasks) {
    const task = readTask(entry);
    if (!task || ids.has(task.id)) continue;
    ids.add(task.id);
    tasks.push(task);
  }

  const settings: TimerSettings = { ...initial.settings };
  for (const key of ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes'] as const) {
    const value = data.settings[key];
    if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 480) {
      settings[key] = value;
    }
  }
  for (const key of ['autoAdvance', 'completionSound', 'keepScreenAwake', 'miniSceneMotion'] as const) {
    const value = data.settings[key];
    if (typeof value === 'boolean') settings[key] = value;
  }

  if (data.settings.miniScene === 'oasis' || data.settings.miniScene === 'ocean') {
    settings.miniScene = data.settings.miniScene;
  }

  const savedActiveTaskId = data.activeTaskId;
  const activeTaskId = savedActiveTaskId === null ? null
    : typeof savedActiveTaskId === 'string' && tasks.some((task) => task.id === savedActiveTaskId && !task.completed)
      ? savedActiveTaskId
      : tasks.find((task) => !task.completed)?.id ?? null;

  // An older snapshot has no soundVolumes. Restore preferences, never playback.
  const volumes = record(data.soundVolumes) ? data.soundVolumes : {};
  const sounds = initial.sounds.map((sound) => {
    const volume = volumes[sound.id];
    const valid = typeof volume === 'number' && Number.isFinite(volume) && volume >= 0 && volume <= 100;
    return { ...sound, playing: false, volume: valid ? volume : sound.volume };
  });

  const mixPresets = parseMixPresets(data.mixPresets, new Set(sounds.map(({ id }) => id)));

  // Default for older snapshots; the timer/history record is restored separately.
  const phaseDurationMs = settings.focusMinutes * 60_000;
  return { ...initial, tasks, activeTaskId, settings, sounds, mixPresets, phaseDurationMs, remainingMs: phaseDurationMs };
}

export function workspaceChanged(before: Workspace, after: Workspace): boolean {
  return before.tasks !== after.tasks ||
    before.activeTaskId !== after.activeTaskId || before.settings !== after.settings || before.mixPresets !== after.mixPresets ||
    (before.sounds !== after.sounds && (before.sounds.length !== after.sounds.length ||
      before.sounds.some((sound, i) => sound.id !== after.sounds[i].id || sound.volume !== after.sounds[i].volume)));
}

export function serializeWorkspace({ tasks, activeTaskId, settings, sounds, mixPresets }: Workspace): string {
  const soundVolumes = Object.fromEntries(sounds.map(({ id, volume }) => [id, volume]));
  return JSON.stringify({ version: 1, tasks, activeTaskId, settings, soundVolumes, mixPresets });
}

export function createWorkspaceWriter(storage: StorageWriter, onResult: (ok: boolean) => void) {
  const write = createWriter(storage, WORKSPACE_STORAGE_KEY, onResult);
  return (workspace: Workspace) => write(serializeWorkspace(workspace));
}

export function createFocusSessionWriter(storage: StorageWriter, onResult: (ok: boolean) => void) {
  const write = createWriter(storage, FOCUS_STORAGE_KEY, onResult);
  return (state: MellowTimeState) => write(serializeFocusSession(state));
}

/** Start the first write immediately; coalesce overlapping updates behind it. */
function createWriter(storage: StorageWriter, key: string, onResult: (ok: boolean) => void) {
  let writing = false;
  let pending: string | undefined;

  async function flush() {
    writing = true;
    while (pending !== undefined) {
      const next = pending;
      pending = undefined;
      try {
        await storage.setItem(key, next);
        onResult(true);
      } catch {
        onResult(false);
      }
    }
    writing = false;
  }

  return (value: string) => {
    pending = value;
    if (!writing) void flush();
  };
}
