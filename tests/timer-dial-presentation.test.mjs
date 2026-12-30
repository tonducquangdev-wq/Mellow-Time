import assert from 'node:assert/strict';
import test from 'node:test';
import { dialPresentation } from '../src/components/timer/timer-dial-presentation.ts';

const base = { size: 250, clock: '25:00', progress: 0, isRest: false, isRunning: false };
test('same instrument presentation for primary and pinned clock', () => {
  assert.deepEqual(dialPresentation(base), dialPresentation({ ...base, mini: true }));
  assert.equal(dialPresentation(base).accent, '#A6DDD0');
  assert.equal(dialPresentation(base).status, 'Sẵn sàng');
});
test('focus, rest, pause and progress colors/status are shared', () => {
  assert.deepEqual(dialPresentation({ ...base, progress: 0.5, isRunning: true }).status, 'Đang đếm ngược');
  assert.equal(dialPresentation({ ...base, isRest: true, isRunning: true }).accent, '#E8C78F');
  assert.equal(dialPresentation({ ...base, isRest: true, isRunning: true }).status, 'Đang nghỉ');
  assert.equal(dialPresentation({ ...base, progress: 0.5 }).status, 'Đã tạm dừng');
  assert.equal(dialPresentation({ ...base, progress: 4 }).ratio, 1);
  assert.equal(dialPresentation({ ...base, progress: Number.NaN }).ratio, 0);
});
test('long durations and small windows scale the same typography', () => {
  assert.ok(dialPresentation({ ...base, size: 180, clock: '480:00' }).fontSize < dialPresentation({ ...base, size: 180 }).fontSize);
  assert.equal(dialPresentation({ ...base, size: 140 }).labelSize, 9);
});

test('finished zero clock is not mislabeled as paused', () => {
  assert.equal(dialPresentation({...base,progress:1,clock:'00:00'}).status,'Hoàn thành');
});
