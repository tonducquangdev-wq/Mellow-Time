import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addFocusCycles, addFocusInterval, restoreFocusHistory, summarizeFocus,
} from '../src/context/mellowtime-analytics.ts';
import { INITIAL_STATE } from '../src/context/mellowtime-reducer.ts';
import { createFocusSessionWriter, FOCUS_STORAGE_KEY } from '../src/context/mellowtime-persistence.ts';

const m = 60_000;
const local = (d, h = 0, min = 0) => new Date(2026, 11, d, h, min).getTime();

test('clean installation has no seeded focus, streak, or bars', () => {
  const stats = summarizeFocus({}, local(21, 12));
  assert.equal(stats.todayMinutes, 0);
  assert.equal(stats.streakDays, 0);
  assert.deepEqual(stats.days.map((d) => d.minutes), Array(7).fill(0));
  assert.deepEqual(stats.days.map((d) => d.day), [
    '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18',
    '2026-12-19', '2026-12-20', '2026-12-21',
  ]);
});

test('elapsed focus crossing midnight is assigned to both local days', () => {
  const first = addFocusInterval({}, local(20, 23, 59), local(21, 0, 1));
  assert.deepEqual(first, { '2026-12-20': m, '2026-12-21': m });
  assert.deepEqual(addFocusInterval(first, local(21, 0, 2), local(21, 0, 3)), {
    '2026-12-20': m, '2026-12-21': 2 * m,
  });
  assert.deepEqual(first, { '2026-12-20': m, '2026-12-21': m });
});

test('cycle acceleration counts four focus blocks per cycle without including breaks', () => {
  const start = local(20, 23, 57);
  const phases = { focusMs: 3 * m, shortMs: m, longMs: 4 * m, focusCount: 4 };
  const accelerated = addFocusCycles({}, start, 3, phases, local(21, 1));
  let expected = {};
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      const from = start + i * 19 * m + j * 4 * m;
      expected = addFocusInterval(expected, from, from + 3 * m);
    }
  }
  assert.deepEqual(accelerated, expected);
  assert.deepEqual(accelerated, { '2026-12-20': 3 * m, '2026-12-21': 33 * m });
});

test('streak uses consecutive dates with at least a full minute', () => {
  const history = {
    '2026-12-18': 2 * m,
    '2026-12-20': 2 * m,
    '2026-12-21': m - 1,
  };
  assert.equal(summarizeFocus(history, local(21, 12)).streakDays, 1);
  assert.equal(summarizeFocus({ ...history, '2026-12-21': m }, local(21, 12)).streakDays, 2);
  assert.equal(summarizeFocus(history, local(22, 12)).streakDays, 0);
});

test('saved history can be restored; invalid days/values are filtered and unknown version rejected', async () => {
  const history = {
    '2000-01-01': m,
    '2026-11-31': m,
    '2026-12-20': 1.5,
    '2026-12-21': 94_000,
  };
  let saved;
  const completed = new Promise((resolve) => {
    const write = createFocusSessionWriter({
      async setItem(key, value) {
        assert.equal(key, FOCUS_STORAGE_KEY);
        saved = value;
      },
    }, resolve);
    write({ ...INITIAL_STATE, focusByDay: history });
  });
  assert.equal(await completed, true);
  assert.deepEqual(restoreFocusHistory(saved, local(21, 12)), { '2026-12-21': 94_000 });
  assert.throws(() => restoreFocusHistory('{"version":2}'), /Unsupported/);
});

test('a clock jump retains only bounded daily history and no fake pre-start focus', () => {
  const from = local(21);
  assert.deepEqual(addFocusInterval({}, from, from - 100), {});
  const to = new Date(2031, 0, 1, 0, 2).getTime();
  const tracked = addFocusInterval({}, from, to);
  assert.ok(Object.keys(tracked).length <= 366);
  assert.equal(tracked['2031-01-01'], 2 * m);
});

test('DST local days are measured in elapsed time, not assumed to be 24 hours', () => {
  const from = new Date(2026, 2, 8).getTime();
  const to = new Date(2026, 2, 9).getTime();
  assert.deepEqual(addFocusInterval({}, from, to + m), {
    '2026-03-08': to - from,
    '2026-03-09': m,
  });
});
