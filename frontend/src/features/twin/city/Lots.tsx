/**
 * Distinct footprints for construction sites and recovery facilities.
 * Geometry is illustrative (APPROXIMATE DEMO GEOMETRY), placed on the block
 * that contains the record's coordinates.
 */
import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '../theme';
import { rng, type Lot } from './generate';
import { useInstanceLayout } from './instancing';


/** Compound footprint (capped) centred on the record, clamped inside the lot. */
export function footprint(lot: Lot, max: number) {
  const w = Math.min(lot.x1 - lot.x0, max);
  const d = Math.min(lot.z1 - lot.z0, max);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  return {
    w,
    d,
    cx: clamp(lot.at.x, lot.x0 + w / 2, lot.x1 - w / 2),
    cz: clamp(lot.at.z, lot.z0 + d / 2, lot.z1 - d / 2),
  };
}

const CONCRETE = '#6b7076';
const TIN = '#2c4f63';

function Box({
  p,
  s,
  color,
  rough = 0.85,
  metal = 0.05,
  emissive,
  shadow = true,
}: {
  p: [number, number, number];
  s: [number, number, number];
  color: string;
  rough?: number;
  metal?: number;
  emissive?: string;
  shadow?: boolean;
}) {
  return (
    <mesh position={p} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={color}
        roughness={rough}
        metalness={metal}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? 1.2 : 0}
      />
    </mesh>
  );
}

function Perimeter({ w, d, height, color }: { w: number; d: number; height: number; color: string }) {
  const t = 0.05;
  return (
    <group>
      <Box p={[0, height / 2, -d / 2]} s={[w, height, t]} color={color} shadow={false} />
      <Box p={[0, height / 2, d / 2]} s={[w * 0.75, height, t]} color={color} shadow={false} />
      <Box p={[-w / 2, height / 2, 0]} s={[t, height, d]} color={color} shadow={false} />
      <Box p={[w / 2, height / 2, 0]} s={[t, height, d]} color={color} shadow={false} />
    </group>
  );
}

function Crane({ animate, height }: { animate: boolean; height: number }) {
  const jib = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (animate && jib.current) jib.current.rotation.y += dt * 0.06;
  });
  const yellow = '#c8a03a';
  return (
    <group>
      <Box p={[0, height / 2, 0]} s={[0.28, height, 0.28]} color={yellow} metal={0.4} rough={0.5} />
      <group ref={jib} position={[0, height, 0]}>
        <Box p={[3.6, 0.12, 0]} s={[8.5, 0.18, 0.2]} color={yellow} metal={0.4} rough={0.5} />
        <Box p={[-1.8, 0.12, 0]} s={[3.2, 0.2, 0.24]} color={yellow} metal={0.4} rough={0.5} />
        <Box p={[-3.1, -0.05, 0]} s={[0.7, 0.45, 0.4]} color="#4a4d52" />
        <Box p={[0.35, -0.15, 0]} s={[0.4, 0.35, 0.35]} color="#d9dde1" />
        <Box p={[0, 0.7, 0]} s={[0.12, 1.2, 0.12]} color={yellow} />
        {/* Hoist cable and hook block */}
        <Box p={[5.5, -1.6, 0]} s={[0.015, 3.2, 0.015]} color="#9aa1a8" shadow={false} />
        <Box p={[5.5, -3.25, 0]} s={[0.14, 0.14, 0.14]} color="#2b2f33" />
        {/* Aviation warning light, kept dim */}
        <mesh position={[0, 1.35, 0]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color={COLORS.danger} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function DebrisPiles({ seed, count, spreadX, spreadZ }: { seed: number; count: number; spreadX: number; spreadZ: number }) {
  const piles = useMemo(() => {
    const r = rng(seed);
    const colors = ['#7a6a55', '#6e6a66', '#8a5a44', '#5f5a52', '#8f7a58'];
    return Array.from({ length: count }, (_, i) => ({
      x: (r() - 0.5) * spreadX,
      z: (r() - 0.5) * spreadZ,
      s: 0.5 + r() * 0.9,
      rot: r() * Math.PI,
      color: colors[i % colors.length]!,
    }));
  }, [seed, count, spreadX, spreadZ]);
  return (
    <group>
      {piles.map((p, i) => (
        <mesh key={i} position={[p.x, 0.06, p.z]} rotation={[0, p.rot, 0]} scale={[p.s * 1.4, p.s * 0.55, p.s]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial color={p.color} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/** Reinforced-concrete frame under construction. */
function ConcreteFrame({ floors, cols, rows, span }: { floors: number; cols: number; rows: number; span: number }) {
  const colRef = useRef<THREE.InstancedMesh>(null);
  const slabRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: CONCRETE, roughness: 0.95 }), []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  const columns = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let f = 0; f < floors; f++)
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) out.push([(i - (cols - 1) / 2) * span, f * 0.34 + 0.17, (j - (rows - 1) / 2) * span]);
    return out;
  }, [floors, cols, rows, span]);
  const slabs = useMemo(() => Array.from({ length: floors - 1 }, (_, f) => (f + 1) * 0.34), [floors]);
  useInstanceLayout(colRef, columns, (c, o) => {
    o.position.set(c[0], c[1], c[2]);
    o.scale.set(0.09, 0.34, 0.09);
  });
  useInstanceLayout(slabRef, slabs, (y, o) => {
    o.position.set(0, y, 0);
    o.scale.set((cols - 1) * span + 0.3, 0.06, (rows - 1) * span + 0.3);
  });
  return (
    <group>
      <instancedMesh ref={colRef} args={[geo, mat, columns.length]} castShadow receiveShadow />
      <instancedMesh ref={slabRef} args={[geo, mat, Math.max(1, slabs.length)]} castShadow receiveShadow />
    </group>
  );
}

export const ConstructionSite = memo(function ConstructionSite({ lot, animate }: { lot: Lot; animate: boolean }) {
  const { w, d, cx, cz } = footprint(lot, 30);
  const seed = Math.abs(Math.round(cx * 31 + cz * 17));
  return (
    <group position={[cx, 0.06, cz]}>
      <Perimeter w={w - 0.6} d={d - 0.6} height={0.24} color={TIN} />
      <group position={[-w * 0.18, 0, -d * 0.12]}>
        <ConcreteFrame floors={5} cols={4} rows={3} span={1.4} />
      </group>
      <group position={[w * 0.12, 0, -d * 0.3]}>
        <Crane animate={animate} height={6.5} />
      </group>
      <group position={[w * 0.15, 0, d * 0.18]}>
        <DebrisPiles seed={seed} count={9} spreadX={w * 0.45} spreadZ={d * 0.35} />
      </group>
      {/* Sand and aggregate heaps */}
      <mesh position={[-w * 0.3, 0.3, d * 0.28]} castShadow>
        <coneGeometry args={[1.1, 0.6, 16]} />
        <meshStandardMaterial color="#8c7a5b" roughness={1} />
      </mesh>
      <Box p={[w * 0.32, 0.2, d * 0.36]} s={[1.6, 0.4, 0.9]} color="#3c4a57" />
    </group>
  );
});

export const FacilityCompound = memo(function FacilityCompound({ lot, highlighted }: { lot: Lot; highlighted: boolean }) {
  const { w, d, cx, cz } = footprint(lot, 34);
  const shedW = Math.min(12, w * 0.42);
  const shedD = Math.min(16, d * 0.5);
  const accent = highlighted ? COLORS.teal : '#1f8f82';
  return (
    <group position={[cx, 0.06, cz]}>
      <Perimeter w={w - 0.6} d={d - 0.6} height={0.18} color="#5d6872" />
      {/* Processing shed with pitched roof */}
      <group position={[-w * 0.2, 0, -d * 0.15]}>
        <Box p={[0, 0.65, 0]} s={[shedW, 1.3, shedD]} color="#7a8690" />
        {/* Gable roof: two tilted panels meeting at a ridge along the shed's length */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[(side * shedW) / 4, 1.3 + (shedW / 4) * Math.tan(0.32), 0]}
            rotation={[0, 0, -side * 0.32]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[shedW / 2 / Math.cos(0.32) + 0.1, 0.06, shedD + 0.3]} />
            <meshStandardMaterial color="#8d99a3" roughness={0.45} metalness={0.45} />
          </mesh>
        ))}
        <Box p={[0, 1.31, shedD / 2 + 0.01]} s={[shedW, 0.04, 0.03]} color={accent} emissive={accent} shadow={false} />
      </group>
      {/* Secondary shed */}
      <Box p={[w * 0.25, 0.45, -d * 0.28]} s={[shedW * 0.6, 0.9, shedD * 0.45]} color="#6f7b85" />
      {/* Stockpiles: recycled aggregate, brick fines, sand */}
      {[
        [w * 0.18, d * 0.16, '#a3a7ab', 1.6],
        [w * 0.32, d * 0.3, '#a86e55', 1.2],
        [w * 0.05, d * 0.32, '#bba57c', 1.1],
      ].map(([x, z, color, s], i) => (
        <mesh key={i} position={[x as number, ((s as number) * 0.55) / 2, z as number]} castShadow receiveShadow>
          <coneGeometry args={[s as number, (s as number) * 0.55, 18]} />
          <meshStandardMaterial color={color as string} roughness={1} />
        </mesh>
      ))}
      {/* Conveyor from the shed to the aggregate pile */}
      <mesh position={[w * 0.02, 0.55, d * 0.05]} rotation={[0, -0.6, 0.18]} castShadow>
        <boxGeometry args={[5, 0.08, 0.35]} />
        <meshStandardMaterial color="#353c43" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* Weighbridge and site office */}
      <Box p={[-w * 0.3, 0.02, d * 0.36]} s={[2.4, 0.04, 0.9]} color="#2a3036" shadow={false} />
      <Box p={[w * 0.32, 0.35, -d * 0.02]} s={[1.6, 0.7, 1.2]} color="#8c969e" />
    </group>
  );
});
