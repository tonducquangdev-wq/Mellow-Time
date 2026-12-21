import { useEffect } from 'react';

import './rio-assistant.css';

const scriptId = 'mellowtime-rio-sdk';
// Keep the versioned local file and integrity value in sync on SDK upgrades.
const sdkUrl = `${(process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '')}/rio/rio-7.3.1.js`;
const sdkIntegrity = 'sha384-VpjLuL/tytcRbjHbnE3jeuashYewyVwObOduUShfG+QBfB5Z1+sn2ARLqNTxN01/';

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

function loadRio() {
  if (document.getElementById(scriptId)) return;

  const script = document.createElement('script');
  script.id = scriptId;
  script.async = true;
  script.fetchPriority = 'low';
  script.integrity = sdkIntegrity;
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

  script.src = sdkUrl;
  document.head.append(script);
}

export default function RioAssistant() {
  useEffect(() => {
    loadRio();
    window.addEventListener('online', loadRio);
    return () => window.removeEventListener('online', loadRio);
  }, []);

  return null;
}
