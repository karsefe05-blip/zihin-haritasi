import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, inkOf } from '../lib/theme';
import type { MapNode } from '../lib/types';

type Props = { nodes: MapNode[]; value: number | null; onChange: (nodeId: number | null) => void };

/** Görevin ya da kişinin haritada bağlanacağı dalı seçtirir. */
export function BranchChips({ nodes, value, onChange }: Props) {
  return (
    <View style={styles.chips}>
      <Pressable style={[styles.chip, value === null && styles.noneOn]} onPress={() => onChange(null)}>
        <Text style={[styles.text, value === null && styles.textOn]}>Yok</Text>
      </Pressable>
      {nodes.map((n) => {
        const on = value === n.id;
        const ink = inkOf(n.color);
        return (
          <Pressable
            key={n.id}
            style={[styles.chip, { borderColor: n.color }, on && { backgroundColor: ink, borderColor: ink }]}
            onPress={() => onChange(n.id)}
          >
            <Text style={[styles.text, { color: on ? '#fff' : ink }]}>
              {n.icon ? `${n.icon} ` : ''}
              {n.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderColor: colors.muted, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  noneOn: { backgroundColor: colors.muted },
  text: { color: colors.muted, fontWeight: '600' },
  textOn: { color: '#fff' },
});
