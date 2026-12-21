import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { localDay, summarizeFocus } from '@/context/mellowtime-analytics';

export default function AnalyticsPanel() {
  const focusByDay = useMellowTimeSelector((state) => state.focusByDay);
  const liveMinutes = useMellowTimeSelector((state) => Math.floor(state.focusedMinutesLive));
  const [dayAnchor, setDayAnchor] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setDayAnchor((last) => localDay(new Date(last)) === localDay(new Date(now)) ? last : now);
    }, 15_000);
    return () => clearInterval(interval);
  }, []);

  const { todayMinutes, streakDays, days } = summarizeFocus(focusByDay, dayAnchor);
  const maxVal = Math.max(1, ...days.map((day) => day.minutes));
  return (
    <View>
      <Text style={styles.title} accessibilityRole="header">Thống kê</Text>
      <Text style={styles.subtitle}>Thời gian tập trung</Text>
      <View style={styles.statGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{todayMinutes}<Text style={styles.statUnit}> phút</Text></Text>
          <Text style={styles.statLabel}>Hôm nay</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{liveMinutes}<Text style={styles.statUnit}> phút</Text></Text>
          <Text style={styles.statLabel}>Tập trung từ khi mở app</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{streakDays}<Text style={styles.statUnit}> ngày</Text></Text>
          <Text style={styles.statLabel}>Chuỗi tập trung</Text>
        </View>
      </View>
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>7 ngày gần đây</Text>
          <Text style={styles.chartHint}>Phút tập trung / ngày</Text>
        </View>
        <View style={styles.chartRow}>
          {days.map(({ day, label, minutes }) => (
            <View key={day} style={styles.barCol} accessible accessibilityLabel={`${label}, ${minutes} phút`}>
              <Text style={styles.barLabel}>{minutes}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { height: `${(minutes / maxVal) * 100}%` }]} />
              </View>
              <Text style={styles.barLabel}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700', color: GMColors.text, marginBottom: 4 },
  subtitle: { fontSize: GMType.bodySmall, color: GMColors.textSecondary, marginBottom: GMSpacing.md },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.sm, marginBottom: GMSpacing.md },
  statCard: { flexBasis: '30%', flexGrow: 1, minWidth: 120, backgroundColor: GMColors.surfaceSoft, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, padding: GMSpacing.md },
  statValue: { fontSize: 28, fontWeight: '800', color: GMColors.text },
  statUnit: { fontSize: GMType.bodySmall, fontWeight: '600', color: GMColors.textSecondary },
  statLabel: { fontSize: GMType.bodySmall, color: GMColors.textSecondary, marginTop: 4 },
  chartCard: { backgroundColor: GMColors.surfaceSoft, borderRadius: GMRadii.card, borderWidth: 1, borderColor: GMColors.borderSoft, padding: GMSpacing.md },
  chartHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.xs, justifyContent: 'space-between', alignItems: 'center', marginBottom: GMSpacing.sm },
  chartTitle: { fontSize: GMType.body, fontWeight: '700', color: GMColors.text },
  chartHint: { fontSize: GMType.caption, color: GMColors.textSecondary },
  chartRow: { flexDirection: 'row', gap: GMSpacing.xs, minHeight: 120 },
  barCol: { flex: 1, minWidth: 0, alignItems: 'center', gap: GMSpacing.xs },
  barTrack: { width: '100%', flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8, overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: GMColors.accent, borderRadius: 8 },
  barLabel: { fontSize: GMType.caption, color: GMColors.textSecondary, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
