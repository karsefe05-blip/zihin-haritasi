export const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const DAY_NAMES_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Yerel saate göre YYYY-MM-DD. */
export function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

/** a'dan b'ye kaç gün olduğu (b daha önceyse eksi). */
export function daysBetween(a: string, b: string): number {
  // Yaz saati geçişinde gün 23 ya da 25 saat olabilir; yuvarlamak bunu düzeltir.
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
}

/** 0 = Pazartesi … 6 = Pazar */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function startOfWeek(d: Date): Date {
  return addDays(d, -weekdayIndex(d));
}

export function weekKeys(weekStart: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => toKey(addDays(weekStart, i)));
}

export function formatLong(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${DAY_NAMES_LONG[weekdayIndex(d)]}`;
}

export function formatShort(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
