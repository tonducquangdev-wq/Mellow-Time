import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import MixPresets from './mix-presets';
import SoundVolume from './sound-volume';
import { useDesktopWorkspace } from '@/hooks/use-desktop-workspace';
import { GMColors, GMRadii, GMType } from '@/constants/mellowtime-theme';

function soundIconName(icon: string): SymbolViewProps['name'] {
  if (icon.includes('bolt')) return { ios: 'cloud.bolt.rain.fill', android: 'thunderstorm', web: 'thunderstorm' };
  if (icon.includes('drop')) return { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' };
  if (icon.includes('wind')) return { ios: 'wind', android: 'air', web: 'air' };
  if (icon.includes('moon')) return { ios: 'moon.stars.fill', android: 'nightlight', web: 'nightlight' };
  if (icon.includes('path')) return { ios: 'waveform.path', android: 'graphic_eq', web: 'graphic_eq' };
  if (icon.includes('cloud')) return { ios: 'cloud.rain.fill', android: 'cloud', web: 'cloud' };
  if (icon.includes('leaf')) return { ios: 'leaf.fill', android: 'eco', web: 'eco' };
  if (icon.includes('wave')) return { ios: 'waveform', android: 'waves', web: 'waves' };
  if (icon.includes('flame')) return { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' };
  return { ios: 'music.note', android: 'music_note', web: 'music_note' };
}

const categories = [
  { id: 'music', label: 'Nhạc thư giãn' },
  { id: 'nature', label: 'Âm nền' },
] as const;

export default function SoundsPanel({ fillHeight = false }: { fillHeight?: boolean }) {
  const desktop = useDesktopWorkspace();
  const [category, setCategory] = useState<(typeof categories)[number]['id']>('music');
  const dispatch = useMellowTimeDispatch();
  const { ambientError, pendingSounds, toggleAmbient, stopAllAmbient } = useMellowTimeAudio();
  const sounds = useMellowTimeSelector((state) => state.sounds);
  const shownSounds = sounds.filter((sound) => category === 'music' ? sound.category === 'music' : sound.category !== 'music');
  const playingCount = sounds.filter((sound) => sound.playing).length;
  const stretchMusic = fillHeight && category === 'music';
  const mixing = playingCount > 0 || pendingSounds.length > 0;

  return (
    <View style={[styles.panel, stretchMusic && styles.grow]}>
      {(!desktop || mixing) && <View style={desktop ? styles.activeMixBar : styles.intro}>
        <View style={styles.introCopy}>
          {!desktop && !fillHeight && <Text style={styles.eyebrow}>BỘ TRỘN ÂM</Text>}
          {!desktop && <Text style={styles.title} accessibilityRole="header">Âm thanh</Text>}
          <View style={styles.status}>
            <View style={[styles.dot, mixing && styles.dotLive]} />
            <Text accessibilityLiveRegion="polite" style={styles.mixCount}>
              {playingCount ? `Đang phát ${playingCount} lớp` : pendingSounds.length ? 'Đang tải âm thanh' : 'Chưa phát âm thanh'}
              {playingCount > 0 && pendingSounds.length ? ` · Đang tải ${pendingSounds.length}` : ''}
            </Text>
          </View>
        </View>
        {mixing && (
          <Pressable accessibilityRole="button" onPress={stopAllAmbient}
            style={({ pressed }) => [styles.stopAll, pressed && styles.pressed]}>
            <Text style={styles.stopAllText}>Tắt tất cả</Text>
          </Pressable>
        )}
      </View>}
      {ambientError && <Text accessibilityLiveRegion="polite" style={styles.error}>Không phát được {ambientError}. Thử nhấn Phát lại.</Text>}
      <View style={styles.categoryRow}>
        {categories.map(({ id, label }) => (
          <Pressable key={id} accessibilityRole="button" aria-pressed={category === id}
            style={({ pressed }) => [styles.categoryButton, category === id && styles.categorySelected, pressed && styles.pressed]}
            onPress={() => setCategory(id)}>
            <Text style={[styles.categoryText, category === id && styles.categorySelectedText]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <MixPresets playingCount={playingCount} />
      <View style={[styles.grid, stretchMusic && styles.stretchGrid]}>
        {shownSounds.map((sound) => {
          const loading = pendingSounds.includes(sound.id);
          const music = sound.category === 'music';
          const tint = music ? GMColors.accent : GMColors.primarySage;
          return (
            <View key={sound.id} style={[styles.card, stretchMusic && styles.stretchCard, sound.playing && styles.cardPlaying]}>
              <View style={styles.cardHeader}>
                <View style={[styles.iconWrap, music && styles.iconWrapMusic]}>
                  <SymbolView name={soundIconName(sound.icon)} size={19} weight="bold" tintColor={tint} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.soundName}>{sound.name}</Text>
                  {(loading || !desktop) && <Text style={styles.soundDesc} numberOfLines={2}>{loading ? 'Đang tải…' : sound.description}</Text>}
                </View>
                <Pressable style={({ pressed }) => [styles.playBtn, sound.playing && styles.playBtnPlaying, pressed && styles.pressed]}
                  onPress={() => toggleAmbient(sound.id)} accessibilityRole="button"
                  accessibilityLabel={`${loading ? 'Hủy tải' : sound.playing ? 'Dừng' : 'Phát'} ${sound.name}`}>
                  <SymbolView
                    name={loading ? { ios: 'xmark', android: 'close', web: 'close' } : sound.playing
                      ? { ios: 'stop.fill', android: 'stop', web: 'stop' } : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                    size={19} weight="bold" tintColor={sound.playing ? GMColors.onAccent : GMColors.text}
                  />
                </Pressable>
              </View>
              <SoundVolume name={sound.name} volume={sound.volume} tint={tint}
                onChange={(volume) => dispatch({ type: 'SET_SOUND_VOLUME', id: sound.id, volume })} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12 },
  grow: { flexGrow: 1 },
  intro: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10,
    padding: 17, borderRadius: GMRadii.card, borderWidth: 1, borderColor: 'rgba(163,189,169,0.22)',
    backgroundColor: 'rgba(95, 130, 107, 0.17)',
  },
  activeMixBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  introCopy: { flexGrow: 1, flexShrink: 1, minWidth: 130 },
  eyebrow: { color: GMColors.primarySage, fontWeight: '800', letterSpacing: 2, fontSize: 10, marginBottom: 3 },
  title: { fontSize: 29, letterSpacing: -0.8, fontWeight: '800', color: GMColors.text, marginBottom: 8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: GMColors.mutedGreen },
  dotLive: { backgroundColor: '#B2D4B7' },
  mixCount: { flexShrink: 1, color: GMColors.textSecondary, fontSize: GMType.bodySmall, fontWeight: '600' },
  stopAll: {
    minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: GMRadii.pill,
    borderColor: GMColors.border, borderWidth: 1, backgroundColor: GMColors.surfaceStrong,
  },
  stopAllText: { color: GMColors.text, fontSize: GMType.bodySmall, fontWeight: '700' },
  error: { fontSize: GMType.bodySmall, color: '#F5C7B6' },
  categoryRow: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 18, backgroundColor: 'rgba(7,22,18,0.40)' },
  categoryButton: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  categorySelected: { backgroundColor: GMColors.primarySage },
  categoryText: { color: GMColors.textSecondary, fontSize: GMType.bodySmall, fontWeight: '700', textAlign: 'center' },
  categorySelectedText: { color: GMColors.onAccent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stretchGrid: { flexGrow: 1, alignContent: 'stretch' },
  card: {
    flexBasis: 280, flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 4, backgroundColor: 'rgba(30,51,44,0.86)',
    borderRadius: 17, borderWidth: 1, borderColor: GMColors.borderSoft, paddingHorizontal: 11, paddingTop: 10, paddingBottom: 3,
  },
  stretchCard: { flexBasis: '46%', justifyContent: 'center', gap: 10, padding: 12 },
  cardPlaying: { borderColor: 'rgba(213,199,161,0.48)', backgroundColor: 'rgba(213,199,161,0.10)' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(163,189,169,0.16)', alignItems: 'center', justifyContent: 'center' },
  iconWrapMusic: { backgroundColor: 'rgba(213,199,161,0.13)' },
  cardInfo: { flex: 1, minWidth: 0, gap: 1 },
  soundName: { fontSize: GMType.body, fontWeight: '700', color: GMColors.text },
  soundDesc: { fontSize: 12, color: GMColors.textSecondary },
  playBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: GMRadii.pill,
    backgroundColor: 'rgba(9,27,22,0.55)', borderWidth: 1, borderColor: GMColors.border },
  playBtnPlaying: { backgroundColor: GMColors.accent, borderColor: GMColors.accent },
  pressed: { opacity: 0.72 },
});
