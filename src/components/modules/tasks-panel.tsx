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

function TaskComposer({ input, onFocus }: { input: Ref<ComponentRef<typeof TextInput>>; onFocus: () => void }) {
  const dispatch = useMellowTimeDispatch();
  const [draft, setDraft] = useState('');
  const canAdd = draft.trim().length > 0;

  function addTask() {
    const title = draft.trim();
    if (!title) return;
    const createdAt = Date.now();
    const task = { id: `task-${createdAt}-${taskSequence++}`, title, completed: false, createdAt };
    dispatch({ type: 'ADD_TASK', task });
    setDraft('');
  }

  return (
    <>
      <Text style={styles.title} accessibilityRole="header">Công việc</Text>
      <View style={styles.addRow}>
        <TextInput
          ref={input}
          value={draft}
          onChangeText={setDraft}
          style={styles.addInput}
          placeholder="Thêm nhiệm vụ mới..."
          placeholderTextColor={GMColors.textSecondary}
          accessibilityLabel="Tên nhiệm vụ mới"
          onFocus={onFocus}
          onSubmitEditing={addTask}
          returnKeyType="done"
        />
        <Pressable
          style={({ pressed }) => [styles.addBtn, !canAdd && styles.addBtnDisabled, pressed && styles.pressed]}
          onPress={addTask}
          disabled={!canAdd}
          accessibilityRole="button"
        >
          <Text style={[styles.addBtnText, !canAdd && styles.addBtnTextDisabled]}>Thêm</Text>
        </Pressable>
      </View>
    </>
  );
}

function TaskRow({ task }: { task: Task }) {
  const dispatch = useMellowTimeDispatch();
  const active = useMellowTimeSelector((state) => state.activeTaskId === task.id);
  return (
    <View style={[styles.taskCard, active && styles.taskActive]}>
      <Pressable
        style={({ pressed }) => [styles.checkWrap, pressed && styles.pressed]}
        onPress={() => dispatch({ type: 'TOGGLE_TASK', id: task.id })}
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        aria-checked={task.completed}
      >
        <SymbolView
          name={{
            ios: task.completed ? 'checkmark.circle.fill' : 'circle',
            android: task.completed ? 'check_circle' : 'radio_button_unchecked',
            web: task.completed ? 'check_circle' : 'radio_button_unchecked',
          }}
          size={22}
          weight="bold"
          tintColor={task.completed ? GMColors.accent : GMColors.textSecondary}
        />
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.taskMain, pressed && styles.pressed]}
        onPress={() => dispatch({ type: 'SET_ACTIVE_TASK', id: task.id })}
        disabled={task.completed}
        accessibilityRole="button"
        aria-selected={active}
        aria-disabled={task.completed}
      >
        <Text style={[styles.taskTitle, task.completed && styles.taskTitleDone]} numberOfLines={2}>{task.title}</Text>
        <Text style={styles.taskMeta}>{active ? 'Đang tập trung' : task.completed ? 'Hoàn thành' : 'Chưa bắt đầu'}</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
        onPress={() => dispatch({ type: 'DELETE_TASK', id: task.id })}
        accessibilityRole="button"
        accessibilityLabel={`Xóa ${task.title}`}
      >
        <Text style={styles.deleteBtnText}>Xóa</Text>
      </Pressable>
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
  composerPanel: { padding: GMSpacing.md },
  title: { fontSize: 26, fontWeight: '700', color: GMColors.text, marginBottom: GMSpacing.sm },
  addRow: { flexDirection: 'row', gap: GMSpacing.xs },
  addInput: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft, paddingHorizontal: GMSpacing.sm, color: GMColors.text, fontSize: GMType.body },
  addBtn: { minWidth: 44, minHeight: 44, padding: GMSpacing.sm, borderRadius: GMRadii.card, backgroundColor: GMColors.accent, justifyContent: 'center', alignItems: 'center' },
  addBtnDisabled: { backgroundColor: GMColors.surfaceStrong },
  addBtnText: { fontSize: GMType.bodySmall, fontWeight: '700', color: GMColors.deepSage },
  addBtnTextDisabled: { color: GMColors.textSecondary },
  empty: { fontSize: GMType.bodySmall, color: GMColors.textSecondary, padding: GMSpacing.md },
  taskCard: { flexDirection: 'row', alignItems: 'center', gap: GMSpacing.xs, padding: GMSpacing.sm, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft },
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
