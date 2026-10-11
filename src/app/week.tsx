import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddTaskModal } from '../components/AddTaskModal';
import { TaskRow } from '../components/TaskRow';
import { addTask, deleteTask } from '../db/db';
import { useAppData } from '../hooks/useAppData';
import { addDays, DAY_NAMES_LONG, formatShort, fromKey, startOfWeek, toKey, weekKeys } from '../lib/dates';
import { doneKey, occursOn } from '../lib/recurrence';
import { colors } from '../lib/theme';

export default function WeekScreen() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const days = useMemo(() => weekKeys(weekStart), [weekStart]);
  const { db, nodes, tasks, done, reload, toggle } = useAppData(days[0], days[6]);
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const today = toKey(new Date());
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <View style={styles.container}>
      <View style={styles.nav}>
        <Pressable onPress={() => setWeekStart(addDays(weekStart, -7))} hitSlop={12}>
          <Text style={styles.arrow}>‹</Text>
        </Pressable>
        <Text style={styles.range}>
          {formatShort(weekStart)} – {formatShort(addDays(weekStart, 6))}
        </Text>
        <Pressable onPress={() => setWeekStart(addDays(weekStart, 7))} hitSlop={12}>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {days.map((day, i) => {
          const list = tasks.filter((t) => occursOn(t, day));
          const completed = list.filter((t) => done.has(doneKey(t.id, day))).length;
          return (
            <View key={day} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.dayName, day === today && styles.today]}>
                  {DAY_NAMES_LONG[i]} <Text style={styles.dayDate}>{formatShort(fromKey(day))}</Text>
                </Text>
                <Text style={styles.count}>{list.length > 0 ? `${completed}/${list.length}` : ''}</Text>
                <Pressable onPress={() => setAddingFor(day)} hitSlop={8}>
                  <Text style={styles.add}>+</Text>
                </Pressable>
              </View>
              {list.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  node={t.nodeId !== null ? nodeById.get(t.nodeId) : undefined}
                  done={done.has(doneKey(t.id, day))}
                  onToggle={() => toggle(t.id, day)}
                  onDelete={async () => {
                    await deleteTask(db, t.id);
                    reload();
                  }}
                />
              ))}
            </View>
          );
        })}
      </ScrollView>

      <AddTaskModal
        visible={addingFor !== null}
        date={addingFor ?? today}
        nodes={nodes}
        onClose={() => setAddingFor(null)}
        onSave={async (task) => {
          await addTask(db, task);
          setAddingFor(null);
          reload();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  arrow: { fontSize: 32, color: colors.primary, paddingHorizontal: 8 },
  range: { fontSize: 17, fontWeight: '600', color: colors.text },
  section: { marginTop: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  dayName: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  today: { color: colors.primary },
  dayDate: { fontWeight: '400', color: colors.muted },
  count: { color: colors.muted, marginRight: 12 },
  add: { fontSize: 24, color: colors.primary, lineHeight: 26 },
});
