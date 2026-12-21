import type { SQLiteDatabase } from 'expo-sqlite';
import { addPerson, deletePerson, setLastContact, updatePerson } from '../db/db';
import { ensurePermissionOrWarn, syncReminders } from './notifications';
import type { Person } from './types';

/**
 * Yeni kişiyi ya da düzenlenen kişiyi kaydeder ve hatırlatıcıları yeniden kurar.
 * @param lastContact son görüşme tarihi; null ise görüşme kaydına dokunulmaz
 */
export async function savePerson(
  db: SQLiteDatabase,
  person: Omit<Person, 'id'> & { id?: number },
  lastContact: string | null,
): Promise<void> {
  let id = person.id;
  if (id !== undefined) await updatePerson(db, person as Person);
  else id = await addPerson(db, person);
  if (lastContact) await setLastContact(db, id, lastContact);

  await ensurePermissionOrWarn();
  await syncReminders(db);
}

export async function removePerson(db: SQLiteDatabase, personId: number): Promise<void> {
  await deletePerson(db, personId);
  await syncReminders(db);
}
