import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { TIMER_MODES, type TimerModeInfo } from '@/types/mellowtime';
import { useDesktopWorkspace } from '@/hooks/use-desktop-workspace';
import { MiniSceneArt } from '@/components/mini-scene-art';
import WorkspaceBackup from './workspace-backup';

export default function SettingsPanel() {
  const desktop = useDesktopWorkspace();
  const dispatch = useMellowTimeDispatch();
  const settings = useMellowTimeSelector((state) => state.settings);
  const [showGuide, setShowGuide] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const { previewChime } = useMellowTimeAudio();

  return (
    <View>
      <Text style={styles.title} accessibilityRole="header">Cài đặt</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tiểu cảnh</Text>
        <View style={styles.sceneChoices}>
          {(['oasis', 'ocean'] as const).map(scene => {
            const selected = (settings.miniScene ?? 'oasis') === scene;
            const label = scene === 'oasis' ? 'Oasis' : 'Ocean';
            return <Pressable key={scene} accessibilityRole="button" accessibilityLabel={label}
              aria-pressed={selected} style={[styles.sceneChoice, selected && styles.sceneSelected]}
              onPress={() => dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { miniScene: scene } })}>
              <MiniSceneArt scene={scene} size={94} />
              <Text style={styles.sceneLabel}>{label}{selected ? '  ✓' : ''}</Text>
            </Pressable>;
          })}
        </View>
        {Platform.OS === 'web' && (
          <SettingsSwitch label="Chuyển động tiểu cảnh" checked={settings.miniSceneMotion ?? true}
            onPress={() => dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(),
              settings: { miniSceneMotion: !(settings.miniSceneMotion ?? true) } })} />
        )}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thời gian tập trung</Text>
        <Text style={styles.note}>Từ 1 đến 480 phút. Nếu đang giữa phiên, thời lượng mới áp dụng ở phiên sau hoặc khi bấm Đặt lại.</Text>
        {TIMER_MODES.filter(mode => mode.id === 'focus').map((mode) => (
          <DurationField key={mode.id} mode={mode} savedMinutes={settings[mode.durationKey]} />
        ))}
      </View>
      {!desktop && <View style={styles.section}>
        <Text style={styles.sectionTitle}>Âm thanh</Text>
        <SettingsSwitch label="Âm thanh hoàn thành" checked={settings.completionSound}
          onPress={() => dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { completionSound: !settings.completionSound } })} />
        <Pressable accessibilityRole="button" accessibilityLabel="Nghe thử chuông hết phiên"
          onPress={() => { setPreviewFailed(false); void previewChime().catch(() => setPreviewFailed(true)); }}
          style={styles.saveButton}>
          <Text style={styles.buttonLabel}>Nghe thử</Text>
        </Pressable>
        {previewFailed && <Text accessibilityLiveRegion="polite" style={styles.error}>Không phát được chuông. Hãy thử lại.</Text>}
      </View>}
      <View style={styles.section}>
        {desktop ? (
          <View style={styles.phaseHeading}>
            <Text style={styles.sectionTitle}>Hoàn thành phiên</Text>
            <Pressable accessibilityRole="button"
              accessibilityLabel={settings.completionSound ? 'Tắt chuông hết phiên' : 'Bật chuông hết phiên'}
              onPress={() => dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { completionSound: !settings.completionSound } })}
              style={({ pressed }) => [styles.chimeIcon, pressed && styles.pressed]}>
              <SymbolView name={settings.completionSound
                ? { ios: 'bell', android: 'notifications', web: 'notifications' }
                : { ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }}
                size={18} tintColor={settings.completionSound ? GMColors.accent : GMColors.textSecondary} />
            </Pressable>
          </View>
        ) : <Text style={styles.sectionTitle}>Hoàn thành phiên</Text>}
        <SettingsSwitch label="Tự động chuyển phiên" checked={settings.autoAdvance}
          onPress={() => dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { autoAdvance: !settings.autoAdvance } })} />
      </View>
      {Platform.OS === 'web' && !isInstalledWebApp() && (
        <View style={styles.section}>
          <Pressable accessibilityRole="button" aria-expanded={showGuide}
            onPress={() => setShowGuide((visible) => !visible)}
            style={({ pressed }) => [styles.guideButton, pressed && styles.pressed]}>
            <Text style={styles.toggleLabel}>Cài Mellow Time</Text>
            <Text style={styles.buttonLabel}>{showGuide ? 'Thu gọn' : 'Xem'}</Text>
          </Pressable>
          {showGuide && (
            <View style={styles.guide}>
              <Text style={styles.note}>iPhone · Mở bằng Safari → Chia sẻ → Thêm vào MH chính.</Text>
              <Text style={styles.note}>Android và máy tính · Mở menu trình duyệt → Cài đặt ứng dụng, nếu có.</Text>
            </View>
          )}
        </View>
      )}
      <WorkspaceBackup />
      {Platform.OS !== 'web' && (
        <View style={styles.section}>
          <SettingsSwitch label="Giữ màn hình sáng khi đồng hồ chạy" checked={settings.keepScreenAwake}
            onPress={() => dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { keepScreenAwake: !settings.keepScreenAwake } })} />
        </View>
      )}
    </View>
  );
}

function isInstalledWebApp() {
  if (typeof window === 'undefined') return false;
  const appleNavigator = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || appleNavigator.standalone === true;
}

function DurationField({ mode, savedMinutes }: { mode: TimerModeInfo; savedMinutes: number }) {
  const dispatch = useMellowTimeDispatch();
  const [hours, setHours] = useState(String(Math.floor(savedMinutes / 60)));
  const [minutes, setMinutes] = useState(String(savedMinutes % 60));
  const [showError, setShowError] = useState(false);
  const total = Number(hours) * 60 + Number(minutes);
  const valid = /^\d*$/.test(hours) && /^\d*$/.test(minutes) && Number(minutes) < 60 &&
    Number.isSafeInteger(total) && total >= 1 && total <= 480;

  function save() {
    setShowError(!valid);
    if (valid && total !== savedMinutes) {
      dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { [mode.durationKey]: total } });
    }
  }

  return (
    <View style={styles.duration}>
      <Text style={styles.toggleLabel}>{mode.label}</Text>
      <View style={styles.durationRow}>
        <View style={styles.field}>
          <Text style={styles.note}>Giờ</Text>
          <TextInput value={hours} onChangeText={setHours} onBlur={save} inputMode="numeric"
            accessibilityLabel={mode.label + ' – Giờ'} style={styles.input} />
        </View>
        <View style={styles.field}>
          <Text style={styles.note}>Phút</Text>
          <TextInput value={minutes} onChangeText={setMinutes} onBlur={save} inputMode="numeric"
            accessibilityLabel={mode.label + ' – Phút'} style={styles.input} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={'Lưu thời lượng ' + mode.label}
          onPress={save} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
          <Text style={styles.buttonLabel}>Lưu</Text>
        </Pressable>
      </View>
      {showError && !valid && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          Nhập số nguyên, phần phút từ 0 đến 59 và tổng thời lượng từ 1 đến 480 phút.
        </Text>
      )}
    </View>
  );
}

function SettingsSwitch({ label, checked, onPress }: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Pressable style={({ pressed }) => [styles.toggleButton, pressed && styles.pressed]}
        onPress={onPress} accessibilityLabel={label} accessibilityRole="switch" aria-checked={checked}>
        <View style={[styles.toggleTrack, checked && styles.toggleOn]}>
          <View style={[styles.toggleThumb, checked && styles.toggleThumbOn]} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  sceneChoices: { flexDirection: 'row', gap: 8 },
  sceneChoice: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', padding: 8, borderWidth: 1,
    borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceStrong, borderRadius: 15 },
  sceneSelected: { borderColor: GMColors.accent, backgroundColor: 'rgba(213,199,161,0.13)' },
  sceneLabel: { color: GMColors.text, fontWeight: '700', fontSize: 13 },
  title: { fontSize: 26, fontWeight: '700', color: GMColors.text, marginBottom: GMSpacing.md },
  section: { marginBottom: GMSpacing.lg },
  sectionTitle: { fontSize: GMType.caption, fontWeight: '700', color: GMColors.textSecondary, letterSpacing: 0.5, marginBottom: GMSpacing.xs },
  phaseHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chimeIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: GMColors.borderSoft, borderRadius: GMRadii.pill },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: GMSpacing.md },
  toggleLabel: { flexShrink: 1, fontSize: GMType.body, color: GMColors.text },
  toggleButton: { minWidth: 48, minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.72 },
  toggleTrack: { width: 48, height: 28, borderRadius: 14, backgroundColor: GMColors.borderSoft, borderWidth: 1, borderColor: GMColors.border },
  toggleOn: { backgroundColor: GMColors.accent, borderColor: GMColors.accent },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#ffffff', left: 2, top: 2, position: 'absolute' },
  toggleThumbOn: { left: 'auto', right: 2 },
  note: { fontSize: GMType.bodySmall, color: GMColors.textSecondary },
  duration: { marginTop: GMSpacing.sm, gap: GMSpacing.xs },
  durationRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: GMSpacing.xs },
  field: { flexGrow: 1, flexBasis: 48, gap: GMSpacing.xs },
  input: {
    minHeight: 44, borderRadius: GMRadii.card, borderColor: GMColors.border,
    borderWidth: 1, paddingHorizontal: GMSpacing.sm, color: GMColors.text, backgroundColor: GMColors.surfaceSoft,
  },
  saveButton: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: GMSpacing.sm,
    borderWidth: 1, borderColor: GMColors.borderAccent, borderRadius: GMRadii.pill,
  },
  buttonLabel: { color: GMColors.accent, fontWeight: '700' },
  error: { color: GMColors.accent, fontSize: GMType.bodySmall },
  guideButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: GMSpacing.xs },
  guide: { gap: GMSpacing.sm, padding: GMSpacing.sm, borderRadius: GMRadii.card, backgroundColor: GMColors.surfaceSoft },
});
