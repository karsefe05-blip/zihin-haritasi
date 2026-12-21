import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { AddButton } from '../components/AddButton';
import { PersonRow } from '../components/PersonRow';
import { useAppData } from '../hooks/useAppData';
import { usePersonEditor } from '../hooks/usePersonEditor';
import { toKey } from '../lib/dates';
import { personStatus } from '../lib/people';
import { colors } from '../lib/theme';

/** Görüşmeyi unutmak istemediğin kişiler; zamanı en çok geçen en üstte. */
export default function PeopleScreen() {
  const today = toKey(new Date());
  const { db, nodes, people, contacts, reload, toggleContact } = useAppData(today, today);
  const { personEditor, openNewPerson, openEditPerson } = usePersonEditor(db, nodes, contacts, reload);
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const rows = people
    .map((person) => ({ person, status: personStatus(person, contacts.get(person.id), today) }))
    .sort((a, b) => a.status.daysLeft - b.status.daysLeft);
  const waiting = rows.filter((r) => r.status.due).length;

  return (
    <View style={styles.container}>
      <Text style={styles.summary}>
        {rows.length === 0
          ? 'Görüşmeyi ihmal etmek istemediğin kişileri + ile ekle. Zamanı gelince sana hatırlatılır.'
          : waiting === 0
            ? 'Şu an görüşme zamanı gelen kimse yok.'
            : `${waiting} kişiyle görüşme zamanı geldi.`}
      </Text>
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.person.id)}
        contentContainerStyle={{ paddingBottom: 96 }}
        renderItem={({ item: { person, status } }) => (
          <PersonRow
            person={person}
            status={status}
            today={today}
            node={person.nodeId !== null ? nodeById.get(person.nodeId) : undefined}
            onToggle={() => toggleContact(person.id, today)}
            onEdit={() => openEditPerson(person)}
          />
        )}
      />
      <AddButton label="Kişi ekle" onPress={() => openNewPerson()} />
      {personEditor}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  summary: { color: colors.muted, marginTop: 4, marginBottom: 16 },
});
