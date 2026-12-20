import { useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { ScreenAnchor } from '../overlay/anchors';
import * as THREE from 'three';
import {
  BrickWall,
  Boxes,
  CircleHelp,
  Cog,
  Cpu,
  Layers,
  Recycle,
  Trees,
  type LucideIcon,
} from 'lucide-react';
import type { WasteCategory } from '../contracts/types';
import { COLORS } from '../theme';
import { actions } from '../state/store';

export const CATEGORY_ICON: Record<WasteCategory, LucideIcon> = {
  concreteRubble: Boxes,
  brickCeramic: BrickWall,
  metal: Cog,
  wood: Trees,
  plastic: Recycle,
  mixedCd: Layers,
  eWaste: Cpu,
  unknown: CircleHelp,
};

export const CATEGORY_LABEL: Record<WasteCategory, string> = {
  concreteRubble: 'Concrete rubble',
  brickCeramic: 'Brick / ceramic',
  metal: 'Metal',
  wood: 'Wood',
  plastic: 'Plastic',
  mixedCd: 'Mixed C&D',
  eWaste: 'E-waste',
  unknown: 'Unknown',
};

export interface MarkerProps {
  selected: boolean;
  hovered: boolean;
  dimmed?: boolean;
  animate: boolean;
}

/** Pointer handling shared by every selectable marker. */
export function useMarkerEvents(id: string) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      actions.hover(id);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      actions.hover(null);
      document.body.style.cursor = '';
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      actions.select(id);
    },
  };
}

/** Rotating ground ring + soft beam that marks the selected record. */
export function SelectionHalo({ radius = 1.2, color = COLORS.teal, animate }: { radius?: number; color?: string; animate: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (animate && ring.current) ring.current.rotation.z += dt * 0.8;
  });
  return (
    <group>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.12}>
        <ringGeometry args={[radius, radius + 0.12, 48, 1, 0, Math.PI * 1.7]} />
        <meshBasicMaterial color={color} transparent opacity={0.95} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.11}>
        <circleGeometry args={[radius, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <mesh position-y={3}>
        <cylinderGeometry args={[0.05, 0.05, 6, 8, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Expanding ring used for high-priority incidents and story beats. */
export function PulseRing({ color, radius = 1, animate, speed = 1 }: { color: string; radius?: number; animate: boolean; speed?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !mat.current) return;
    const t = animate ? (clock.elapsedTime * 0.6 * speed) % 1 : 0.5;
    ref.current.scale.setScalar(1 + t * 1.8);
    mat.current.opacity = 0.55 * (1 - t);
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position-y={0.1}>
      <ringGeometry args={[radius * 0.9, radius, 40]} />
      <meshBasicMaterial ref={mat} color={color} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Screen-space label anchored in 3D. The chip is a real <button>, so markers
 * are reachable by keyboard and announced by screen readers.
 */
export function MarkerChip({
  id,
  position,
  offset,
  label,
  children,
  details,
  color,
  showDetails,
  emphasis,
}: {
  id: string;
  position: [number, number, number];
  offset?: [number, number];
  label: string;
  children: ReactNode;
  details?: ReactNode;
  color: string;
  showDetails: boolean;
  emphasis?: boolean;
}) {
  return (
    <ScreenAnchor position={position} offset={offset} style={{ pointerEvents: 'none' }}>
      <div className="flex flex-col items-center gap-1 pb-1">
        {showDetails && details ? (
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-white/10 bg-[#0F1419]/90 px-2 py-1 text-[11px] leading-tight text-[#E6EDF3] shadow-lg backdrop-blur-sm">
            {details}
          </div>
        ) : null}
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={(e) => {
            e.stopPropagation();
            actions.select(id);
          }}
          onMouseEnter={() => actions.hover(id)}
          onMouseLeave={() => actions.hover(null)}
          onFocus={() => actions.hover(id)}
          onBlur={() => actions.hover(null)}
          className="pointer-events-auto grid place-items-center rounded-full border bg-[#0F1419]/85 text-[#E6EDF3] shadow-md outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-[#2DD4BF] hover:scale-110"
          style={{
            width: emphasis ? 28 : 22,
            height: emphasis ? 28 : 22,
            borderColor: color,
            boxShadow: emphasis ? `0 0 0 3px ${color}33` : undefined,
          }}
        >
          {children}
        </button>
      </div>
    </ScreenAnchor>
  );
}

export function SourceTag({ source }: { source: string }) {
  const text = source === 'simulated' ? 'SIMULATED' : source === 'testSensor' ? 'TEST SENSOR' : 'LIVE DEVICE';
  return (
    <span className="ml-1 rounded border border-white/15 px-1 text-[9px] tracking-wider text-[#8B98A5]">{text}</span>
  );
}
