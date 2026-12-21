import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateMixGains } from '../src/audio/ambient-mix.ts';

test('two or more layers retain independent volume ratios and leave chime headroom', () => {
  const gains = calculateMixGains([{ id: 'rain', volume: 100 }, { id: 'stream', volume: 50 }, { id: 'wind', volume: 25 }]);
  assert.ok(Math.abs(gains.get('rain') / gains.get('stream') - 2) < 1e-9);
  assert.ok(Math.abs(gains.get('wind') / gains.get('stream') - 0.5) < 1e-9);
  assert.ok([...gains.values()].reduce((a, b) => a + b, 0) <= 0.72001);
});

test('single, empty, muted, and malformed layer levels do not create excess gain', () => {
  assert.equal(calculateMixGains([]).size, 0);
  const gains = calculateMixGains([{ id: 'one', volume: 50 }, { id: 'mute', volume: 0 }, { id: 'bad', volume: Infinity }]);
  assert.equal(gains.get('one'), 0.36);
  assert.equal(gains.get('mute'), 0);
  assert.equal(gains.get('bad'), 0);
});
