/**
 * 3D beats for story mode: dust haze, a simulated sprinkler at the debris, the
 * illustrative route, a simulated truck, simulated processing equipment at the
 * facility and the outcome marker. All of it is visual only: nothing here
 * commands real equipment (AGENTS.md §7).
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { CityLayout } from '../city/generate';
import { footprint } from '../city/Lots';
import { MobileShredder, WasteCrusher, WaterSprinkler } from '../markers/CdDevices';
import { toScene, type ScenePoint } from '../geo/projection';
import { PulseRing } from '../markers/shared';
import { useViewer } from '../state/store';
import { COLORS } from '../theme';
import { resolveStoryCast, setStoryPlant, stepDuration, stepIndex, stepKey, stepReached } from './story';

/** Builds a street-following polyline between two points (illustrative, not routed). */
export function routeAlongStreets(a: ScenePoint, b: ScenePoint, roads: CityLayout['roads']): ScenePoint[] {
  const nearest = (axis: 'x' | 'z', value: number) => {
    const list = roads.filter((r) => r.axis === axis);
    if (list.length === 0) return value;
    return list.reduce((best, r) => (Math.abs(r.at - value) < Math.abs(best - value) ? r.at : best), list[0]!.at);
  };
  const za = nearest('x', a.z); // east–west road nearest the start
  const xb = nearest('z', b.x); // north–south road nearest the end
  const zb = nearest('x', b.z);
  return [a, { x: a.x, z: za }, { x: xb, z: za }, { x: xb, z: zb }, { x: b.x, z: zb }, b];
}

export function pointAlong(path: ScenePoint[], t: number): { p: ScenePoint; heading: number } {
  const segs = path.slice(1).map((p, i) => ({ a: path[i]!, b: p, len: Math.hypot(p.x - path[i]!.x, p.z - path[i]!.z) }));
  const total = segs.reduce((s, x) => s + x.len, 0) || 1;
  let d = Math.min(1, Math.max(0, t)) * total;
  for (const s of segs) {
    if (d <= s.len || s === segs[segs.length - 1]) {
      const k = s.len ? Math.min(1, d / s.len) : 0;
      return { p: { x: s.a.x + (s.b.x - s.a.x) * k, z: s.a.z + (s.b.z - s.a.z) * k }, heading: Math.atan2(s.b.x - s.a.x, s.b.z - s.a.z) };
    }
    d -= s.len;
  }
  return { p: path[path.length - 1]!, heading: 0 };
}

/**
 * Where simulated processing equipment stands inside a facility compound: the
 * open yard beside the weighbridge (see FacilityCompound in city/Lots.tsx).
 */
export function processingSpot(layout: CityLayout, facilityId: string, fallback: ScenePoint): { x: number; z: number; w: number; d: number } {
  const lot = layout.lots.find((l) => l.id === facilityId);
  if (!lot) return { x: fallback.x - 10, z: fallback.z + 6, w: 34, d: 34 };
  const { w, d, cx, cz } = footprint(lot, 34);
  return { x: cx - w * 0.33, z: cz, w, d };
}

/** Truck position along the route: 0 at the debris, 1 at the facility. */
function Truck({ path, at, travelMs, startedAt, animate }: { path: ScenePoint[]; at: 'start' | 'moving' | 'end'; travelMs: number; startedAt: RefObject<number>; animate: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const t = at === 'start' ? 0 : at === 'end' ? 1 : animate ? (performance.now() - startedAt.current) / travelMs : 0.5;
    const { p, heading } = pointAlong(path, t);
    ref.current.position.set(p.x, 0.06, p.z);
    ref.current.rotation.y = heading - Math.PI / 2;
  });
  return (
    <group ref={ref} scale={2.6}>
      <mesh position={[0.5, 0.26, 0]} castShadow>
        <boxGeometry args={[0.32, 0.32, 0.34]} />
        <meshStandardMaterial color="#d8dcdf" />
      </mesh>
      <mesh position={[-0.15, 0.3, 0]} castShadow>
        <boxGeometry args={[0.85, 0.28, 0.38]} />
        <meshStandardMaterial color={COLORS.teal} emissive={COLORS.teal} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[-0.15, 0.47, 0]} scale={[0.7, 0.22, 0.3]}>
        <dodecahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#7a6a55" flatShading />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.2, 0.08, 0.3]} />
        <meshStandardMaterial color="#1b1f24" />
      </mesh>
    </group>
  );
}

export function StoryActors({ layout }: { layout: CityLayout }) {
  const active = useViewer((s) => s.story.active);
  const step = useViewer((s) => s.story.step);
  const playing = useViewer((s) => s.story.playing);
  const speed = useViewer((s) => s.story.speed);
  const scene = useViewer((s) => s.scene);
  const reduced = useViewer((s) => s.reducedMotion);
  const cast = useMemo(() => (active ? resolveStoryCast(scene) : null), [active, scene]);
  const stepStart = useRef(0);
  useEffect(() => {
    stepStart.current = performance.now();
  }, [step]);

  const path = useMemo(() => {
    if (!cast) return null;
    return routeAlongStreets(toScene(cast.incident.location), toScene(cast.facility.location), layout.roads);
  }, [cast, layout.roads]);

  const plant = useMemo(
    () => (cast ? processingSpot(layout, cast.facility.id, toScene(cast.facility.location)) : null),
    [cast, layout],
  );
  useEffect(() => {
    // Middle of the crusher and shredder group (both extend along +x from their origin).
    setStoryPlant(plant ? { x: plant.x + 2.5, z: plant.z + plant.d * 0.23 } : null);
    return () => setStoryPlant(null);
  }, [plant]);

  if (!cast || !path || !plant) return null;
  const key = stepKey(step);
  const inc = toScene(cast.incident.location);
  const fac = toScene(cast.facility.location);
  const animate = !reduced;
  const between = (from: Parameters<typeof stepIndex>[0], to: Parameters<typeof stepIndex>[0]) =>
    step >= stepIndex(from) && step <= stepIndex(to);

  // Dust over the pile: full until it is damped, thinner while it waits, gone once it is collected.
  const hazeLevel = stepReached(step, 'arrive')
    ? 0
    : stepReached(step, 'transport')
      ? 0.15
      : stepReached(step, 'suppress')
        ? 0.4
        : stepReached(step, 'appear')
          ? 1
          : 0;
  const points = path.map((p) => new THREE.Vector3(p.x, 0.35, p.z));
  const colors = path.map((_, i) => new THREE.Color(COLORS.warning).lerp(new THREE.Color(COLORS.teal), i / (path.length - 1)));
  const truckAt = key === 'dispatch' ? 'start' : key === 'transport' ? 'moving' : 'end';

  return (
    <group>
      {hazeLevel > 0 ? (
        <Sparkles
          position={[inc.x, 1.5, inc.z]}
          count={Math.round(90 * hazeLevel)}
          scale={[12, 4, 12]}
          size={7}
          speed={animate ? 0.35 : 0}
          color={COLORS.warning}
          opacity={0.5 * hazeLevel}
          noise={1}
        />
      ) : null}
      {key === 'appear' ? (
        <group position={[inc.x, 0, inc.z]}>
          <PulseRing color={COLORS.warning} radius={2.2} animate={animate} />
        </group>
      ) : null}

      {/* Simulated dust suppression at the pile until it is collected */}
      {between('suppress', 'transport') ? (
        <group position={[inc.x + 2.6, 0.06, inc.z + 2.2]} rotation-y={Math.PI * 0.75} scale={2.2}>
          <WaterSprinkler running animate={animate} />
        </group>
      ) : null}

      {between('match', 'outcome') && stepReached(step, 'transport') ? (
        <Line points={points} vertexColors={colors} lineWidth={3} transparent opacity={0.9} />
      ) : key === 'match' || key === 'dispatch' ? (
        <Line points={points} vertexColors={colors} lineWidth={2} transparent opacity={0.55} />
      ) : null}

      {between('dispatch', 'outcome') ? (
        <Truck
          path={path}
          at={truckAt}
          travelMs={stepDuration(stepIndex('transport'), speed) * 0.9}
          startedAt={stepStart}
          animate={animate && playing}
        />
      ) : null}

      {/* Simulated processing equipment in the facility yard */}
      {between('process', 'outcome') ? (
        <group>
          <group position={[plant.x, 0.06, plant.z + plant.d * 0.15]} scale={2.2}>
            <WasteCrusher running={key === 'process'} animate={animate} />
          </group>
          <group position={[plant.x, 0.06, plant.z + plant.d * 0.3]} scale={2.2}>
            <MobileShredder running={key === 'process'} animate={animate} />
          </group>
        </group>
      ) : null}

      {key === 'arrive' ? (
        <group position={[fac.x, 0, fac.z]}>
          <PulseRing color={COLORS.teal} radius={3} animate={animate} speed={0.8} />
        </group>
      ) : null}
      {key === 'outcome' ? (
        <group position={[fac.x, 0, fac.z]}>
          <PulseRing color={COLORS.success} radius={4} animate={animate} speed={0.6} />
        </group>
      ) : null}
    </group>
  );
}
