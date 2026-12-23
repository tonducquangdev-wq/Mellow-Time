import type { ReactNode } from 'react';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import AnalyticsPanel from '@/components/modules/analytics-panel';
import SettingsPanel from '@/components/modules/settings-panel';
import SoundsPanel from '@/components/modules/sounds-panel';
import TasksPanel from '@/components/modules/tasks-panel';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import type { AppModule } from '@/types/mellowtime';

const modules: { id: AppModule; label: string; icon: SymbolViewProps['name'] }[] = [
  { id: 'sounds', label: 'Âm thanh', icon: { ios: 'headphones', android: 'headphones', web: 'headphones' } },
  { id: 'tasks', label: 'Công việc', icon: { ios: 'checklist', android: 'checklist', web: 'checklist' } },
  { id: 'analytics', label: 'Thống kê', icon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' } },
  { id: 'settings', label: 'Cài đặt', icon: { ios: 'gearshape', android: 'settings', web: 'settings' } },
];

export default function RightPanel({ fillHeight = false }: { fillHeight?: boolean }) {
  const dispatch = useMellowTimeDispatch();
  const active = useMellowTimeSelector((state) => state.activeModule);
  return (
    <GlassPanel style={styles.widePanel}>
      <View style={styles.wideHeader}>
        <View style={styles.navRow} accessibilityRole="tablist">
          {modules.map(({ id, label, icon }) => {
            const selected = active === id;
            const tint = selected ? GMColors.onAccent : GMColors.textSecondary;
            return (
              <Pressable
                key={id}
                onPress={() => dispatch({ type: 'SET_MODULE', module: id })}
                style={({ pressed }) => [
                  styles.navItem, selected && styles.navItemActive, pressed && styles.pressed,
                ]}
                accessibilityRole="tab"
                accessibilityLabel={label}
                aria-selected={selected}
              >
                <SymbolView name={icon} size={17} weight="bold" tintColor={tint} />
                <Text style={[styles.navLabel, { color: tint }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.wideBody}><ModulePanel key={active} active={active} fillHeight={fillHeight} /></View>
    </GlassPanel>
  );
}

export function ModulePanel({ active, header, fillHeight = false }: { active: AppModule; header?: ReactNode; fillHeight?: boolean }) {
  if (active === 'tasks') {
    return <TasksPanel header={header} />;
  }

  const content = active === 'sounds' ? <SoundsPanel fillHeight={fillHeight} /> : active === 'analytics' ? <AnalyticsPanel /> : <SettingsPanel />;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={[styles.scrollContent, fillHeight && active === 'sounds' && styles.grow]}
      contentInsetAdjustmentBehavior="never"
    >
      {header}
      {header ? <GlassPanel style={styles.modulePanel}>{content}</GlassPanel> : content}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  scrollContent: { padding: GMSpacing.md, gap: GMSpacing.md },
  widePanel: { flex: 1, minHeight: 0, backgroundColor: 'rgba(18,37,32,0.87)' },
  wideHeader: { padding: 8, borderBottomWidth: 1, borderColor: GMColors.borderSoft },
  wideBody: { flex: 1, minHeight: 0 },
  navRow: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.xs },
  navItem: {
    flexBasis: 0,
    flexGrow: 1,
    minWidth: 56,
    minHeight: 44,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: GMSpacing.xs,
    borderRadius: GMRadii.pill,
  },
  navItemActive: { backgroundColor: GMColors.accent },
  navLabel: { flexShrink: 1, fontSize: GMType.bodySmall, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.72 },
  modulePanel: { padding: GMSpacing.md },
});
