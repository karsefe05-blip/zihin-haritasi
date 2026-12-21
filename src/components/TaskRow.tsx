import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, inkOf } from '../lib/theme';
import { describeRepeat } from '../lib/recurrence';
import type { MapNode, Task } from '../lib/types';

type Props = {
  task: Task;
  node?: MapNode;
  done: boolean;
  onToggle: () => void;
  onEdit: () => void;
};

/** Daireye dokununca tamamlanır, satırın kendisine dokununca düzenleme açılır. */
export function TaskRow({ task, node, done, onToggle, onEdit }: Props) {
  const repeat = describeRepeat(task);

  return (
    <Pressable style={styles.row} onPress={onEdit}>
      <Pressable onPress={onToggle} hitSlop={10} style={[styles.check, done && styles.checkDone]}>
        {done && <Text style={styles.tick}>✓</Text>}
      </Pressable>
      <View style={styles.body}>
        <Text style={[styles.title, done && styles.titleDone]}>{task.title}</Text>
        {(node || repeat || task.remindAt) && (
          <View style={styles.meta}>
            {node && (
              <View style={[styles.chip, { backgroundColor: node.color + '22' }]}>
                <Text style={[styles.chipText, { color: inkOf(node.color) }]}>
                  {node.icon ? `${node.icon} ` : ''}
                  {node.title}
                </Text>
              </View>
            )}
            {!!task.remindAt && <Text style={styles.metaText}>⏰ {task.remindAt}</Text>}
            {!!repeat && <Text style={styles.metaText}>↻ {repeat}</Text>}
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
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  chipText: { fontSize: 12, fontWeight: '600' },
  metaText: { fontSize: 12, color: colors.muted },
});
