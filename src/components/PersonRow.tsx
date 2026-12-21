import { Pressable, StyleSheet, Text, View } from 'react-native';
import { daysBetween } from '../lib/dates';
import { describeAgo, describeDue, intervalPhrase, type PersonStatus } from '../lib/people';
import { colors, inkOf } from '../lib/theme';
import type { MapNode, Person } from '../lib/types';

type Props = {
  person: Person;
  status: PersonStatus;
  today: string;
  node?: MapNode;
  onToggle: () => void;
  onEdit: () => void;
};

/** "Görüştük"e basınca bugünkü görüşme kaydedilir (yeniden basınca geri alınır), satıra dokununca düzenleme açılır. */
export function PersonRow({ person, status, today, node, onToggle, onEdit }: Props) {
  const { last, due, metToday } = status;
  return (
    <Pressable style={styles.row} onPress={onEdit}>
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.name}>{person.name}</Text>
          {node && (
            <View style={[styles.chip, { backgroundColor: node.color + '22' }]}>
              <Text style={[styles.chipText, { color: inkOf(node.color) }]}>
                {node.icon ? `${node.icon} ` : ''}
                {node.title}
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.meta, due && styles.due]}>{describeDue(status)}</Text>
        <Text style={styles.meta}>
          {last ? `Son görüşme ${describeAgo(daysBetween(last, today))}` : 'Görüşme kaydı yok'} · {intervalPhrase(person.intervalDays)}
        </Text>
      </View>
      <Pressable
        onPress={onToggle}
        hitSlop={8}
        style={[styles.button, metToday && styles.buttonOn]}
        accessibilityRole="button"
        accessibilityState={{ selected: metToday }}
      >
        <Text style={[styles.buttonText, metToday && styles.buttonTextOn]}>{metToday ? '✓ Görüştük' : 'Görüştük'}</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  body: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  name: { fontSize: 16, color: colors.text },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  chipText: { fontSize: 12, fontWeight: '600' },
  meta: { fontSize: 12, color: colors.muted },
  due: { color: inkOf(colors.danger), fontWeight: '600' },
  button: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  buttonOn: { backgroundColor: inkOf(colors.done), borderColor: inkOf(colors.done) },
  buttonText: { color: colors.primary, fontWeight: '600' },
  buttonTextOn: { color: '#fff' },
});
