import type { SQLiteDatabase } from 'expo-sqlite';
import { Alert } from 'react-native';
import { addTask, deleteTask, updateTask } from '../db/db';
import { ensurePermission, syncReminders } from './notifications';
import type { Task } from './types';

/** Yeni görevi ya da düzenlenen görevi kaydeder ve hatırlatıcıları yeniden kurar. */
export async function saveTask(db: SQLiteDatabase, task: Omit<Task, 'id'> & { id?: number }): Promise<void> {
  if (task.id !== undefined) {
    await updateTask(db, task as Task);
  } else {
    await addTask(db, task);
  }

  if (task.remindAt && !(await ensurePermission())) {
    Alert.alert('Bildirim izni yok', 'Hatırlatıcılar için Ayarlar > Expo Go > Bildirimler kısmından izin verebilirsin.');
  }
  await syncReminders(db);
}

export async function removeTask(db: SQLiteDatabase, taskId: number): Promise<void> {
  await deleteTask(db, taskId);
  await syncReminders(db);
}
