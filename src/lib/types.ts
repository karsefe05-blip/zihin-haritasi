export type Repeat = 'none' | 'daily' | 'weekly';

/** Zihin haritasındaki bir düğüm: bir alan ya da hedef (ör. Sağlık → Spor). */
export interface MapNode {
  id: number;
  title: string;
  parentId: number | null;
  x: number;
  y: number;
  color: string;
  /** Dalın simgesi (emoji). Buzan: haritanın her yerinde görsel kullan. */
  icon: string | null;
}

/** İki dal arasındaki çağrışım oku (Buzan: dallar arası bağlantıları oklarla göster). */
export interface MapLink {
  fromId: number;
  toId: number;
}

/** Bir görev. Tek seferlik ya da tekrar eden olabilir, isteğe bağlı olarak bir düğüme bağlıdır. */
export interface Task {
  id: number;
  title: string;
  nodeId: number | null;
  /** YYYY-MM-DD. Tek seferlik görevin günü, tekrar edenlerin başlangıcı. */
  startDate: string;
  repeat: Repeat;
  /** Haftalık tekrar için gün maskesi: bit 0 = Pazartesi … bit 6 = Pazar. */
  weekdays: number;
  /** HH:MM, görevin olduğu günlerde bu saatte bildirim gelir. Yoksa null. */
  remindAt: string | null;
}
