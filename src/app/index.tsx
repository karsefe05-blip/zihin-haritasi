import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { AddButton } from '../components/AddButton';
import { AddTaskModal } from '../components/AddTaskModal';
import { TaskRow } from '../components/TaskRow';
import { addTask, deleteTask } from '../db/db';
import { useAppData } from '../hooks/useAppData';
import { formatLong, toKey } from '../lib/dates';
import { doneKey, occursOn } from '../lib/recurrence';
import { colors } from '../lib/theme';

export default function TodayScreen() {
  const today = toKey(new Date());
  const { db, nodes, tasks, done, reload, toggle } = useAppData(today, today);
  const [adding, setAdding] = useState(false);

  const todays = useMemo(() => tasks.filter((t) => occursOn(t, today)), [tasks, today]);
  const completed = todays.filter((t) => done.has(doneKey(t.id, today))).length;
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <View style={styles.container}>
      <Text style={styles.date}>{formatLong(new Date())}</Text>
      {todays.length > 0 && (
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${(completed / todays.length) * 100}%` }]} />
        </View>
      )}
      <Text style={styles.summary}>
        {todays.length === 0 ? 'Bugün için görev yok. + ile ekleyebilirsin.' : `${completed}/${todays.length} tamamlandı`}
      </Text>

      <FlatList
        data={todays}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={{ paddingBottom: 96 }}
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            node={item.nodeId !== null ? nodeById.get(item.nodeId) : undefined}
            done={done.has(doneKey(item.id, today))}
            onToggle={() => toggle(item.id, today)}
            onDelete={async () => {
              await deleteTask(db, item.id);
              reload();
            }}
          />
        )}
      />

      <AddButton onPress={() => setAdding(true)} />
      <AddTaskModal
        visible={adding}
        date={today}
        nodes={nodes}
        onClose={() => setAdding(false)}
        onSave={async (task) => {
          await addTask(db, task);
          setAdding(false);
          reload();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  date: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: 4 },
  progress: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.done },
  summary: { color: colors.muted, marginTop: 8, marginBottom: 16 },
});
