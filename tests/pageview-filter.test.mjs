import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMellowPageviewFilter } from '../src/analytics/pageview-filter.ts';

test('only one public home-page view per load; no query, fragment or extra event properties', () => {
  const beforeSend = createMellowPageviewFilter();
  assert.equal(beforeSend({ type: 'event', url: '/', task: 'do not transmit' }), null);
  assert.equal(beforeSend({ type: 'pageview', url: 'https://elsewhere.example/' }), null);
  assert.equal(beforeSend({ type: 'pageview', url: '/explore?tab=tasks' }), null);
  assert.deepEqual(beforeSend({ type: 'pageview', url: '/?tab=tasks#focus', task: 'do not transmit' }),
    { type: 'pageview', url: 'https://mellow-time.vercel.app/' });
  assert.equal(beforeSend({ type: 'pageview', url: '/?tab=settings' }), null);
});
