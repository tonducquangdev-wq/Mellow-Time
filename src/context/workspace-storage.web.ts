import { createWebWorkspace, exportBackup, replaceWebWorkspace, type Backup } from './mellowtime-backup';
import { FOCUS_STORAGE_KEY, WORKSPACE_STORAGE_KEY } from './mellowtime-persistence';

let opened: ReturnType<typeof createWebWorkspace> | undefined;
const keys = { workspace: WORKSPACE_STORAGE_KEY, history: FOCUS_STORAGE_KEY };

function workspace() {
  return opened ??= createWebWorkspace(window.localStorage, keys);
}

function slot(key: string) {
  if (key === keys.workspace) return 'workspace';
  if (key === keys.history) return 'history';
  throw new Error('Unknown Mellow Time storage key');
}

export function downloadWorkspace() {
  const data = workspace();
  if (!data.current()) throw new Error('Dữ liệu đã đổi ở cửa sổ khác. Hãy tải lại trang trước.');
  const raw = exportBackup({ workspace: data.read('workspace'), history: data.read('history') });
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `mellow-time-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function importWorkspace(backup: Backup) {
  if (!workspace().current()) throw new Error('Dữ liệu đã đổi ở cửa sổ khác.');
  replaceWebWorkspace(window.localStorage, backup, crypto.randomUUID());
}

// Only the currently loaded storage generation may drive this tab's clock.
export function readCurrentFocusSession(): string | null {
  const data = workspace();
  return data.current() ? data.read('history') : null;
}
export function readCurrentWorkspace(): string | null {
  const data = workspace();
  return data.current() ? data.read('workspace') : null;
}
export function subscribeFocusSession(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    const data = workspace();
    if (event.storageArea === window.localStorage && data.current() && (data.matches('history', event.key) || data.matches('workspace', event.key))) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export default {
  async getItem(key: string) {
    return workspace().read(slot(key));
  },
  async setItem(key: string, value: string) {
    workspace().write(slot(key), value);
  },
};
