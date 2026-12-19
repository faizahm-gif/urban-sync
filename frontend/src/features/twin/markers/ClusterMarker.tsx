import { memo } from 'react';

export function clusterHeight(count: number) {
  return 3 + Math.min(6, count * 0.6);
}

/** Aggregated 3D column shown when zoomed out. Its count chip lives in `MarkerLabels`. */
export const ClusterMarker = memo(function ClusterMarker({ x, z, count, color }: { x: number; z: number; count: number; color: string }) {
  const height = clusterHeight(count);
  return (
    <group position={[x, 0.06, z]}>
      <mesh position-y={height / 2}>
        <cylinderGeometry args={[0.18, 0.18, height, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.1}>
        <circleGeometry args={[2 + count * 0.25, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
});
