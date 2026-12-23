import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, mellowtimeReducer as reduce } from '../src/context/mellowtime-reducer.ts';

const minute = 60_000;
const start = new Date(2026, 11, 23, 10).getTime();
const step = (state, type, elapsed, extra = {}) => reduce(state, { type, now: start + elapsed, ...extra });
const run = (settings = {}) => step({ ...INITIAL_STATE, settings: { ...INITIAL_STATE.settings, ...settings } }, 'TOGGLE_RUNNING', 0);
const timeRecorded = state => Object.values(state.focusByDay).reduce((a, b) => a + b, 0);

test('manual rest resumes a running focus from the exact point it stopped', () => {
  let state = step(run(), 'START_REST', 3 * minute + 2345, { minutes: 5 });
  const remaining = 22 * minute - 2345;
  assert.equal(state.suspendedFocus.remainingMs, remaining);
  assert.equal(state.remainingMs, 5 * minute);
  state = step(state, 'SET_MODE', 5 * minute, { mode: 'focus' });
  assert.equal(state.remainingMs, remaining);
  assert.equal(state.phaseDurationMs, 25 * minute);
  assert.equal(state.endsAt, start + 5 * minute + remaining);
  assert.equal(state.suspendedFocus, null);
  assert.equal(state.totalFocusSessions, 0);
  assert.equal(timeRecorded(state), 3 * minute + 2345);
  state = step(state, 'TICK', 6 * minute);
  assert.equal(state.remainingMs, remaining - minute);
  assert.equal(timeRecorded(state), 4 * minute + 2345);
});

test('several manual rests keep the same focus session, including resetting the rest timer', () => {
  let state = step(run(), 'START_REST', minute, { minutes: 2 });
  state = step(state, 'RESET', 2 * minute);
  assert.equal(state.suspendedFocus.remainingMs, 24 * minute);
  state = step(state, 'SET_MODE', 3 * minute, { mode: 'focus' });
  state = step(state, 'START_REST', 7 * minute, { minutes: 1 });
  assert.equal(state.suspendedFocus.remainingMs, 20 * minute);
  state = step(state, 'SET_MODE', 7 * minute + 1000, { mode: 'focus' });
  assert.equal(state.remainingMs, 20 * minute);
  assert.equal(timeRecorded(state), 5 * minute);
});

test('rest expiration restores partial focus and only counts subsequent real focus time', () => {
  let state = step(run(), 'START_REST', 4 * minute, { minutes: 2 });
  state = step(state, 'TICK', 7 * minute);
  assert.equal(state.mode, 'focus');
  assert.equal(state.remainingMs, 20 * minute);
  assert.equal(state.endsAt, start + 27 * minute);
  assert.equal(timeRecorded(state), 5 * minute);
  assert.equal(state.totalFocusSessions, 0);
  // A completed original focus counts just once.
  state = step(state, 'TICK', 27 * minute);
  assert.equal(state.mode, 'shortBreak');
  assert.equal(state.totalFocusSessions, 1);
  assert.equal(timeRecorded(state), 25 * minute);
});

test('rest ending with automatic transition off returns to focus paused rather than resetting', () => {
  let state = step(run({ autoAdvance: false }), 'START_REST', 3 * minute, { minutes: 1 });
  state = step(state, 'TICK', 4 * minute);
  assert.equal(state.mode, 'focus'); assert.equal(state.remainingMs, 22 * minute);
  assert.equal(state.endsAt, null); assert.equal(state.totalFocusSessions, 0);
});

test('a previously paused focus stays paused even after a manually started rest completes', () => {
  let state = step(run(), 'PAUSE', 2 * minute);
  state = step(state, 'START_REST', 3 * minute, { minutes: 1 });
  assert.equal(state.suspendedFocus.wasRunning, false);
  state = step(state, 'TICK', 5 * minute);
  assert.equal(state.remainingMs, 23 * minute); assert.equal(state.endsAt, null);
  assert.equal(timeRecorded(state), 2 * minute);
});

test('changing focus duration during rest does not destroy the interrupted timer; reset applies the preference', () => {
  let state = step(run(), 'START_REST', minute, { minutes: 5 });
  state = step(state, 'UPDATE_SETTINGS', 2 * minute, { settings: { focusMinutes: 35 } });
  state = step(state, 'SET_MODE', 3 * minute, { mode: 'focus' });
  assert.equal(state.remainingMs, 24 * minute); assert.equal(state.phaseDurationMs, 25 * minute);
  state = step(state, 'RESET', 4 * minute);
  assert.equal(state.remainingMs, 35 * minute); assert.equal(state.endsAt, null);
});

test('a normal completed focus still starts a new full focus after its regular rest', () => {
  let state = step(run(), 'TICK', 25 * minute);
  assert.equal(state.suspendedFocus, null); assert.equal(state.mode, 'shortBreak');
  state = step(state, 'TICK', 30 * minute);
  assert.equal(state.mode, 'focus'); assert.equal(state.remainingMs, 25 * minute);
  assert.equal(state.totalFocusSessions, 1);
});
