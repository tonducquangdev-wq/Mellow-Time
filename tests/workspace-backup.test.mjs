import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createWebWorkspace, exportBackup, MAX_BACKUP_BYTES, parseBackup, replaceWebWorkspace,
} from '../src/context/mellowtime-backup.ts';

const keys = { workspace: 'old-workspace', history: 'old-history' };
const first = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const second = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const snapshot = {
  format: 'mellowtime-backup', version: 1,
  workspace: {
    version: 1,
    tasks: [{ id: 'a', title: 'Việc cần giữ', createdAt: 1, completed: false }],
    activeTaskId: 'a',
    settings: { focusMinutes: 55, shortBreakMinutes: 5, longBreakMinutes: 15, autoAdvance: true,
      completionSound: false, keepScreenAwake: false },
    soundVolumes: { 'sound-rain': 42, 'sound-brown': 100 },
  },
  history: { version: 1, focusByDay: { '2026-12-20': 2_000 } },
};
const encode = (data = snapshot) => JSON.stringify(data);
function memory() {
  const state = new Map([[keys.workspace, 'old tasks'], [keys.history, 'old minutes']]);
  return { state, storage: {
    getItem: (key) => state.get(key) ?? null,
    setItem: (key, val) => state.set(key, val),
    removeItem: (key) => state.delete(key),
  } };
}

test('exports and restores exact workspace, selected task, volumes and focus history', () => {
  const verified = parseBackup(encode());
  assert.equal(verified.taskCount, 1);
  assert.equal(verified.focusDays, 1);
  assert.deepEqual(parseBackup(exportBackup(verified.saved)), verified);
  assert.deepEqual(JSON.parse(verified.saved.workspace), snapshot.workspace);
  assert.deepEqual(JSON.parse(verified.saved.history), snapshot.history);
});

test('invalid schema, future version, invalid settings and duplicate tasks fail closed', () => {
  for (const data of [
    { ...snapshot, version: 2 },
    { ...snapshot, workspace: { ...snapshot.workspace, version: 2 } },
    { ...snapshot, workspace: { ...snapshot.workspace, activeTaskId: 'missing' } },
    { ...snapshot, workspace: { ...snapshot.workspace, tasks: [snapshot.workspace.tasks[0], snapshot.workspace.tasks[0]] } },
    { ...snapshot, workspace: { ...snapshot.workspace, settings: { ...snapshot.workspace.settings, focusMinutes: 0 } } },
    { ...snapshot, workspace: { ...snapshot.workspace, soundVolumes: { 'sound-rain': 101 } } },
    { ...snapshot, history: { version: 1, focusByDay: { '2026-02-30': 50_000 } } },
  ]) assert.throws(() => parseBackup(encode(data)));
  assert.throws(() => parseBackup('{'));
  assert.throws(() => parseBackup('ờ'.repeat(MAX_BACKUP_BYTES / 2)), /1 MB/);
});

test('quota failures before either write or pointer change leave both earlier snapshots unchanged', () => {
  for (const failAt of [1, 2, 3]) {
    const { state, storage } = memory();
    const before = [...state];
    const write = storage.setItem;
    let calls = 0;
    storage.setItem = (key, val) => { if (++calls === failAt) throw new Error('quota'); write(key, val); };
    assert.throws(() => replaceWebWorkspace(storage, parseBackup(encode()), first), /quota/);
    assert.deepEqual([...state], before);
    assert.equal(createWebWorkspace(storage, keys).read('history'), 'old minutes');
  }
});

test('successful pointer switch goes live as a unit; old tabs cannot overwrite it', () => {
  const { storage } = memory();
  const old = createWebWorkspace(storage, keys);
  const verified = parseBackup(encode());
  replaceWebWorkspace(storage, verified, first);
  assert.equal(old.current(), false);
  assert.throws(() => old.write('workspace', 'last stale change'), /another window/);
  const fresh = createWebWorkspace(storage, keys);
  assert.equal(fresh.read('workspace'), verified.saved.workspace);
  assert.equal(fresh.read('history'), verified.saved.history);
  fresh.write('history', 'new focus');
  assert.equal(fresh.read('history'), 'new focus');
  assert.equal(storage.getItem(keys.workspace), 'old tasks');
  assert.equal(storage.getItem(keys.history), 'old minutes');
});

test('a backup with no saved data does not fall back to previous generation', () => {
  const { state, storage } = memory();
  replaceWebWorkspace(storage, parseBackup(encode()), first);
  replaceWebWorkspace(storage, parseBackup(encode({ ...snapshot, history: null, workspace: null })), second);
  const cleared = createWebWorkspace(storage, keys);
  assert.equal(cleared.read('workspace'), null);
  assert.equal(cleared.read('history'), null);
  assert.equal([...state.keys()].some((key) => key.includes(first)), false);
  assert.equal(storage.getItem(keys.workspace), 'old tasks');
});

test('backup keeps a known mini scene and rejects unknown choices', () => {
  const withScene = (miniScene) => ({ ...snapshot, workspace: { ...snapshot.workspace,
    settings: { ...snapshot.workspace.settings, miniScene } } });
  assert.equal(JSON.parse(parseBackup(encode(withScene('ocean'))).saved.workspace).settings.miniScene, 'ocean');
  assert.throws(() => parseBackup(encode(withScene('unknown'))));
});

test('backup supports a disabled scene animation setting and rejects non-boolean values', () => {
  const withMotion = (miniSceneMotion) => ({ ...snapshot, workspace: { ...snapshot.workspace,
    settings: { ...snapshot.workspace.settings, miniSceneMotion } } });
  assert.equal(JSON.parse(parseBackup(encode(withMotion(false))).saved.workspace).settings.miniSceneMotion, false);
  assert.throws(() => parseBackup(encode(withMotion('false'))));
});
