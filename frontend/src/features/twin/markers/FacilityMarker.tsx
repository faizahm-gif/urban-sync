import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Facility } from '../contracts/types';
import { toScene } from '../geo/projection';
import { COLORS } from '../theme';
import { PulseRing, SelectionHalo, useMarkerEvents, type MarkerProps } from './shared';

export const FacilityMarker = memo(function FacilityMarker({
  facility,
  selected,
  hovered,
  animate,
  highlighted,
}: MarkerProps & { facility: Facility; highlighted: boolean }) {
  const p = toScene(facility.location);
  const beacon = useRef<THREE.Mesh>(null);
  const events = useMarkerEvents(facility.id);
  const color = facility.active ? COLORS.teal : COLORS.muted;
  useFrame(({ clock }) => {
    if (beacon.current && animate) beacon.current.rotation.y = clock.elapsedTime * 0.4;
  });
  const lift = 4.2;
  return (
    <group position={[p.x, 0.06, p.z]}>
      <group {...events}>
        <mesh position-y={lift / 2}>
          <cylinderGeometry args={[0.04, 0.04, lift, 6]} />
          <meshBasicMaterial color={color} transparent opacity={0.6} />
        </mesh>
        <mesh ref={beacon} position-y={lift} scale={selected || hovered || highlighted ? 1.2 : 1}>
          <cylinderGeometry args={[0.55, 0.55, 0.32, 6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position-y={lift / 2} visible={false}>
          <cylinderGeometry args={[0.8, 0.8, lift + 1, 6]} />
          <meshBasicMaterial />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.1}>
        <ringGeometry args={[2.6, 2.75, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
      </mesh>
      {highlighted ? <PulseRing color={COLORS.teal} radius={3} animate={animate} speed={0.7} /> : null}
      {selected ? <SelectionHalo animate={animate} radius={3.2} /> : null}
    </group>
  );
});
