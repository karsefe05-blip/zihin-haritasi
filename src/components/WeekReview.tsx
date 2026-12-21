import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BranchTally, WeekReview as Review } from '../lib/review';
import { colors } from '../lib/theme';
import type { MapNode } from '../lib/types';

type Props = {
  review: Review;
  /** Haftanın bir kısmı henüz yaşanmadıysa true: sayılar "bugüne kadar"dır. */
  current: boolean;
  /** Planı olmayan bir dala görev eklemek için. Geçmiş haftada verilmez. */
  onPlan?: (nodeId: number) => void;
};

const nameOf = (n: MapNode) => (n.icon ? `${n.icon} ${n.title}` : n.title);

/** Haftanın dal dal özeti: ne yapıldı, ne geride kaldı, ne hiç planlanmadı. */
export function WeekReview({ review, current, onPlan }: Props) {
  const { days, overall, previous, branches, other, most, behind, unplanned, met } = review;

  if (days.length === 0) return <Text style={styles.empty}>Bu hafta henüz başlamadı.</Text>;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.label}>{current ? 'Bugüne kadar tamamlanan görevler' : 'Bu hafta tamamlanan görevler'}</Text>
        <Text style={styles.big}>
          {overall.done}
          <Text style={styles.of}> / {overall.total}</Text>
        </Text>
        {previous.total > 0 && (
          <Text style={styles.note}>
            Önceki hafta{current ? ' aynı günlerde' : ''}: {previous.done} / {previous.total}
          </Text>
        )}
      </View>

      {(branches.length > 0 || other.total > 0) && (
        <View style={styles.card}>
          <Text style={styles.label}>Dallara göre</Text>
          {branches.map((b) => (
            <Meter key={b.node.id} name={nameOf(b.node)} color={b.node.color} done={b.done} total={b.total} />
          ))}
          {other.total > 0 && <Meter name="Bir ana dala bağlı olmayanlar" color={colors.muted} done={other.done} total={other.total} />}
        </View>
      )}

      {most.length > 0 && (
        <Finding title={most.length === 1 ? 'En çok görev tamamladığın dal' : 'En çok görev tamamladığın dallar'}>
          <Names items={most} figure={(b) => `${b.done} görev`} />
        </Finding>
      )}
      {behind.length > 0 && (
        <Finding title={behind.length === 1 ? 'Planının yarısından azını yaptığın dal' : 'Planının yarısından azını yaptığın dallar'}>
          <Names items={behind} figure={(b) => `${b.done} / ${b.total}`} />
        </Finding>
      )}
      {unplanned.length > 0 && (
        <Finding title={unplanned.length === 1 ? 'Bu hafta planı olmayan dal' : 'Bu hafta planı olmayan dallar'}>
          <View style={styles.chips}>
            {unplanned.map((n) =>
              onPlan ? (
                <Pressable key={n.id} style={styles.chip} onPress={() => onPlan(n.id)} accessibilityLabel={`${n.title} dalına görev ekle`}>
                  <Text style={styles.chipText}>
                    {nameOf(n)} <Text style={styles.plus}>+</Text>
                  </Text>
                </Pressable>
              ) : (
                <View key={n.id} style={styles.chip}>
                  <Text style={styles.chipText}>{nameOf(n)}</Text>
                </View>
              ),
            )}
          </View>
          {onPlan && <Text style={styles.note}>Görev eklemek için dala dokun.</Text>}
        </Finding>
      )}
      {met.length > 0 && (
        <Finding title="Görüştüğün kişiler">
          <Text style={styles.text}>{met.map((p) => p.name).join(', ')}</Text>
        </Finding>
      )}
    </ScrollView>
  );
}

/** Dalın adı, sayısı ve altında planın ne kadarının yapıldığını gösteren çubuk. */
function Meter({ name, color, done, total }: { name: string; color: string; done: number; total: number }) {
  return (
    <View style={styles.meter} accessible accessibilityLabel={`${name}: ${total} görevden ${done} tanesi tamamlandı`}>
      <View style={styles.meterHead}>
        <Text style={styles.text} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.figure}>
          {done} / {total}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: color + '2E' }]}>
        <View style={[styles.fill, { backgroundColor: color, width: `${(done / total) * 100}%` }]} />
      </View>
    </View>
  );
}

function Finding({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{title}</Text>
      {children}
    </View>
  );
}

function Names({ items, figure }: { items: BranchTally[]; figure: (b: BranchTally) => string }) {
  return items.map((b) => (
    <View key={b.node.id} style={styles.nameRow}>
      <Text style={styles.text}>{nameOf(b.node)}</Text>
      <Text style={styles.figure}>{figure(b)}</Text>
    </View>
  ));
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingBottom: 32, gap: 10 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 48 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 8 },
  label: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  big: { fontSize: 48, lineHeight: 54, fontWeight: '700', color: colors.text },
  of: { fontSize: 24, fontWeight: '500', color: colors.muted },
  note: { color: colors.muted, fontSize: 13 },
  text: { fontSize: 16, color: colors.text, flexShrink: 1 },
  figure: { fontSize: 15, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
  meter: { gap: 6, paddingVertical: 4 },
  meterHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  track: { height: 10, borderTopRightRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.bg, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 15, color: colors.text },
  plus: { color: colors.primary, fontWeight: '700' },
});
