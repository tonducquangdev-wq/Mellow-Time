import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { cleanMixName, MAX_MIX_NAME_LENGTH, MAX_MIX_PRESETS, mixNameKey } from '@/context/mellowtime-mix-presets';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';

let nextPreset = 0;

export default function MixPresets({ playingCount }: { playingCount: number }) {
  const dispatch = useMellowTimeDispatch();
  const presets = useMellowTimeSelector((state) => state.mixPresets);
  const { pendingSounds, playMixPreset } = useMellowTimeAudio();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const canSave = playingCount > 0 && pendingSounds.length === 0 && presets.length < MAX_MIX_PRESETS;

  function save() {
    const label = cleanMixName(name);
    if (!canSave) {
      setFeedback(presets.length >= MAX_MIX_PRESETS ? 'Đã đủ số bộ phối. Xóa một bộ để lưu bộ mới.' : 'Chờ âm nền tải xong rồi lưu.');
      return;
    }
    if (!label) {
      setFeedback('Nhập tên cho bộ phối.');
      return;
    }
    if (presets.some((preset) => mixNameKey(preset.name) === mixNameKey(label))) {
      setFeedback('Tên này đã được dùng. Hãy chọn tên khác.');
      return;
    }
    dispatch({ type: 'SAVE_MIX_PRESET', id: `mix-${Date.now()}-${nextPreset++}`, name: label });
    setEditing(false);
    setName('');
    setFeedback(`Đã lưu ${label}.`);
  }

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Bộ phối đã lưu (${presets.length})`}
          accessibilityState={{ expanded }} style={styles.library}
          onPress={() => {
            if (expanded) { setEditing(false); setName(''); setFeedback(''); }
            setExpanded(!expanded);
            setRemoving(null);
          }}>
          <Text style={styles.heading}>Bộ phối</Text>
          <Text style={styles.count}>{presets.length}</Text>
          <Text style={styles.chevron} accessibilityElementsHidden>{expanded ? '▴' : '▾'}</Text>
        </Pressable>
        {canSave && !editing && (
          <Pressable accessibilityRole="button" style={styles.button}
            onPress={() => { setExpanded(true); setEditing(true); setRemoving(null); setFeedback(''); }}>
            <Text style={styles.label}>Lưu bộ phối</Text>
          </Pressable>
        )}
      </View>
      {expanded && !editing && !presets.length && <Text style={styles.note}>Chưa có bộ phối đã lưu.</Text>}
      {expanded && editing && (
        <View style={styles.form}>
          <TextInput value={name} onChangeText={setName} style={styles.input}
            accessibilityLabel="Tên bộ phối" placeholder="Ví dụ: Đọc sách" placeholderTextColor={GMColors.textSecondary}
            maxLength={MAX_MIX_NAME_LENGTH} autoFocus returnKeyType="done" onSubmitEditing={save} />
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" style={styles.button}
              onPress={() => { setEditing(false); setName(''); setFeedback(''); }}>
              <Text style={styles.label}>Hủy</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!canSave} style={[styles.button, styles.accent, !canSave && styles.dim]} onPress={save}>
              <Text style={styles.accentLabel}>Lưu</Text>
            </Pressable>
          </View>
        </View>
      )}
      {expanded && presets.map((preset) => (
        <View key={preset.id} style={styles.preset}>
          {removing === preset.id ? (
            <>
              <Text style={styles.heading}>Xóa “{preset.name}”?</Text>
              <View style={styles.actions}>
                <Pressable accessibilityRole="button" style={styles.button} onPress={() => setRemoving(null)}>
                  <Text style={styles.label}>Giữ lại</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Xác nhận xóa ${preset.name}`}
                  style={styles.button} onPress={() => {
                    dispatch({ type: 'DELETE_MIX_PRESET', id: preset.id });
                    setRemoving(null);
                    setFeedback(`Đã xóa ${preset.name}.`);
                  }}>
                  <Text style={styles.label}>Xóa bộ phối</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.row}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Phát bộ phối ${preset.name}`}
                style={styles.presetPlayback} onPress={() => { setFeedback(''); playMixPreset(preset); }}>
                <Text style={styles.heading} numberOfLines={1}>{preset.name}</Text>
                <Text style={styles.note}>Phát · {preset.levels.length} lớp</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Xóa bộ phối ${preset.name}`}
                style={styles.button} onPress={() => { setRemoving(preset.id); setFeedback(''); }}>
                <Text style={styles.label}>Xóa</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
      {expanded && !!feedback && <Text style={styles.note} accessibilityLiveRegion="polite">{feedback}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: GMSpacing.xs, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16,
    borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft },
  library: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
  count: { color: GMColors.primarySage, fontSize: 11, backgroundColor: 'rgba(163,189,169,0.14)',
    minWidth: 22, textAlign: 'center', paddingHorizontal: 4, paddingVertical: 3, borderRadius: GMRadii.pill },
  chevron: { color: GMColors.textSecondary, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: GMSpacing.sm },
  heading: { color: GMColors.text, fontSize: GMType.body, fontWeight: '700', flexShrink: 1 },
  note: { color: GMColors.textSecondary, fontSize: GMType.bodySmall },
  form: { gap: GMSpacing.xs, marginBottom: GMSpacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.xs, justifyContent: 'flex-end' },
  button: { justifyContent: 'center', minHeight: 44, paddingHorizontal: GMSpacing.sm, borderRadius: GMRadii.pill,
    borderColor: GMColors.borderSoft, borderWidth: 1, backgroundColor: GMColors.surfaceStrong },
  label: { color: GMColors.accent, fontSize: GMType.bodySmall, fontWeight: '700' },
  accent: { backgroundColor: GMColors.accent, borderColor: GMColors.accent },
  accentLabel: { color: GMColors.onAccent, fontSize: GMType.bodySmall, fontWeight: '700' },
  dim: { opacity: 0.5 },
  input: { minHeight: 44, color: GMColors.text, backgroundColor: GMColors.surfaceStrong, borderColor: GMColors.borderSoft,
    borderWidth: 1, borderRadius: GMRadii.card, paddingHorizontal: GMSpacing.sm },
  preset: { padding: GMSpacing.xs, paddingLeft: GMSpacing.sm, gap: GMSpacing.xs, borderRadius: GMRadii.card,
    backgroundColor: GMColors.surfaceSoft, borderColor: GMColors.borderSoft, borderWidth: 1 },
  presetPlayback: { minHeight: 48, flex: 1, minWidth: 0, justifyContent: 'center' },
});
