import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, NODE_COLORS } from '../lib/theme';

type Props = {
  visible: boolean;
  current: string | null;
  /** Başka ana dalların renkleri; nokta ile işaretlenir ama yine de seçilebilir. */
  used: Set<string>;
  onPick: (color: string) => void;
  onClose: () => void;
};

export function ColorPicker({ visible, current, used, onPick, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet}>
          <Text style={styles.title}>Dalın rengi</Text>
          <Text style={styles.sub}>Alt dallar da bu rengi alır. Noktalı renkler başka bir ana dalda kullanılıyor.</Text>
          <View style={styles.grid}>
            {NODE_COLORS.map((c, i) => (
              <Pressable
                key={c}
                style={[styles.cell, c === current && styles.cellOn]}
                onPress={() => onPick(c)}
                accessibilityRole="button"
                accessibilityLabel={`Renk ${i + 1}${used.has(c) ? ', başka bir dalda kullanılıyor' : ''}`}
                accessibilityState={{ selected: c === current }}
              >
                <View style={[styles.swatch, { backgroundColor: c }]}>{used.has(c) && <View style={styles.dot} />}</View>
              </Pressable>
            ))}
          </View>
          <Pressable style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Vazgeç</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0006', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: 18, padding: 16 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, marginTop: 4, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6 },
  cell: { width: '15.5%', aspectRatio: 1, padding: 4, borderRadius: 100, borderWidth: 2.5, borderColor: 'transparent' },
  cellOn: { borderColor: colors.text },
  swatch: { flex: 1, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
  button: { alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, marginTop: 12 },
  buttonText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});
