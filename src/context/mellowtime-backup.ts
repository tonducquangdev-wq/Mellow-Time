import { validTaskMinutes } from './mellowtime-task-queue.ts';
import { parseMixPresets } from './mellowtime-mix-presets.ts';

export const MAX_BACKUP_BYTES = 1024 * 1024;
const format = 'mellowtime-backup';
const pointerKey = 'mellowtime.web-backup-active';
const prefix = 'mellowtime.web-backup:';
type Slot = 'workspace' | 'history';
type Saved = Record<Slot, string | null>;
type LocalStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type Backup = {
  saved: Saved;
  taskCount: number;
  focusDays: number;
};

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(): never {
  throw new Error('Tệp không phải bản sao lưu Mellow Time hợp lệ.');
}

function dayKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function parseBackup(raw: string): Backup {
  if (raw.length > MAX_BACKUP_BYTES || new TextEncoder().encode(raw).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Tệp vượt quá giới hạn 1 MB.');
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return invalid();
  }
  if (!object(data) || data.format !== format) return invalid();
  if (data.version !== 1) throw new Error('Phiên bản sao lưu này chưa được hỗ trợ.');
  const { workspace, history } = data;
  let taskCount = 0;
  let focusDays = 0;

  if (workspace !== null) {
    if (!object(workspace) || workspace.version !== 1 || !Array.isArray(workspace.tasks) ||
        !object(workspace.settings)) return invalid();
    const unfinished = new Set<string>();
    const seen = new Set<string>();
    for (const item of workspace.tasks) {
      if (!object(item) || typeof item.id !== 'string' || !item.id ||
          typeof item.title !== 'string' || !item.title.trim() || typeof item.completed !== 'boolean' ||
          typeof item.createdAt !== 'number' || !Number.isFinite(item.createdAt) || seen.has(item.id)) return invalid();
      if ((item.focusMinutes !== undefined || item.restMinutes !== undefined) &&
          !validTaskMinutes(item.focusMinutes, item.restMinutes)) return invalid();
      seen.add(item.id);
      if (!item.completed) unfinished.add(item.id);
    }
    const active = workspace.activeTaskId;
    if (active !== null && (typeof active !== 'string' || !unfinished.has(active))) return invalid();
    const miniScene = workspace.settings.miniScene;
    if (miniScene !== undefined && miniScene !== 'oasis' && miniScene !== 'ocean') return invalid();
    if (workspace.settings.miniSceneMotion !== undefined &&
        typeof workspace.settings.miniSceneMotion !== 'boolean') return invalid();
    for (const key of ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes']) {
      const minutes = workspace.settings[key];
      if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1 || minutes > 480) return invalid();
    }
    for (const key of ['autoAdvance', 'completionSound', 'keepScreenAwake']) {
      if (typeof workspace.settings[key] !== 'boolean') return invalid();
    }
    if (workspace.soundVolumes !== undefined) {
      if (!object(workspace.soundVolumes)) return invalid();
      for (const [name, volume] of Object.entries(workspace.soundVolumes)) {
        if (!/^sound-[a-z0-9-]+$/.test(name) ||
            typeof volume !== 'number' || !Number.isFinite(volume) || volume < 0 || volume > 100) return invalid();
      }
    }
    if (workspace.mixPresets !== undefined &&
        (!Array.isArray(workspace.mixPresets) ||
          parseMixPresets(workspace.mixPresets).length !== workspace.mixPresets.length)) return invalid();
    taskCount = workspace.tasks.length;
  }

  if (history !== null) {
    if (!object(history) || history.version !== 1 || !object(history.focusByDay)) return invalid();
    for (const [day, elapsed] of Object.entries(history.focusByDay)) {
      if (!dayKey(day) || typeof elapsed !== 'number' || !Number.isSafeInteger(elapsed) ||
          elapsed <= 0 || elapsed > 26 * 60 * 60_000) return invalid();
      focusDays += 1;
    }
  }

  return {
    taskCount,
    focusDays,
    saved: {
      workspace: workspace === null ? null : JSON.stringify(workspace),
      history: history === null ? null : JSON.stringify({ version: 1, focusByDay: history.focusByDay }),
    },
  };
}

export function exportBackup(saved: Saved) {
  try {
    const workspace: unknown = saved.workspace === null ? null : JSON.parse(saved.workspace);
    const history: unknown = saved.history === null ? null : JSON.parse(saved.history);
    const raw = JSON.stringify({ format, version: 1, workspace, history }, null, 2);
    const sanitized = parseBackup(raw);
    return JSON.stringify({
      format, version: 1,
      workspace: sanitized.saved.workspace === null ? null : JSON.parse(sanitized.saved.workspace),
      history: sanitized.saved.history === null ? null : JSON.parse(sanitized.saved.history),
    }, null, 2);
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('Không đọc được dữ liệu hiện tại để sao lưu.');
    throw error;
  }
}

function namespace(raw: string | null) {
  if (raw === null) return null;
  if (!/^[a-f0-9-]{36}$/.test(raw)) throw new Error('Invalid Mellow Time storage pointer');
  return raw;
}

function stagedKey(generation: string, slot: Slot) {
  return `${prefix}${generation}:${slot}`;
}

export function createWebWorkspace(storage: LocalStore, legacyKeys: Record<Slot, string>) {
  // Pin each page to the data generation it loaded. A tab opened before import
  // cannot overwrite the new data on its next tick, edit or visibility change.
  const loaded = namespace(storage.getItem(pointerKey));
  const key = (slot: Slot) => loaded === null ? legacyKeys[slot] : stagedKey(loaded, slot);
  return {
    read(slot: Slot) {
      return storage.getItem(key(slot));
    },
    write(slot: Slot, raw: string) {
      if (namespace(storage.getItem(pointerKey)) !== loaded) {
        throw new Error('Mellow Time backup imported in another window');
      }
      storage.setItem(key(slot), raw);
    },
    current() {
      return namespace(storage.getItem(pointerKey)) === loaded;
    },
    matches(slot: Slot, storageKey: string | null) {
      return storageKey === key(slot);
    },
  };
}

export function replaceWebWorkspace(storage: LocalStore, backup: Backup, generation: string) {
  const before = namespace(storage.getItem(pointerKey));
  if (namespace(generation) === before) throw new Error('Duplicate Mellow Time storage generation');
  const workspaceKey = stagedKey(generation, 'workspace');
  const historyKey = stagedKey(generation, 'history');
  if (storage.getItem(workspaceKey) !== null || storage.getItem(historyKey) !== null) {
    throw new Error('Duplicate Mellow Time storage generation');
  }

  try {
    if (backup.saved.workspace !== null) storage.setItem(workspaceKey, backup.saved.workspace);
    if (backup.saved.history !== null) storage.setItem(historyKey, backup.saved.history);
    // Storage.setItem either succeeds or leaves its previous value intact. Until
    // this single write succeeds, the app still reads the previous generation.
    if (namespace(storage.getItem(pointerKey)) !== before) {
      throw new Error('Mellow Time backup imported in another window');
    }
    storage.setItem(pointerKey, generation);
  } catch (error) {
    storage.removeItem(workspaceKey);
    storage.removeItem(historyKey);
    throw error;
  }

  // Reclaim a replaced generated snapshot only after both new records are live.
  // The original pre-feature keys are never deleted.
  if (before !== null) {
    try {
      storage.removeItem(stagedKey(before, 'workspace'));
      storage.removeItem(stagedKey(before, 'history'));
    } catch {
      // Old data is no longer addressed; cleanup failure is non-fatal.
    }
  }
}
