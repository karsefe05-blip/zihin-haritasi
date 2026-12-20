import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

/** Buzan haritanın her yerinde görsel kullanmayı önerir; dallar için hazır simgeler. */
const ICONS = [
  '🧠', '💡', '🎯', '⭐', '❤️', '😊',
  '💪', '🏃', '🧘', '🍎', '😴', '💧',
  '📚', '✏️', '🎓', '💼', '💰', '📈',
  '🏠', '👨‍👩‍👧', '👫', '📞', '🎁', '🙏',
  '🎵', '🎨', '🎮', '⚽', '✈️', '🌱',
  '🧹', '🛒', '🍳', '⏰', '📝', '🔧',
];

type Props = {
  visible: boolean;
  current: string | null;
  /** Kökün simgesi kaldırılamaz: merkezde her zaman bir görsel olmalı. */
  allowNone: boolean;
  onPick: (icon: string | null) => void;
  onClose: () => void;
};

export function IconPicker({ visible, current, allowNone, onPick, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet}>
          <Text style={styles.title}>Simge seç</Text>
          <View style={styles.grid}>
            {ICONS.map((ic) => (
              <Pressable key={ic} style={[styles.cell, ic === current && styles.cellOn]} onPress={() => onPick(ic)}>
                <Text style={styles.icon}>{ic}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.row}>
            {allowNone && current && (
              <Pressable style={styles.button} onPress={() => onPick(null)}>
                <Text style={[styles.buttonText, { color: colors.danger }]}>Simgeyi kaldır</Text>
              </Pressable>
            )}
            <Pressable style={styles.button} onPress={onClose}>
              <Text style={styles.buttonText}>Vazgeç</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0006', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: 18, padding: 16 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6 },
  cell: { width: '15.5%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  cellOn: { backgroundColor: colors.bg },
  icon: { fontSize: 28 },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  button: { paddingHorizontal: 12, paddingVertical: 8 },
  buttonText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});
