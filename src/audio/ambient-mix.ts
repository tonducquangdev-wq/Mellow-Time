export interface AmbientLayer {
  ready: Promise<void>;
  setGain(value: number): void;
  stop(): void;
}

export interface AmbientMixer {
  start(source: number): AmbientLayer;
  dispose(): void;
}

export function calculateMixGains<T extends { id: string; volume: number }>(layers: readonly T[]) {
  const levels = layers.map(({ id, volume }) => ({ id, level: Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) / 100 : 0 }));
  const sum = levels.reduce((total, { level }) => total + level, 0);
  // Keep relative levels while leaving headroom for the separate Pomodoro chime.
  const scale = 0.72 / Math.max(1, sum);
  return new Map(levels.map(({ id, level }) => [id, level * scale]));
}
