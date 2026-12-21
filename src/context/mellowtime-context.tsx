import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState, Platform } from 'react-native';

import type { MellowTimeAction, MellowTimeState } from '@/types/mellowtime';
import { INITIAL_STATE, mellowtimeReducer } from './mellowtime-reducer';

function createStore() {
  let state = INITIAL_STATE;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch(action: MellowTimeAction) {
      const next = mellowtimeReducer(state, action);
      if (next !== state) {
        state = next;
        listeners.forEach((listener) => listener());
      }
    },
  };
}

const MellowTimeContext = createContext<ReturnType<typeof createStore> | null>(null);
let keepAwakeRequest = 0;

export function MellowTimeProvider({ children }: PropsWithChildren) {
  const [store] = useState(createStore);
  const running = useSyncExternalStore(
    store.subscribe,
    () => store.getState().endsAt !== null,
    () => false,
  );
  const keepScreenAwake = useSyncExternalStore(
    store.subscribe,
    () => store.getState().settings.keepScreenAwake,
    () => false,
  );

  useEffect(() => {
    if (Platform.OS === 'web' || !running || !keepScreenAwake) return;
    const tag = `mellowtime-timer-${++keepAwakeRequest}`;
    const activation = activateKeepAwakeAsync(tag).then(() => true, () => false);

    return () => {
      // Release this request even if the user paused before native activation completed.
      void activation.then((activated) => {
        if (activated) return deactivateKeepAwake(tag);
      }).catch(() => {
        // The native Activity may already have been destroyed.
      });
    };
  }, [running, keepScreenAwake]);

  useEffect(() => {
    if (!running) return;

    let interval: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      clearInterval(interval);
      interval = undefined;
    };
    const tick = () => {
      const { endsAt, remainingMs } = store.getState();
      if (endsAt === null) return;
      const now = Date.now();
      if (now >= endsAt || Math.ceil((endsAt - now) / 1_000) < Math.ceil(remainingMs / 1_000)) {
        store.dispatch({ type: 'TICK', now });
      }
    };
    const resume = () => {
      stop();
      tick();
      if (store.getState().endsAt !== null) interval = setInterval(tick, 250);
    };
    const pauseOnLeave = () => {
      stop();
      store.dispatch({ type: 'PAUSE', now: Date.now(), byLeave: true });
    };

    if (Platform.OS === 'web') {
      const onVisibilityChange = () => {
        if (document.visibilityState === 'hidden') pauseOnLeave();
        else resume();
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      onVisibilityChange();
      return () => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        stop();
      };
    }

    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') resume();
      else if (status === 'background') pauseOnLeave();
      else stop();
    });
    if (AppState.currentState === 'background') pauseOnLeave();
    else if (AppState.currentState === null || AppState.currentState === 'active') resume();

    return () => {
      subscription.remove();
      stop();
    };
  }, [running, store]);

  return <MellowTimeContext.Provider value={store}>{children}</MellowTimeContext.Provider>;
}

function useMellowTimeStore() {
  const store = useContext(MellowTimeContext);
  if (!store) throw new Error('MellowTimeProvider is required');
  return store;
}

export function useMellowTimeDispatch() {
  return useMellowTimeStore().dispatch;
}

/** Select a primitive or a reference held in state for a stable snapshot. */
export function useMellowTimeSelector<T>(selector: (state: MellowTimeState) => T): T {
  const store = useMellowTimeStore();
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(INITIAL_STATE),
  );
}
