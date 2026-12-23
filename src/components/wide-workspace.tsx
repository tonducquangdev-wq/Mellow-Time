import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { type ComponentRef, type Ref } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import RightPanel from '@/components/right-panel';
import LeftPanel from '@/components/timer/left-panel';
import { GMColors, GMRadii, GMSpacing } from '@/constants/mellowtime-theme';

export default function WideWorkspace({ width, height, stacked, entryRef, onOpenFocus }: {
  width: number;
  height: number;
  stacked: boolean;
  entryRef: Ref<ComponentRef<typeof Pressable>>;
  onOpenFocus: () => void;
}) {
  const tight = height < 680;
  const timerWidth = Math.min(588, Math.max(330, Math.floor(width * 0.34)));
  const dialSize = stacked ? (tight ? 128 : 168) : Math.min(tight ? 178 : 354, timerWidth - 52, Math.max(140, height - 340));
  const webLayout = Platform.OS === 'web' ? { dataSet: { mellowLayout: stacked ? 'stacked' : 'split' } } : {};

  return (
    <View {...webLayout} style={[styles.workspace, !stacked && styles.workspaceSplit, tight && styles.workspaceShort]}>
      <View style={[styles.header, !stacked && styles.splitHeader]}>
        <View style={styles.brand}>
          <Image source={require('@/assets/images/mellow-brand.png')} style={styles.logo} contentFit="contain" accessible={false} />
          <Text accessibilityRole="header" style={styles.wordmark}>Mellow Time</Text>
        </View>
        <Pressable ref={entryRef} accessibilityRole="button" accessibilityLabel="Tập trung sâu" onPress={onOpenFocus}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <SymbolView name={{ ios: 'moon.fill', android: 'bedtime', web: 'bedtime' }} size={16} tintColor={GMColors.accent} />
          <Text style={styles.buttonLabel}>Tập trung sâu</Text>
        </Pressable>
      </View>
      <View style={[styles.body, stacked && styles.stacked]}>
        {stacked ? (
          <View style={styles.stackedTimer}>
            <LeftPanel compact dialSize={dialSize} />
          </View>
        ) : (
          <View style={[styles.timerPane, { width: timerWidth }]} {...(Platform.OS === 'web' ? { dataSet: { mellowTimerPane: 'wide' } } : {})}>
            <ScrollView style={styles.timerViewport} contentContainerStyle={styles.timerScroll} contentInsetAdjustmentBehavior="never">
              <LeftPanel compact={false} fillHeight dense={tight} dialSize={dialSize} />
            </ScrollView>
          </View>
        )}
        <View style={styles.tools}>
          <RightPanel fillHeight={!stacked} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  workspace: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 1424, paddingHorizontal: 22, paddingBottom: 20, gap: 14 },
  workspaceSplit: { maxWidth: '100%', paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  workspaceShort: { paddingHorizontal: 14, paddingBottom: 10, gap: 8 },
  header: { minHeight: 66, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: GMSpacing.sm },
  splitHeader: { minHeight: 54 },
  brand: { flexDirection: 'row', alignItems: 'center', minWidth: 0, gap: 9 },
  logo: { width: 41, height: 41 },
  wordmark: { color: GMColors.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.6 },
  body: { flex: 1, minHeight: 0, flexDirection: 'row', gap: 14 },
  stacked: { flexDirection: 'column', gap: 10 },
  stackedTimer: { flexShrink: 0 },
  timerPane: { flexShrink: 0, minHeight: 0 },
  timerViewport: { flex: 1, minHeight: 0 },
  timerScroll: { flexGrow: 1 },
  tools: { flex: 1, minWidth: 0, minHeight: 0 },
  button: {
    minHeight: 44, borderRadius: GMRadii.pill, paddingHorizontal: 14, flexDirection: 'row', gap: 7,
    backgroundColor: 'rgba(17,38,30,0.82)', borderColor: GMColors.border, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  buttonLabel: { fontSize: 13, fontWeight: '700', color: GMColors.text },
  pressed: { opacity: 0.73 },
});
