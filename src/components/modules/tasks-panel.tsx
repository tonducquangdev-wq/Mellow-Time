import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { durationsForTask, validTaskMinutes } from '@/context/mellowtime-task-queue';
import type { Task } from '@/types/mellowtime';

let taskSequence = 0;

export default function TasksPanel({ header }: { header?: ReactNode }) {
  const tasks = useMellowTimeSelector((state) => state.tasks);
  const list = useRef<FlatList<Task>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const scrollOffset = useRef(0);
  const revealInput = useCallback(() => {
    const field = input.current;
    const viewport = list.current?.getNativeScrollRef();
    if (!field?.isFocused() || !viewport) return;

    viewport.measureInWindow((_x, top, _width, height) => {
      if (height <= 0) return;
      field.measureInWindow((_fieldX, fieldTop, _fieldWidth, fieldHeight) => {
        if (input.current !== field || !field.isFocused()) return;
        const hiddenHeight = fieldTop + fieldHeight + GMSpacing.xs - (top + height);
        if (hiddenHeight > 0) {
          list.current?.scrollToOffset({ offset: scrollOffset.current + hiddenHeight, animated: true });
        }
      });
    });
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const listener = Keyboard.addListener('keyboardDidShow', revealInput);
    return () => listener.remove();
  }, [revealInput]);

  return (
    <FlatList
      ref={list}
      data={tasks}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => <TaskRow task={item} />}
      contentContainerStyle={styles.listContent}
      ItemSeparatorComponent={TaskSeparator}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      scrollEventThrottle={16}
      onScroll={(event) => { scrollOffset.current = event.nativeEvent.contentOffset.y; }}
      onLayout={() => {
        if (Platform.OS !== 'web') revealInput();
      }}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          <GlassPanel style={styles.composerPanel}>
            <TaskComposer input={input} onFocus={() => {
              if (Platform.OS !== 'web' && Keyboard.isVisible()) revealInput();
            }} />
          </GlassPanel>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>Chưa có nhiệm vụ nào.</Text>}
    />
  );
}

function parseMinutes(value: string): number {
  return /^\d{1,3}$/.test(value) ? Number(value) : NaN;
}
function DurationFields({ focus, rest, setFocus, setRest }: {
  focus: string; rest: string; setFocus: (v: string) => void; setRest: (v: string) => void;
}) {
  return (
    <View style={styles.durationRow}>
      <View style={styles.durationGroup}>
        <Text style={styles.durationLabel}>Tập trung (phút)</Text>
        <TextInput value={focus} onChangeText={setFocus} style={styles.durationInput}
          accessibilityLabel="Thời gian công việc (phút)" inputMode="numeric" maxLength={3} selectTextOnFocus />
      </View>
      <View style={styles.durationGroup}>
        <Text style={styles.durationLabel}>Nghỉ (phút)</Text>
        <TextInput value={rest} onChangeText={setRest} style={styles.durationInput}
          accessibilityLabel="Thời gian nghỉ của công việc (phút)" inputMode="numeric" maxLength={3} selectTextOnFocus />
      </View>
    </View>
  );
}
function TaskComposer({ input, onFocus }: { input: Ref<ComponentRef<typeof TextInput>>; onFocus: () => void }) {
  const dispatch = useMellowTimeDispatch();
  const defaultFocus = useMellowTimeSelector(state => state.settings.focusMinutes);
  const defaultRest = useMellowTimeSelector(state => state.settings.shortBreakMinutes);
  const [draft, setDraft] = useState('');
  const [focus, setFocus] = useState(String(defaultFocus));
  const [rest, setRest] = useState(String(defaultRest));
  const f = parseMinutes(focus), r = parseMinutes(rest);
  const canAdd = draft.trim().length > 0 && validTaskMinutes(f, r);
  function addTask() {
    const title = draft.trim();
    if (!canAdd) return;
    const createdAt = Date.now();
    dispatch({ type: 'ADD_TASK', now: createdAt, task: { id: `task-${createdAt}-${taskSequence++}`, title, completed: false, createdAt, focusMinutes: f, restMinutes: r } });
    setDraft('');
  }
  return (
    <>
      <Text style={styles.title} accessibilityRole="header">Công việc</Text>
      <TextInput ref={input} value={draft} onChangeText={setDraft} style={styles.addInput}
        placeholder="Thêm nhiệm vụ mới..." placeholderTextColor={GMColors.textSecondary}
        accessibilityLabel="Tên nhiệm vụ mới" onFocus={onFocus} returnKeyType="next" />
      <DurationFields focus={focus} rest={rest} setFocus={setFocus} setRest={setRest} />
      <Pressable style={({ pressed }) => [styles.addBtn, !canAdd && styles.addBtnDisabled, pressed && styles.pressed]}
        onPress={addTask} disabled={!canAdd} accessibilityRole="button">
        <Text style={[styles.addBtnText, !canAdd && styles.addBtnTextDisabled]}>Thêm</Text>
      </Pressable>
    </>
  );
}

function TaskRow({ task }: { task: Task }) {
  const dispatch = useMellowTimeDispatch();
  const active = useMellowTimeSelector((state) => state.activeTaskId === task.id);
  const settings = useMellowTimeSelector(state => state.settings);
  const d = durationsForTask(task, settings);
  const [editing, setEditing] = useState(false);
  const [focus, setFocus] = useState(String(d.focusMinutes));
  const [rest, setRest] = useState(String(d.restMinutes));
  const f = parseMinutes(focus), r = parseMinutes(rest);
  return (
    <View style={[styles.taskCard, active && styles.taskActive]}>
      <View style={styles.taskLine}>
        <Pressable style={({ pressed }) => [styles.checkWrap, pressed && styles.pressed]}
          onPress={() => dispatch({ type: 'TOGGLE_TASK', id: task.id, now: Date.now() })}
          accessibilityRole="checkbox" accessibilityLabel={task.title} aria-checked={task.completed}>
          <SymbolView name={{ ios: task.completed ? 'checkmark.circle.fill' : 'circle',
            android: task.completed ? 'check_circle' : 'radio_button_unchecked',
            web: task.completed ? 'check_circle' : 'radio_button_unchecked' }}
            size={22} weight="bold" tintColor={task.completed ? GMColors.accent : GMColors.textSecondary} />
        </Pressable>
        <Pressable style={({ pressed }) => [styles.taskMain, pressed && styles.pressed]}
          onPress={() => dispatch({ type: 'SET_ACTIVE_TASK', id: task.id, now: Date.now() })}
          disabled={task.completed} accessibilityRole="button" aria-selected={active} aria-disabled={task.completed}>
          <Text style={[styles.taskTitle, task.completed && styles.taskTitleDone]} numberOfLines={2}>{task.title}</Text>
          <Text style={styles.taskMeta}>{d.focusMinutes}p tập trung · {d.restMinutes}p nghỉ{active && !task.completed ? ' · Đang chọn' : ''}</Text>
        </Pressable>
        {!task.completed && <Pressable style={styles.editBtn} accessibilityRole="button" accessibilityLabel={`Sửa thời gian ${task.title}`}
          onPress={() => { setFocus(String(d.focusMinutes)); setRest(String(d.restMinutes)); setEditing(v => !v); }}>
          <Text style={styles.deleteBtnText}>Sửa</Text>
        </Pressable>}
        <Pressable style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
          onPress={() => dispatch({ type: 'DELETE_TASK', id: task.id, now: Date.now() })}
          accessibilityRole="button" accessibilityLabel={`Xóa ${task.title}`}>
          <Text style={styles.deleteBtnText}>Xóa</Text>
        </Pressable>
      </View>
      {editing && !task.completed && <View style={styles.editor}>
        <DurationFields focus={focus} rest={rest} setFocus={setFocus} setRest={setRest} />
        <Pressable style={[styles.addBtn, !validTaskMinutes(f,r) && styles.addBtnDisabled]} disabled={!validTaskMinutes(f,r)}
          onPress={() => {
            if (validTaskMinutes(f,r)) {
              dispatch({ type: 'UPDATE_TASK_DURATION', id: task.id, focusMinutes: f, restMinutes: r, now: Date.now() });
              setEditing(false);
            }
          }} accessibilityRole="button"><Text style={styles.addBtnText}>Lưu</Text></Pressable>
      </View>}
    </View>
  );
}

function TaskSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  listContent: { padding: GMSpacing.md },
  header: { gap: GMSpacing.md, marginBottom: GMSpacing.md },
  separator: { height: GMSpacing.sm },
  composerPanel: { padding: GMSpacing.md, gap: 9 },
  title: { fontSize: 26, fontWeight: '700', color: GMColors.text, marginBottom: GMSpacing.sm },
  addRow: { flexDirection: 'row', gap: GMSpacing.xs },
  addInput: { width: '100%', minWidth: 0, minHeight: 44, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft, paddingHorizontal: GMSpacing.sm, color: GMColors.text, fontSize: GMType.body },
  addBtn: { minWidth: 44, minHeight: 44, padding: GMSpacing.sm, borderRadius: GMRadii.card, backgroundColor: GMColors.accent, justifyContent: 'center', alignItems: 'center' },
  addBtnDisabled: { backgroundColor: GMColors.surfaceStrong },
  addBtnText: { fontSize: GMType.bodySmall, fontWeight: '700', color: GMColors.deepSage },
  addBtnTextDisabled: { color: GMColors.textSecondary },
  empty: { fontSize: GMType.bodySmall, color: GMColors.textSecondary, padding: GMSpacing.md },
  taskCard: { gap: 8, padding: GMSpacing.sm, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft },
  durationRow: { flexDirection: 'row', gap: 8, width: '100%' },
  durationGroup: { flex: 1, minWidth: 0, gap: 4 },
  durationLabel: { color: GMColors.textSecondary, fontSize: 12, fontWeight: '600' },
  durationInput: { height: 40, borderRadius: 10, borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft, color: GMColors.text, paddingHorizontal: 10, fontSize: 15 },
  taskLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editor: { gap: 8 },
  editBtn: { minWidth: 36, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  taskActive: { borderColor: GMColors.borderAccent },
  checkWrap: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  taskMain: { flex: 1, minWidth: 40, minHeight: 44, justifyContent: 'center' },
  taskTitle: { fontSize: GMType.body, fontWeight: '600', color: GMColors.text },
  taskTitleDone: { textDecorationLine: 'line-through', color: GMColors.textSecondary },
  taskMeta: { fontSize: GMType.caption, color: GMColors.textSecondary, marginTop: 2 },
  deleteBtn: { minWidth: 44, minHeight: 44, paddingHorizontal: GMSpacing.xs, alignItems: 'center', justifyContent: 'center' },
  deleteBtnText: { fontSize: GMType.caption, fontWeight: '600', color: GMColors.textSecondary },
  pressed: { opacity: 0.72 },
});
