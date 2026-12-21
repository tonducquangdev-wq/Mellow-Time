import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import { GMColors } from '@/constants/mellowtime-theme';
import type { MellowTimeAction, MellowTimeState } from '@/types/mellowtime';
import { createWorkspaceWriter, restoreWorkspace, workspaceChanged, WORKSPACE_STORAGE_KEY } from './mellowtime-persistence';
import { INITIAL_STATE, mellowtimeReducer } from './mellowtime-reducer';

function createStore() {
  let state = INITIAL_STATE;
  let write: ReturnType<typeof createWorkspaceWriter> | undefined;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    restore(snapshot: MellowTimeState, writer?: ReturnType<typeof createWorkspaceWriter>) {
      state = snapshot;
      write = writer;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch(action: MellowTimeAction) {
      const next = mellowtimeReducer(state, action);
      if (next !== state) {
        const persist = workspaceChanged(state, next);
        state = next;
        if (persist) write?.(next);
        listeners.forEach((listener) => listener());
      }
    },
  };
}

const MellowTimeContext = createContext<ReturnType<typeof createStore> | null>(null);
let keepAwakeRequest = 0;

export function MellowTimeProvider({ children }: PropsWithChildren) {
  const [store] = useState(createStore);
  const [ready, setReady] = useState(false);
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(WORKSPACE_STORAGE_KEY);
        if (!active) return;
        const restored = raw === null ? INITIAL_STATE : restoreWorkspace(raw, INITIAL_STATE);
        store.restore(restored, createWorkspaceWriter(AsyncStorage, (ok) => {
          if (active) setStorageOk(ok);
        }));
      } catch {
        if (!active) return;
        // Don't overwrite existing data if the storage read failed.
        setStorageOk(false);
      }
      if (active) setReady(true);
    })();
    return () => { active = false; };
  }, [store]);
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

  if (!ready) {
    return (
      <View style={styles.startup}>
        <Text accessibilityLiveRegion="polite" style={styles.storageText}>Đang mở MellowTime…</Text>
      </View>
    );
  }

  return (
    <MellowTimeContext.Provider value={store}>
      <View style={styles.workspace}>
        {!storageOk && (
          <Text accessibilityLiveRegion="polite" style={[styles.storageText, styles.storageWarning]}>
            Chưa lưu được trên thiết bị. Thay đổi có thể mất khi đóng ứng dụng.
          </Text>
        )}
        {children}
      </View>
    </MellowTimeContext.Provider>
  );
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

const styles = StyleSheet.create({
  workspace: { flex: 1 },
  startup: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: GMColors.background },
  storageText: { color: GMColors.text },
  storageWarning: { backgroundColor: GMColors.background, color: GMColors.accent, padding: 12 },
});
