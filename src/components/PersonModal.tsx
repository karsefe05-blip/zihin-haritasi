import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { fromKey, toKey } from '../lib/dates';
import { INTERVALS, REMIND_HOUR } from '../lib/people';
import type { MapNode, Person } from '../lib/types';
import { BranchChips } from './BranchChips';
import { form } from './formStyles';
import { Segment } from './Segment';

type Props = {
  visible: boolean;
  nodes: MapNode[];
  initialNodeId: number | null;
  /** Verilirse ekran düzenleme modunda açılır. */
  person: Person | null;
  /** Düzenlenen kişiyle son görüşülen gün; kayıt yoksa null. */
  last: string | null;
  onClose: () => void;
  /** lastContact null ise görüşme kaydı değişmemiştir. */
  onSave: (person: Omit<Person, 'id'> & { id?: number }, lastContact: string | null) => void;
  onDelete: (personId: number) => void;
};

export function PersonModal({ visible, nodes, initialNodeId, person, last, onClose, onSave, onDelete }: Props) {
  const [name, setName] = useState('');
  const [intervalDays, setIntervalDays] = useState(14);
  const [nodeId, setNodeId] = useState<number | null>(initialNodeId);
  const [knowsLast, setKnowsLast] = useState(true);
  const [lastDay, setLastDay] = useState(toKey(new Date()));

  useEffect(() => {
    if (!visible) return;
    setName(person?.name ?? '');
    setIntervalDays(person?.intervalDays ?? 14);
    setNodeId(person ? person.nodeId : initialNodeId);
    setKnowsLast(person === null || last !== null);
    setLastDay(last ?? toKey(new Date()));
  }, [visible, person, last, initialNodeId]);

  const canSave = name.trim().length > 0;
  const save = () => {
    if (!canSave) return;
    onSave(
      { id: person?.id, name: name.trim(), nodeId, intervalDays },
      knowsLast && lastDay !== last ? lastDay : null,
    );
  };
  const confirmDelete = () => {
    if (!person) return;
    Alert.alert('Kişiyi sil', `"${person.name}" ve görüşme kayıtları silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => onDelete(person.id) },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={form.container}>
        <View style={form.header}>
          <Pressable onPress={onClose}>
            <Text style={form.link}>Vazgeç</Text>
          </Pressable>
          <Text style={form.headerTitle}>{person ? 'Kişiyi düzenle' : 'Yeni kişi'}</Text>
          <Pressable onPress={save} disabled={!canSave}>
            <Text style={[form.link, form.bold, !canSave && form.disabled]}>{person ? 'Kaydet' : 'Ekle'}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={form.content} keyboardShouldPersistTaps="handled">
          <TextInput
            style={form.input}
            placeholder="Kişinin adı"
            value={name}
            onChangeText={setName}
            autoFocus={!person}
            returnKeyType="done"
          />

          <Text style={form.label}>En geç ne kadar arayla görüşmek istiyorsun?</Text>
          <Segment
            options={INTERVALS.map((i) => ({ value: i.days, label: i.label }))}
            value={intervalDays}
            onChange={setIntervalDays}
          />
          <Text style={form.hint}>Zamanı gelince saat {REMIND_HOUR}:00 için bildirim kurulur.</Text>

          <Text style={form.label}>Son görüşme</Text>
          {last === null && (
            <View style={form.row}>
              <Text style={form.rowText}>Tarihini biliyorum</Text>
              <Switch value={knowsLast} onValueChange={setKnowsLast} />
            </View>
          )}
          {knowsLast ? (
            <View style={form.row}>
              <Text style={form.rowText}>Tarih</Text>
              <DateTimePicker
                value={fromKey(lastDay)}
                mode="date"
                display="compact"
                locale="tr-TR"
                maximumDate={new Date()}
                onValueChange={(_, d) => setLastDay(toKey(d))}
              />
            </View>
          ) : (
            <Text style={form.hint}>Görüşme zamanı hemen gelmiş sayılır.</Text>
          )}

          <Text style={form.label}>Zihin haritasında bağlı olduğu dal</Text>
          <BranchChips nodes={nodes} value={nodeId} onChange={setNodeId} />

          {person && (
            <Pressable style={form.delete} onPress={confirmDelete}>
              <Text style={form.deleteText}>Kişiyi sil</Text>
            </Pressable>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
