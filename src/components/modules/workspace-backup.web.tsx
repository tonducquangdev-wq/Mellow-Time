import { useRef, useState, type ChangeEvent } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { MAX_BACKUP_BYTES, parseBackup, type Backup } from '@/context/mellowtime-backup';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { downloadWorkspace, importWorkspace } from '@/context/workspace-storage.web';

export default function WorkspaceBackup() {
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef(0);
  const [open, setOpen] = useState(false);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [status, setStatus] = useState('');
  const running = useMellowTimeSelector((state) => state.endsAt !== null);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const current = ++selection.current;
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    setBackup(null);
    setStatus('');
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Tệp vượt quá giới hạn 1 MB.');
      setStatus('Đang đọc tệp…');
      const valid = parseBackup(await file.text());
      if (current !== selection.current) return;
      setBackup(valid);
      setStatus('Đã kiểm tra tệp. Chưa thay đổi dữ liệu.');
    } catch (error) {
      if (current !== selection.current) return;
      setStatus(error instanceof Error ? error.message : 'Không đọc được tệp sao lưu.');
    }
  }

  function download() {
    try {
      downloadWorkspace();
      setStatus('Đã tạo tệp sao lưu JSON.');
    } catch {
      setStatus('Không tạo được bản sao lưu. Thử tải lại trang hoặc kiểm tra quyền lưu trữ của trình duyệt.');
    }
  }

  function apply() {
    if (!backup || running) return;
    try {
      importWorkspace(backup);
      // Reload store state only after the atomic persistence switch succeeds.
      window.location.reload();
    } catch {
      setStatus('Chưa thay dữ liệu. Thử tải lại trang hoặc kiểm tra dung lượng lưu trữ.');
    }
  }

  function clear() {
    selection.current += 1;
    setBackup(null);
    setStatus('');
  }

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => { if (open) clear(); setOpen(!open); }}
        style={[styles.button, styles.row]}
      >
        <Text style={styles.title}>Sao lưu dữ liệu</Text>
        <Text style={styles.action}>{open ? 'Thu gọn' : 'Xem'}</Text>
      </Pressable>
      {open && (
        <View style={styles.content}>
          <Text style={styles.note}>Chuyển công việc, cài đặt, bộ phối âm, âm lượng và lịch sử tập trung giữa các địa chỉ web. Tệp chỉ nằm trên thiết bị; giữ riêng nếu có công việc cá nhân.</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={download} style={styles.button}>
              <Text style={styles.action}>Tải bản sao lưu</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => input.current?.click()} style={styles.button}>
              <Text style={styles.action}>Chọn tệp JSON</Text>
            </Pressable>
          </View>
          <input ref={input} type="file" accept=".json,application/json" hidden onChange={(event) => { void readFile(event); }} />
          {!!status && <Text accessibilityLiveRegion="polite" style={styles.note}>{status}</Text>}
          {backup && (
            <View style={styles.preview}>
              <Text style={styles.title}>{backup.taskCount} công việc · {backup.focusDays} ngày có lịch sử</Text>
              <Text style={styles.note}>Nhập tệp sẽ thay dữ liệu hiện tại, không gộp. Nên tải bản sao lưu hiện tại trước. Đồng hồ đang chạy và cuộc trò chuyện Rio không nằm trong tệp.</Text>
              {running && <Text style={styles.note}>Tạm dừng đồng hồ trước khi thay dữ liệu.</Text>}
              <View style={styles.actions}>
                <Pressable accessibilityRole="button" onPress={clear} style={styles.button}>
                  <Text style={styles.action}>Hủy</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={running} onPress={apply}
                  style={[styles.button, styles.replace, running && styles.disabled]}>
                  <Text style={styles.replaceText}>Thay dữ liệu và tải lại</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: GMSpacing.lg },
  title: { fontSize: GMType.body, color: GMColors.text, flexShrink: 1 },
  note: { color: GMColors.textSecondary, fontSize: GMType.bodySmall },
  content: { marginTop: GMSpacing.sm, gap: GMSpacing.sm },
  preview: { gap: GMSpacing.sm, padding: GMSpacing.sm, borderRadius: GMRadii.card, backgroundColor: GMColors.surfaceSoft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.xs },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: GMSpacing.sm,
    borderRadius: GMRadii.card, backgroundColor: GMColors.surfaceSoft },
  action: { fontSize: GMType.bodySmall, color: GMColors.accent, fontWeight: '600' },
  replace: { backgroundColor: GMColors.accent },
  replaceText: { fontSize: GMType.bodySmall, color: GMColors.onAccent, fontWeight: '700' },
  disabled: { opacity: .5 },
});
