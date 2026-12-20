import { memo, useEffect, useMemo } from 'react';
import { Sparkles } from '@react-three/drei';
import type { RiskZone } from '../contracts/types';
import { metresToUnits, toScene } from '../geo/projection';
import { createRadialTexture } from '../city/materials';
import { RISK_COLOR } from '../theme';
import { SelectionHalo } from './shared';

/**
 * Translucent ground overlays. Opacity follows intensity but is capped so the
 * city remains readable underneath. Only the label chip is selectable, so the
 * overlays never swallow clicks meant for markers.
 */
export const RiskZones = memo(function RiskZones({
  zones,
  selectedId,
  animate,
}: {
  zones: RiskZone[];
  selectedId: string | null;
  animate: boolean;
}) {
  const tex = useMemo(() => createRadialTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'), []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group>
      {zones.map((z) => {
        const p = toScene(z.location);
        const r = metresToUnits(z.radiusMetres);
        const color = RISK_COLOR[z.band];
        const opacity = Math.min(0.26, 0.08 + z.intensity * 0.18);
        const selected = selectedId === z.id;
        return (
          <group key={z.id} position={[p.x, 0, p.z]}>
            <mesh rotation-x={-Math.PI / 2} position-y={0.13} renderOrder={2}>
              <circleGeometry args={[r, 64]} />
              <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position-y={0.14} renderOrder={2}>
              <ringGeometry args={[r - 0.25, r, 96]} />
              <meshBasicMaterial color={color} transparent opacity={z.band === 'insufficientData' ? 0.25 : 0.5} depthWrite={false} toneMapped={false} />
            </mesh>
            {z.band === 'high' ? (
              // Restrained airborne dust cue over high bands only.
              <Sparkles count={Math.round(30 + z.intensity * 40)} scale={[r * 1.6, 4, r * 1.6]} position-y={2} size={2.2} speed={animate ? 0.25 : 0} color={color} opacity={0.35} noise={0.6} />
            ) : null}
            {selected ? <SelectionHalo animate={animate} radius={Math.min(4, r * 0.2)} color={color} /> : null}
          </group>
        );
      })}
    </group>
  );
});
