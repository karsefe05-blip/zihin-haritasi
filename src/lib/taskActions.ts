import type { SQLiteDatabase } from 'expo-sqlite';
import { Alert } from 'react-native';
import { addTask, deleteTask, updateTask } from '../db/db';
import { cancelTaskReminders, ensurePermission, scheduleTaskReminders } from './notifications';
import type { Task } from './types';

/** Yeni görevi ya da düzenlenen görevi kaydeder ve hatırlatıcılarını kurar. */
export async function saveTask(db: SQLiteDatabase, task: Omit<Task, 'id'> & { id?: number }): Promise<void> {
  let saved: Task;
  if (task.id !== undefined) {
    saved = task as Task;
    await updateTask(db, saved);
  } else {
    const id = await addTask(db, task);
    saved = { ...task, id };
  }

  if (saved.remindAt && !(await ensurePermission())) {
    Alert.alert('Bildirim izni yok', 'Hatırlatıcılar için Ayarlar > Expo Go > Bildirimler kısmından izin verebilirsin.');
  }
  await scheduleTaskReminders(saved);
}

export async function removeTask(db: SQLiteDatabase, taskId: number): Promise<void> {
  await cancelTaskReminders(taskId);
  await deleteTask(db, taskId);
}
