import { doneKey, occursOn } from './recurrence';
import type { MapNode, Task } from './types';

/** Düğümün kendisi ve altındaki tüm dalların id'leri. */
export function subtreeIds(rootId: number, nodes: MapNode[]): Set<number> {
  const ids = new Set([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of nodes) {
      if (n.parentId !== null && ids.has(n.parentId) && !ids.has(n.id)) {
        ids.add(n.id);
        grew = true;
      }
    }
  }
  return ids;
}

/** Verilen günlerde, düğüme (ve alt dallarına) bağlı görevlerden kaçı yapıldı. */
export function nodeProgress(
  nodeId: number,
  nodes: MapNode[],
  tasks: Task[],
  done: Set<string>,
  days: string[],
): { done: number; total: number } {
  const ids = subtreeIds(nodeId, nodes);
  let total = 0;
  let completed = 0;
  for (const t of tasks) {
    if (t.nodeId === null || !ids.has(t.nodeId)) continue;
    for (const d of days) {
      if (!occursOn(t, d)) continue;
      total++;
      if (done.has(doneKey(t.id, d))) completed++;
    }
  }
  return { done: completed, total };
}
