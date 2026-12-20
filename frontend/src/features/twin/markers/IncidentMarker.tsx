import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Incident, WasteCategory } from '../contracts/types';
import { toScene } from '../geo/projection';
import { isHighPriority } from '../state/selectors';
import { incidentColor } from '../theme';
import { PulseRing, SelectionHalo, useMarkerEvents, type MarkerProps } from './shared';

/** A distinct head silhouette per material category (colour is never the only cue). */
function CategoryHead({ category, color }: { category: WasteCategory; color: string }) {
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.5} />;
  switch (category) {
    case 'concreteRubble':
      return (
        <mesh castShadow rotation={[0.4, 0.6, 0.2]}>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          {mat}
        </mesh>
      );
    case 'brickCeramic':
      return (
        <group>
          {[-0.14, 0.14].map((y, i) => (
            <mesh key={i} position={[i * 0.12 - 0.06, y, 0]} castShadow>
              <boxGeometry args={[0.55, 0.22, 0.28]} />
              {mat}
            </mesh>
          ))}
        </group>
      );
    case 'metal':
      return (
        <group rotation={[0, 0.5, 0]}>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.5, 0.08, 0.3]} />
            {mat}
          </mesh>
          <mesh>
            <boxGeometry args={[0.08, 0.4, 0.3]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.5, 0.08, 0.3]} />
            {mat}
          </mesh>
        </group>
      );
    case 'wood':
      return (
        <group>
          {[0, 1].map((i) => (
            <mesh key={i} rotation={[0, i * 1.2, Math.PI / 2]} position={[0, i * 0.18 - 0.09, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.6, 10]} />
              {mat}
            </mesh>
          ))}
        </group>
      );
    case 'plastic':
      return (
        <mesh>
          <octahedronGeometry args={[0.34]} />
          {mat}
        </mesh>
      );
    case 'eWaste':
      return (
        <mesh>
          <boxGeometry args={[0.55, 0.38, 0.1]} />
          {mat}
        </mesh>
      );
    case 'mixedCd':
      return (
        <mesh>
          <dodecahedronGeometry args={[0.32]} />
          {mat}
        </mesh>
      );
    default:
      return (
        <mesh>
          <sphereGeometry args={[0.28, 16, 16]} />
          {mat}
        </mesh>
      );
  }
}

export const IncidentMarker = memo(function IncidentMarker({
  incident,
  selected,
  hovered,
  animate,
  dimmed,
}: MarkerProps & { incident: Incident }) {
  const p = toScene(incident.location);
  const high = isHighPriority(incident);
  const color = incidentColor(incident.status, high);
  const head = useRef<THREE.Group>(null);
  const events = useMarkerEvents(incident.id);
  const stem = 2.4;

  useFrame(({ clock }) => {
    if (!head.current) return;
    head.current.rotation.y = animate ? clock.elapsedTime * 0.6 : 0;
    head.current.position.y = stem + (animate ? Math.sin(clock.elapsedTime * 1.6 + p.x) * 0.06 : 0);
  });

  return (
    <group position={[p.x, 0.06, p.z]} visible={!dimmed || selected}>
      <group {...events}>
        <mesh position-y={stem / 2}>
          <cylinderGeometry args={[0.035, 0.035, stem, 6]} />
          <meshBasicMaterial color={color} transparent opacity={0.7} />
        </mesh>
        <group ref={head} position-y={stem} scale={selected || hovered ? 1.25 : 1}>
          <CategoryHead category={incident.category} color={color} />
        </group>
        {/* Larger invisible hit target for easier picking */}
        <mesh position-y={stem / 2} visible={false}>
          <cylinderGeometry args={[0.5, 0.5, stem + 0.8, 6]} />
          <meshBasicMaterial />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.09}>
        <circleGeometry args={[0.55, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} depthWrite={false} toneMapped={false} />
      </mesh>
      {high ? <PulseRing color={color} radius={0.9} animate={animate} /> : null}
      {selected ? <SelectionHalo animate={animate} radius={1.3} /> : null}
    </group>
  );
});
