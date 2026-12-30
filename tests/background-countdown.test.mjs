import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, mellowtimeReducer as reduce } from '../src/context/mellowtime-reducer.ts';
import {
  focusSessionChanged, readFocusSession, restoreFocusSession, serializeFocusSession,
} from '../src/context/mellowtime-timer-session.ts';
import { createFocusSessionWriter, FOCUS_STORAGE_KEY } from '../src/context/mellowtime-persistence.ts';
import { exportBackup, parseBackup } from '../src/context/mellowtime-backup.ts';

const m = 60_000;
const start = new Date(2026, 11, 30, 20).getTime();
const base = (settings = {}) => ({ ...INITIAL_STATE, settings: { ...INITIAL_STATE.settings, ...settings } });
const step = (s, type, delta, extra = {}) => reduce(s, { type, now: start + delta, ...extra });
const run = (settings = {}) => step(base(settings), 'TOGGLE_RUNNING', 0);
const reopen = (s, delta) => restoreFocusSession(serializeFocusSession(s), base(s.settings), start + delta);
const measured = state => Object.values(state.focusByDay).reduce((sum, value) => sum + value, 0);

test('suspending foreground ticks preserves the deadline and catches up on return', () => {
  let s = step(run(), 'TICK', 2 * m + 321);
  const deadline = s.endsAt;
  s = step(s, 'TICK', 9 * m + 500);
  assert.equal(s.remainingMs, 16 * m - 500);
  assert.equal(s.endsAt, deadline);
  assert.equal(measured(s), 9 * m + 500);
});
test('closing and reopening preserves a running timer; repeat restore never double counts focus', () => {
  let s = step(run(), 'TICK', m + 100);
  s = reopen(s, 6 * m);
  assert.equal(s.endsAt, start + 25 * m);
  assert.equal(s.remainingMs, 19 * m);
  assert.equal(measured(s), 6 * m);
  s = reopen(s, 6 * m);
  assert.equal(measured(s), 6 * m);
  s = reopen(s, 9 * m);
  assert.equal(measured(s), 9 * m);
  assert.equal(s.remainingMs, 16 * m);
  assert.equal(s.focusedMinutesLive, 0);
});
test('the start action persists immediately, even if the app is closed before the first tick', () => {
  const started = run();
  assert.equal(focusSessionChanged(base(), started), true);
  const s = reopen(started, 4 * m);
  assert.equal(s.remainingMs, 21 * m);
  assert.equal(measured(s), 4 * m);
});
test('a manual pause or reset stays stopped across a long absence', () => {
  const paused = step(run(), 'PAUSE', 3 * m + 100);
  const s = reopen(paused, 50 * m);
  assert.equal(s.endsAt, null);
  assert.equal(s.remainingMs, 22 * m - 100);
  assert.equal(measured(s), 3 * m + 100);
  const reset = reopen(step(paused, 'RESET', 60 * m), 63 * m);
  assert.equal(reset.endsAt, null);
  assert.equal(reset.remainingMs, 25 * m);
  assert.equal(measured(reset), 3 * m + 100);
});
test('automatic advance disabled: an expired focus finishes exactly once while closed', () => {
  let s = reopen(run({ autoAdvance: false }), 38 * m);
  assert.equal(s.mode, 'shortBreak');
  assert.equal(s.endsAt, null);
  assert.equal(s.remainingMs, 5 * m);
  assert.equal(measured(s), 25 * m);
  assert.equal(s.completedFocusInCycle, 1);
  s = reopen(s, 44 * m);
  assert.equal(measured(s), 25 * m);
  assert.equal(s.mode, 'shortBreak');
});
test('automatic advance enabled honors focus and rest across an absence', () => {
  const s = reopen(run(), 33 * m);
  assert.equal(s.mode, 'focus');
  assert.equal(s.remainingMs, 22 * m);
  assert.equal(s.endsAt, start + 55 * m);
  assert.equal(measured(s), 28 * m);
});
test('an interrupted focus checkpoint survives a restart in manual rest and resumes exactly', () => {
  let s = step(run(), 'START_REST', 3 * m + 100, { minutes: 5 });
  s = reopen(s, 6 * m);
  assert.equal(s.mode, 'shortBreak');
  assert.equal(s.suspendedFocus.remainingMs, 22 * m - 100);
  assert.equal(s.remainingMs, 2 * m + 100);
  s = reopen(s, 10 * m + 100);
  assert.equal(s.mode, 'focus');
  assert.equal(s.remainingMs, 20 * m - 100);
  assert.equal(measured(s), 5 * m + 100);
});
test('legacy history and malformed timer checkpoints preserve history and start safely', () => {
  const focusByDay = { '2026-12-30': 32_000 };
  for (const timer of [undefined, {}, { mode: 'focus', endsAt: 'nope' }]) {
    const s = restoreFocusSession(JSON.stringify({ version: 1, focusByDay, timer }), base(), start);
    assert.equal(s.remainingMs, 25 * m);
    assert.equal(s.endsAt, null);
    assert.deepEqual(s.focusByDay, focusByDay);
  }
});
test('a reversed system clock cannot invent elapsed time or an implausibly long phase', () => {
  const active = step(run(), 'TICK', 2 * m);
  const raw = serializeFocusSession(active);
  const parsed = readFocusSession(raw, start - m);
  assert.equal(parsed.timer.endsAt, start - m + 23 * m);
  const s = restoreFocusSession(raw, base(), start - m);
  assert.equal(s.remainingMs, 23 * m);
  assert.equal(measured(s), 2 * m);
});
test('a timer and its accounted history are written together and portable backup never carries a running clock', async () => {
  let last;
  const write = createFocusSessionWriter({ async setItem(key, value) {
    assert.equal(key, FOCUS_STORAGE_KEY);
    last = value;
  } }, () => {});
  const s = step(run(), 'TICK', 2 * m);
  write(s);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(JSON.parse(last), JSON.parse(serializeFocusSession(s)));
  const portable = exportBackup({workspace: null, history: last});
  assert.equal(JSON.parse(portable).history.timer, undefined);
  assert.deepEqual(JSON.parse(parseBackup(portable).saved.history).focusByDay, s.focusByDay);
});
test('a rest tick persists a timer checkpoint without counting rest as focus', () => {
  const rest = step(run(), 'START_REST', m, {minutes: 5});
  const tick = step(rest, 'TICK', 3 * m);
  assert.equal(focusSessionChanged(rest, tick), true);
  assert.equal(measured(tick), m);
  assert.equal(focusSessionChanged(tick, {...tick, activeModule: 'settings'}), false);
});
