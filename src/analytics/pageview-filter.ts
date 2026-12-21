import type { BeforeSend, BeforeSendEvent } from '@vercel/analytics';

export const mellowAnalyticsOrigin = 'https://mellow-time.vercel.app';

export function createMellowPageviewFilter(): BeforeSend {
  let sent = false;
  return (event: BeforeSendEvent) => {
    if (sent || event.type !== 'pageview') return null;
    try {
      const url = new URL(event.url, mellowAnalyticsOrigin);
      if (url.origin !== mellowAnalyticsOrigin || url.pathname !== '/') return null;
      sent = true;
      // The app tabs use query parameters. Retain only the public home-page URL.
      return { type: 'pageview', url: mellowAnalyticsOrigin + '/' };
    } catch {
      return null;
    }
  };
}
