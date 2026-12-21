import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

export type Starter = { title: string; icon: string };

/**
 * Hazır ana dallar. Buzan haritaya birkaç "temel düzenleyici fikir"le başlamayı önerir:
 * geri kalan her şeyin altına yerleşebileceği geniş başlıklar.
 */
export const STARTERS: Starter[] = [
  { title: 'Sağlık', icon: '💪' },
  { title: 'Okul', icon: '📚' },
  { title: 'Aile', icon: '👨‍👩‍👧' },
  { title: 'Arkadaşlar', icon: '👫' },
  { title: 'Para', icon: '💰' },
  { title: 'Hobi', icon: '🎨' },
  { title: 'Ev', icon: '🏠' },
];

type Props = {
  visible: boolean;
  /** Haritada henüz olmayan öneriler. */
  options: Starter[];
  onAdd: (items: Starter[]) => void;
  onClose: () => void;
};

export function StarterPicker({ visible, options, onAdd, onClose }: Props) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (visible) setPicked(new Set());
  }, [visible]);

  const toggle = (title: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (!next.delete(title)) next.add(title);
      return next;
    });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Ana dallarını seç</Text>
          <Text style={styles.sub}>
            Hayatının büyük başlıklarıyla başla. Hepsini sonra değiştirebilir, silebilir ya da yenisini ekleyebilirsin.
          </Text>
          <View style={styles.chips}>
            {options.map((o) => {
              const on = picked.has(o.title);
              return (
                <Pressable
                  key={o.title}
                  style={[styles.chip, on && styles.chipOn]}
                  onPress={() => toggle(o.title)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>
                    {o.icon} {o.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.row}>
            <Pressable style={styles.cancel} onPress={onClose}>
              <Text style={styles.cancelText}>Şimdi değil</Text>
            </Pressable>
            <Pressable
              style={[styles.add, picked.size === 0 && styles.disabled]}
              disabled={picked.size === 0}
              onPress={() => onAdd(options.filter((o) => picked.has(o.title)))}
            >
              <Text style={styles.addText}>{picked.size === 0 ? 'Haritaya ekle' : `Haritaya ekle (${picked.size})`}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0006', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: 18, padding: 20 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, marginTop: 6, marginBottom: 16, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9 },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primary + '18' },
  chipText: { fontSize: 16, color: colors.text, fontWeight: '500' },
  chipTextOn: { fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 20 },
  cancel: { paddingHorizontal: 12, paddingVertical: 10 },
  cancelText: { color: colors.muted, fontWeight: '600', fontSize: 16 },
  add: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  addText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.4 },
});
