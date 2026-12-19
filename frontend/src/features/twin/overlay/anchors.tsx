/**
 * Screen-space labels anchored to 3D positions.
 *
 * Labels are ordinary DOM rendered by the app's single React root, outside the
 * canvas. Each registers its world position; `AnchorProjector` (inside the
 * canvas) projects them every frame and writes the transform directly to the
 * element, so camera movement never causes a React re-render.
 */
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Anchor {
  world: THREE.Vector3;
  /** Pixel offset applied after projection (e.g. to sit above a point). */
  align: 'above' | 'center';
  /** Screen-space pixel offset, used to separate co-located labels. */
  offset: [number, number];
  /** Keep the whole element inside the view, with these pixel margins. */
  clamp?: ClampInsets;
}

export interface ClampInsets {
  top: number;
  bottom: number;
  side: number;
}

const anchors = new Map<HTMLElement, Anchor>();

export function anchorCount() {
  return anchors.size;
}

export function ScreenAnchor({
  position,
  align = 'above',
  offset,
  clamp,
  children,
  className,
  style,
}: {
  position: [number, number, number];
  align?: 'above' | 'center';
  offset?: [number, number];
  clamp?: ClampInsets;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [x, y, z] = position;
  const ox = offset?.[0] ?? 0;
  const oy = offset?.[1] ?? 0;
  const ct = clamp?.top;
  const cb = clamp?.bottom;
  const cs = clamp?.side;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const insets = ct != null && cb != null && cs != null ? { top: ct, bottom: cb, side: cs } : undefined;
    anchors.set(el, { world: new THREE.Vector3(x, y, z), align, offset: [ox, oy], clamp: insets });
    return () => {
      anchors.delete(el);
    };
  }, [x, y, z, align, ox, oy, ct, cb, cs]);
  return (
    <div
      ref={ref}
      className={className}
      style={{ position: 'absolute', left: 0, top: 0, visibility: 'hidden', willChange: 'transform', ...style }}
    >
      {children}
    </div>
  );
}

const v = new THREE.Vector3();

/** Projects every registered anchor. Mount once inside the Canvas. */
export function AnchorProjector() {
  useFrame(({ camera, size }) => {
    for (const [el, a] of anchors) {
      v.copy(a.world).project(camera);
      const behind = v.z > 1 || v.z < -1;
      const sx = (v.x * 0.5 + 0.5) * size.width + a.offset[0];
      const sy = (-v.y * 0.5 + 0.5) * size.height + a.offset[1];
      const offscreen = sx < -200 || sx > size.width + 200 || sy < -200 || sy > size.height + 200;
      if (behind || offscreen) {
        if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
        continue;
      }
      if (a.clamp) {
        // Position by top-left corner so the element can be held inside the view.
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const c = a.clamp;
        const left = Math.min(Math.max(sx - w / 2, c.side), Math.max(c.side, size.width - w - c.side));
        const rawTop = a.align === 'above' ? sy - h : sy - h / 2;
        const top = Math.min(Math.max(rawTop, c.top), Math.max(c.top, size.height - h - c.bottom));
        el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      } else {
        const shift = a.align === 'above' ? 'translate(-50%, -100%)' : 'translate(-50%, -50%)';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) ${shift}`;
      }
      // Nearer labels stack above farther ones.
      el.style.zIndex = String(Math.round((1 - v.z) * 10000));
      if (el.style.visibility !== 'visible') el.style.visibility = 'visible';
    }
  });
  return null;
}
