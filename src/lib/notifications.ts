import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Alert } from 'react-native';
import { getCompletions, getContacts, getPeople, getTasks } from '../db/db';
import { addDays, toKey } from './dates';
import { personReminders } from './people';
import { doneKey, occursOn } from './recurrence';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Kaç günlük görev bildiriminin önceden kurulacağı. Uygulama her açıldığında pencere ileri kayar. */
const HORIZON_DAYS = 7;
/** iOS en fazla 64 bekleyen bildirim tutar; biraz pay bırakıyoruz. */
const MAX_PENDING = 60;

export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** İzin ister; verilmediyse nereden açılacağını söyler. */
export async function ensurePermissionOrWarn(): Promise<void> {
  if (await ensurePermission()) return;
  Alert.alert('Bildirim izni yok', 'Hatırlatıcılar için Ayarlar > Expo Go > Bildirimler kısmından izin verebilirsin.');
}

let running: Promise<void> = Promise.resolve();

/**
 * Tüm hatırlatıcıları baştan kurar: önümüzdeki günlerde görevin olduğu her gün için,
 * o gün henüz tamamlanmamışsa tek seferlik bir bildirim.
 *
 * Eskiden "her gün" görevler iOS'un tekrarlayan bildirimiyle kuruluyordu; o yüzden görev
 * erken tamamlansa bile bildirim yine geliyordu. Artık her gün ayrı bildirim olduğu için
 * tamamlanan günün bildirimi silinebiliyor.
 *
 * Kişiler için de görüşme zamanı geldiğinde bildirim kurulur (bkz. personReminders).
 *
 * Görev ya da kişi kaydedildiğinde, silindiğinde, tamamlandığında ve uygulama açıldığında çağrılır.
 * Çağrılar sıraya konur, böylece aynı anda iki kurulum birbirini bozmaz.
 */
export function syncReminders(db: SQLiteDatabase): Promise<void> {
  running = running.then(() => doSync(db)).catch((e) => console.warn('Hatırlatıcılar kurulamadı', e));
  return running;
}

async function doSync(db: SQLiteDatabase): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;

  const today = new Date();
  const days = Array.from({ length: HORIZON_DAYS }, (_, i) => addDays(today, i));
  const [tasks, done, people, contacts] = await Promise.all([
    getTasks(db),
    getCompletions(db, toKey(days[0]), toKey(days[days.length - 1])),
    getPeople(db),
    getContacts(db),
  ]);

  const pending: { date: Date; title: string; body: string; data: Record<string, number> }[] = [];
  for (const task of tasks) {
    if (!task.remindAt) continue;
    const [hour, minute] = task.remindAt.split(':').map(Number);
    for (const day of days) {
      const key = toKey(day);
      if (!occursOn(task, key) || done.has(doneKey(task.id, key))) continue;
      const date = new Date(day);
      date.setHours(hour, minute, 0, 0);
      if (date.getTime() <= Date.now()) continue;
      pending.push({ date, title: task.title, body: 'Zamanı geldi', data: { taskId: task.id } });
    }
  }
  for (const person of people) {
    for (const r of personReminders(person, contacts.get(person.id), today)) {
      pending.push({ ...r, data: { personId: person.id } });
    }
  }

  pending.sort((a, b) => a.date.getTime() - b.date.getTime());
  for (const p of pending.slice(0, MAX_PENDING)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, data: p.data },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.date },
    });
  }
}
