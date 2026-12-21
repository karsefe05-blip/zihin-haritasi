import { addDays, daysBetween, fromKey, toKey } from './dates';
import type { Person } from './types';

/** Görüşme sıklığı seçenekleri. */
export const INTERVALS = [
  { days: 7, label: '1 hafta', phrase: 'haftada bir' },
  { days: 14, label: '2 hafta', phrase: '2 haftada bir' },
  { days: 30, label: '1 ay', phrase: 'ayda bir' },
  { days: 90, label: '3 ay', phrase: '3 ayda bir' },
];

/** Zamanı gelen kişi için bildirimin saati. */
export const REMIND_HOUR = 18;
/** Görüşülmediyse bildirim kaç günde bir tekrarlanır ve en çok kaç tanesi önceden kurulur. */
const REMIND_EVERY = 3;
const REMIND_COUNT = 3;

export type PersonStatus = {
  /** Son görüşülen gün. Hiç kayıt yoksa null. */
  last: string | null;
  /** Görüşme zamanının geldiği gün. */
  dueOn: string;
  /** O güne kaç gün kaldığı; 0 ya da eksiyse zamanı gelmiştir. */
  daysLeft: number;
  due: boolean;
  metToday: boolean;
  /** Bugün görüşüldü ve görüşmeden önce zamanı gelmişti (Bugün ekranında ✓ ile kalsın diye). */
  justMet: boolean;
};

/** @param dates görüşülen günler, eskiden yeniye */
export function personStatus(person: Person, dates: string[] | undefined, today: string): PersonStatus {
  const list = dates ?? [];
  const last = list.length > 0 ? list[list.length - 1] : null;
  // Hiç görüşme kaydı yoksa zamanı gelmiş sayılır.
  const dueAfter = (from: string | null) => (from ? toKey(addDays(fromKey(from), person.intervalDays)) : today);
  const dueOn = dueAfter(last);
  const daysLeft = daysBetween(today, dueOn);
  const metToday = last === today;
  const before = list.length > 1 ? list[list.length - 2] : null;
  return {
    last,
    dueOn,
    daysLeft,
    due: daysLeft <= 0,
    metToday,
    justMet: metToday && before !== null && dueAfter(before) <= today,
  };
}

export function intervalPhrase(days: number): string {
  return INTERVALS.find((i) => i.days === days)?.phrase ?? `${days} günde bir`;
}

/**
 * Son görüşmenin üstünden geçen süre: "bugün", "19 gün önce", "6 hafta önce", "3 ay önce".
 * Bir aya kadar gün yazılır ki yanındaki "5 gün gecikti" ile tutsun.
 */
export function describeAgo(days: number): string {
  if (days <= 0) return 'bugün';
  if (days === 1) return 'dün';
  if (days <= 30) return `${days} gün önce`;
  if (days < 60) return `${Math.floor(days / 7)} hafta önce`;
  return `${Math.floor(days / 30)} ay önce`;
}

export function describeDue(s: PersonStatus): string {
  if (s.last === null) return 'Görüşme zamanı';
  if (s.daysLeft < 0) return `${-s.daysLeft} gün gecikti`;
  if (s.daysLeft === 0) return 'Görüşme günü bugün';
  if (s.daysLeft === 1) return 'Sıradaki yarın';
  return `Sıradaki ${s.daysLeft} gün sonra`;
}

/** "2 haftadır görüşmediniz" gibi bildirim metni. */
function reminderBody(last: string | null, on: string): string {
  if (!last) return 'Görüşme zamanı geldi';
  const n = daysBetween(last, on);
  const span = n % 30 === 0 ? `${n / 30} aydır` : n % 7 === 0 ? `${n / 7} haftadır` : `${n} gündür`;
  return `${span} görüşmediniz`;
}

/**
 * Kişi için kurulacak bildirimler: zamanı geldiği gün, görüşülmediyse birkaç gün arayla yeniden.
 * Görevlerin aksine 7 günlük pencereye bağlı değildir; uygulama uzun süre açılmasa da gelir.
 */
export function personReminders(
  person: Person,
  dates: string[] | undefined,
  now: Date,
): { date: Date; title: string; body: string }[] {
  const s = personStatus(person, dates, toKey(now));
  const out: { date: Date; title: string; body: string }[] = [];
  for (let k = 0; out.length < REMIND_COUNT; k++) {
    const date = addDays(fromKey(s.dueOn), k * REMIND_EVERY);
    date.setHours(REMIND_HOUR, 0, 0, 0);
    if (date.getTime() <= now.getTime()) continue;
    out.push({ date, title: `${person.name} aranacak`, body: reminderBody(s.last, toKey(date)) });
  }
  return out;
}
