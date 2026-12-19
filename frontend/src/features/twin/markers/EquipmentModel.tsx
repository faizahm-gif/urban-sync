/**
 * Dust-control and site equipment. VISUAL SIMULATION ONLY: animating a mist
 * cannon here never sends a command to real hardware (AGENTS.md §7, §9).
 */
import { memo } from 'react';
import type { Equipment } from '../contracts/types';
import { toScene } from '../geo/projection';
import { useViewer } from '../state/store';
import { COLORS, EQUIPMENT_COLORS } from '../theme';
import { ConveyorBelt, MobileShredder, Mist, WasteCrusher, WaterSprinkler } from './CdDevices';
import { SelectionHalo, useMarkerEvents, type MarkerProps } from './shared';

function Part({ p, s, color, metal = 0.3 }: { p: [number, number, number]; s: [number, number, number]; color: string; metal?: number }) {
  return (
    <mesh position={p} castShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={0.55} metalness={metal} />
    </mesh>
  );
}

function Wheels({ xs, z, r = 0.09 }: { xs: number[]; z: number; r?: number }) {
  return (
    <group>
      {xs.flatMap((x) =>
        [-z, z].map((zz) => (
          <mesh key={`${x}${zz}`} position={[x, r, zz]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[r, r, 0.06, 12]} />
            <meshStandardMaterial color={EQUIPMENT_COLORS.rubber} roughness={0.9} />
          </mesh>
        )),
      )}
    </group>
  );
}

function Model({ type, active, animate }: { type: Equipment['type']; active: boolean; animate: boolean }) {
  switch (type) {
    case 'waterTanker':
      return (
        <group>
          <Part p={[0.55, 0.25, 0]} s={[0.35, 0.3, 0.32]} color="#d6d9dc" />
          <mesh position={[-0.12, 0.3, 0]} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.9, 16]} />
            <meshStandardMaterial color="#3a7f8f" roughness={0.4} metalness={0.4} />
          </mesh>
          <Part p={[0, 0.11, 0]} s={[1.3, 0.06, 0.3]} color="#222" />
          <Wheels xs={[-0.4, -0.15, 0.5]} z={0.16} />
          {active ? (
            <group position={[-0.6, 0.15, 0]}>
              <Mist animate={animate} direction={[-1, -0.1, 0]} spread={0.5} length={1.5} count={50} />
            </group>
          ) : null}
        </group>
      );
    case 'mistCannon':
      return (
        <group>
          <Part p={[0, 0.15, 0]} s={[0.7, 0.12, 0.4]} color="#2c3036" />
          <Wheels xs={[-0.15, 0.15]} z={0.22} />
          <mesh position={[0.05, 0.5, 0]} rotation-z={-0.9} castShadow>
            <cylinderGeometry args={[0.2, 0.22, 0.5, 16]} />
            <meshStandardMaterial color={COLORS.teal} roughness={0.4} metalness={0.3} emissive={COLORS.teal} emissiveIntensity={0.15} />
          </mesh>
          {active ? (
            <group position={[0.3, 0.7, 0]}>
              <Mist animate={animate} direction={[1, 0.55, 0]} spread={0.3} length={4} count={110} />
            </group>
          ) : null}
        </group>
      );
    case 'excavator':
      return (
        <group>
          <Part p={[0, 0.08, -0.16]} s={[0.8, 0.12, 0.14]} color="#1a1d21" />
          <Part p={[0, 0.08, 0.16]} s={[0.8, 0.12, 0.14]} color="#1a1d21" />
          <Part p={[0, 0.28, 0]} s={[0.55, 0.22, 0.42]} color="#d4a72c" />
          <Part p={[0.12, 0.48, 0.1]} s={[0.22, 0.2, 0.2]} color="#c9cfd4" />
          <mesh position={[0.48, 0.55, 0]} rotation-z={-0.7} castShadow>
            <boxGeometry args={[0.7, 0.08, 0.08]} />
            <meshStandardMaterial color="#d4a72c" />
          </mesh>
          <mesh position={[0.9, 0.3, 0]} rotation-z={0.5} castShadow>
            <boxGeometry args={[0.5, 0.07, 0.07]} />
            <meshStandardMaterial color="#d4a72c" />
          </mesh>
          <Part p={[1.05, 0.1, 0]} s={[0.18, 0.16, 0.22]} color="#3b3f45" />
        </group>
      );
    case 'tipper':
      return (
        <group>
          <Part p={[0.5, 0.26, 0]} s={[0.32, 0.32, 0.34]} color="#c2462e" />
          <Part p={[-0.15, 0.3, 0]} s={[0.85, 0.28, 0.38]} color="#6d4c35" />
          <mesh position={[-0.15, 0.48, 0]} scale={[0.7, 0.25, 0.3]}>
            <dodecahedronGeometry args={[0.5, 0]} />
            <meshStandardMaterial color="#7a6a55" roughness={1} flatShading />
          </mesh>
          <Part p={[0, 0.11, 0]} s={[1.2, 0.06, 0.3]} color="#222" />
          <Wheels xs={[-0.4, -0.15, 0.45]} z={0.18} />
        </group>
      );
    case 'sweeper':
      return (
        <group>
          <Part p={[0, 0.24, 0]} s={[0.6, 0.32, 0.36]} color="#e2e5e8" />
          <Part p={[0.12, 0.45, 0]} s={[0.24, 0.14, 0.3]} color="#2a3138" />
          <mesh position={[0.32, 0.08, 0.14]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.1, 0.1, 0.04, 12]} />
            <meshStandardMaterial color={COLORS.teal} />
          </mesh>
          <Wheels xs={[-0.18, 0.18]} z={0.19} r={0.08} />
        </group>
      );
    case 'waterSprinkler':
      return <WaterSprinkler running={active} animate={animate} />;
    case 'conveyorBelt':
      return <ConveyorBelt running={active} animate={animate} />;
    case 'mobileShredder':
      return <MobileShredder running={active} animate={animate} />;
    case 'wasteCrusher':
      return <WasteCrusher running={active} animate={animate} />;
  }
}

/** Equipment whose model has a working animation, so start/stop has a visible effect. */
export const ANIMATED_EQUIPMENT: ReadonlySet<Equipment['type']> = new Set([
  'waterTanker',
  'mistCannon',
  'waterSprinkler',
  'conveyorBelt',
  'mobileShredder',
  'wasteCrusher',
]);

/** Whether a device is shown running: the viewer's start/stop override, else the record state. */
export function useEquipmentRunning(equipment: Equipment): boolean {
  const override = useViewer((s) => s.equipmentRunning[equipment.id]);
  return override ?? equipment.state === 'active';
}

/** Invisible pick box (centre x, size) and halo radius per model footprint. */
const PICK: Partial<Record<Equipment['type'], { x: number; size: [number, number, number]; halo: number }>> = {
  waterSprinkler: { x: 0, size: [0.8, 1.1, 0.8], halo: 1.8 },
  conveyorBelt: { x: 0.2, size: [3.4, 1.0, 1.0], halo: 3.6 },
  mobileShredder: { x: 0.3, size: [2.4, 1.0, 0.8], halo: 2.8 },
  wasteCrusher: { x: 0.3, size: [2.8, 1.0, 0.8], halo: 3.2 },
};
const DEFAULT_PICK = { x: 0, size: [1.4, 0.8, 0.8] as [number, number, number], halo: 1.8 };


export const EquipmentModel = memo(function EquipmentModel({
  equipment,
  selected,
  animate,
}: MarkerProps & { equipment: Equipment }) {
  const p = toScene(equipment.location);
  const events = useMarkerEvents(equipment.id);
  const active = useEquipmentRunning(equipment);
  const pick = PICK[equipment.type] ?? DEFAULT_PICK;
  return (
    <group position={[p.x, 0.06, p.z]}>
      <group {...events} scale={2.2}>
        <Model type={equipment.type} active={active} animate={animate} />
        <mesh position={[pick.x, pick.size[1] / 2 - 0.1, 0]} visible={false}>
          <boxGeometry args={pick.size} />
          <meshBasicMaterial />
        </mesh>
      </group>
      {selected ? <SelectionHalo animate={animate} radius={pick.halo} /> : null}
    </group>
  );
});
