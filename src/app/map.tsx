import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { ColorPicker } from '../components/ColorPicker';
import { Draggable } from '../components/Draggable';
import { IconPicker } from '../components/IconPicker';
import { PersonRow } from '../components/PersonRow';
import { StarterPicker, STARTERS, type Starter } from '../components/StarterPicker';
import { TaskRow } from '../components/TaskRow';
import { addNode, deleteNode, moveNode, renameNode, setBranchColor, setNodeIcon, toggleLink } from '../db/db';
import { useAppData } from '../hooks/useAppData';
import { usePanZoom, type ViewTransform } from '../hooks/usePanZoom';
import { usePersonEditor } from '../hooks/usePersonEditor';
import { useTaskEditor } from '../hooks/useTaskEditor';
import { fromKey, startOfWeek, toKey, weekKeys } from '../lib/dates';
import {
  branchPath,
  labelCenter,
  layoutMap,
  LEAF_FONT,
  linkShape,
  placeChild,
  placeLeaves,
  ringSegments,
  ROOT_R,
  type NodeLayout,
  type Pt,
} from '../lib/mindmap';
import { personStatus } from '../lib/people';
import { nodeProgress, subtreeIds } from '../lib/progress';
import { doneKey, occursOn } from '../lib/recurrence';
import { colors, inkOf, NODE_COLORS } from '../lib/theme';

/** Haritanın en ince uç dalı: bir görev ya da bir kişi. */
type LeafInfo = {
  key: string;
  nodeId: number;
  text: string;
  opacity: number;
  struck: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

const ROOT_LABEL_W = 170;
/** Tamamlananlar bu haftanın başından itibaren yüklenir; ileri tarihli bir görev erken bitirilmiş olabilir. */
const FAR_FUTURE = '9999-12-31';

/** Hiçbir ana dalın kullanmadığı ilk renk; hepsi kullanıldıysa baştan başlar. */
const freeColor = (used: string[]) => NODE_COLORS.find((c) => !used.includes(c)) ?? NODE_COLORS[used.length % NODE_COLORS.length];

export default function MapScreen() {
  const monday = toKey(startOfWeek(new Date()));
  const days = useMemo(() => weekKeys(fromKey(monday)), [monday]);
  const today = toKey(new Date());
  const { db, nodes, links, tasks, done, people, contacts, reload, toggle, toggleContact } = useAppData(days[0], FAR_FUTURE);
  const { editor, openNew, openEdit } = useTaskEditor(db, nodes, reload);
  const { personEditor, openNewPerson, openEditPerson } = usePersonEditor(db, nodes, contacts, reload);
  const [dragPos, setDragPos] = useState<Record<number, Pt>>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  /** Çağrışım oku çizilirken okun çıktığı dal. */
  const [linkFrom, setLinkFrom] = useState<number | null>(null);
  const [iconFor, setIconFor] = useState<number | null>(null);
  const [colorFor, setColorFor] = useState<number | null>(null);
  const [starterOpen, setStarterOpen] = useState(false);
  const [canvas, setCanvas] = useState<{ w: number; h: number } | null>(null);
  const [showLeaves, setShowLeaves] = useState(true);
  /** Artınca harita, yeni dallar çizildikten sonra ekrana sığdırılır. */
  const [fitRequest, setFitRequest] = useState(0);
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

  // Dala bağlı görevler. Tekrar edenler hep, tek seferlikler bu haftadan itibaren gösterilir;
  // geçmiş haftalardan kalanlar haritayı kalabalıklaştırmasın.
  const taskInfo = tasks
    .filter((t) => t.nodeId !== null && (t.repeat !== 'none' || t.startDate >= days[0]))
    .map((task) => {
      // Tek seferlik görev hangi gün işaretlenirse işaretlensin kendi gününe yazılır.
      const day = task.repeat === 'none' ? task.startDate : today;
      return { task, day, active: occursOn(task, today), isDone: done.has(doneKey(task.id, day)) };
    });
  const personInfo = people
    .filter((p) => p.nodeId !== null)
    .map((person) => ({ person, status: personStatus(person, contacts.get(person.id), today) }));

  // Görevler ve kişiler haritanın en ince uç dalları olarak görünür.
  const leafInfo: LeafInfo[] = [
    ...taskInfo.map(({ task, active, isDone }) => ({
      key: `t${task.id}`,
      nodeId: task.nodeId!,
      text: `${isDone ? '✓' : active ? '○' : '·'} ${task.title}`,
      opacity: isDone ? 0.5 : active ? 1 : 0.6,
      struck: isDone,
      onPress: () => (active ? toggle(task.id, today) : openEdit(task)),
      onLongPress: () => openEdit(task),
    })),
    ...personInfo.map(({ person, status }) => ({
      key: `p${person.id}`,
      nodeId: person.nodeId!,
      text: `${status.metToday ? '✓' : status.due ? '📞' : '👤'} ${person.name}`,
      opacity: status.due ? 1 : 0.6,
      struck: false,
      onPress: () => (status.due || status.metToday ? toggleContact(person.id, today) : openEditPerson(person)),
      onLongPress: () => openEditPerson(person),
    })),
  ];
  const leafByKey = new Map(leafInfo.map((i) => [i.key, i]));
  const leaves = showLeaves ? placeLeaves(layout, leafInfo) : [];

  /** Panel açılınca haritanın kaydırıldığı eski yer ve o sıradaki elle oynatma sayısı. */
  const nudge = useRef<{ back: ViewTransform; gestures: number } | null>(null);

  /** Bütün haritayı ekrana sığdırır. */
  const fit = (animated = true) => {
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
      minY = Math.min(minY, f.start.y - LEAF_FONT * 1.5);
      maxY = Math.max(maxY, f.start.y + 4);
    }
    const pad = 24;
    const scale = Math.min(
      Math.max(Math.min((canvas.w - 2 * pad) / (maxX - minX), (canvas.h - 2 * pad) / (maxY - minY)), 0.35),
      1.2,
    );
    nudge.current = null;
    (animated ? pz.animateTo : pz.setView)({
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
      fit(false);
    }
  });

  // Panel açılınca harita alanı kısalır; seçili dal panelin arkasında kalmasın diye görünen alana kaydırılır.
  // Seçim kalkınca, bu arada harita elle oynatılmadıysa eski yerine döner.
  useEffect(() => {
    if (!canvas) return;
    if (nudge.current && nudge.current.gestures !== pz.gestures.current) nudge.current = null;
    if (!selected) {
      if (nudge.current) pz.animateTo(nudge.current.back);
      nudge.current = null;
      return;
    }
    const v = pz.settled();
    const { start, end, font, depth } = selected;
    const isRoot = depth === 0;
    const left = v.tx + v.s * (Math.min(start.x, end.x) - (isRoot ? ROOT_R : 0));
    const right = v.tx + v.s * (Math.max(start.x, end.x) + (isRoot ? ROOT_R : 0));
    const top = v.ty + v.s * (start.y - (isRoot ? ROOT_R : font * 1.5));
    const bottom = v.ty + v.s * (start.y + (isRoot ? ROOT_R + 28 : 10));
    const pad = 16;
    const dx = left < pad ? pad - left : right > canvas.w - pad ? canvas.w - pad - right : 0;
    // Üstte köşe düğmeleri var. Dal görünmüyorsa kenara değil ortaya alınır ki çevresi de görünsün.
    const dy = top < 52 || bottom > canvas.h - pad ? canvas.h / 2 - (top + bottom) / 2 : 0;
    if (dx === 0 && dy === 0) return;
    nudge.current ??= { back: v, gestures: pz.gestures.current };
    pz.animateTo({ s: v.s, tx: v.tx + dx, ty: v.ty + dy });
  }, [selectedId, canvas]);

  useEffect(() => {
    if (fitRequest > 0) fit();
  }, [fitRequest]);

  // Harita ilk kez boş açıldıysa hazır dalları öner.
  const checkedEmpty = useRef(false);
  useEffect(() => {
    if (checkedEmpty.current || nodes.length === 0) return;
    checkedEmpty.current = true;
    if (nodes.length === 1) setStarterOpen(true);
  }, [nodes]);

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

  /**
   * Bugünkü göreve dokununca yapıldı, zamanı gelen kişiye dokununca görüşüldü olur (yeniden dokununca geri alınır).
   * Bugün işi olmayanda düzenleme açılır. Oklar uç dallara bağlanmaz.
   */
  const onPressLeaf = (info: LeafInfo) => {
    if (linkFrom !== null) setLinkFrom(null);
    else info.onPress();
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
      const pos = placeChild(selected, occupied);
      // Her ana dal kendi rengini alır; alt dallar ana dalın rengini sürdürür.
      const color = selected.depth === 0 ? freeColor(mainColors) : parent.color;
      const id = await addNode(db, { title, parentId: parent.id, x: pos.x, y: pos.y, color, icon: null });
      await reload();
      setSelectedId(id);
    });
  };

  const addStarters = async (items: Starter[]) => {
    setStarterOpen(false);
    if (!rootL) return;
    const taken = [...occupied];
    const used = [...mainColors];
    await db.withTransactionAsync(async () => {
      for (const { title, icon } of items) {
        const pos = placeChild(rootL, taken);
        const color = freeColor(used);
        taken.push(pos);
        used.push(color);
        await addNode(db, { title, icon, parentId: rootL.node.id, x: pos.x, y: pos.y, color });
      }
    });
    await reload();
    setFitRequest((n) => n + 1);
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
      `"${n.title}"${count > 0 ? ` ve altındaki ${count} dal` : ''} silinsin mi? Bağlı görevler ve kişiler silinmez, bağlantısız kalır.`,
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

  const pickColor = async (color: string) => {
    if (colorFor === null) return;
    await setBranchColor(db, colorFor, color);
    setColorFor(null);
    reload();
  };

  const rootL = root ? layout.get(root.id) : undefined;
  const branches = [...layout.values()].filter((l) => l.depth > 0);
  const occupied = branches.map((l) => l.start);
  const mainBranches = branches.filter((l) => l.depth === 1).map((l) => l.node);
  const mainColors = mainBranches.map((n) => n.color);
  const ring = ringSegments(layout, NODE_COLORS);
  const starters = STARTERS.filter(
    (o) => !mainBranches.some((n) => n.title.toLocaleLowerCase('tr') === o.title.toLocaleLowerCase('tr')),
  );

  const inSelected = selected ? subtreeIds(selected.node.id, nodes) : new Set<number>();
  const linkedTasks = taskInfo.filter((i) => inSelected.has(i.task.nodeId!));
  const linkedPeople = personInfo.filter((i) => inSelected.has(i.person.nodeId!));
  const selProgress = selected ? progressOf(selected.node.id) : null;
  const linkFromNode = linkFrom !== null ? byId.get(linkFrom) : undefined;
  const iconNode = iconFor !== null ? byId.get(iconFor) : undefined;
  const colorNode = colorFor !== null ? byId.get(colorFor) : undefined;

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
                <G key={f.key} opacity={leafByKey.get(f.key)!.opacity}>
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
                {ring.map((r, i) => (
                  <Path key={i} d={r.path} stroke={r.color} strokeWidth={7} fill="none" />
                ))}
              </G>
            )}
          </G>
        </Svg>

        {leaves.map((f) => {
          const info = leafByKey.get(f.key)!;
          return (
            <Pressable
              key={f.key}
              onPress={() => onPressLeaf(info)}
              onLongPress={info.onLongPress}
              style={{
                position: 'absolute',
                left: tx + s * (f.dir > 0 ? f.start.x : f.start.x - f.width),
                top: ty + s * (f.start.y - LEAF_FONT * 1.45),
                width: s * f.width,
                opacity: info.opacity,
              }}
            >
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={{
                  fontSize: LEAF_FONT * s,
                  lineHeight: LEAF_FONT * 1.4 * s,
                  color: inkOf(byId.get(f.nodeId)?.color ?? colors.primary),
                  fontWeight: '600',
                  textAlign: f.dir > 0 ? 'left' : 'right',
                  textDecorationLine: info.struck ? 'line-through' : 'none',
                }}
              >
                {info.text}
              </Text>
            </Pressable>
          );
        })}

        {branches.map((l) => {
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
                  // Kelimenin altındaki çizgi de dokunma alanına girsin.
                  paddingBottom: (l.w1 + 8) * s,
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
                  color: inkOf(l.node.color),
                  fontWeight: l.depth === 1 ? '800' : l.depth === 2 ? '700' : '600',
                }}
              >
                {l.node.icon ? `${l.node.icon} ` : ''}
                {l.node.title}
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
              {nodes.length === 1
                ? 'Merkeze dokunup ana dallarını ekle'
                : 'Dala dokun · sürükle · iki parmakla yakınlaştır'}
              {leaves.length > 0 ? '\nGöreve dokun: yapıldı ✓ · basılı tut: düzenle' : ''}
            </Text>
          )
        )}

        {!linkFromNode && (
          <>
            <Pressable style={[styles.corner, { left: 8 }]} onPress={() => setShowLeaves((v) => !v)}>
              <Text style={styles.cornerText}>{showLeaves ? '☑' : '☐'} Görev ve kişiler</Text>
            </Pressable>
            <Pressable style={[styles.corner, { right: 8 }]} onPress={() => fit()}>
              <Text style={styles.cornerText}>⤢ Sığdır</Text>
            </Pressable>
          </>
        )}
      </View>

      {selected && selProgress && (
        <View style={styles.panel}>
          <Text style={[styles.panelTitle, { color: selected.depth === 0 ? colors.text : inkOf(selected.node.color) }]}>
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
            <Action label="+ Kişi" onPress={() => openNewPerson(selected.node.id)} />
            <Action label="Adlandır" onPress={rename} />
            <Action label="Simge" onPress={() => setIconFor(selected.node.id)} />
            {selected.depth === 1 && <Action label="Renk" onPress={() => setColorFor(selected.node.id)} />}
            <Action label="Ok çiz" onPress={() => setLinkFrom(selected.node.id)} />
            {selected.depth === 0 && starters.length > 0 && (
              <Action label="Hazır dallar" onPress={() => setStarterOpen(true)} />
            )}
            {selected.depth > 0 && <Action label="Sil" onPress={remove} danger />}
          </View>
          <ScrollView style={{ maxHeight: 180 }}>
            {linkedTasks.map(({ task, day, isDone }) => (
              <TaskRow
                key={`t${task.id}`}
                task={task}
                node={byId.get(task.nodeId!)}
                done={isDone}
                // Bugün günü olmayan tekrarlı görev işaretlenemez; kaydı hiçbir güne sayılmazdı.
                onToggle={() => (occursOn(task, day) ? toggle(task.id, day) : openEdit(task))}
                onEdit={() => openEdit(task)}
              />
            ))}
            {linkedPeople.map(({ person, status }) => (
              <PersonRow
                key={`p${person.id}`}
                person={person}
                status={status}
                today={today}
                node={byId.get(person.nodeId!)}
                onToggle={() => toggleContact(person.id, today)}
                onEdit={() => openEditPerson(person)}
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
      <ColorPicker
        visible={colorNode !== undefined}
        current={colorNode?.color ?? null}
        used={new Set(mainBranches.filter((n) => n.id !== colorFor).map((n) => n.color))}
        onPick={pickColor}
        onClose={() => setColorFor(null)}
      />
      <StarterPicker visible={starterOpen} options={starters} onAdd={addStarters} onClose={() => setStarterOpen(false)} />
      {editor}
      {personEditor}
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
  root: { position: 'absolute', alignItems: 'center' },
  rootCircle: { alignItems: 'center', justifyContent: 'center' },
  // Yarı saydam zemin: altına sürüklenen bir dal başlığın arkasından geçse de yazı okunur.
  rootTitle: { fontWeight: '800', color: colors.text, backgroundColor: '#FFFFFFD9', borderRadius: 6, paddingHorizontal: 6, overflow: 'hidden' },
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
  action: { backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8 },
  actionDanger: { backgroundColor: '#EB575715' },
  actionText: { color: colors.primary, fontWeight: '600' },
});
