import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { DAY_NAMES, formatLong, fromKey, weekdayIndex } from '../lib/dates';
import { colors } from '../lib/theme';
import type { MapNode, Repeat, Task } from '../lib/types';

type Props = {
  visible: boolean;
  /** Yeni görevin günü. Düzenlemede görevin kendi startDate'i kullanılır. */
  date: string;
  nodes: MapNode[];
  initialNodeId?: number | null;
  /** Verilirse ekran düzenleme modunda açılır. */
  task?: Task | null;
  onClose: () => void;
  onSave: (task: Omit<Task, 'id'> & { id?: number }) => void;
  onDelete?: (taskId: number) => void;
};

function timeToDate(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

function dateToTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'none', label: 'Tek sefer' },
  { value: 'daily', label: 'Her gün' },
  { value: 'weekly', label: 'Haftalık' },
];

export function TaskModal({ visible, date, nodes, initialNodeId = null, task = null, onClose, onSave, onDelete }: Props) {
  const [title, setTitle] = useState('');
  const [repeat, setRepeat] = useState<Repeat>('none');
  const [weekdays, setWeekdays] = useState(0);
  const [nodeId, setNodeId] = useState<number | null>(initialNodeId);
  const [remindAt, setRemindAt] = useState<string | null>(null);
  const startDate = task?.startDate ?? date;

  useEffect(() => {
    if (!visible) return;
    setTitle(task?.title ?? '');
    setRepeat(task?.repeat ?? 'none');
    setWeekdays(task && task.repeat === 'weekly' ? task.weekdays : 1 << weekdayIndex(fromKey(startDate)));
    setNodeId(task ? task.nodeId : initialNodeId);
    setRemindAt(task?.remindAt ?? null);
  }, [visible, task, startDate, initialNodeId]);

  const canSave = title.trim().length > 0 && (repeat !== 'weekly' || weekdays !== 0);
  const save = () => {
    if (!canSave) return;
    onSave({
      id: task?.id,
      title: title.trim(),
      nodeId,
      startDate,
      repeat,
      weekdays: repeat === 'weekly' ? weekdays : 0,
      remindAt,
    });
  };
  const confirmDelete = () => {
    if (!task || !onDelete) return;
    Alert.alert('Görevi sil', `"${task.title}" silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => onDelete(task.id) },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose}>
            <Text style={styles.link}>Vazgeç</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{task ? 'Görevi düzenle' : 'Yeni görev'}</Text>
          <Pressable onPress={save} disabled={!canSave}>
            <Text style={[styles.link, styles.bold, !canSave && styles.disabled]}>{task ? 'Kaydet' : 'Ekle'}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextInput
            style={styles.input}
            placeholder="Ne yapacaksın?"
            value={title}
            onChangeText={setTitle}
            autoFocus={!task}
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <Text style={styles.hint}>
            {repeat === 'none' ? formatLong(fromKey(startDate)) : `${formatLong(fromKey(startDate))} itibarıyla`}
          </Text>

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

          <Text style={styles.label}>Hatırlatıcı</Text>
          <View style={styles.reminder}>
            <Text style={styles.reminderText}>Bildirim gönder</Text>
            <Switch value={remindAt !== null} onValueChange={(on) => setRemindAt(on ? '09:00' : null)} />
          </View>
          {remindAt !== null && (
            <View style={styles.reminder}>
              <Text style={styles.reminderText}>Saat</Text>
              <DateTimePicker
                value={timeToDate(remindAt)}
                mode="time"
                display="compact"
                locale="tr-TR"
                onChange={(_, d) => d && setRemindAt(dateToTime(d))}
              />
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
                  <Text style={[styles.chipText, { color: on ? '#fff' : n.color }]}>
                    {n.icon ? `${n.icon} ` : ''}
                    {n.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {task && onDelete && (
            <Pressable style={styles.delete} onPress={confirmDelete}>
              <Text style={styles.deleteText}>Görevi sil</Text>
            </Pressable>
          )}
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
  reminder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  reminderText: { fontSize: 16, color: colors.text },
  delete: { marginTop: 32, padding: 14, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center' },
  deleteText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
});
