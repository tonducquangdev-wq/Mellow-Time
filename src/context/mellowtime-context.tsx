import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import AsyncStorage, { readCurrentFocusSession, readCurrentWorkspace, subscribeFocusSession } from './workspace-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import { GMColors } from '@/constants/mellowtime-theme';
import type { MellowTimeAction, MellowTimeState } from '@/types/mellowtime';
import { applyTaskQueueSnapshot, migrateLegacyTaskTimer } from './mellowtime-task-queue';
import { focusSessionChanged, readFocusSession, restoreFocusSession, serializeFocusSession } from './mellowtime-timer-session';
import {
  createFocusSessionWriter, createWorkspaceWriter, FOCUS_STORAGE_KEY, restoreWorkspace,
  workspaceChanged, WORKSPACE_STORAGE_KEY,
} from './mellowtime-persistence';
import { TASK_TIMER_INITIAL_STATE as INITIAL_STATE, mellowtimeReducer } from './mellowtime-reducer';

function createStore() {
  let state = INITIAL_STATE;
  let write: ReturnType<typeof createWorkspaceWriter> | undefined;
  let writeFocus: ReturnType<typeof createFocusSessionWriter> | undefined;
  const listeners = new Set<() => void>();
  let lastObservedWorkspaceRaw: string | null | undefined;
  let lastObservedFocusRaw: string | null | undefined;
  // A second tab or a restored browser page may have a newer checkpoint.
  // Re-read the current generation before changing the timer; never apply a
  // stale storage event payload and never write merely because we received one.
  function syncTimer() {
    if (Platform.OS !== 'web' || !writeFocus) return;
    try {
      const workspaceRaw = readCurrentWorkspace();
      let changed = false;
      if (workspaceRaw !== lastObservedWorkspaceRaw) {
        lastObservedWorkspaceRaw = workspaceRaw;
        if (workspaceRaw !== null) {
          const next = restoreWorkspace(workspaceRaw, state);
          // Merge task metadata only; the current tab's audio playback and
          // scene settings must not be restored from another tab.
          state = { ...state, tasks: next.tasks, activeTaskId: next.activeTaskId };
          changed = true;
        }
      }
      const raw = readCurrentFocusSession();
      if (raw !== lastObservedFocusRaw) {
        lastObservedFocusRaw = raw;
        if (raw !== null && raw !== serializeFocusSession(state)) {
          const { timer, focusByDay } = readFocusSession(raw);
          if (timer && (timer.taskQueue !== undefined || !state.taskQueue)) {
            state = migrateLegacyTaskTimer({ ...state, ...timer, focusByDay }, timer.taskQueue !== undefined);
            changed = true;
          }
        }
      }
      if (changed) {
        state = applyTaskQueueSnapshot(state);
        listeners.forEach((listener) => listener());
      }
    } catch {
      // A transient read/import error can't reset a live in-memory timer.
    }
  }
  function persistWorkspace() {
    if (!write) return;
    write(state);
    if (Platform.OS === 'web') {
      try { lastObservedWorkspaceRaw = readCurrentWorkspace(); } catch { /* writer reports failure */ }
    }
  }
  function persistFocusSession() {
    if (!writeFocus) return;
    writeFocus(state);
    if (Platform.OS === 'web') {
      try {
        // Remember even the previous raw value if a write was queued or failed.
        // An unchanged older disk snapshot must not roll back an in-memory edit.
        lastObservedFocusRaw = readCurrentFocusSession();
      } catch { /* The writer reports storage failure independently. */ }
    }
  }
  return {
    syncTimer,
    getState: () => state,
    restore(
      snapshot: MellowTimeState,
      writer?: ReturnType<typeof createWorkspaceWriter>,
      focusWriter?: ReturnType<typeof createFocusSessionWriter>,
      persistRestoredTimer = false,
      persistRestoredWorkspace = false,
    ) {
      state = snapshot;
      write = writer;
      writeFocus = focusWriter;
      if (persistRestoredTimer) persistFocusSession();
      if (persistRestoredWorkspace) persistWorkspace();
      if (Platform.OS === 'web') { try { lastObservedWorkspaceRaw = readCurrentWorkspace(); } catch { /* ignore */ } }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch(action: MellowTimeAction) {
      if ('now' in action) syncTimer();
      const next = mellowtimeReducer(state, action);
      if (next !== state) {
        const persist = workspaceChanged(state, next);
        const persistFocus = focusSessionChanged(state, next);
        state = next;
        if (persistFocus) persistFocusSession();
        if (persist) persistWorkspace();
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
  const [historyStorageOk, setHistoryStorageOk] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [workspace, history] = await Promise.allSettled([
        Promise.resolve().then(() => AsyncStorage.getItem(WORKSPACE_STORAGE_KEY)).then((raw) =>
          raw === null ? INITIAL_STATE : restoreWorkspace(raw, INITIAL_STATE)),
        Promise.resolve().then(() => AsyncStorage.getItem(FOCUS_STORAGE_KEY)).then((raw) => {
          if (raw !== null) readFocusSession(raw); // validate legacy/versioned history before enabling writes
          return raw;
        }),
      ]);
      if (!active) return;

      // Each failed read only disables writes to that key. Preserve the unread snapshot.
      setStorageOk(workspace.status === 'fulfilled');
      setHistoryStorageOk(history.status === 'fulfilled');
      const base = workspace.status === 'fulfilled' ? workspace.value : INITIAL_STATE;
      const historyRaw = history.status === 'fulfilled' ? history.value : null;
      const restored = historyRaw === null ? base : restoreFocusSession(historyRaw, base);
      store.restore(restored, workspace.status === 'fulfilled' ? createWorkspaceWriter(AsyncStorage, (ok) => {
        if (active) setStorageOk(ok);
      }) : undefined, history.status === 'fulfilled' ? createFocusSessionWriter(AsyncStorage, (ok) => {
        if (active) setHistoryStorageOk(ok);
      }) : undefined, historyRaw !== null, workspaceChanged(base, restored));
      setReady(true);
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
    if (!ready || Platform.OS !== 'web') return;
    return subscribeFocusSession(store.syncTimer);
  }, [ready, store]);

  useEffect(() => {
    if (!running || !ready) return;

    let interval: ReturnType<typeof setInterval> | undefined;
    const stopRendering = () => {
      clearInterval(interval);
      interval = undefined;
    };
    const tick = (force = false) => {
      const { endsAt, remainingMs } = store.getState();
      if (endsAt === null) return;
      const now = Date.now();
      if (force || now >= endsAt || Math.ceil((endsAt - now) / 1_000) < Math.ceil(remainingMs / 1_000)) {
        store.dispatch({ type: 'TICK', now });
      }
    };
    const resumeRendering = () => {
      stopRendering();
      store.syncTimer();
      tick(true);
      if (store.getState().endsAt !== null) interval = setInterval(tick, 250);
    };
    const leaveForeground = () => {
      // Stop expensive UI ticks only. The absolute endsAt remains active and the
      // latest accounted checkpoint and elapsed history are saved together.
      stopRendering();
      tick(true);
    };

    if (Platform.OS === 'web') {
      const onVisibilityChange = () => {
        if (document.visibilityState === 'hidden') leaveForeground();
        else resumeRendering();
      };
      const onPageShow = () => {
        if (document.visibilityState !== 'hidden') resumeRendering();
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('pagehide', leaveForeground);
      window.addEventListener('pageshow', onPageShow);
      if (document.visibilityState !== 'hidden') resumeRendering();
      return () => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('pagehide', leaveForeground);
        window.removeEventListener('pageshow', onPageShow);
        stopRendering();
      };
    }

    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') resumeRendering();
      else leaveForeground();
    });
    if (AppState.currentState === null || AppState.currentState === 'active') resumeRendering();

    return () => {
      subscription.remove();
      stopRendering();
    };
  }, [ready, running, store]);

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
        {(!storageOk || !historyStorageOk) && (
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
