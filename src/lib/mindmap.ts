import type { MapNode } from './types';

/**
 * Zihin haritasının geometrisi. Tasarım Tony Buzan'ın zihin haritası kurallarına dayanır:
 * - merkezde bir görsel (simge + çok renkli halka),
 * - merkezden çıkan ana dallar kalın, dışa doğru inceliyor; çizgiler düz değil, kıvrımlı,
 * - her dalda tek anahtar kelime, kelime çizginin ÜSTÜNE yazılır ve çizgi kelime kadar uzundur,
 * - hiyerarşi yazı boyutuyla da gösterilir (merkeze yakın = büyük).
 */

export type Pt = { x: number; y: number };

/** Merkez görselin yarıçapı. */
export const ROOT_R = 46;

/** Derinliğe göre dalın başlangıç ve bitiş kalınlığı: [başlangıç, bitiş]. */
const WIDTHS: [number, number][] = [
  [0, 0],
  [14, 6],
  [4.5, 3],
  [3, 2],
  [2, 1.5],
];

const FONT_SIZES = [18, 18, 15, 13, 12];

export function fontSizeFor(depth: number): number {
  return FONT_SIZES[Math.min(depth, FONT_SIZES.length - 1)];
}

/** Yazının yaklaşık genişliği (ölçmeden; büyük harfler ve emojiler daha geniş sayılır). */
export function textWidth(text: string, font: number): number {
  let w = 0;
  for (const ch of Array.from(text)) {
    if (ch.codePointAt(0)! >= 0x1f000) w += font * 1.35;
    else w += ch === ch.toUpperCase() && ch !== ch.toLowerCase() ? font * 0.68 : font * 0.56;
  }
  return w;
}

/** Etiketin yaklaşık genişliği. Çizgi kelime kadar uzun olsun diye kullanılır. */
export function labelWidth(node: MapNode, depth: number): number {
  const f = fontSizeFor(depth);
  let w = textWidth(node.title, f);
  if (node.icon) w += f * 1.5;
  return Math.max(w + 10, 36);
}

export type NodeLayout = {
  node: MapNode;
  depth: number;
  /** Etiketin uzandığı yön: 1 = sağa, -1 = sola. */
  dir: 1 | -1;
  /** Etiket ve altındaki çizginin uzunluğu. */
  width: number;
  font: number;
  /** Dalın bittiği, kelimenin başladığı nokta (düğümün kayıtlı x, y'si). */
  start: Pt;
  /** Kelimenin bittiği nokta; alt dallar buradan çıkar. */
  end: Pt;
  /** Dalın çıktığı nokta (üst dalın ucu ya da merkez halkanın kenarı). Kökte null. */
  from: Pt | null;
  w0: number;
  w1: number;
};

/** Her düğümün ekrandaki yerleşimini hesaplar (dünya koordinatlarında). */
export function layoutMap(nodes: MapNode[]): Map<number, NodeLayout> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = new Map<number, NodeLayout>();

  const visit = (n: MapNode, guard: number): NodeLayout => {
    const done = out.get(n.id);
    if (done) return done;
    const parent = n.parentId !== null ? byId.get(n.parentId) : undefined;

    if (!parent || guard > 50) {
      const l: NodeLayout = {
        node: n, depth: 0, dir: 1, width: 0, font: 0,
        start: { x: n.x, y: n.y }, end: { x: n.x, y: n.y }, from: null, w0: 0, w1: 0,
      };
      out.set(n.id, l);
      return l;
    }

    const p = visit(parent, guard + 1);
    const depth = p.depth + 1;
    let from: Pt;
    if (p.depth === 0) {
      const dx = n.x - p.start.x;
      const dy = n.y - p.start.y;
      const len = Math.hypot(dx, dy) || 1;
      from = { x: p.start.x + (dx / len) * ROOT_R, y: p.start.y + (dy / len) * ROOT_R };
    } else {
      from = p.end;
    }
    const dir: 1 | -1 = n.x >= from.x ? 1 : -1;
    const width = labelWidth(n, depth);
    const [w0, w1] = WIDTHS[Math.min(depth, WIDTHS.length - 1)];
    const l: NodeLayout = {
      node: n, depth, dir, width, font: fontSizeFor(depth),
      start: { x: n.x, y: n.y },
      end: { x: n.x + dir * width, y: n.y },
      from, w0, w1,
    };
    out.set(n.id, l);
    return l;
  };

  for (const n of nodes) visit(n, 0);
  return out;
}

const f1 = (v: number) => v.toFixed(1);

/**
 * Kalından inceye giden kıvrımlı dal: kübik Bezier eğrisinin iki yanına,
 * kalınlığı yavaşça azalan bir şerit çizip içini dolduruyoruz.
 */
export function branchPath(l: NodeLayout, root: Pt): string {
  if (!l.from) return '';
  const a = l.from;
  const b = l.start;
  const span = Math.max(Math.abs(b.x - a.x) * 0.5, 24);
  let c1: Pt;
  if (l.depth === 1) {
    // Ana dallar merkezden ışınsal çıkar.
    const dx = a.x - root.x;
    const dy = a.y - root.y;
    const len = Math.hypot(dx, dy) || 1;
    const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.4;
    c1 = { x: a.x + (dx / len) * reach, y: a.y + (dy / len) * reach };
  } else {
    c1 = { x: a.x + l.dir * span, y: a.y };
  }
  const c2 = { x: b.x - l.dir * span, y: b.y };

  const N = 24;
  const left: Pt[] = [];
  const right: Pt[] = [];
  let nx = 0;
  let ny = -1;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const px = u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x;
    const py = u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y;
    const dx = 3 * u * u * (c1.x - a.x) + 6 * u * t * (c2.x - c1.x) + 3 * t * t * (b.x - c2.x);
    const dy = 3 * u * u * (c1.y - a.y) + 6 * u * t * (c2.y - c1.y) + 3 * t * t * (b.y - c2.y);
    const len = Math.hypot(dx, dy);
    if (len > 0.001) {
      nx = -dy / len;
      ny = dx / len;
    }
    const h = (l.w0 + (l.w1 - l.w0) * t) / 2;
    left.push({ x: px + nx * h, y: py + ny * h });
    right.push({ x: px - nx * h, y: py - ny * h });
  }
  const pts = [...left, ...right.reverse()];
  return `M${pts.map((p) => `${f1(p.x)} ${f1(p.y)}`).join(' L')} Z`;
}

/** Etiketin ortası; çağrışım okları buraya bağlanır. */
export function labelCenter(l: NodeLayout): Pt {
  if (l.depth === 0) return l.start;
  return { x: l.start.x + (l.dir * l.width) / 2, y: l.start.y - l.font * 0.6 };
}

/** İki dal arasındaki çağrışım oku: kavisli kesikli çizgi ve ok ucu. */
export function linkShape(a: Pt, b: Pt, gapA: number, gapB: number): { path: string; head: string } | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist < gapA + gapB + 10) return null;
  const c = { x: (a.x + b.x) / 2 - (dy / dist) * dist * 0.2, y: (a.y + b.y) / 2 + (dx / dist) * dist * 0.2 };
  const unit = (p: Pt, q: Pt) => {
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: (q.x - p.x) / l, y: (q.y - p.y) / l };
  };
  const ua = unit(a, c);
  const ub = unit(c, b);
  const s = { x: a.x + ua.x * gapA, y: a.y + ua.y * gapA };
  const e = { x: b.x - ub.x * gapB, y: b.y - ub.y * gapB };
  const base = { x: e.x - ub.x * 10, y: e.y - ub.y * 10 };
  const head = `M${f1(e.x)} ${f1(e.y)} L${f1(base.x - ub.y * 5)} ${f1(base.y + ub.x * 5)} L${f1(base.x + ub.y * 5)} ${f1(base.y - ub.x * 5)} Z`;
  return { path: `M${f1(s.x)} ${f1(s.y)} Q${f1(c.x)} ${f1(c.y)} ${f1(e.x)} ${f1(e.y)}`, head };
}

/**
 * Ana dalların denendiği yerler: [açı, uzaklık]. 0 = sağ, 90 = aşağı.
 * Merkezin tam altı boş bırakılır; orada başlık ve merkeze bağlı görevler durur.
 */
const MAIN_SPOTS = [
  [-35, 150], [35, 150], [145, 150], [215, 150], [-80, 150], [-100, 150], [0, 150], [180, 150],
  [45, 205], [135, 205], [-58, 200], [-122, 200],
];

/**
 * Yeni dalın konumu: merkezin çevresine ışınsal, alt dallarda üst dalın ucundan dışa doğru.
 * Sırayla denenen yerlerden boş olan ilki seçilir; böylece bir dal silinip yenisi eklenince
 * ya da dallar sürüklenince yeni dal başka bir dalın üstüne binmez.
 * @param occupied haritadaki dalların başlangıç noktaları
 */
export function placeChild(parent: NodeLayout, occupied: Pt[]): Pt {
  const isFree = (p: Pt, gap: number) => occupied.every((o) => Math.hypot(o.x - p.x, o.y - p.y) >= gap);
  let p: Pt = parent.end;
  if (parent.depth === 0) {
    for (let ring = 0; ring < 6; ring++) {
      for (const [deg, dist] of MAIN_SPOTS) {
        const a = (deg * Math.PI) / 180;
        const r = dist + ring * 80;
        p = { x: parent.start.x + Math.cos(a) * r, y: parent.start.y + Math.sin(a) * r };
        if (isFree(p, 45)) return p;
      }
    }
    return p;
  }
  for (let step = 0; step < 12; step++) {
    for (const dy of step === 0 ? [-45, 45, 0] : [-45 * (step + 1), 45 * (step + 1)]) {
      p = { x: parent.end.x + parent.dir * 55, y: parent.end.y + dy };
      if (isFree(p, 30)) return p;
    }
  }
  return p;
}

/** Uç dalların (görev ve kişi) yazı boyutu: haritanın en ince, en dıştaki dalları. */
export const LEAF_FONT = 12;
const LEAF_GAP = 20;
const LEAF_MAX_W = 170;

/** Görev ve kişi id'leri çakışabildiği için `key` ikisini ayırır: "t12", "p3". */
export type LeafInput = { key: string; nodeId: number; text: string };

export type Leaf = {
  key: string;
  nodeId: number;
  dir: 1 | -1;
  /** Yazının başladığı nokta (ince dalın bittiği yer). */
  start: Pt;
  end: Pt;
  width: number;
  /** Bağlı olduğu daldan yazıya uzanan ince dal. */
  path: string;
};

/**
 * Görevleri ve kişileri bağlı oldukları dalın en ince uç dalları olarak yerleştirir.
 * - Uçlar dalın ucundan yelpaze gibi açılır.
 * - Dalın alt dalları varsa uçlar onların boş tarafına (hepsinin altına ya da üstüne) dizilir,
 *   böylece alt dallarla üst üste binmez.
 * - Merkeze bağlı olanlar merkezin başlığının altından sarkar.
 */
export function placeLeaves(layout: Map<number, NodeLayout>, inputs: LeafInput[]): Leaf[] {
  const childYs = new Map<number, number[]>();
  for (const l of layout.values()) {
    if (l.depth === 0 || l.node.parentId === null) continue;
    const ys = childYs.get(l.node.parentId);
    if (ys) ys.push(l.start.y);
    else childYs.set(l.node.parentId, [l.start.y]);
  }

  const groups = new Map<number, LeafInput[]>();
  for (const t of inputs) {
    if (!layout.has(t.nodeId)) continue;
    const g = groups.get(t.nodeId);
    if (g) g.push(t);
    else groups.set(t.nodeId, [t]);
  }

  const out: Leaf[] = [];
  for (const [nodeId, items] of groups) {
    const l = layout.get(nodeId)!;
    const n = items.length;
    items.forEach((t, k) => {
      const width = Math.min(textWidth(t.text, LEAF_FONT) + 8, LEAF_MAX_W);
      let dir: 1 | -1 = l.dir;
      let a: Pt;
      let b: Pt;
      let c1: Pt;
      let c2: Pt;
      if (l.depth > 0) {
        a = l.end;
        const ys = childYs.get(nodeId);
        let y: number;
        if (!ys) {
          y = a.y + (k - (n - 1) / 2) * LEAF_GAP;
        } else if (ys.reduce((sum, v) => sum + v, 0) / ys.length <= a.y) {
          y = Math.max(...ys, a.y) + 26 + k * LEAF_GAP;
        } else {
          y = Math.min(...ys, a.y) - 26 - k * LEAF_GAP;
        }
        const dx = 28 + Math.abs(y - a.y) * 0.25;
        b = { x: a.x + dir * dx, y };
        c1 = { x: a.x + (dir * dx) / 2, y: a.y };
        c2 = { x: b.x - (dir * dx) / 2, y: b.y };
      } else {
        dir = 1;
        a = { x: l.start.x - 24, y: l.start.y + ROOT_R + 27 };
        b = { x: a.x + dir * 18, y: a.y + 16 + k * LEAF_GAP };
        c1 = { x: a.x, y: a.y + (b.y - a.y) * 0.75 };
        c2 = { x: b.x - dir * 10, y: b.y };
      }
      out.push({
        key: t.key,
        nodeId,
        dir,
        start: b,
        end: { x: b.x + dir * width, y: b.y },
        width,
        path: `M${f1(a.x)} ${f1(a.y)} C${f1(c1.x)} ${f1(c1.y)} ${f1(c2.x)} ${f1(c2.y)} ${f1(b.x)} ${f1(b.y)}`,
      });
    });
  }
  return out;
}

/**
 * Merkez halkanın parçaları. Her ana dalın çıktığı yerde halka o dalın rengindedir;
 * iki dal arasındaki sınır tam ortalarındadır. Dal sürüklenince parçası da onunla döner.
 * Buzan merkez görselde en az üç renk ister; üçten az renk varsa en geniş boşluğa
 * henüz hiçbir dalın kullanmadığı bir renk eklenir.
 */
export function ringSegments(layout: Map<number, NodeLayout>, palette: string[]): { color: string; path: string }[] {
  const root = [...layout.values()].find((l) => l.depth === 0)?.start;
  if (!root) return [];
  const TURN = 2 * Math.PI;

  const marks: { angle: number; color: string }[] = [];
  for (const l of layout.values()) {
    if (l.depth !== 1 || !l.from) continue;
    const angle = (Math.atan2(l.from.y - root.y, l.from.x - root.x) + TURN) % TURN;
    marks.push({ angle, color: l.node.color });
  }
  marks.sort((a, b) => a.angle - b.angle);

  /** i. işaretten bir sonrakine kadar olan açı. */
  const gapAfter = (i: number) =>
    i + 1 < marks.length ? marks[i + 1].angle - marks[i].angle : marks[0].angle + TURN - marks[i].angle;

  for (const color of palette) {
    const used = new Set(marks.map((m) => m.color));
    if (used.size >= 3) break;
    if (used.has(color)) continue;
    if (marks.length === 0) {
      marks.push({ angle: 0, color });
      continue;
    }
    let widest = 0;
    for (let i = 1; i < marks.length; i++) if (gapAfter(i) > gapAfter(widest)) widest = i;
    marks.push({ angle: (marks[widest].angle + gapAfter(widest) / 2) % TURN, color });
    marks.sort((a, b) => a.angle - b.angle);
  }

  const at = (angle: number) => `${f1(root.x + Math.cos(angle) * ROOT_R)} ${f1(root.y + Math.sin(angle) * ROOT_R)}`;
  return marks.map((m, i) => {
    const before = gapAfter((i + marks.length - 1) % marks.length) / 2;
    const after = gapAfter(i) / 2;
    const large = before + after > Math.PI ? 1 : 0;
    return { color: m.color, path: `M${at(m.angle - before)} A${ROOT_R} ${ROOT_R} 0 ${large} 1 ${at(m.angle + after)}` };
  });
}
