import { useMemo, useState } from 'react';
import { Alert, LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { AddTaskModal } from '../components/AddTaskModal';
import { DraggableNode, NODE_H, NODE_W } from '../components/DraggableNode';
import { TaskRow } from '../components/TaskRow';
import { addNode, addTask, deleteNode, deleteTask, moveNode, NODE_COLORS, renameNode } from '../db/db';
import { useAppData } from '../hooks/useAppData';
import { startOfWeek, toKey, weekKeys } from '../lib/dates';
import { nodeProgress, subtreeIds } from '../lib/progress';
import { doneKey } from '../lib/recurrence';
import { colors } from '../lib/theme';

export default function MapScreen() {
  const days = useMemo(() => weekKeys(startOfWeek(new Date())), []);
  const today = toKey(new Date());
  const { db, nodes, tasks, done, reload, toggle } = useAppData(days[0], days[6]);
  const [dragPos, setDragPos] = useState<Record<number, { x: number; y: number }>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [addingTask, setAddingTask] = useState(false);
  const [canvas, setCanvas] = useState({ w: 360, h: 400 });

  const placed = nodes.map((n) => ({ ...n, ...dragPos[n.id] }));
  const byId = new Map(placed.map((n) => [n.id, n]));
  const selected = selectedId !== null ? byId.get(selectedId) : undefined;

  const clamp = (x: number, y: number) => ({
    x: Math.min(Math.max(x, NODE_W / 2), canvas.w - NODE_W / 2),
    y: Math.min(Math.max(y, NODE_H / 2), canvas.h - NODE_H / 2),
  });

  const onMove = (id: number, x: number, y: number) => setDragPos((p) => ({ ...p, [id]: clamp(x, y) }));
  const onDrop = async (id: number, x: number, y: number) => {
    const c = clamp(x, y);
    await moveNode(db, id, c.x, c.y);
    await reload();
    setDragPos((p) => {
      const { [id]: _, ...rest } = p;
      return rest;
    });
  };

  const addChild = () => {
    if (!selected) return;
    Alert.prompt('Yeni dal', `"${selected.title}" altına`, async (title) => {
      if (!title?.trim()) return;
      const siblings = placed.filter((n) => n.parentId === selected.id).length;
      const angle = (siblings * Math.PI) / 3 + Math.PI / 6;
      const pos = clamp(selected.x + Math.cos(angle) * 150, selected.y + Math.sin(angle) * 110);
      const color = selected.parentId === null ? NODE_COLORS[(nodes.length) % NODE_COLORS.length] : selected.color;
      const id = await addNode(db, { title: title.trim(), parentId: selected.id, x: pos.x, y: pos.y, color });
      await reload();
      setSelectedId(id);
    });
  };

  const rename = () => {
    if (!selected) return;
    Alert.prompt('Yeniden adlandır', undefined, async (title) => {
      if (!title?.trim()) return;
      await renameNode(db, selected.id, title.trim());
      reload();
    }, 'plain-text', selected.title);
  };

  const remove = () => {
    if (!selected || selected.parentId === null) return;
    const count = subtreeIds(selected.id, nodes).size - 1;
    Alert.alert(
      'Dalı sil',
      `"${selected.title}"${count > 0 ? ` ve altındaki ${count} dal` : ''} silinsin mi? Bağlı görevler silinmez, bağlantısız kalır.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            await deleteNode(db, selected.id);
            setSelectedId(null);
            reload();
          },
        },
      ],
    );
  };

  const linked = selected ? tasks.filter((t) => t.nodeId !== null && subtreeIds(selected.id, nodes).has(t.nodeId)) : [];
  const selProgress = selected ? nodeProgress(selected.id, nodes, tasks, done, days) : null;

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.canvas}
        onPress={() => setSelectedId(null)}
        onLayout={(e: LayoutChangeEvent) => setCanvas({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        <Svg style={StyleSheet.absoluteFill}>
          {placed.map((n) => {
            const p = n.parentId !== null ? byId.get(n.parentId) : undefined;
            return p ? <Line key={n.id} x1={p.x} y1={p.y} x2={n.x} y2={n.y} stroke={n.color} strokeWidth={2.5} strokeOpacity={0.5} /> : null;
          })}
        </Svg>
        {placed.map((n) => (
          <DraggableNode
            key={n.id}
            node={n}
            selected={n.id === selectedId}
            progress={nodeProgress(n.id, nodes, tasks, done, days)}
            onMove={onMove}
            onDrop={onDrop}
            onPress={setSelectedId}
          />
        ))}
        {!selected && <Text style={styles.hint}>Bir dala dokun, sürükleyerek taşı.</Text>}
      </Pressable>

      {selected && selProgress && (
        <View style={styles.panel}>
          <Text style={[styles.panelTitle, { color: selected.color }]}>{selected.title}</Text>
          <Text style={styles.panelSub}>
            {selProgress.total > 0
              ? `Bu hafta ${selProgress.done}/${selProgress.total} tamamlandı`
              : 'Bu dala bağlı görev yok'}
          </Text>
          <View style={styles.actions}>
            <Action label="+ Alt dal" onPress={addChild} />
            <Action label="+ Görev" onPress={() => setAddingTask(true)} />
            <Action label="Adlandır" onPress={rename} />
            {selected.parentId !== null && <Action label="Sil" onPress={remove} danger />}
          </View>
          <ScrollView style={{ maxHeight: 180 }}>
            {linked.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                node={t.nodeId !== null ? byId.get(t.nodeId) : undefined}
                done={done.has(doneKey(t.id, today))}
                onToggle={() => toggle(t.id, today)}
                onDelete={async () => {
                  await deleteTask(db, t.id);
                  reload();
                }}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <AddTaskModal
        visible={addingTask}
        date={today}
        nodes={nodes}
        initialNodeId={selectedId}
        onClose={() => setAddingTask(false)}
        onSave={async (task) => {
          await addTask(db, task);
          setAddingTask(false);
          reload();
        }}
      />
    </View>
  );
}

function Action({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable style={[styles.action, danger && styles.actionDanger]} onPress={onPress}>
      <Text style={[styles.actionText, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  canvas: { flex: 1 },
  hint: { position: 'absolute', bottom: 12, alignSelf: 'center', color: colors.muted },
  panel: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  panelTitle: { fontSize: 20, fontWeight: '700' },
  panelSub: { color: colors.muted, marginTop: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  action: { backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  actionDanger: { backgroundColor: '#EB575715' },
  actionText: { color: colors.primary, fontWeight: '600' },
});
