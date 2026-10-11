import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';
import { TaskModal } from '../components/TaskModal';
import { removeTask, saveTask } from '../lib/taskActions';
import type { MapNode, Task } from '../lib/types';

type EditorState = { date: string; nodeId: number | null; task: Task | null } | null;

/** Görev ekleme/düzenleme ekranını yönetir; ekranlar sadece open* çağırıp `editor`'ı render eder. */
export function useTaskEditor(db: SQLiteDatabase, nodes: MapNode[], onChanged: () => void) {
  const [state, setState] = useState<EditorState>(null);

  const editor = (
    <TaskModal
      visible={state !== null}
      date={state?.date ?? ''}
      nodes={nodes}
      initialNodeId={state?.nodeId ?? null}
      task={state?.task ?? null}
      onClose={() => setState(null)}
      onSave={async (task) => {
        setState(null);
        await saveTask(db, task);
        onChanged();
      }}
      onDelete={async (id) => {
        setState(null);
        await removeTask(db, id);
        onChanged();
      }}
    />
  );

  return {
    editor,
    openNew: (date: string, nodeId: number | null = null) => setState({ date, nodeId, task: null }),
    openEdit: (task: Task) => setState({ date: task.startDate, nodeId: task.nodeId, task }),
  };
}
