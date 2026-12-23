import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { setAudioModeAsync } from 'expo-audio';
import type { MixPreset } from '@/types/mellowtime';

import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { createCompletionAudio } from './completion-audio';
import { calculateMixGains, type AmbientLayer } from './ambient-mix';
import { createAmbientMixer } from './ambient-player';

const sources: Record<string, number> = {
  'sound-piano': require('@/assets/audio/piano.mp3'),
  'sound-guitar': require('@/assets/audio/guitar.mp3'),
  'sound-lofi': require('@/assets/audio/lofi.mp3'),
  'sound-ambient': require('@/assets/audio/ambient.mp3'),
  'sound-rain': require('@/assets/audio/rain.mp3'),
  'sound-rain-steady': require('@/assets/audio/rain-steady.mp3'),
  'sound-forest': require('@/assets/audio/forest.mp3'),
  'sound-ocean': require('@/assets/audio/ocean.mp3'),
  'sound-fireplace': require('@/assets/audio/fireplace.mp3'),
  'sound-stream': require('@/assets/audio/stream.mp3'),
  'sound-wind': require('@/assets/audio/wind.mp3'),
  'sound-thunder': require('@/assets/audio/thunder.mp3'),
  'sound-thunder-heavy': require('@/assets/audio/thunder-heavy.mp3'),
  'sound-brown': require('@/assets/audio/brown.mp3'),
  'sound-night': require('@/assets/audio/night.mp3'),
};
const AudioContext = createContext<{
  ambientError: string | null;
  pendingSounds: readonly string[];
  toggleAmbient(id: string): void;
  playMixPreset(preset: MixPreset): void;
  stopAllAmbient(): void;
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
  const [mixer] = useState(createAmbientMixer);
  const [ambientError, setAmbientError] = useState<string | null>(null);
  const [pendingSounds, setPendingSounds] = useState<readonly string[]>([]);
  const active = useRef(new Map<string, AmbientLayer>());
  const readyLayers = useRef(new Set<string>());
  const foreground = useRef(true);

  const releaseAll = useCallback(() => {
    for (const layer of active.current.values()) layer.stop();
    active.current.clear();
    readyLayers.current.clear();
  }, []);

  const stopAllAmbient = useCallback(() => {
    releaseAll();
    setPendingSounds([]);
    dispatch({ type: 'STOP_ALL_SOUNDS' });
  }, [dispatch, releaseAll]);

  useEffect(() => {
    let subscription: { remove(): void } | undefined;
    const onVisibility = () => {
      foreground.current = document.visibilityState !== 'hidden';
      if (!foreground.current) stopAllAmbient();
    };
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange', onVisibility);
      onVisibility();
    } else {
      foreground.current = !AppState.currentState || AppState.currentState === 'active';
      subscription = AppState.addEventListener('change', (status) => {
        foreground.current = status === 'active';
        if (!foreground.current) stopAllAmbient();
      });
      void setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    return () => {
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', onVisibility);
      subscription?.remove();
      releaseAll();
      mixer.dispose();
      chime.dispose();
    };
  }, [chime, mixer, releaseAll, stopAllAmbient]);

  useEffect(() => {
    if (phases === seenPhases.current) return;
    seenPhases.current = phases;
    const visible = Platform.OS === 'web' ? document.visibilityState !== 'hidden' : foreground.current;
    if (completionSound && visible) void chime.play().catch(() => {});
  }, [chime, completionSound, phases]);

  const applyMix = useCallback(() => {
    const gains = calculateMixGains(sounds.filter(({ id }) => readyLayers.current.has(id)));
    for (const [id, layer] of active.current) layer.setGain(gains.get(id) ?? 0);
  }, [sounds]);

  useEffect(() => { applyMix(); }, [applyMix, pendingSounds]);

  function stopAmbient(id: string) {
    const prior = active.current.get(id);
    if (!prior) return;
    active.current.delete(id);
    readyLayers.current.delete(id);
    prior.stop();
    setPendingSounds((ids) => ids.filter((key) => key !== id));
    dispatch({ type: 'SET_SOUND_PLAYING', id, playing: false });
  }

  function startAmbient(id: string) {
    if (active.current.has(id)) return;
    const sound = sounds.find((item) => item.id === id);
    if (!sound || !Object.hasOwn(sources, id)) return;
    try {
      const layer = mixer.start(sources[id]);
      active.current.set(id, layer);
      setPendingSounds((ids) => [...ids, id]);
      void layer.ready.then(() => {
        if (active.current.get(id) !== layer) return;
        readyLayers.current.add(id);
        setPendingSounds((ids) => ids.filter((key) => key !== id));
        dispatch({ type: 'SET_SOUND_PLAYING', id, playing: true });
      }, () => {
        if (active.current.get(id) !== layer) return;
        active.current.delete(id);
        readyLayers.current.delete(id);
        layer.stop();
        setPendingSounds((ids) => ids.filter((key) => key !== id));
        dispatch({ type: 'SET_SOUND_PLAYING', id, playing: false });
        setAmbientError(sound.name);
      });
    } catch {
      setAmbientError(sound.name);
    }
  }

  function toggleAmbient(id: string) {
    setAmbientError(null);
    if (active.current.has(id)) stopAmbient(id);
    else startAmbient(id);
  }

  function playMixPreset(preset: MixPreset) {
    const levels = preset.levels.filter(({ id }) => Object.hasOwn(sources, id));
    if (!levels.length) return;
    setAmbientError(null);
    const desired = new Set(levels.map(({ id }) => id));
    for (const id of active.current.keys()) if (!desired.has(id)) stopAmbient(id);
    dispatch({ type: 'SET_MIX_VOLUMES', levels });
    // Start all new layers within the same tap so mobile audio can unlock.
    for (const { id } of levels) startAmbient(id);
  }

  return (
    <AudioContext.Provider value={{
      ambientError,
      pendingSounds,
      toggleAmbient,
      playMixPreset,
      stopAllAmbient,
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
