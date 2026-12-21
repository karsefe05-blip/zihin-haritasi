import { addDays, fromKey, toKey } from './dates';
import { subtreeIds } from './progress';
import { doneKey, occursOn } from './recurrence';
import type { Contacts, MapNode, Person, Task } from './types';

export type Tally = { done: number; total: number };
export type BranchTally = Tally & { node: MapNode };

export type WeekReview = {
  /** Sayıya giren günler: geçmiş haftada hepsi, bu haftada bugüne kadar, gelecek haftada hiçbiri. */
  days: string[];
  overall: Tally;
  /** Bir önceki haftanın aynı günleri; böylece yarım hafta tam haftayla karşılaştırılmaz. */
  previous: Tally;
  /** Planı olan ana dallar, tamamlama oranı yüksekten düşüğe. */
  branches: BranchTally[];
  /** Merkeze bağlı ya da hiçbir dala bağlı olmayan görevler. */
  other: Tally;
  /** En çok görev tamamlanan dal. Berabere kalan ikiden fazlaysa boş. */
  most: BranchTally[];
  /** Biten günlerde planının yarısından azı yapılan dallar. Bugün henüz bitmediği için sayılmaz. */
  behind: BranchTally[];
  /** Bütün hafta boyunca ne görevi ne de bağlı kişisi olan ana dallar. */
  unplanned: MapNode[];
  /** Hafta içinde görüşülen kişiler. */
  met: Person[];
};

function tally(tasks: Task[], days: string[], done: Set<string>): Tally {
  let total = 0;
  let completed = 0;
  for (const t of tasks) {
    for (const d of days) {
      if (!occursOn(t, d)) continue;
      total++;
      if (done.has(doneKey(t.id, d))) completed++;
    }
  }
  return { done: completed, total };
}

const rate = (t: Tally) => t.done / t.total;

/**
 * Haftanın dal dal özeti.
 * @param week haftanın 7 günü (YYYY-MM-DD)
 * @param done bu haftanın ve bir önceki haftanın tamamlananları
 */
export function reviewWeek(
  week: string[],
  today: string,
  nodes: MapNode[],
  tasks: Task[],
  done: Set<string>,
  people: Person[],
  contacts: Contacts,
): WeekReview {
  const days = week.filter((d) => d <= today);
  const finished = week.filter((d) => d < today);
  const previousDays = days.map((d) => toKey(addDays(fromKey(d), -7)));

  const root = nodes.find((n) => n.parentId === null);
  const main = nodes.filter((n) => root && n.parentId === root.id);

  const branches: BranchTally[] = [];
  const behind: BranchTally[] = [];
  const unplanned: MapNode[] = [];
  const inBranch = new Set<number>();
  for (const node of main) {
    const ids = subtreeIds(node.id, nodes);
    ids.forEach((id) => inBranch.add(id));
    const own = tasks.filter((t) => t.nodeId !== null && ids.has(t.nodeId));

    const soFar = tally(own, days, done);
    if (soFar.total > 0) branches.push({ node, ...soFar });

    const closed = tally(own, finished, done);
    if (closed.total > 0 && rate(closed) < 0.5) behind.push({ node, ...closed });

    const hasPerson = people.some((p) => p.nodeId !== null && ids.has(p.nodeId));
    if (tally(own, week, done).total === 0 && !hasPerson) unplanned.push(node);
  }
  branches.sort((a, b) => rate(b) - rate(a) || b.done - a.done);
  behind.sort((a, b) => rate(a) - rate(b));

  const best = Math.max(0, ...branches.map((b) => b.done));
  const leaders = best > 0 ? branches.filter((b) => b.done === best) : [];

  return {
    days,
    overall: tally(tasks, days, done),
    previous: tally(tasks, previousDays, done),
    branches,
    other: tally(tasks.filter((t) => t.nodeId === null || !inBranch.has(t.nodeId)), days, done),
    most: leaders.length <= 2 ? leaders : [],
    behind,
    unplanned,
    met: people.filter((p) => contacts.get(p.id)?.some((d) => d >= week[0] && d <= week[6])),
  };
}
