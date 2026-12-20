import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { Draggable } from '../components/Draggable';
import { IconPicker } from '../components/IconPicker';
import { TaskRow } from '../components/TaskRow';
import { addNode, deleteNode, moveNode, NODE_COLORS, renameNode, setNodeIcon, toggleLink } from '../db/db';
import { useAppData } from '../hooks/useAppData';
import { usePanZoom } from '../hooks/usePanZoom';
import { useTaskEditor } from '../hooks/useTaskEditor';
import { startOfWeek, toKey, weekKeys } from '../lib/dates';
import {
  branchPath,
  centralColors,
  labelCenter,
  layoutMap,
  linkShape,
  placeChild,
  ROOT_R,
  TASK_FONT,
  taskLeaves,
  type NodeLayout,
  type Pt,
} from '../lib/mindmap';
import { nodeProgress, subtreeIds } from '../lib/progress';
import { doneKey, occursOn } from '../lib/recurrence';
import { colors } from '../lib/theme';
import type { Task } from '../lib/types';

/** Haritada gösterilen bir görevin bugünkü durumu. */
type TaskInfo = { task: Task; active: boolean; isDone: boolean; text: string };

const ROOT_LABEL_W = 170;

export default function MapScreen() {
  const days = useMemo(() => weekKeys(startOfWeek(new Date())), []);
  const today = toKey(new Date());
  const { db, nodes, links, tasks, done, reload, toggle } = useAppData(days[0], days[6]);
  const { editor, openNew, openEdit } = useTaskEditor(db, nodes, reload);
  const [dragPos, setDragPos] = useState<Record<number, Pt>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  /** Çağrışım oku çizilirken okun çıktığı dal. */
  const [linkFrom, setLinkFrom] = useState<number | null>(null);
  const [iconFor, setIconFor] = useState<number | null>(null);
  const [canvas, setCanvas] = useState<{ w: number; h: number } | null>(null);
  const [showTasks, setShowTasks] = useState(true);
  const pz = usePanZoom(() => {
    setSelectedId(null);
    setLinkFrom(null);
  });
  const { s, tx, ty } = pz.view;

  const placed = useMemo(() => nodes.map((n) => ({ ...n, ...dragPos[n.id] })), [nodes, dragPos]);
  const layout = useMemo(() => layoutMap(placed), [placed]);
  const root = placed.find((n) => n.parentId === null);
  const selected = selectedId !== null ? layout.get(selectedId) : undefined;
  const progressOf = (id: number) => nodeProgress(id, nodes, tasks, done, days);
  const byId = new Map(placed.map((n) => [n.id, n]));

  // Görevler haritanın en ince uç dalları olarak görünür. Tekrar edenler hep, tek seferlikler
  // bu haftadan itibaren gösterilir; geçmiş haftalardan kalanlar haritayı kalabalıklaştırmasın.
  const taskInfo: TaskInfo[] = tasks
    .filter((t) => t.nodeId !== null && (t.repeat !== 'none' || t.startDate >= days[0]))
    .map((t) => {
      const active = occursOn(t, today);
      const isDone = done.has(doneKey(t.id, t.repeat === 'none' ? t.startDate : today));
      const glyph = isDone ? '✓' : active ? '○' : '·';
      return { task: t, active, isDone, text: `${glyph} ${t.title}` };
    });
  const infoById = new Map(taskInfo.map((i) => [i.task.id, i]));
  const leaves = showTasks
    ? taskLeaves(layout, taskInfo.map((i) => ({ id: i.task.id, nodeId: i.task.nodeId!, text: i.text })))
    : [];
  const leafOpacity = (i: TaskInfo) => (i.isDone ? 0.45 : i.active ? 1 : 0.55);

  /** Bütün haritayı ekrana sığdırır. */
  const fit = () => {
    if (!canvas || !root) return;
    let minX = root.x - ROOT_LABEL_W / 2;
    let maxX = root.x + ROOT_LABEL_W / 2;
    let minY = root.y - ROOT_R;
    let maxY = root.y + ROOT_R + 30;
    for (const l of layout.values()) {
      if (l.depth === 0) continue;
      minX = Math.min(minX, l.start.x, l.end.x);
      maxX = Math.max(maxX, l.start.x, l.end.x);
      minY = Math.min(minY, l.start.y - l.font * 1.5);
      maxY = Math.max(maxY, l.start.y + 16);
    }
    for (const f of leaves) {
      minX = Math.min(minX, f.start.x, f.end.x);
      maxX = Math.max(maxX, f.start.x, f.end.x);
      minY = Math.min(minY, f.start.y - TASK_FONT * 1.5);
      maxY = Math.max(maxY, f.start.y + 4);
    }
    const pad = 24;
    const scale = Math.min(
      Math.max(Math.min((canvas.w - 2 * pad) / (maxX - minX), (canvas.h - 2 * pad) / (maxY - minY)), 0.35),
      1.2,
    );
    pz.setView({
      s: scale,
      tx: canvas.w / 2 - ((minX + maxX) / 2) * scale,
      ty: canvas.h / 2 - ((minY + maxY) / 2) * scale,
    });
  };

  // İlk açılışta haritayı ortala.
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current && canvas && root) {
      fitted.current = true;
      fit();
    }
  });

  const onMove = (id: number, x: number, y: number) => setDragPos((p) => ({ ...p, [id]: { x, y } }));
  const onDrop = async (id: number, x: number, y: number) => {
    await moveNode(db, id, x, y);
    await reload();
    setDragPos((p) => {
      const { [id]: _, ...rest } = p;
      return rest;
    });
  };

  const onPressNode = async (id: number) => {
    if (linkFrom !== null) {
      if (id !== linkFrom) {
        await toggleLink(db, linkFrom, id);
        await reload();
      }
      setLinkFrom(null);
      return;
    }
    setSelectedId(id);
  };

  /** Bugünkü göreve dokununca yapıldı/yapılmadı olur; bugün günü olmayan görevde düzenleme açılır. */
  const onPressTask = (info: TaskInfo) => {
    if (linkFrom !== null) {
      setLinkFrom(null);
      return;
    }
    if (info.active) toggle(info.task.id, today);
    else openEdit(info.task);
  };

  /**
   * Dal adı sorar. Buzan her dala tek anahtar kelime yazılmasını ister;
   * birden fazla kelime girilirse uyarır ama karar kullanıcının.
   */
  const askTitle = (title: string, message: string | undefined, initial: string, oneWord: boolean, onOk: (v: string) => void) => {
    Alert.prompt(
      title,
      message,
      (value) => {
        const v = value?.trim();
        if (!v) return;
        if (oneWord && /\s/.test(v)) {
          Alert.alert(
            'Tek anahtar kelime',
            `Buzan her dala tek bir anahtar kelime yazmayı önerir. "${v}" yerine en önemli kelimeyi yazıp ayrıntıları alt dallara bölebilirsin.`,
            [
              { text: 'Düzelt', onPress: () => askTitle(title, message, v, oneWord, onOk) },
              { text: 'Yine de kaydet', onPress: () => onOk(v) },
            ],
          );
          return;
        }
        onOk(v);
      },
      'plain-text',
      initial,
    );
  };

  const addChild = () => {
    if (!selected) return;
    const parent = selected.node;
    askTitle('Yeni dal', `"${parent.title}" dalına tek bir anahtar kelime`, '', true, async (title) => {
      const siblings = placed.filter((n) => n.parentId === parent.id);
      const pos = placeChild(selected, siblings.length);
      let color = parent.color;
      if (selected.depth === 0) {
        // Her ana dal kendi rengini alır; alt dallar ana dalın rengini sürdürür.
        const used = new Set(siblings.map((n) => n.color));
        color = NODE_COLORS.find((c) => !used.has(c)) ?? NODE_COLORS[siblings.length % NODE_COLORS.length];
      }
      const id = await addNode(db, { title, parentId: parent.id, x: pos.x, y: pos.y, color, icon: null });
      await reload();
      setSelectedId(id);
    });
  };

  const rename = () => {
    if (!selected) return;
    const n = selected.node;
    askTitle('Yeniden adlandır', undefined, n.title, selected.depth > 0, async (title) => {
      await renameNode(db, n.id, title);
      reload();
    });
  };

  const remove = () => {
    if (!selected || selected.depth === 0) return;
    const n = selected.node;
    const count = subtreeIds(n.id, nodes).size - 1;
    Alert.alert(
      'Dalı sil',
      `"${n.title}"${count > 0 ? ` ve altındaki ${count} dal` : ''} silinsin mi? Bağlı görevler silinmez, bağlantısız kalır.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            await deleteNode(db, n.id);
            setSelectedId(null);
            reload();
          },
        },
      ],
    );
  };

  const pickIcon = async (icon: string | null) => {
    if (iconFor === null) return;
    await setNodeIcon(db, iconFor, icon);
    setIconFor(null);
    reload();
  };

  const rootL = root ? layout.get(root.id) : undefined;
  const branches = [...layout.values()].filter((l) => l.depth > 0);
  const ring = centralColors(branches.filter((l) => l.depth === 1).map((l) => l.node.color), NODE_COLORS);
  const circ = 2 * Math.PI * ROOT_R;

  const linked = selected ? tasks.filter((t) => t.nodeId !== null && subtreeIds(selected.node.id, nodes).has(t.nodeId)) : [];
  const selProgress = selected ? progressOf(selected.node.id) : null;
  const linkFromNode = linkFrom !== null ? byId.get(linkFrom) : undefined;
  const iconNode = iconFor !== null ? byId.get(iconFor) : undefined;

  return (
    <View style={styles.container}>
      <View
        ref={pz.ref}
        style={styles.canvas}
        onLayout={(e: LayoutChangeEvent) => {
          setCanvas({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
          pz.measure();
        }}
        {...pz.panHandlers}
      >
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          <G transform={`translate(${tx} ${ty}) scale(${s})`}>
            {branches.map((l) => (
              <Branch key={l.node.id} l={l} root={rootL!.start} progress={progressOf(l.node.id)} />
            ))}

            {leaves.map((f) => {
              const color = byId.get(f.nodeId)?.color ?? colors.primary;
              return (
                <G key={`t${f.id}`} opacity={leafOpacity(infoById.get(f.id)!)}>
                  <Path d={f.path} stroke={color} strokeWidth={1.4} strokeLinecap="round" fill="none" />
                  <Line
                    x1={f.start.x}
                    y1={f.start.y}
                    x2={f.end.x}
                    y2={f.end.y}
                    stroke={color}
                    strokeWidth={1.2}
                    strokeLinecap="round"
                  />
                </G>
              );
            })}

            {links.map((k) => {
              const a = layout.get(k.fromId);
              const b = layout.get(k.toId);
              if (!a || !b) return null;
              const gap = (l: NodeLayout) => (l.depth === 0 ? ROOT_R + 6 : 14);
              const shape = linkShape(labelCenter(a), labelCenter(b), gap(a), gap(b));
              if (!shape) return null;
              return (
                <G key={`${k.fromId}-${k.toId}`} opacity={0.85}>
                  <Path d={shape.path} stroke={a.node.color} strokeWidth={1.8} strokeDasharray="6 5" fill="none" />
                  <Path d={shape.head} fill={a.node.color} />
                </G>
              );
            })}

            {rootL && (
              <G>
                <Circle cx={rootL.start.x} cy={rootL.start.y} r={ROOT_R} fill="#fff" />
                {ring.map((c, i) => (
                  <Circle
                    key={c}
                    cx={rootL.start.x}
                    cy={rootL.start.y}
                    r={ROOT_R}
                    stroke={c}
                    strokeWidth={7}
                    fill="none"
                    strokeDasharray={`${circ / ring.length} ${circ}`}
                    strokeDashoffset={-(i * circ) / ring.length}
                  />
                ))}
              </G>
            )}
          </G>
        </Svg>

        {leaves.map((f) => {
          const info = infoById.get(f.id)!;
          return (
            <Pressable
              key={`t${f.id}`}
              onPress={() => onPressTask(info)}
              onLongPress={() => openEdit(info.task)}
              style={{
                position: 'absolute',
                left: tx + s * (f.dir > 0 ? f.start.x : f.start.x - f.width),
                top: ty + s * (f.start.y - TASK_FONT * 1.45),
                width: s * f.width,
                opacity: leafOpacity(info),
              }}
            >
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={{
                  fontSize: TASK_FONT * s,
                  lineHeight: TASK_FONT * 1.4 * s,
                  color: byId.get(f.nodeId)?.color ?? colors.primary,
                  fontWeight: '600',
                  textAlign: f.dir > 0 ? 'left' : 'right',
                  textDecorationLine: info.isDone ? 'line-through' : 'none',
                }}
              >
                {info.text}
              </Text>
            </Pressable>
          );
        })}

        {branches.map((l) => {
          const p = progressOf(l.node.id);
          const pct = p.total > 0 ? Math.round((p.done / p.total) * 100) : null;
          const on = l.node.id === selectedId || l.node.id === linkFrom;
          return (
            <Draggable
              key={l.node.id}
              id={l.node.id}
              x={l.node.x}
              y={l.node.y}
              scale={s}
              onMove={onMove}
              onDrop={onDrop}
              onPress={onPressNode}
              style={[
                styles.label,
                {
                  left: tx + s * (l.dir > 0 ? l.start.x : l.start.x - l.width),
                  top: ty + s * (l.start.y - l.font * 1.45),
                  width: s * l.width,
                  borderRadius: 8 * s,
                },
                on && { backgroundColor: l.node.color + '22' },
              ]}
            >
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={{
                  fontSize: l.font * s,
                  lineHeight: l.font * 1.4 * s,
                  color: l.node.color,
                  fontWeight: l.depth === 1 ? '800' : l.depth === 2 ? '700' : '600',
                }}
              >
                {l.node.icon ? `${l.node.icon} ` : ''}
                {l.node.title}
              </Text>
              <Text allowFontScaling={false} style={[styles.pct, { fontSize: 10 * s, marginTop: (l.w1 + 4) * s }]}>
                {pct !== null ? `%${pct}` : ' '}
              </Text>
            </Draggable>
          );
        })}

        {rootL && (
          <Draggable
            id={rootL.node.id}
            x={rootL.node.x}
            y={rootL.node.y}
            scale={s}
            onMove={onMove}
            onDrop={onDrop}
            onPress={onPressNode}
            style={[
              styles.root,
              {
                left: tx + s * (rootL.start.x - ROOT_LABEL_W / 2),
                top: ty + s * (rootL.start.y - ROOT_R),
                width: s * ROOT_LABEL_W,
              },
            ]}
          >
            <View style={[styles.rootCircle, { width: 2 * ROOT_R * s, height: 2 * ROOT_R * s }]}>
              <Text allowFontScaling={false} style={{ fontSize: 40 * s }}>
                {rootL.node.icon ?? '🧠'}
              </Text>
            </View>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[
                styles.rootTitle,
                { fontSize: 17 * s, marginTop: 4 * s },
                (selectedId === rootL.node.id || linkFrom === rootL.node.id) && { color: colors.primary },
              ]}
            >
              {rootL.node.title}
            </Text>
          </Draggable>
        )}

        {linkFromNode ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              "{linkFromNode.title}" dalından ok çizmek için ikinci dala dokun. Var olan bir oku silmek için yine o dala dokun.
            </Text>
            <Pressable onPress={() => setLinkFrom(null)}>
              <Text style={styles.bannerCancel}>Vazgeç</Text>
            </Pressable>
          </View>
        ) : (
          !selected && (
            <Text style={styles.hint}>
              Dala dokun · sürükle · iki parmakla yakınlaştır
              {leaves.length > 0 ? '\nGöreve dokun: yapıldı ✓ · basılı tut: düzenle' : ''}
            </Text>
          )
        )}

        {!linkFromNode && (
          <>
            <Pressable style={[styles.corner, { left: 8 }]} onPress={() => setShowTasks((v) => !v)}>
              <Text style={styles.cornerText}>{showTasks ? '☑' : '☐'} Görevler</Text>
            </Pressable>
            <Pressable style={[styles.corner, { right: 8 }]} onPress={fit}>
              <Text style={styles.cornerText}>⤢ Sığdır</Text>
            </Pressable>
          </>
        )}
      </View>

      {selected && selProgress && (
        <View style={styles.panel}>
          <Text style={[styles.panelTitle, { color: selected.depth === 0 ? colors.text : selected.node.color }]}>
            {selected.node.icon ? `${selected.node.icon} ` : ''}
            {selected.node.title}
          </Text>
          <Text style={styles.panelSub}>
            {selProgress.total > 0
              ? `Bu hafta ${selProgress.done}/${selProgress.total} tamamlandı`
              : 'Bu dala bağlı görev yok'}
          </Text>
          <View style={styles.actions}>
            <Action label="+ Alt dal" onPress={addChild} />
            <Action label="+ Görev" onPress={() => openNew(today, selected.node.id)} />
            <Action label="Adlandır" onPress={rename} />
            <Action label="Simge" onPress={() => setIconFor(selected.node.id)} />
            <Action label="Ok çiz" onPress={() => setLinkFrom(selected.node.id)} />
            {selected.depth > 0 && <Action label="Sil" onPress={remove} danger />}
          </View>
          <ScrollView style={{ maxHeight: 180 }}>
            {linked.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                node={t.nodeId !== null ? byId.get(t.nodeId) : undefined}
                done={done.has(doneKey(t.id, today))}
                onToggle={() => toggle(t.id, today)}
                onEdit={() => openEdit(t)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <IconPicker
        visible={iconNode !== undefined}
        current={iconNode?.icon ?? null}
        allowNone={iconNode?.parentId !== null}
        onPick={pickIcon}
        onClose={() => setIconFor(null)}
      />
      {editor}
    </View>
  );
}

/**
 * Bir dal: merkezden ya da üst dalın ucundan gelen, kalından inceye kıvrımlı şerit
 * ve üstüne kelimenin yazıldığı, kelime kadar uzun çizgi.
 * Çizgi, dalın bu haftaki ilerlemesi kadar dolar.
 */
function Branch({ l, root, progress }: { l: NodeLayout; root: Pt; progress: { done: number; total: number } }) {
  const ratio = progress.total > 0 ? progress.done / progress.total : null;
  return (
    <G>
      <Path d={branchPath(l, root)} fill={l.node.color} />
      <Line
        x1={l.start.x}
        y1={l.start.y}
        x2={l.end.x}
        y2={l.end.y}
        stroke={l.node.color}
        strokeWidth={l.w1}
        strokeLinecap="round"
        strokeOpacity={ratio === null ? 1 : 0.3}
      />
      {ratio !== null && ratio > 0 && (
        <Line
          x1={l.start.x}
          y1={l.start.y}
          x2={l.start.x + l.dir * l.width * ratio}
          y2={l.start.y}
          stroke={l.node.color}
          strokeWidth={l.w1}
          strokeLinecap="round"
        />
      )}
    </G>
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
  canvas: { flex: 1, overflow: 'hidden', backgroundColor: '#fff' },
  label: { position: 'absolute', alignItems: 'center' },
  pct: { color: colors.muted, fontWeight: '600' },
  root: { position: 'absolute', alignItems: 'center' },
  rootCircle: { alignItems: 'center', justifyContent: 'center' },
  rootTitle: { fontWeight: '800', color: colors.text },
  hint: { position: 'absolute', bottom: 12, alignSelf: 'center', color: colors.muted, textAlign: 'center' },
  banner: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.text,
    borderRadius: 12,
    padding: 10,
  },
  bannerText: { flex: 1, color: '#fff', fontSize: 13 },
  bannerCancel: { color: '#fff', fontWeight: '700' },
  corner: {
    position: 'absolute',
    top: 8,
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cornerText: { color: colors.primary, fontWeight: '600' },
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
