import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AddButton } from '../components/AddButton';
import { PersonRow } from '../components/PersonRow';
import { TaskRow } from '../components/TaskRow';
import { useAppData } from '../hooks/useAppData';
import { usePersonEditor } from '../hooks/usePersonEditor';
import { useTaskEditor } from '../hooks/useTaskEditor';
import { formatLong, toKey } from '../lib/dates';
import { personStatus } from '../lib/people';
import { doneKey, occursOn } from '../lib/recurrence';
import { colors } from '../lib/theme';

export default function TodayScreen() {
  const today = toKey(new Date());
  const { db, nodes, tasks, done, people, contacts, reload, toggle, toggleContact } = useAppData(today, today);
  const { editor, openNew, openEdit } = useTaskEditor(db, nodes, reload);
  const { personEditor, openEditPerson } = usePersonEditor(db, nodes, contacts, reload);
  /** Bu ekranda "Görüştük" denenler; satır basınca kaybolmasın, yanlışlıkla basıldıysa geri alınabilsin. */
  const [touched, setTouched] = useState<Set<number>>(new Set());

  const todays = useMemo(() => tasks.filter((t) => occursOn(t, today)), [tasks, today]);
  const completed = todays.filter((t) => done.has(doneKey(t.id, today))).length;
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const toMeet = people
    .map((person) => ({ person, status: personStatus(person, contacts.get(person.id), today) }))
    .filter(({ person, status }) => status.due || status.justMet || (status.metToday && touched.has(person.id)));
  /** Haritada yalnızca merkez var: uygulama yeni kurulmuş. */
  const mapIsEmpty = nodes.length === 1;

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
        ListHeaderComponent={
          <>
            {mapIsEmpty && (
              <Pressable style={styles.start} onPress={() => router.navigate('/map')}>
                <Text style={styles.startTitle}>🧠 Önce haritanı kur</Text>
                <Text style={styles.startText}>
                  Hayatının ana dallarını seç; görevlerini onlara bağla. Başlamak için dokun.
                </Text>
              </Pressable>
            )}
            {toMeet.length > 0 && (
              <View style={styles.people}>
                <Text style={styles.section}>Görüşme zamanı</Text>
                {toMeet.map(({ person, status }) => (
                  <PersonRow
                    key={person.id}
                    person={person}
                    status={status}
                    today={today}
                    node={person.nodeId !== null ? nodeById.get(person.nodeId) : undefined}
                    onToggle={() => {
                      setTouched((t) => new Set(t).add(person.id));
                      toggleContact(person.id, today);
                    }}
                    onEdit={() => openEditPerson(person)}
                  />
                ))}
                {todays.length > 0 && <Text style={styles.section}>Görevler</Text>}
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            node={item.nodeId !== null ? nodeById.get(item.nodeId) : undefined}
            done={done.has(doneKey(item.id, today))}
            onToggle={() => toggle(item.id, today)}
            onEdit={() => openEdit(item)}
          />
        )}
      />

      <AddButton label="Görev ekle" onPress={() => openNew(today)} />
      {editor}
      {personEditor}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  date: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: 4 },
  progress: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.done },
  summary: { color: colors.muted, marginTop: 8, marginBottom: 16 },
  start: { backgroundColor: colors.primary, borderRadius: 14, padding: 16, marginBottom: 16, gap: 4 },
  startTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  startText: { color: '#fff', fontSize: 15, lineHeight: 20 },
  people: { marginBottom: 8 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8 },
});
