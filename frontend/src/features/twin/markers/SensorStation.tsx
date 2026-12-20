import { memo } from 'react';
import type { Sensor } from '../contracts/types';
import { toScene } from '../geo/projection';
import { COLORS, SENSOR_STATUS_COLOR } from '../theme';
import { SelectionHalo, useMarkerEvents, type MarkerProps } from './shared';

export function readingText(sensor: Sensor, metric: 'pm25' | 'pm10'): string {
  const r = sensor.readings.find((x) => x.metric === metric);
  return r && r.value !== null ? `${Math.round(r.value)}` : 'Insufficient data';
}

export const SensorStation = memo(function SensorStation({
  sensor,
  selected,
  animate,
}: MarkerProps & { sensor: Sensor }) {
  const p = toScene(sensor.location);
  const statusColor = SENSOR_STATUS_COLOR[sensor.status];
  const events = useMarkerEvents(sensor.id);
  return (
    <group position={[p.x, 0.06, p.z]}>
      <group {...events}>
        {/* Mast */}
        <mesh position-y={0.9} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 1.8, 8]} />
          <meshStandardMaterial color="#5b6670" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Monitoring enclosure */}
        <mesh position-y={1.35} castShadow>
          <boxGeometry args={[0.36, 0.42, 0.26]} />
          <meshStandardMaterial color="#d7dde2" roughness={0.5} />
        </mesh>
        {/* Teal identity band */}
        <mesh position-y={1.2}>
          <boxGeometry args={[0.37, 0.05, 0.27]} />
          <meshStandardMaterial color={COLORS.teal} emissive={COLORS.teal} emissiveIntensity={0.8} />
        </mesh>
        {/* Solar panel */}
        <mesh position={[0, 1.85, -0.05]} rotation-x={-0.5} castShadow>
          <boxGeometry args={[0.5, 0.02, 0.34]} />
          <meshStandardMaterial color="#1c2a3f" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Status light: green online, amber stale, red offline */}
        <mesh position={[0, 1.6, 0.14]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshBasicMaterial color={statusColor} toneMapped={false} />
        </mesh>
        <mesh position-y={1} visible={false}>
          <cylinderGeometry args={[0.5, 0.5, 2.4, 6]} />
          <meshBasicMaterial />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.09}>
        <ringGeometry args={[0.45, 0.55, 32]} />
        <meshBasicMaterial color={COLORS.teal} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>
      {selected ? <SelectionHalo animate={animate} radius={1.1} /> : null}
    </group>
  );
});
