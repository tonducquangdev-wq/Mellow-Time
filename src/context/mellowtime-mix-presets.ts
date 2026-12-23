import { AMBIENT_SOUNDS } from '../constants/mellowtime-theme.ts';
import type { AmbientSound, MixLevel, MixPreset } from '@/types/mellowtime';

export const MAX_MIX_PRESETS = 12;
export const MAX_MIX_NAME_LENGTH = 32;
const MAX_MIX_LAYERS = AMBIENT_SOUNDS.length;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function cleanMixName(value: string) {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function mixNameKey(value: string) {
  return cleanMixName(value).toLocaleLowerCase('vi');
}

export function captureMix(sounds: readonly AmbientSound[]): MixLevel[] {
  return sounds.filter(({ playing }) => playing)
    .map(({ id, volume }) => ({ id, volume }));
}

function readMix(value: unknown, knownSounds?: ReadonlySet<string>): MixPreset | null {
  if (!isRecord(value)) return null;
  const { id, name, levels } = value;
  if (typeof id !== 'string' || !/^mix-[a-z0-9-]{1,76}$/.test(id) ||
      typeof name !== 'string' || name.length > MAX_MIX_NAME_LENGTH ||
      !Array.isArray(levels) || !levels.length || levels.length > MAX_MIX_LAYERS) return null;
  const label = cleanMixName(name);
  if (!label) return null;

  const seen = new Set<string>();
  const selected: MixLevel[] = [];
  for (const layer of levels) {
    if (!isRecord(layer) || typeof layer.id !== 'string' || !/^sound-[a-z0-9-]+$/.test(layer.id) ||
        seen.has(layer.id) || typeof layer.volume !== 'number' || !Number.isFinite(layer.volume) ||
        layer.volume < 0 || layer.volume > 100) return null;
    seen.add(layer.id);
    if (!knownSounds || knownSounds.has(layer.id)) selected.push({ id: layer.id, volume: layer.volume });
  }
  return selected.length ? { id, name: label, levels: selected } : null;
}

export function parseMixPresets(value: unknown, knownSounds?: ReadonlySet<string>): MixPreset[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  const names = new Set<string>();
  const result: MixPreset[] = [];
  for (const item of value.slice(0, MAX_MIX_PRESETS)) {
    const preset = readMix(item, knownSounds);
    if (!preset) continue;
    const key = mixNameKey(preset.name);
    if (ids.has(preset.id) || names.has(key)) continue;
    ids.add(preset.id);
    names.add(key);
    result.push(preset);
  }
  return result;
}

export function withMixVolumes(sounds: AmbientSound[], levels: readonly MixLevel[]): AmbientSound[] {
  const volumes = new Map(levels.map(({ id, volume }) => [id, volume]));
  let changed = false;
  const next = sounds.map((sound) => {
    const volume = volumes.get(sound.id);
    if (volume === undefined || !Number.isFinite(volume) || volume < 0 || volume > 100 ||
        sound.volume === volume) return sound;
    changed = true;
    return { ...sound, volume };
  });
  return changed ? next : sounds;
}

export function getFocusSoundLabel(
  sounds: readonly AmbientSound[],
  presets: readonly MixPreset[],
  loading: boolean,
): string | null {
  if (loading) return 'Đang tải âm nền…';
  const active = new Map(sounds.filter(({ playing }) => playing).map(({ id, volume }) => [id, volume]));
  const audible = Array.from(active.values()).filter((volume) => volume > 0).length;
  if (audible === 0) return null;
  const matches = presets.filter(({ levels }) =>
    levels.length === active.size && levels.every(({ id, volume }) => active.get(id) === volume),
  );
  return matches.length === 1 ? matches[0].name : `${audible} lớp âm nền đang phát`;
}
