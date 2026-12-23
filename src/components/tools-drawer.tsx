import type { PropsWithChildren } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GMColors } from '@/constants/mellowtime-theme';

export type ToolsDrawerProps = PropsWithChildren<{ open: boolean; onClose: () => void }>;

export default function ToolsDrawer({ open, onClose, children }: ToolsDrawerProps) {
  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay} accessibilityViewIsModal>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">Công cụ</Text>
            <Pressable style={styles.close} accessibilityRole="button" accessibilityLabel="Đóng công cụ" onPress={onClose}>
              <Text style={styles.title}>×</Text>
            </Pressable>
          </View>
          {children}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(7,21,17,0.72)', padding: 8 },
  sheet: { alignSelf: 'flex-end', width: '100%', maxWidth: 560, height: '96%', padding: 10, borderRadius: 24, backgroundColor: '#172c29' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 8, marginBottom: 6 },
  title: { color: GMColors.text, fontSize: 19, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
