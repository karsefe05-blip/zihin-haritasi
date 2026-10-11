import { useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import type { MapNode } from '../lib/types';

export const NODE_W = 124;
export const NODE_H = 52;

type Props = {
  node: MapNode;
  selected: boolean;
  progress: { done: number; total: number };
  onMove: (id: number, x: number, y: number) => void;
  onDrop: (id: number, x: number, y: number) => void;
  onPress: (id: number) => void;
};

/** Sürüklenebilir düğüm. Az hareketle bırakılırsa dokunma sayılır. */
export function DraggableNode(props: Props) {
  const { node, selected, progress } = props;
  // PanResponder bir kez oluşturulur; güncel prop'lara ref üzerinden erişir.
  const latest = useRef(props);
  latest.current = props;
  const start = useRef({ x: 0, y: 0 });

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        start.current = { x: latest.current.node.x, y: latest.current.node.y };
      },
      onPanResponderMove: (_, g) => {
        latest.current.onMove(latest.current.node.id, start.current.x + g.dx, start.current.y + g.dy);
      },
      onPanResponderRelease: (_, g) => {
        const { node: n, onPress, onDrop } = latest.current;
        if (Math.abs(g.dx) < 4 && Math.abs(g.dy) < 4) onPress(n.id);
        else onDrop(n.id, start.current.x + g.dx, start.current.y + g.dy);
      },
    }),
  ).current;

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : null;

  return (
    <View
      {...responder.panHandlers}
      style={[
        styles.node,
        { left: node.x - NODE_W / 2, top: node.y - NODE_H / 2, borderColor: node.color },
        selected && { backgroundColor: node.color },
      ]}
    >
      <Text numberOfLines={1} style={[styles.title, { color: selected ? '#fff' : node.color }]}>
        {node.title}
      </Text>
      {pct !== null && (
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${pct}%`, backgroundColor: selected ? '#fff' : node.color }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  node: {
    position: 'absolute',
    width: NODE_W,
    height: NODE_H,
    borderRadius: 14,
    borderWidth: 2,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  title: { fontWeight: '700', fontSize: 14 },
  bar: { width: '80%', height: 4, borderRadius: 2, backgroundColor: '#0001', marginTop: 6, overflow: 'hidden' },
  fill: { height: '100%' },
});
