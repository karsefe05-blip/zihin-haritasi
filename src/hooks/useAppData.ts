import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { getCompletions, getNodes, getTasks, setCompleted } from '../db/db';
import { doneKey } from '../lib/recurrence';
import type { MapNode, Task } from '../lib/types';

/** Düğümleri, görevleri ve [from, to] aralığındaki tamamlananları yükler; sekmeye her dönüşte tazeler. */
export function useAppData(from: string, to: string) {
  const db = useSQLiteContext();
  const [nodes, setNodes] = useState<MapNode[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());

  const reload = useCallback(async () => {
    const [n, t, d] = await Promise.all([getNodes(db), getTasks(db), getCompletions(db, from, to)]);
    setNodes(n);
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
    },
    [db, done],
  );

  return { db, nodes, tasks, done, reload, toggle };
}
