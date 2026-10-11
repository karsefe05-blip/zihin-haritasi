import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DAY_NAMES, formatLong, fromKey, weekdayIndex } from '../lib/dates';
import { colors } from '../lib/theme';
import type { MapNode, Repeat, Task } from '../lib/types';

type Props = {
  visible: boolean;
  date: string;
  nodes: MapNode[];
  initialNodeId?: number | null;
  onClose: () => void;
  onSave: (task: Omit<Task, 'id'>) => void;
};

const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'none', label: 'Tek sefer' },
  { value: 'daily', label: 'Her gün' },
  { value: 'weekly', label: 'Haftalık' },
];

export function AddTaskModal({ visible, date, nodes, initialNodeId = null, onClose, onSave }: Props) {
  const [title, setTitle] = useState('');
  const [repeat, setRepeat] = useState<Repeat>('none');
  const [weekdays, setWeekdays] = useState(0);
  const [nodeId, setNodeId] = useState<number | null>(initialNodeId);

  useEffect(() => {
    if (!visible) return;
    setTitle('');
    setRepeat('none');
    setWeekdays(1 << weekdayIndex(fromKey(date)));
    setNodeId(initialNodeId);
  }, [visible, date, initialNodeId]);

  const canSave = title.trim().length > 0 && (repeat !== 'weekly' || weekdays !== 0);
  const save = () => {
    if (!canSave) return;
    onSave({ title: title.trim(), nodeId, startDate: date, repeat, weekdays: repeat === 'weekly' ? weekdays : 0 });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose}>
            <Text style={styles.link}>Vazgeç</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Yeni görev</Text>
          <Pressable onPress={save} disabled={!canSave}>
            <Text style={[styles.link, styles.bold, !canSave && styles.disabled]}>Ekle</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextInput
            style={styles.input}
            placeholder="Ne yapacaksın?"
            value={title}
            onChangeText={setTitle}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <Text style={styles.hint}>{repeat === 'none' ? formatLong(fromKey(date)) : `${formatLong(fromKey(date))} itibarıyla`}</Text>

          <Text style={styles.label}>Tekrar</Text>
          <View style={styles.segment}>
            {REPEATS.map((r) => (
              <Pressable
                key={r.value}
                style={[styles.segmentItem, repeat === r.value && styles.segmentActive]}
                onPress={() => setRepeat(r.value)}
              >
                <Text style={[styles.segmentText, repeat === r.value && styles.segmentTextActive]}>{r.label}</Text>
              </Pressable>
            ))}
          </View>

          {repeat === 'weekly' && (
            <View style={styles.days}>
              {DAY_NAMES.map((name, i) => {
                const on = (weekdays & (1 << i)) !== 0;
                return (
                  <Pressable key={name} style={[styles.day, on && styles.dayOn]} onPress={() => setWeekdays(weekdays ^ (1 << i))}>
                    <Text style={[styles.dayText, on && styles.dayTextOn]}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={styles.label}>Zihin haritasında bağlı olduğu dal</Text>
          <View style={styles.chips}>
            <Pressable style={[styles.chip, nodeId === null && styles.chipOn]} onPress={() => setNodeId(null)}>
              <Text style={[styles.chipText, nodeId === null && styles.chipTextOn]}>Yok</Text>
            </Pressable>
            {nodes.map((n) => {
              const on = nodeId === n.id;
              return (
                <Pressable
                  key={n.id}
                  style={[styles.chip, { borderColor: n.color }, on && { backgroundColor: n.color }]}
                  onPress={() => setNodeId(n.id)}
                >
                  <Text style={[styles.chipText, { color: on ? '#fff' : n.color }]}>{n.title}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  headerTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  link: { fontSize: 17, color: colors.primary },
  bold: { fontWeight: '600' },
  disabled: { opacity: 0.4 },
  content: { padding: 16 },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 14, fontSize: 17, color: colors.text },
  hint: { color: colors.muted, marginTop: 6, marginLeft: 4 },
  label: { marginTop: 24, marginBottom: 8, color: colors.muted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  segment: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 2 },
  segmentItem: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  segmentActive: { backgroundColor: colors.card },
  segmentText: { color: colors.muted, fontWeight: '500' },
  segmentTextActive: { color: colors.text },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  dayOn: { backgroundColor: colors.primary },
  dayText: { color: colors.text, fontSize: 13 },
  dayTextOn: { color: '#fff', fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderColor: colors.muted, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipOn: { backgroundColor: colors.muted },
  chipText: { color: colors.muted, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
});
