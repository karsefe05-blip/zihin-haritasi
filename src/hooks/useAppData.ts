import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  getCompletions,
  getContacts,
  getLinks,
  getNodes,
  getPeople,
  getTasks,
  setCompleted,
  setContact,
} from '../db/db';
import { syncReminders } from '../lib/notifications';
import { doneKey } from '../lib/recurrence';
import type { Contacts, MapLink, MapNode, Person, Task } from '../lib/types';

/**
 * Düğümleri, çağrışım oklarını, görevleri, kişileri ve [from, to] aralığındaki tamamlananları yükler.
 * Sekmeye her dönüşte ve uygulama arka plandan her dönüşte tazeler.
 */
export function useAppData(from: string, to: string) {
  const db = useSQLiteContext();
  const [nodes, setNodes] = useState<MapNode[]>([]);
  const [links, setLinks] = useState<MapLink[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [people, setPeople] = useState<Person[]>([]);
  const [contacts, setContacts] = useState<Contacts>(new Map());

  const reload = useCallback(async () => {
    const [n, l, t, d, p, c] = await Promise.all([
      getNodes(db),
      getLinks(db),
      getTasks(db),
      getCompletions(db, from, to),
      getPeople(db),
      getContacts(db),
    ]);
    setNodes(n);
    setLinks(l);
    setTasks(t);
    setDone(d);
    setPeople(p);
    setContacts(c);
  }, [db, from, to]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  // iOS uygulamayı günlerce arka planda tutabilir. Dönünce ekran yeniden çizilsin ki "bugün" güncel olsun.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => sub.remove();
  }, [reload]);

  const toggle = useCallback(
    async (taskId: number, date: string) => {
      const key = doneKey(taskId, date);
      const next = !done.has(key);
      setDone((prev) => {
        const s = new Set(prev);
        if (next) s.add(key);
        else s.delete(key);
        return s;
      });
      await setCompleted(db, taskId, date, next);
      // Tamamlanan günün hatırlatıcısı silinsin, geri alınırsa yeniden kurulsun.
      syncReminders(db);
    },
    [db, done],
  );

  /** O gün kişiyle görüşüldü ya da (yanlışlıkla basıldıysa) görüşülmedi olarak işaretler. */
  const toggleContact = useCallback(
    async (personId: number, date: string) => {
      await setContact(db, personId, date, !contacts.get(personId)?.includes(date));
      setContacts(await getContacts(db));
      syncReminders(db);
    },
    [db, contacts],
  );

  return { db, nodes, links, tasks, done, people, contacts, reload, toggle, toggleContact };
}
