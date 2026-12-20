import { useRef, useState } from 'react';
import { PanResponder, type ViewInstance } from 'react-native';

export type ViewTransform = { s: number; tx: number; ty: number };

const MIN_SCALE = 0.35;
const MAX_SCALE = 2.5;

/**
 * Haritanın boş yerinde tek parmakla kaydırma, iki parmakla yakınlaştırma.
 * Ekrandaki nokta = (tx, ty) + s × dünya noktası.
 * Boş yere kısa dokunuş onTap'i çağırır (seçimi kaldırmak için).
 */
export function usePanZoom(onTap: () => void) {
  const [view, setView] = useState<ViewTransform>({ s: 1, tx: 0, ty: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const tapRef = useRef(onTap);
  tapRef.current = onTap;

  const ref = useRef<ViewInstance>(null);
  const origin = useRef({ x: 0, y: 0 });
  const g = useRef({
    mode: 'none' as 'none' | 'pan' | 'pinch',
    start: { x: 0, y: 0 },
    p0: { x: 0, y: 0 },
    t0: { x: 0, y: 0 },
    d0: 1,
    s0: 1,
    moved: false,
  }).current;

  /** Tuvalin ekrandaki yerini ölçer; iki parmağın orta noktası buna göre hesaplanır. */
  const measure = () => {
    ref.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        g.mode = 'none';
        g.moved = false;
        g.start = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      },
      onPanResponderMove: (e) => {
        const touches = e.nativeEvent.touches;
        const v = viewRef.current;
        if (touches.length >= 2) {
          const [a, b] = touches;
          const d = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) || 1;
          const m = {
            x: (a.pageX + b.pageX) / 2 - origin.current.x,
            y: (a.pageY + b.pageY) / 2 - origin.current.y,
          };
          g.moved = true;
          if (g.mode !== 'pinch') {
            g.mode = 'pinch';
            g.d0 = d;
            g.s0 = v.s;
            g.t0 = { x: v.tx, y: v.ty };
            g.p0 = m;
            return;
          }
          const s = Math.min(Math.max((g.s0 * d) / g.d0, MIN_SCALE), MAX_SCALE);
          // Parmakların başta altında olan dünya noktası, parmakların altında kalsın.
          const qx = (g.p0.x - g.t0.x) / g.s0;
          const qy = (g.p0.y - g.t0.y) / g.s0;
          setView({ s, tx: m.x - qx * s, ty: m.y - qy * s });
        } else if (touches.length === 1) {
          const p = { x: touches[0].pageX, y: touches[0].pageY };
          if (Math.abs(p.x - g.start.x) > 4 || Math.abs(p.y - g.start.y) > 4) g.moved = true;
          if (g.mode !== 'pan') {
            g.mode = 'pan';
            g.p0 = p;
            g.t0 = { x: v.tx, y: v.ty };
            return;
          }
          setView({ s: v.s, tx: g.t0.x + p.x - g.p0.x, ty: g.t0.y + p.y - g.p0.y });
        }
      },
      onPanResponderRelease: () => {
        if (!g.moved) tapRef.current();
      },
    }),
  ).current;

  return { view, setView, ref, measure, panHandlers: responder.panHandlers };
}
