import { useSyncExternalStore } from 'react';

const query = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';
const media = () => typeof window === 'undefined' ? undefined : window.matchMedia?.(query);
const subscribe = (notify: () => void) => {
  const rule = media();
  rule?.addEventListener('change', notify);
  return () => rule?.removeEventListener('change', notify);
};
const read = () => media()?.matches ?? false;
const server = () => false;

export function useDesktopWorkspace() {
  return useSyncExternalStore(subscribe, read, server);
}
