import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import MixPresets from './mix-presets';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';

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

export default function SoundsPanel() {
  const [category, setCategory] = useState<(typeof categories)[number]['id']>('music');
  const dispatch = useMellowTimeDispatch();
  const { ambientError, pendingSounds, toggleAmbient, stopAllAmbient } = useMellowTimeAudio();
  const sounds = useMellowTimeSelector((state) => state.sounds);
  const shownSounds = sounds.filter((sound) => category === 'music' ? sound.category === 'music' : sound.category !== 'music');
  const playingCount = sounds.filter((sound) => sound.playing).length;
  return (
    <View>
      <Text style={styles.title} accessibilityRole="header">Âm thanh</Text>
      <View style={styles.mixStatus}>
        <Text accessibilityLiveRegion="polite" style={styles.mixCount}>
          {playingCount ? `Đang phát ${playingCount} lớp` : 'Chưa phát âm thanh'}
          {pendingSounds.length ? ` · Đang tải ${pendingSounds.length}` : ''}
        </Text>
        {(playingCount > 0 || pendingSounds.length > 0) && (
          <Pressable accessibilityRole="button" onPress={stopAllAmbient} style={styles.playBtn}>
            <Text style={styles.playBtnText}>Tắt tất cả</Text>
          </Pressable>
        )}
      </View>
      {ambientError && <Text accessibilityLiveRegion="polite" style={styles.subtitle}>Không phát được {ambientError}. Thử nhấn Phát lại.</Text>}
      <MixPresets playingCount={playingCount} />
      <View style={styles.categoryRow}>
        {categories.map(({ id, label }) => (
          <Pressable key={id} accessibilityRole="button" aria-pressed={category === id}
            style={[styles.categoryButton, category === id && styles.categorySelected]}
            onPress={() => setCategory(id)}>
            <Text style={[styles.categoryText, category === id && styles.categorySelectedText]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.grid}>
        {shownSounds.map((sound) => {
          const loading = pendingSounds.includes(sound.id);
          return <View key={sound.id} style={[styles.card, sound.playing && styles.cardPlaying]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrap, sound.playing && styles.iconWrapPlaying]}>
                <SymbolView name={soundIconName(sound.icon)} size={20} weight="bold" tintColor={sound.playing ? GMColors.onAccent : GMColors.primarySage} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.soundName} numberOfLines={1}>{sound.name}</Text>
                <Text style={styles.soundDesc} numberOfLines={1}>{sound.description}</Text>
              </View>
            </View>
            <View style={styles.volumeRow}>
              <Text style={styles.volumeLabel}>Âm lượng {sound.volume}%</Text>
              <View style={styles.volumeBar}><View style={[styles.volumeFill, { width: `${sound.volume}%` }]} /></View>
            </View>
            <View style={styles.cardFooter}>
              <Pressable style={({ pressed }) => [styles.playBtn, sound.playing && styles.playBtnPlaying, pressed && styles.pressed]} onPress={() => toggleAmbient(sound.id)} accessibilityRole="button" accessibilityLabel={sound.name} aria-pressed={sound.playing} aria-busy={loading}>
                <Text style={[styles.playBtnText, sound.playing && {color: GMColors.onAccent}]}>{loading ? 'Hủy tải' : sound.playing ? 'Dừng' : 'Phát'}</Text>
              </Pressable>
              <View style={styles.volBtns}>
                <Pressable style={({ pressed }) => [styles.volBtn, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Giảm âm lượng ${sound.name}`} onPress={() => dispatch({ type: 'SET_SOUND_VOLUME', id: sound.id, volume: sound.volume - 10 })}><Text style={styles.volBtnText}>−</Text></Pressable>
                <Pressable style={({ pressed }) => [styles.volBtn, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Tăng âm lượng ${sound.name}`} onPress={() => dispatch({ type: 'SET_SOUND_VOLUME', id: sound.id, volume: sound.volume + 10 })}><Text style={styles.volBtnText}>+</Text></Pressable>
              </View>
            </View>
          </View>;
        })}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', color: GMColors.text, marginBottom: 4 },
  subtitle: { fontSize: GMType.bodySmall, color: GMColors.textSecondary, marginBottom: GMSpacing.md },
  mixStatus: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: GMSpacing.sm, marginBottom: GMSpacing.md, minHeight: 44 },
  mixCount: { color: GMColors.text, fontWeight: '600' },
  categoryRow: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 22, backgroundColor: GMColors.surfaceStrong, marginBottom: GMSpacing.sm },
  categoryButton: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  categorySelected: { backgroundColor: GMColors.primarySage },
  categoryText: { color: GMColors.text, fontSize: GMType.bodySmall, fontWeight: '700', textAlign: 'center' },
  categorySelectedText: { color: GMColors.onAccent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.md },
  card: { flexBasis: 220, flexGrow: 1, flexShrink: 1, minWidth: 0, backgroundColor: GMColors.surfaceSoft, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, padding: GMSpacing.md },
  cardPlaying: { borderColor: GMColors.borderAccent, backgroundColor: 'rgba(213,199,161,0.10)' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: GMSpacing.sm, marginBottom: GMSpacing.sm },
  iconWrap: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(163,189,169,0.16)', alignItems: 'center', justifyContent: 'center' },
  iconWrapPlaying: { backgroundColor: GMColors.accent },
  cardInfo: { flex: 1, minWidth: 0 },
  soundName: { fontSize: GMType.body, fontWeight: '700', color: GMColors.text },
  soundDesc: { fontSize: GMType.bodySmall, color: GMColors.textSecondary },
  volumeRow: { marginBottom: GMSpacing.sm },
  volumeLabel: { fontSize: GMType.caption, color: GMColors.primarySage, fontWeight: '600', marginBottom: 6 },
  volumeBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: GMRadii.pill, overflow: 'hidden' },
  volumeFill: { height: '100%', backgroundColor: GMColors.primarySage },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.xs, alignItems: 'center', justifyContent: 'space-between' },
  playBtn: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 14, borderRadius: GMRadii.pill, backgroundColor: GMColors.surfaceStrong, borderWidth: 1, borderColor: GMColors.border },
  playBtnPlaying: { backgroundColor: GMColors.accent, borderColor: GMColors.accent },
  playBtnText: { fontSize: GMType.bodySmall, fontWeight: '700', color: GMColors.text },
  volBtns: { flexDirection: 'row', gap: 6 },
  volBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: GMColors.surfaceStrong, borderWidth: 1, borderColor: GMColors.borderSoft },
  pressed: { opacity: 0.72 },
  volBtnText: { fontSize: 16, fontWeight: '700', color: GMColors.text, lineHeight: 18 },
});
