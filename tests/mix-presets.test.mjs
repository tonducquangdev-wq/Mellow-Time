import assert from 'node:assert/strict';
import { test } from 'node:test';
import { captureMix, cleanMixName, getFocusSoundLabel, MAX_MIX_PRESETS, mixNameKey, parseMixPresets, withMixVolumes } from '../src/context/mellowtime-mix-presets.ts';
import { createWorkspaceWriter, restoreWorkspace, serializeWorkspace, workspaceChanged } from '../src/context/mellowtime-persistence.ts';
import { exportBackup, parseBackup } from '../src/context/mellowtime-backup.ts';

const rain = { id: 'sound-rain', name: 'Mưa', volume: 40, playing: true };
const ocean = { id: 'sound-ocean', name: 'Sóng', volume: 10, playing: true };
const forest = { id: 'sound-forest', name: 'Rừng', volume: 60, playing: false };
const preset = { id: 'mix-1', name: 'Đọc sách', levels: [{ id: rain.id, volume: 70 }, { id: forest.id, volume: 0 }] };
const initial = {
  tasks: [], activeTaskId: null, mixPresets: [], sounds: [rain, forest, ocean],
  settings: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, autoAdvance: true, completionSound: true, keepScreenAwake: false },
};

test('captures only sounding layers and exact volumes, normalizes Vietnamese names', () => {
  assert.deepEqual(captureMix(initial.sounds), [{ id: rain.id, volume: 40 }, { id: ocean.id, volume: 10 }]);
  assert.equal(cleanMixName('  Đọc   sách  '), 'Đọc sách');
  assert.equal(mixNameKey('ĐỌC  SÁCH'), mixNameKey('Đọc sách'));
});

test('drops bad presets, deduplicates and bounds import, tolerates retired tracks', () => {
  const unknown = { id: 'mix-5', name: 'Retired', levels: [{ id: 'sound-old', volume: 55 }] };
  const duplicate = { ...preset, id: 'mix-2', name: 'ĐỌC  SÁCH' };
  const bad = { ...preset, id: 'mix-3', name: 'Bad', levels: [{ id: rain.id, volume: 120 }] };
  assert.deepEqual(parseMixPresets([preset, duplicate, bad, unknown], new Set([rain.id, forest.id])), [preset]);
  assert.equal(parseMixPresets(Array.from({length: 20}, (_, i) => ({ ...preset, id: 'mix-'+i, name: 'Mix '+i }))).length, MAX_MIX_PRESETS);
});

test('replaying applies only the saved volumes, leaves other sounds alone', () => {
  const next = withMixVolumes(initial.sounds, preset.levels);
  assert.deepEqual(next.map(({ volume }) => volume), [70, 0, 10]);
  assert.equal(next[2], ocean);
  assert.equal(withMixVolumes(next, preset.levels), next);
});

test('workspace and backup preserve mixes but play nothing on reload', async () => {
  const after = { ...initial, mixPresets: [preset] };
  assert.equal(workspaceChanged(initial, after), true);
  const raw = serializeWorkspace(after);
  const writes = [];
  createWorkspaceWriter({ setItem: async (key, value) => { writes.push([key, value]); } }, () => {})(after);
  assert.equal(writes[0][1], raw);
  const backup = parseBackup(exportBackup({ workspace: raw, history: null }));
  const restored = restoreWorkspace(backup.saved.workspace, initial);
  assert.deepEqual(restored.mixPresets, [preset]);
  assert.ok(restored.sounds.every(({ playing }) => !playing));
  const old = JSON.parse(raw);
  delete old.mixPresets;
  assert.deepEqual(restoreWorkspace(JSON.stringify(old), initial).mixPresets, []);
});

test('focus sound badge names only a unique, ready, and exact saved mix', () => {
  const playing = [{ ...rain, volume: 70 }, { ...forest, volume: 0, playing: true }];
  assert.equal(getFocusSoundLabel(playing, [preset], false), 'Đọc sách');
  assert.equal(getFocusSoundLabel(playing, [preset], true), 'Đang tải âm nền…');
  assert.equal(getFocusSoundLabel([playing[0]], [preset], false), '1 lớp âm nền đang phát');
  assert.equal(getFocusSoundLabel(playing, [preset, { ...preset, name: 'Another' }], false), '1 lớp âm nền đang phát');
  assert.equal(getFocusSoundLabel([...playing, ocean], [preset], false), '2 lớp âm nền đang phát');
  assert.equal(getFocusSoundLabel([playing[1]], [preset], false), null);
  assert.equal(getFocusSoundLabel([], [preset], false), null);
});
