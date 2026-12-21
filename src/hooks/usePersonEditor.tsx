import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';
import { PersonModal } from '../components/PersonModal';
import { removePerson, savePerson } from '../lib/personActions';
import type { Contacts, MapNode, Person } from '../lib/types';

type EditorState = { nodeId: number | null; person: Person | null } | null;

/** Kişi ekleme/düzenleme ekranını yönetir; useTaskEditor'ın kişiler için olanı. */
export function usePersonEditor(db: SQLiteDatabase, nodes: MapNode[], contacts: Contacts, onChanged: () => void) {
  const [state, setState] = useState<EditorState>(null);
  const dates = state?.person ? contacts.get(state.person.id) : undefined;

  const personEditor = (
    <PersonModal
      visible={state !== null}
      nodes={nodes}
      initialNodeId={state?.nodeId ?? null}
      person={state?.person ?? null}
      last={dates?.[dates.length - 1] ?? null}
      onClose={() => setState(null)}
      onSave={async (person, lastContact) => {
        setState(null);
        await savePerson(db, person, lastContact);
        onChanged();
      }}
      onDelete={async (id) => {
        setState(null);
        await removePerson(db, id);
        onChanged();
      }}
    />
  );

  return {
    personEditor,
    openNewPerson: (nodeId: number | null = null) => setState({ nodeId, person: null }),
    openEditPerson: (person: Person) => setState({ nodeId: person.nodeId, person }),
  };
}
