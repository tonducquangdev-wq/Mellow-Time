import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ModulePanel } from '@/components/right-panel';
import MobileFocusScreen from '@/components/timer/mobile-focus-screen';
import MobileTimer from '@/components/timer/mobile-timer';
import { GMColors } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { formatClock } from '@/hooks/use-pomodoro';
import type { AppModule } from '@/types/mellowtime';

type WorkspaceTab = 'focus' | AppModule;

const timerIcon = { ios: 'timer', android: 'timer', web: 'timer' } as const;
const tabs: { id: WorkspaceTab; label: string; icon: SymbolViewProps['name'] }[] = [
  { id: 'focus', label: 'Tập trung', icon: timerIcon },
  { id: 'tasks', label: 'Công việc', icon: { ios: 'checklist', android: 'checklist', web: 'checklist' } },
  { id: 'sounds', label: 'Âm thanh', icon: { ios: 'headphones', android: 'headphones', web: 'headphones' } },
  { id: 'analytics', label: 'Thống kê', icon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' } },
  { id: 'settings', label: 'Cài đặt', icon: { ios: 'gearshape', android: 'settings', web: 'settings' } },
];

function showTab(tab: WorkspaceTab) {
  router.setParams({ tab });
}

export default function MobileWorkspace({ width, landscape, flushWebNav }: {
  width: number;
  landscape: boolean;
  flushWebNav?: boolean;
}) {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const active = tabs.find(({ id }) => id === tab)?.id ?? 'focus';
  const isRunning = useMellowTimeSelector((state) => state.endsAt !== null);
  const inFocusScreen = active === 'focus' && isRunning;
  const timerAction = useRef<ComponentRef<typeof Pressable>>(null);
  const transferFocus = useRef(false);

  useEffect(() => {
    if (!transferFocus.current) return;
    transferFocus.current = false;
    timerAction.current?.focus();
  }, [inFocusScreen]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !inFocusScreen) return;
    document.dispatchEvent(new Event('mellow-focus-visibility'));
    return () => { document.dispatchEvent(new Event('mellow-focus-visibility')); };
  }, [inFocusScreen]);

  function rememberAction() {
    if (Platform.OS === 'web') transferFocus.current = true;
  }

  if (inFocusScreen) {
    return (
      <View style={styles.workspace} {...(flushWebNav ? { dataSet: { mellowFocus: 'active' } } : {})}>
        <MobileFocusScreen width={width} landscape={landscape} actionRef={timerAction} onAction={rememberAction} />
      </View>
    );
  }

  return (
    <View style={styles.workspace}>
      <View style={styles.header}>
        <View style={styles.brandIcon}>
          <Image source={require('@/assets/images/mellow-brand.png')} style={styles.brandMark} contentFit="contain" accessible={false} />
        </View>
        <Text style={styles.brand}>Mellow Time</Text>
        {active !== 'focus' && <TimerShortcut />}
      </View>
      <View style={styles.body}>
        {active === 'focus' ? (
          <ScrollView
            contentContainerStyle={styles.timerContent}
            contentInsetAdjustmentBehavior="never"
          >
            <MobileTimer width={width} landscape={landscape} onOpenTasks={() => showTab('tasks')}
              actionRef={timerAction} onAction={rememberAction} />
          </ScrollView>
        ) : (
          <ModulePanel key={active} active={active} />
        )}
      </View>
      <View
        style={[
          styles.nav,
          // The bar paints behind the home indicator; the buttons stay above it.
          flushWebNav && styles.flushWebNav,
        ]}
        {...(flushWebNav ? { dataSet: { mellowTabBar: 'flush' } } : {})}
        accessibilityRole="tablist"
      >
        {tabs.map(({ id, label, icon }) => {
          const selected = id === active;
          const tint = selected ? GMColors.accent : GMColors.textSecondary;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => showTab(id)}
              style={({ pressed }) => [styles.navItem, pressed && styles.pressed]}
            >
              <View style={[styles.navIcon, selected && styles.navIconSelected]}>
                <SymbolView name={icon} size={19} weight={selected ? 'semibold' : 'medium'} tintColor={tint} />
              </View>
              <Text style={[styles.navLabel, selected && styles.navLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function TimerShortcut() {
  const isRunning = useMellowTimeSelector((state) => state.endsAt !== null);
  const seconds = useMellowTimeSelector((state) => Math.ceil(state.remainingMs / 1_000));
  if (!isRunning) return null;

  const clock = formatClock(seconds);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Về đồng hồ, còn ${clock}`}
      onPress={() => showTab('focus')}
      style={({ pressed }) => [styles.timerShortcut, pressed && styles.pressed]}
    >
      <View style={styles.runningDot} />
      <Text style={styles.shortcutTime}>{clock}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  workspace: { flex: 1, backgroundColor: GMColors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, gap: 10 },
  brandIcon: { width: 38, height: 38 },
  brandMark: { width: '100%', height: '100%' },
  brand: { flex: 1, color: GMColors.text, fontSize: 23, letterSpacing: -0.8, fontWeight: '700' },
  body: { flex: 1 },
  timerContent: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 18, paddingTop: 12 },
  timerShortcut: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 15,
    backgroundColor: '#293E37', paddingHorizontal: 12,
  },
  runningDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GMColors.accent },
  shortcutTime: { color: GMColors.accent, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  nav: {
    flexDirection: 'row', paddingHorizontal: 10, paddingTop: 6, paddingBottom: 4,
    backgroundColor: '#182E28', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: GMColors.border,
  },
  flushWebNav: { backgroundColor: GMColors.background, borderTopWidth: 0 },
  navItem: { flex: 1, minWidth: 0, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navIcon: { minWidth: 42, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  navIconSelected: { backgroundColor: '#35483A' },
  navLabel: { paddingHorizontal: 2, color: GMColors.textSecondary, textAlign: 'center', fontSize: 12, fontWeight: '600' },
  navLabelSelected: { color: GMColors.accent, fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
