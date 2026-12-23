import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createWorkspaceWriter, restoreWorkspace, serializeWorkspace, workspaceChanged, WORKSPACE_STORAGE_KEY,
} from '../src/context/mellowtime-persistence.ts';

const task = { id: 't1', title: 'Việc của mình', completed: false, createdAt: 1 };
const sampleSound = { id: 'sound-rain', name: 'Mưa', volume: 60, playing: false };
const initial = {
  sounds: [sampleSound],
  mixPresets: [],
  tasks: [task], activeTaskId: task.id, remainingMs: 1_500_000, phaseDurationMs: 1_500_000,
  endsAt: null, settings: {
    focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15,
    autoAdvance: true, completionSound: true, keepScreenAwake: false,
  },
};
const saved = (obj) => JSON.stringify({ version: 1, tasks: [], settings: {}, ...obj });
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('round trip preserves tasks, current selection and validated preferences, without resuming a timer', () => {
  const before = { ...initial, endsAt: 80, remainingMs: 10, settings: {
    ...initial.settings, focusMinutes: 12, keepScreenAwake: true, autoAdvance: false,
  } };
  const result = restoreWorkspace(serializeWorkspace(before), initial);
  assert.deepEqual(result.tasks, before.tasks);
  assert.equal(result.activeTaskId, task.id);
  assert.deepEqual(result.settings, before.settings);
  assert.equal(result.remainingMs, 720_000);
  assert.equal(result.phaseDurationMs, 720_000);
  assert.equal(result.endsAt, null);
});

test('empty task list remains empty and explicit no-selection stays null', () => {
  assert.deepEqual(restoreWorkspace(saved({ activeTaskId: null }), initial).tasks, []);
  assert.equal(restoreWorkspace(saved({ tasks: [task], activeTaskId: null }), initial).activeTaskId, null);
});

test('invalid fields and duplicates cannot break the timer; stale selection falls back to unfinished work', () => {
  const complete = { ...task, id: 'done', completed: true };
  const result = restoreWorkspace(saved({
    tasks: [null, complete, task, task, { ...task, id: 'bad', title: 23 }],
    settings: { focusMinutes: 0, shortBreakMinutes: 2.5, longBreakMinutes: 481, autoAdvance: 'false' },
    activeTaskId: complete.id,
  }), initial);
  assert.deepEqual(result.tasks, [complete, task]);
  assert.equal(result.activeTaskId, task.id);
  assert.deepEqual(result.settings, initial.settings);
});

test('unreadable data and future schema fail rather than silently get overwritten', () => {
  assert.throws(() => restoreWorkspace('{garbled', initial));
  assert.throws(() => restoreWorkspace(saved({ version: 2 }), initial), /Unsupported/);
});

test('timer ticks do not trigger storage writes', () => {
  assert.equal(workspaceChanged(initial, { ...initial, remainingMs: 10 }), false);
  assert.equal(workspaceChanged(initial, { ...initial, activeTaskId: null }), true);
  assert.equal(workspaceChanged(initial, { ...initial, tasks: [] }), true);
});

test('stores independent layer volumes without saving playback flags', () => {
  const playing = { ...initial, sounds: [{ ...sampleSound, playing: true }] };
  assert.equal(workspaceChanged(initial, playing), false);
  const quieter = { ...playing, sounds: [{ ...sampleSound, volume: 30, playing: true }] };
  assert.equal(workspaceChanged(playing, quieter), true);
  const restored = restoreWorkspace(serializeWorkspace(quieter), initial);
  assert.equal(restored.sounds[0].volume, 30);
  assert.equal(restored.sounds[0].playing, false);
  assert.equal(restoreWorkspace(saved({ soundVolumes: { 'sound-rain': 121 } }), initial).sounds[0].volume, 60);
});

test('serializes write order, coalesces pending edits and retries on the next edit after an error', async () => {
  const writes = [];
  const statuses = [];
  let finish;
  const write = createWorkspaceWriter({
    setItem(key, value) {
      assert.equal(key, WORKSPACE_STORAGE_KEY);
      writes.push(JSON.parse(value).settings.focusMinutes);
      return new Promise((resolve, reject) => { finish = { resolve, reject }; });
    },
  }, (ok) => statuses.push(ok));
  for (const focusMinutes of [10, 11, 12]) write({ ...initial, settings: { ...initial.settings, focusMinutes } });
  assert.deepEqual(writes, [10]);
  finish.reject(new Error('No storage'));
  await settle();
  assert.deepEqual(writes, [10, 12]);
  finish.resolve();
  await settle();
  assert.deepEqual(statuses, [false, true]);
});

test('Rio loader references the versioned local SDK and its exact integrity value', () => {
  const loader = readFileSync(new URL('../src/components/rio-assistant.web.tsx', import.meta.url), 'utf8');
  const filename = loader.match(/\/rio\/(rio-[\d.]+(?:-mt\.\d+)?\.js)/)?.[1];
  assert.ok(filename);
  const sdk = readFileSync(new URL('../public/rio/' + filename, import.meta.url));
  const sri = 'sha384-' + createHash('sha384').update(sdk).digest('base64');
  assert.ok(loader.includes(`'${sri}'`));
  assert.ok(sdk.toString().includes(`VERSION = '${filename.slice(4, -3)}'`));
});

test('remembers either mini scene without changing other settings or data', () => {
  for (const miniScene of ['oasis', 'ocean']) {
    const original = { ...initial, settings: { ...initial.settings, miniScene } };
    const restored = restoreWorkspace(serializeWorkspace(original), initial);
    assert.equal(restored.settings.miniScene, miniScene);
    assert.deepEqual(restored.tasks, initial.tasks);
    assert.equal(restored.sounds[0].volume, initial.sounds[0].volume);
    assert.equal(workspaceChanged(initial, original), true);
  }
  assert.deepEqual(restoreWorkspace(saved({ settings: { miniScene: 'unknown' } }), initial).settings, initial.settings);
});

test('scene motion preference preserves explicit false and ignores invalid or legacy values', () => {
  for (const miniSceneMotion of [false, true]) {
    const before = { ...initial, settings: { ...initial.settings, miniSceneMotion } };
    const after = restoreWorkspace(serializeWorkspace(before), initial);
    assert.equal(after.settings.miniSceneMotion, miniSceneMotion);
  }
  assert.equal(restoreWorkspace(saved({ settings: { miniSceneMotion: 'off' } }), initial).settings.miniSceneMotion, undefined);
  assert.equal(restoreWorkspace(serializeWorkspace(initial), initial).settings.miniSceneMotion, undefined);
});

test('one shared rest preference survives workspace save without touching task or focus duration', () => {
  const before = { ...initial, settings: { ...initial.settings, shortBreakMinutes: 7, longBreakMinutes: 7 } };
  const restored = restoreWorkspace(serializeWorkspace(before), initial);
  assert.equal(restored.settings.shortBreakMinutes, 7);
  assert.equal(restored.settings.longBreakMinutes, 7);
  assert.equal(restored.settings.focusMinutes, initial.settings.focusMinutes);
  assert.deepEqual(restored.tasks, initial.tasks);
});
