import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { AMBIENT_SOUNDS, DEFAULT_TIMER_SETTINGS } from '../src/constants/mellowtime-theme.ts';
import { exportBackup, parseBackup } from '../src/context/mellowtime-backup.ts';
import { restoreWorkspace, serializeWorkspace } from '../src/context/mellowtime-persistence.ts';

const pitchAndNature = [
  'sound-piano', 'sound-guitar', 'sound-lofi', 'sound-ambient',
  'sound-rain', 'sound-rain-steady', 'sound-forest', 'sound-ocean', 'sound-fireplace',
  'sound-stream', 'sound-wind', 'sound-thunder', 'sound-thunder-heavy', 'sound-brown', 'sound-night',
];

test('music and nature IDs are separate, unique, and point to bundled audio', () => {
  assert.deepEqual(AMBIENT_SOUNDS.map(({ id }) => id).sort(), [...pitchAndNature].sort());
  assert.deepEqual(AMBIENT_SOUNDS.filter(sound => sound.category === 'music').map(({ id }) => id), pitchAndNature.slice(0, 4));
  const source = readFileSync(new URL('../src/audio/mellowtime-audio.tsx', import.meta.url), 'utf8');
  for (const id of pitchAndNature) {
    const file = id.slice('sound-'.length) + '.mp3';
    assert.ok(source.includes(`'${id}': require('@/assets/audio/${file}')`));
    assert.ok(statSync(new URL(`../assets/audio/${file}`, import.meta.url)).size > 15_000);
  }
});

test('old fireplace and cricket mixes survive, and a full catalog mix round-trips through backup', () => {
  const initial = { tasks: [], activeTaskId: null, settings: { ...DEFAULT_TIMER_SETTINGS, keepScreenAwake: false },
    sounds: AMBIENT_SOUNDS, mixPresets: [] };
  const oldPreset = { id: 'mix-old', name: 'Đêm ngoài trời', levels: [
    { id: 'sound-fireplace', volume: 20 }, { id: 'sound-night', volume: 30 },
  ] };
  const saved = restoreWorkspace(JSON.stringify({
    version: 1, tasks: [], settings: DEFAULT_TIMER_SETTINGS, soundVolumes: { 'sound-fireplace': 10 },
    mixPresets: [oldPreset],
  }), initial);
  assert.deepEqual(saved.mixPresets, [oldPreset]);
  assert.equal(saved.sounds.find(s => s.id === 'sound-fireplace').volume, 10);
  const nextPreset = { id: 'mix-new', name: 'Đọc sách', levels: AMBIENT_SOUNDS.map(({ id, volume }) => ({ id, volume })) };
  const workspace = serializeWorkspace({ ...saved, mixPresets: [oldPreset, nextPreset] });
  const backup = parseBackup(exportBackup({ workspace, history: null }));
  const restored = restoreWorkspace(backup.saved.workspace, initial);
  assert.deepEqual(restored.mixPresets, [oldPreset, nextPreset]);
  assert.ok(restored.sounds.every(sound => !sound.playing));
});
