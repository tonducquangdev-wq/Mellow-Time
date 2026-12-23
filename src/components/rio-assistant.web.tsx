import { useEffect } from 'react';

import './rio-assistant.css';

const scriptId = 'mellowtime-rio-sdk';
// Keep the versioned local file and integrity value in sync on SDK upgrades.
const sdkUrl = `${(process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '')}/rio/rio-7.3.1-mt.1.js`;
const sdkIntegrity = 'sha384-my5Ysgx1CbXPR4LE+guXD8C3/vv4iB5O8vZYaq4tBaant0+akyHLonit9KoEGsci';

const options = {
  position: 'bottom-right',
  draggable: true,
  autonomous: true,
  language: 'auto',
  voice: true,
  voiceFirst: true,
  holdMenu: true,
  personalKey: false,
  endpoint: 'https://rio-ai.pages.dev/api/rio-chat',
  context: 'MellowTime là ứng dụng Pomodoro có đồng hồ có thời gian tập trung (giờ, phút) và thời gian nghỉ tùy chỉnh trên màn hình chính. Người dùng có thể quản lý công việc, xem thống kê và chỉnh thời lượng phiên trong Cài đặt.',
} as const;

type RioInstance = { hide(): void; show(): void };
type RioWindow = Window & {
  Rio?: { init: (config: typeof options) => RioInstance };
};

let instance: RioInstance | undefined;
let hiddenForFocus = false;

function syncFocusVisibility() {
  if (!instance) return;
  const focused = !!document.querySelector('[data-mellow-focus="active"]');
  if (focused === hiddenForFocus) return;
  hiddenForFocus = focused;
  // SDK hide closes the dialog and stops its voice session before hiding.
  if (focused) instance.hide();
  else instance.show();
}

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
      if (!rio) return onFailure();
      instance = rio.init(options);
      syncFocusVisibility();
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
    document.addEventListener('mellow-focus-visibility', syncFocusVisibility);
    return () => {
      window.removeEventListener('online', loadRio);
      document.removeEventListener('mellow-focus-visibility', syncFocusVisibility);
    };
  }, []);

  return null;
}
