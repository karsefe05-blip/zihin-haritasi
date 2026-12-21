import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Segment } from '../components/Segment';
import { TaskRow } from '../components/TaskRow';
import { WeekReview } from '../components/WeekReview';
import { useAppData } from '../hooks/useAppData';
import { useTaskEditor } from '../hooks/useTaskEditor';
import { addDays, DAY_NAMES_LONG, formatShort, fromKey, startOfWeek, toKey, weekKeys } from '../lib/dates';
import { doneKey, occursOn } from '../lib/recurrence';
import { reviewWeek } from '../lib/review';
import { colors } from '../lib/theme';

type Tab = 'days' | 'review';
const TABS: { value: Tab; label: string }[] = [
  { value: 'days', label: 'Günler' },
  { value: 'review', label: 'Değerlendirme' },
];

export default function WeekScreen() {
  const [tab, setTab] = useState<Tab>('days');
  /** Bu haftadan kaç hafta ileride (+) ya da geride (−) olduğumuz. Yeni hafta başlayınca ekran da ilerler. */
  const [offset, setOffset] = useState(0);
  const monday = toKey(addDays(startOfWeek(new Date()), offset * 7));
  const weekStart = useMemo(() => fromKey(monday), [monday]);
  const days = useMemo(() => weekKeys(weekStart), [weekStart]);
  // Değerlendirme önceki haftayla karşılaştırdığı için onun tamamlananları da yüklenir.
  const { db, nodes, tasks, done, people, contacts, reload, toggle } = useAppData(toKey(addDays(weekStart, -7)), days[6]);
  const { editor, openNew, openEdit } = useTaskEditor(db, nodes, reload);
  const today = toKey(new Date());
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <View style={styles.container}>
      <View style={styles.nav}>
        <Pressable onPress={() => setOffset(offset - 1)} hitSlop={12}>
          <Text style={styles.arrow}>‹</Text>
        </Pressable>
        <Text style={styles.range}>
          {formatShort(weekStart)} – {formatShort(addDays(weekStart, 6))}
        </Text>
        <Pressable onPress={() => setOffset(offset + 1)} hitSlop={12}>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>

      <Segment options={TABS} value={tab} onChange={setTab} />

      {tab === 'review' ? (
        <WeekReview
          review={reviewWeek(days, today, nodes, tasks, done, people, contacts)}
          current={days.includes(today)}
          onPlan={days.includes(today) ? (nodeId) => openNew(today, nodeId) : undefined}
        />
      ) : (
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
                  <Pressable onPress={() => openNew(day)} hitSlop={8}>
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
                    onEdit={() => openEdit(t)}
                  />
                ))}
              </View>
            );
          })}
        </ScrollView>
      )}

      {editor}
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
