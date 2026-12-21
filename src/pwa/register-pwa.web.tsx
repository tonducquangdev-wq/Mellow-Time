import { useEffect } from 'react';

export default function RegisterPwa() {
  useEffect(() => {
    // Never install the production worker over an Expo development server.
    if (__DEV__ || !('serviceWorker' in navigator)) return;
    const baseUrl = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
    void navigator.serviceWorker.register(`${baseUrl}/sw.js`, { updateViaCache: 'none' }).catch(() => {
      // Registration can be disabled; the app is still usable online.
    });
  }, []);
  return null;
}
