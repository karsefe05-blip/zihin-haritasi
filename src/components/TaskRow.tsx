import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';
import { describeRepeat } from '../lib/recurrence';
import type { MapNode, Task } from '../lib/types';

type Props = {
  task: Task;
  node?: MapNode;
  done: boolean;
  onToggle: () => void;
  onDelete: () => void;
};

export function TaskRow({ task, node, done, onToggle, onDelete }: Props) {
  const repeat = describeRepeat(task);
  const confirmDelete = () =>
    Alert.alert('Görevi sil', `"${task.title}" silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: onDelete },
    ]);

  return (
    <Pressable style={styles.row} onPress={onToggle} onLongPress={confirmDelete}>
      <View style={[styles.check, done && styles.checkDone]}>{done && <Text style={styles.tick}>✓</Text>}</View>
      <View style={styles.body}>
        <Text style={[styles.title, done && styles.titleDone]}>{task.title}</Text>
        {(node || repeat) && (
          <View style={styles.meta}>
            {node && (
              <View style={[styles.chip, { backgroundColor: node.color + '22' }]}>
                <Text style={[styles.chipText, { color: node.color }]}>{node.title}</Text>
              </View>
            )}
            {!!repeat && <Text style={styles.repeat}>↻ {repeat}</Text>}
          </View>
        )}
      </View>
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
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.done, borderColor: colors.done },
  tick: { color: '#fff', fontWeight: '700', fontSize: 13 },
  body: { flex: 1 },
  title: { fontSize: 16, color: colors.text },
  titleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  chipText: { fontSize: 12, fontWeight: '600' },
  repeat: { fontSize: 12, color: colors.muted },
});
