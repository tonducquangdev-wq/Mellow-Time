import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { createCompletionAudio } from './completion-audio';

const sources: Record<string, number> = {
  'sound-rain': require('@/assets/audio/rain.mp3'),
  'sound-forest': require('@/assets/audio/forest.mp3'),
  'sound-ocean': require('@/assets/audio/ocean.mp3'),
  'sound-fireplace': require('@/assets/audio/fireplace.mp3'),
};
type Player = {
  id: string;
  player: ReturnType<typeof createAudioPlayer>;
  listener: { remove(): void };
};
const AudioContext = createContext<{
  ambientError: boolean;
  toggleAmbient(id: string): void;
  prepareChime(): void;
  previewChime(): Promise<void>;
} | null>(null);

export function MellowTimeAudioProvider({ children }: PropsWithChildren) {
  const dispatch = useMellowTimeDispatch();
  const sounds = useMellowTimeSelector((state) => state.sounds);
  const phases = useMellowTimeSelector((state) => state.completedPhases);
  const completionSound = useMellowTimeSelector((state) => state.settings.completionSound);
  const seenPhases = useRef(phases);
  const [chime] = useState(createCompletionAudio);
  const [ambientError, setAmbientError] = useState(false);
  const active = useRef<Player | null>(null);
  const foreground = useRef(true);

  const releaseAmbient = useCallback(() => {
    const previous = active.current;
    active.current = null;
    previous?.listener.remove();
    if (previous) {
      try { previous.player.pause(); } catch { /* the player may already be interrupted */ }
      try { previous.player.remove(); } catch { /* the player is already released */ }
    }
  }, []);

  const stopAmbient = useCallback(() => {
    releaseAmbient();
    dispatch({ type: 'SET_PLAYING_SOUND', id: null });
  }, [dispatch, releaseAmbient]);

  useEffect(() => {
    let subscription: { remove(): void } | undefined;
    const onVisibility = () => {
      foreground.current = document.visibilityState !== 'hidden';
      if (!foreground.current) stopAmbient();
    };
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange', onVisibility);
      onVisibility();
    } else {
      foreground.current = !AppState.currentState || AppState.currentState === 'active';
      subscription = AppState.addEventListener('change', (status) => {
        foreground.current = status === 'active';
        if (!foreground.current) stopAmbient();
      });
      void setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    return () => {
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', onVisibility);
      subscription?.remove();
      releaseAmbient();
      chime.dispose();
    };
  }, [chime, releaseAmbient, stopAmbient]);

  useEffect(() => {
    if (phases === seenPhases.current) return;
    seenPhases.current = phases;
    const visible = Platform.OS === 'web' ? document.visibilityState !== 'hidden' : foreground.current;
    if (completionSound && visible) void chime.play().catch(() => {});
  }, [chime, completionSound, phases]);

  useEffect(() => {
    const target = active.current;
    const config = target && sounds.find(({ id }) => id === target.id);
    if (target && config) target.player.volume = config.volume / 100;
  }, [sounds]);

  function toggleAmbient(id: string) {
    setAmbientError(false);
    const alreadyPlaying = active.current?.id === id;
    stopAmbient();
    if (alreadyPlaying) return;
    const sound = sounds.find((item) => item.id === id);
    if (!sound || !Object.hasOwn(sources, id)) return;
    try {
      const player = createAudioPlayer(sources[id]);
      const listener = player.addListener('playbackStatusUpdate', (status) => {
        if (active.current?.player !== player) return;
        if (status.error || status.playbackState === 'failed') {
          stopAmbient();
          setAmbientError(true);
        } else if (status.playing) {
          dispatch({ type: 'SET_PLAYING_SOUND', id });
        }
      });
      active.current = { id, player, listener };
      player.loop = true;
      player.volume = sound.volume / 100;
      player.play();
    } catch {
      stopAmbient();
      setAmbientError(true);
    }
  }

  return (
    <AudioContext.Provider value={{
      ambientError,
      toggleAmbient,
      prepareChime: () => { if (completionSound) void chime.prepare().catch(() => {}); },
      previewChime: () => chime.play(),
    }}>
      {children}
    </AudioContext.Provider>
  );
}

export function useMellowTimeAudio() {
  const audio = useContext(AudioContext);
  if (!audio) throw new Error('MellowTimeAudioProvider is required');
  return audio;
}
