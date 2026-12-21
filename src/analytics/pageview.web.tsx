import { useEffect } from 'react';
import { inject } from '@vercel/analytics';
import { createMellowPageviewFilter, mellowAnalyticsOrigin } from './pageview-filter';

export default function MellowPageview() {
  useEffect(() => {
    if (__DEV__ || window.location.origin !== mellowAnalyticsOrigin || window.location.pathname !== '/') return;
    inject({ mode: 'production', beforeSend: createMellowPageviewFilter() });
  }, []);
  return null;
}
