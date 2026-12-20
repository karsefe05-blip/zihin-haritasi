import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { getCompletions, getLinks, getNodes, getTasks, setCompleted } from '../db/db';
import { syncReminders } from '../lib/notifications';
import { doneKey } from '../lib/recurrence';
import type { MapLink, MapNode, Task } from '../lib/types';

/** Düğümleri, çağrışım oklarını, görevleri ve [from, to] aralığındaki tamamlananları yükler; sekmeye her dönüşte tazeler. */
export function useAppData(from: string, to: string) {
  const db = useSQLiteContext();
  const [nodes, setNodes] = useState<MapNode[]>([]);
  const [links, setLinks] = useState<MapLink[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());

  const reload = useCallback(async () => {
    const [n, l, t, d] = await Promise.all([getNodes(db), getLinks(db), getTasks(db), getCompletions(db, from, to)]);
    setNodes(n);
    setLinks(l);
    setTasks(t);
    setDone(d);
  }, [db, from, to]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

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

  return { db, nodes, links, tasks, done, reload, toggle };
}
