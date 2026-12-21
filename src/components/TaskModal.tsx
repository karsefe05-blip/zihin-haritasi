import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { DAY_NAMES, formatLong, fromKey, weekdayIndex } from '../lib/dates';
import { colors } from '../lib/theme';
import type { MapNode, Repeat, Task } from '../lib/types';
import { BranchChips } from './BranchChips';
import { form } from './formStyles';
import { Segment } from './Segment';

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
      <View style={form.container}>
        <View style={form.header}>
          <Pressable onPress={onClose}>
            <Text style={form.link}>Vazgeç</Text>
          </Pressable>
          <Text style={form.headerTitle}>{task ? 'Görevi düzenle' : 'Yeni görev'}</Text>
          <Pressable onPress={save} disabled={!canSave}>
            <Text style={[form.link, form.bold, !canSave && form.disabled]}>{task ? 'Kaydet' : 'Ekle'}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={form.content} keyboardShouldPersistTaps="handled">
          <TextInput
            style={form.input}
            placeholder="Ne yapacaksın?"
            value={title}
            onChangeText={setTitle}
            autoFocus={!task}
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <Text style={form.hint}>
            {repeat === 'none' ? formatLong(fromKey(startDate)) : `${formatLong(fromKey(startDate))} itibarıyla`}
          </Text>

          <Text style={form.label}>Tekrar</Text>
          <Segment options={REPEATS} value={repeat} onChange={setRepeat} />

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

          <Text style={form.label}>Hatırlatıcı</Text>
          <View style={form.row}>
            <Text style={form.rowText}>Bildirim gönder</Text>
            <Switch value={remindAt !== null} onValueChange={(on) => setRemindAt(on ? '09:00' : null)} />
          </View>
          {remindAt !== null && (
            <View style={form.row}>
              <Text style={form.rowText}>Saat</Text>
              <DateTimePicker
                value={timeToDate(remindAt)}
                mode="time"
                display="compact"
                locale="tr-TR"
                onChange={(_, d) => d && setRemindAt(dateToTime(d))}
              />
            </View>
          )}

          <Text style={form.label}>Zihin haritasında bağlı olduğu dal</Text>
          <BranchChips nodes={nodes} value={nodeId} onChange={setNodeId} />

          {task && onDelete && (
            <Pressable style={form.delete} onPress={confirmDelete}>
              <Text style={form.deleteText}>Görevi sil</Text>
            </Pressable>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  dayOn: { backgroundColor: colors.primary },
  dayText: { color: colors.text, fontSize: 13 },
  dayTextOn: { color: '#fff', fontWeight: '600' },
});
