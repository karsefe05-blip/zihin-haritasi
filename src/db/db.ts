import type { SQLiteDatabase } from 'expo-sqlite';
import { doneKey } from '../lib/recurrence';
import type { Contacts, MapLink, MapNode, Person, Repeat, Task } from '../lib/types';

/** Uygulama açılışında çalışır; şema sürümünü PRAGMA user_version ile tutar. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE nodes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        parent_id INTEGER REFERENCES nodes(id) ON DELETE CASCADE,
        x REAL NOT NULL,
        y REAL NOT NULL,
        color TEXT NOT NULL
      );
      CREATE TABLE tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        node_id INTEGER REFERENCES nodes(id) ON DELETE SET NULL,
        start_date TEXT NOT NULL,
        repeat TEXT NOT NULL DEFAULT 'none',
        weekdays INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE completions (
        task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        PRIMARY KEY (task_id, date)
      );
      INSERT INTO nodes (title, parent_id, x, y, color) VALUES ('Hayatım', NULL, 180, 220, '#5B6CFF');
      PRAGMA user_version = 1;
    `);
  }

  if (version < 2) {
    await db.execAsync(`
      ALTER TABLE tasks ADD COLUMN remind_at TEXT;
      PRAGMA user_version = 2;
    `);
  }

  if (version < 3) {
    await db.execAsync(`
      ALTER TABLE nodes ADD COLUMN icon TEXT;
      UPDATE nodes SET icon = '🧠' WHERE parent_id IS NULL;
      CREATE TABLE links (
        from_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        to_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        PRIMARY KEY (from_id, to_id)
      );
      PRAGMA user_version = 3;
    `);
  }

  if (version < 4) {
    await db.withTransactionAsync(() =>
      db.execAsync(`
        CREATE TABLE people (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          node_id INTEGER REFERENCES nodes(id) ON DELETE SET NULL,
          interval_days INTEGER NOT NULL
        );
        CREATE TABLE contacts (
          person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
          date TEXT NOT NULL,
          PRIMARY KEY (person_id, date)
        );
        PRAGMA user_version = 4;
      `),
    );
  }
}

type NodeRow = {
  id: number;
  title: string;
  parent_id: number | null;
  x: number;
  y: number;
  color: string;
  icon: string | null;
};
type TaskRow = {
  id: number;
  title: string;
  node_id: number | null;
  start_date: string;
  repeat: Repeat;
  weekdays: number;
  remind_at: string | null;
};

export async function getNodes(db: SQLiteDatabase): Promise<MapNode[]> {
  const rows = await db.getAllAsync<NodeRow>('SELECT * FROM nodes ORDER BY id');
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    parentId: r.parent_id,
    x: r.x,
    y: r.y,
    color: r.color,
    icon: r.icon,
  }));
}

export async function addNode(db: SQLiteDatabase, node: Omit<MapNode, 'id'>): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO nodes (title, parent_id, x, y, color, icon) VALUES (?, ?, ?, ?, ?, ?)',
    node.title, node.parentId, node.x, node.y, node.color, node.icon,
  );
  return res.lastInsertRowId;
}

export async function moveNode(db: SQLiteDatabase, id: number, x: number, y: number): Promise<void> {
  await db.runAsync('UPDATE nodes SET x = ?, y = ? WHERE id = ?', x, y, id);
}

export async function renameNode(db: SQLiteDatabase, id: number, title: string): Promise<void> {
  await db.runAsync('UPDATE nodes SET title = ? WHERE id = ?', title, id);
}

export async function setNodeIcon(db: SQLiteDatabase, id: number, icon: string | null): Promise<void> {
  await db.runAsync('UPDATE nodes SET icon = ? WHERE id = ?', icon, id);
}

/** Rengi dala ve altındaki bütün dallara verir: Buzan'da alt dallar ana dalın rengini taşır. */
export async function setBranchColor(db: SQLiteDatabase, id: number, color: string): Promise<void> {
  await db.runAsync(
    `WITH RECURSIVE sub(id) AS (
       SELECT ? UNION SELECT n.id FROM nodes n JOIN sub ON n.parent_id = sub.id
     )
     UPDATE nodes SET color = ? WHERE id IN (SELECT id FROM sub)`,
    id, color,
  );
}

export async function getLinks(db: SQLiteDatabase): Promise<MapLink[]> {
  const rows = await db.getAllAsync<{ from_id: number; to_id: number }>('SELECT from_id, to_id FROM links');
  return rows.map((r) => ({ fromId: r.from_id, toId: r.to_id }));
}

/** İki dal arasında ok yoksa ekler, varsa (hangi yönde olursa olsun) kaldırır. true = eklendi. */
export async function toggleLink(db: SQLiteDatabase, fromId: number, toId: number): Promise<boolean> {
  const res = await db.runAsync(
    'DELETE FROM links WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)',
    fromId, toId, toId, fromId,
  );
  if (res.changes > 0) return false;
  await db.runAsync('INSERT INTO links (from_id, to_id) VALUES (?, ?)', fromId, toId);
  return true;
}

/** Alt dallar da silinir; bağlı görevler ve kişiler kalır ama bağlantısız olur. */
export async function deleteNode(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM nodes WHERE id = ? AND parent_id IS NOT NULL', id);
}

export async function getTasks(db: SQLiteDatabase): Promise<Task[]> {
  const rows = await db.getAllAsync<TaskRow>('SELECT * FROM tasks ORDER BY id');
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    nodeId: r.node_id,
    startDate: r.start_date,
    repeat: r.repeat,
    weekdays: r.weekdays,
    remindAt: r.remind_at,
  }));
}

export async function addTask(db: SQLiteDatabase, task: Omit<Task, 'id'>): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO tasks (title, node_id, start_date, repeat, weekdays, remind_at) VALUES (?, ?, ?, ?, ?, ?)',
    task.title, task.nodeId, task.startDate, task.repeat, task.weekdays, task.remindAt,
  );
  return res.lastInsertRowId;
}

export async function updateTask(db: SQLiteDatabase, task: Task): Promise<void> {
  await db.runAsync(
    'UPDATE tasks SET title = ?, node_id = ?, start_date = ?, repeat = ?, weekdays = ?, remind_at = ? WHERE id = ?',
    task.title, task.nodeId, task.startDate, task.repeat, task.weekdays, task.remindAt, task.id,
  );
}

export async function deleteTask(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM tasks WHERE id = ?', id);
}

/** [from, to] aralığındaki tamamlanmış görev-gün çiftleri. */
export async function getCompletions(db: SQLiteDatabase, from: string, to: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ task_id: number; date: string }>(
    'SELECT task_id, date FROM completions WHERE date BETWEEN ? AND ?', from, to,
  );
  return new Set(rows.map((r) => doneKey(r.task_id, r.date)));
}

export async function setCompleted(db: SQLiteDatabase, taskId: number, date: string, done: boolean): Promise<void> {
  if (done) {
    await db.runAsync('INSERT OR IGNORE INTO completions (task_id, date) VALUES (?, ?)', taskId, date);
  } else {
    await db.runAsync('DELETE FROM completions WHERE task_id = ? AND date = ?', taskId, date);
  }
}

export async function getPeople(db: SQLiteDatabase): Promise<Person[]> {
  const rows = await db.getAllAsync<{ id: number; name: string; node_id: number | null; interval_days: number }>(
    'SELECT * FROM people ORDER BY id',
  );
  return rows.map((r) => ({ id: r.id, name: r.name, nodeId: r.node_id, intervalDays: r.interval_days }));
}

export async function addPerson(db: SQLiteDatabase, person: Omit<Person, 'id'>): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO people (name, node_id, interval_days) VALUES (?, ?, ?)',
    person.name, person.nodeId, person.intervalDays,
  );
  return res.lastInsertRowId;
}

export async function updatePerson(db: SQLiteDatabase, person: Person): Promise<void> {
  await db.runAsync(
    'UPDATE people SET name = ?, node_id = ?, interval_days = ? WHERE id = ?',
    person.name, person.nodeId, person.intervalDays, person.id,
  );
}

/** Kişinin görüşme kayıtları da silinir. */
export async function deletePerson(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM people WHERE id = ?', id);
}

export async function getContacts(db: SQLiteDatabase): Promise<Contacts> {
  const rows = await db.getAllAsync<{ person_id: number; date: string }>(
    'SELECT person_id, date FROM contacts ORDER BY date',
  );
  const out: Contacts = new Map();
  for (const r of rows) {
    const list = out.get(r.person_id);
    if (list) list.push(r.date);
    else out.set(r.person_id, [r.date]);
  }
  return out;
}

export async function setContact(db: SQLiteDatabase, personId: number, date: string, met: boolean): Promise<void> {
  if (met) {
    await db.runAsync('INSERT OR IGNORE INTO contacts (person_id, date) VALUES (?, ?)', personId, date);
  } else {
    await db.runAsync('DELETE FROM contacts WHERE person_id = ? AND date = ?', personId, date);
  }
}

/** Son görüşme tarihini düzeltir: daha sonraki kayıtlar yanlış sayılıp silinir, önceki geçmiş kalır. */
export async function setLastContact(db: SQLiteDatabase, personId: number, date: string): Promise<void> {
  await db.runAsync('DELETE FROM contacts WHERE person_id = ? AND date > ?', personId, date);
  await setContact(db, personId, date, true);
}
