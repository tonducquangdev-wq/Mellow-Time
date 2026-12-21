import { useEffect } from 'react';

import './rio-assistant.css';

const scriptId = 'mellowtime-rio-sdk';
const sdkUrl = 'https://rio-ai.pages.dev/sdk/rio.js';
const sdkIntegrity = 'sha384-pl3/Kb5L09PWwmU/l5zgRyZuF11iDRIqaEtJ96SO5WJZBEhDNWF9asznUjhIs4Hu';

const options = {
  position: 'bottom-right',
  draggable: true,
  autonomous: true,
  language: 'auto',
  voice: true,
  voiceFirst: true,
  personalKey: false,
  endpoint: 'https://rio-ai.pages.dev/api/rio-chat',
  context: 'MellowTime là ứng dụng Pomodoro có đồng hồ tập trung, nghỉ ngắn và nghỉ dài. Người dùng có thể quản lý công việc, xem thống kê và chỉnh thời lượng phiên trong Cài đặt.',
} as const;

type RioWindow = Window & {
  Rio?: { init: (config: typeof options) => unknown };
};

async function clearRioCacheEntries() {
  const cacheStorage = window.caches;
  if (!cacheStorage) return;

  const names = await cacheStorage.keys();
  await Promise.allSettled(names.map(async (name) => {
    const cache = await cacheStorage.open(name);
    await cache.delete(sdkUrl, { ignoreSearch: true, ignoreVary: true });
  }));
}

function loadRio() {
  if (document.getElementById(scriptId)) return;

  const script = document.createElement('script');
  script.id = scriptId;
  script.async = true;
  script.fetchPriority = 'low';
  script.integrity = sdkIntegrity;
  script.crossOrigin = 'anonymous';
  script.referrerPolicy = 'no-referrer';
  const onFailure = () => {
    script.remove();
    console.warn('MellowTime: Rio AI is unavailable.');
  };

  script.addEventListener('error', onFailure, { once: true });
  script.addEventListener('load', () => {
    try {
      const rio = (window as RioWindow).Rio;
      if (rio) rio.init(options);
      else onFailure();
    } catch {
      onFailure();
    }
  }, { once: true });

  document.head.append(script);
  // Keep the singleton guard in place while clearing any older Cache Storage entries.
  void clearRioCacheEntries().catch(() => {
    // Storage can be unavailable in private or restricted browsing contexts.
  }).then(() => {
    script.src = sdkUrl;
  });
}

export default function RioAssistant() {
  useEffect(() => {
    loadRio();
    window.addEventListener('online', loadRio);
    return () => window.removeEventListener('online', loadRio);
  }, []);

  return null;
}
