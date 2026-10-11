import * as Notifications from 'expo-notifications';
import { fromKey } from './dates';
import type { Task } from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Göreve ait planlanmış tüm bildirimleri iptal eder. */
export async function cancelTaskReminders(taskId: number): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.taskId === taskId)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Görevin bildirimlerini baştan kurar. remindAt yoksa sadece eskileri siler. */
export async function scheduleTaskReminders(task: Task): Promise<void> {
  await cancelTaskReminders(task.id);
  if (!task.remindAt) return;

  const [hour, minute] = task.remindAt.split(':').map(Number);
  const content = { title: task.title, body: 'Zamanı geldi', data: { taskId: task.id } };

  if (task.repeat === 'none') {
    const date = fromKey(task.startDate);
    date.setHours(hour, minute, 0, 0);
    if (date.getTime() <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      content,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  } else if (task.repeat === 'daily') {
    await Notifications.scheduleNotificationAsync({
      content,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  } else {
    for (let i = 0; i < 7; i++) {
      if (!(task.weekdays & (1 << i))) continue;
      // Bizde 0 = Pazartesi; Expo'da 1 = Pazar, 2 = Pazartesi … 7 = Cumartesi.
      const weekday = ((i + 1) % 7) + 1;
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute },
      });
    }
  }
}
