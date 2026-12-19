/**
 * Static city: ground, blocks, buildings, rooftop details, trees, streetlights,
 * lane markings and ambient traffic. All repeated geometry is instanced.
 */
import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '../theme';
import type { Block, Building, CityLayout, Dash, Light, RoofItem, Tree, Zone } from './generate';
import { useInstanceLayout } from './instancing';
import { createFacadeMaterial, createRadialTexture } from './materials';

/** Builds a three.js resource once per `key` and disposes it when replaced or unmounted. */
function useDisposable<T extends { dispose: () => void }>(factory: () => T, key?: unknown): T {
  // The factory is a new closure every render; `key` is the one value it depends on.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => factory(), [key]);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

const ZONE_COLOR: Record<Zone, string> = {
  residential: COLORS.kerb,
  apartments: '#1f2a28',
  commercial: '#262e36',
  industrial: '#20262c',
  park: COLORS.park,
  emptyPlot: COLORS.dirt,
  site: COLORS.site,
  facility: COLORS.facility,
};

// ---------------------------------------------------------------------------

function Ground({ extent }: { extent: number }) {
  return (
    <group>
      {/* Asphalt inside the study area: blocks sit on it, so roads are the gaps. */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <planeGeometry args={[extent * 2, extent * 2]} />
        <meshStandardMaterial color={COLORS.asphalt} roughness={0.95} />
      </mesh>
      {/* Surroundings fade into the background. */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05}>
        <planeGeometry args={[extent * 8, extent * 8]} />
        <meshStandardMaterial color={COLORS.ground} roughness={1} />
      </mesh>
    </group>
  );
}

const BlockSlabs = memo(function BlockSlabs({ blocks }: { blocks: Block[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useDisposable(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const mat = useDisposable(() => new THREE.MeshStandardMaterial({ roughness: 0.95 }));
  useInstanceLayout(ref, blocks, (b, o) => {
    o.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2);
    o.scale.set(b.x1 - b.x0, 0.06, b.z1 - b.z0);
    return ZONE_COLOR[b.zone];
  });
  return <instancedMesh ref={ref} args={[geo, mat, blocks.length]} receiveShadow />;
});

const Buildings = memo(function Buildings({ buildings, windows }: { buildings: Building[]; windows: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useDisposable(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const mat = useDisposable(() => createFacadeMaterial({ windows }), windows);
  useInstanceLayout(ref, buildings, (b, o) => {
    o.position.set(b.x, 0.06, b.z);
    o.scale.set(b.w, b.h, b.d);
    return b.color;
  });
  return <instancedMesh ref={ref} args={[geo, mat, Math.max(1, buildings.length)]} castShadow receiveShadow />;
});

/** Thin roof parapet caps so roofs read as flat Indian terraces. */
const RoofCaps = memo(function RoofCaps({ buildings }: { buildings: Building[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useDisposable(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const mat = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#2b3138', roughness: 0.9 }));
  useInstanceLayout(ref, buildings, (b, o) => {
    o.position.set(b.x, 0.06 + b.h, b.z);
    o.scale.set(b.w * 0.96, 0.03, b.d * 0.96);
  });
  return <instancedMesh ref={ref} args={[geo, mat, Math.max(1, buildings.length)]} receiveShadow />;
});

const RoofDetails = memo(function RoofDetails({ tanks, rooms }: { tanks: RoofItem[]; rooms: Building[] }) {
  const tankRef = useRef<THREE.InstancedMesh>(null);
  const roomRef = useRef<THREE.InstancedMesh>(null);
  const tankGeo = useDisposable(() => new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10).translate(0, 0.06, 0));
  const tankMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.6 }));
  const roomGeo = useDisposable(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const roomMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#3a4048', roughness: 0.9 }));
  useInstanceLayout(tankRef, tanks, (t, o) => {
    o.position.set(t.x, t.y + 0.09, t.z);
    o.scale.setScalar(t.s);
  });
  useInstanceLayout(roomRef, rooms, (r, o) => {
    o.position.set(r.x, 0.06 + r.h - 0.26, r.z);
    o.scale.set(r.w, 0.26, r.d);
  });
  return (
    <group>
      <instancedMesh ref={tankRef} args={[tankGeo, tankMat, Math.max(1, tanks.length)]} castShadow />
      <instancedMesh ref={roomRef} args={[roomGeo, roomMat, Math.max(1, rooms.length)]} castShadow />
    </group>
  );
});

const Trees = memo(function Trees({ trees }: { trees: Tree[] }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);
  const trunkGeo = useDisposable(() => new THREE.CylinderGeometry(0.03, 0.045, 0.4, 5).translate(0, 0.2, 0));
  const trunkMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#3b2f26', roughness: 1 }));
  const crownGeo = useDisposable(() => new THREE.IcosahedronGeometry(0.34, 1));
  const crownMat = useDisposable(() => new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }));
  const greens = ['#1f3a2c', '#24402f', '#1b3328', '#2a4a33', '#203628'];
  useInstanceLayout(trunkRef, trees, (t, o) => {
    o.position.set(t.x, 0.06, t.z);
    o.scale.setScalar(t.s);
  });
  useInstanceLayout(crownRef, trees, (t, o, i) => {
    o.position.set(t.x, 0.06 + 0.52 * t.s, t.z);
    o.scale.set(t.s, t.s * 0.85, t.s);
    o.rotation.y = i * 1.3;
    return greens[i % greens.length];
  });
  return (
    <group>
      <instancedMesh ref={trunkRef} args={[trunkGeo, trunkMat, Math.max(1, trees.length)]} />
      <instancedMesh ref={crownRef} args={[crownGeo, crownMat, Math.max(1, trees.length)]} castShadow receiveShadow />
    </group>
  );
});

const StreetLights = memo(function StreetLights({ lights }: { lights: Light[] }) {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);
  const poleGeo = useDisposable(() => {
    // Pole + arm merged into one geometry via a group of two boxes.
    const pole = new THREE.BoxGeometry(0.03, 0.85, 0.03).translate(0, 0.425, 0);
    const arm = new THREE.BoxGeometry(0.02, 0.02, 0.28).translate(0, 0.84, 0.14);
    const merged = mergeBoxes([pole, arm]);
    pole.dispose();
    arm.dispose();
    return merged;
  });
  const poleMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#2f3740', roughness: 0.6, metalness: 0.4 }));
  const headGeo = useDisposable(() => new THREE.BoxGeometry(0.06, 0.025, 0.12));
  const headMat = useDisposable(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.lamp).multiplyScalar(1.6), toneMapped: false }));
  const poolTex = useDisposable(() => createRadialTexture('rgba(255,214,150,0.55)', 'rgba(255,214,150,0)'));
  const poolGeo = useDisposable(() => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const poolMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [poolTex],
  );
  useInstanceLayout(poleRef, lights, (l, o) => {
    o.position.set(l.x, 0.06, l.z);
    o.rotation.y = l.rot;
  });
  useInstanceLayout(headRef, lights, (l, o) => {
    o.position.set(l.x + Math.sin(l.rot) * 0.27, 0.06 + 0.82, l.z + Math.cos(l.rot) * 0.27);
    o.rotation.y = l.rot;
  });
  useInstanceLayout(poolRef, lights, (l, o) => {
    o.position.set(l.x + Math.sin(l.rot) * 0.5, 0.075, l.z + Math.cos(l.rot) * 0.5);
    o.scale.setScalar(2.4);
  });
  return (
    <group>
      <instancedMesh ref={poleRef} args={[poleGeo, poleMat, Math.max(1, lights.length)]} />
      <instancedMesh ref={headRef} args={[headGeo, headMat, Math.max(1, lights.length)]} />
      <instancedMesh ref={poolRef} args={[poolGeo, poolMat, Math.max(1, lights.length)]} renderOrder={1} />
    </group>
  );
});

const LaneMarkings = memo(function LaneMarkings({ dashes, roads }: { dashes: Dash[]; roads: CityLayout['roads'] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useDisposable(() => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const mat = useDisposable(() => new THREE.MeshBasicMaterial({ color: '#5b6470', polygonOffset: true, polygonOffsetFactor: -1 }));
  useInstanceLayout(ref, dashes, (d, o) => {
    o.position.set(d.x, 0.002, d.z);
    o.scale.set(d.axis === 'x' ? d.len : 0.05, 1, d.axis === 'z' ? d.len : 0.05);
  });
  const medians = roads.filter((r) => r.major);
  return (
    <group>
      <instancedMesh ref={ref} args={[geo, mat, Math.max(1, dashes.length)]} />
      {medians.map((r) => (
        <mesh
          key={`${r.axis}${r.at}`}
          position={r.axis === 'z' ? [r.at, 0.04, 0] : [0, 0.04, r.at]}
          receiveShadow
        >
          <boxGeometry args={r.axis === 'z' ? [0.45, 0.08, r.to - r.from] : [r.to - r.from, 0.08, 0.35]} />
          <meshStandardMaterial color="#2a3238" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
});

/** Ambient traffic on major roads: a quiet sign of life, not data. */
const Traffic = memo(function Traffic({ roads, animate }: { roads: CityLayout['roads']; animate: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);
  const cars = useMemo(() => {
    const out: { road: CityLayout['roads'][number]; t: number; lane: number; speed: number; color: string }[] = [];
    const palette = ['#c9ced4', '#2b2f35', '#7d1f1f', '#e3e5e8', '#39414a', '#b9a37a'];
    let k = 0;
    for (const road of roads) {
      const n = road.major ? 70 : road.width >= 1.9 ? 14 : 0;
      for (let i = 0; i < n; i++, k++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const laneOffset = road.major ? 0.45 + (i % 4 < 2 ? 0 : 0.55) : 0.35;
        out.push({
          road,
          t: road.from + ((k * 37.7) % (road.to - road.from)),
          lane: dir * laneOffset,
          speed: dir * (2.2 + ((k * 13) % 10) / 6),
          color: palette[k % palette.length]!,
        });
      }
    }
    return out;
  }, [roads]);
  const geo = useDisposable(() => new THREE.BoxGeometry(0.18, 0.12, 0.42).translate(0, 0.08, 0));
  const mat = useDisposable(() => new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }));
  const lightGeo = useDisposable(() => new THREE.BoxGeometry(0.16, 0.03, 0.02));
  const lightMat = useDisposable(() => new THREE.MeshBasicMaterial({ color: '#fff3d6', toneMapped: false }));
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorSet = useRef(false);

  useFrame((_, dt) => {
    const mesh = ref.current;
    const lm = lightsRef.current;
    if (!mesh || !lm) return;
    const step = animate ? Math.min(dt, 0.05) : 0;
    cars.forEach((c, i) => {
      const len = c.road.to - c.road.from;
      c.t += c.speed * step;
      if (c.t > c.road.to) c.t -= len;
      if (c.t < c.road.from) c.t += len;
      const along = c.t;
      if (c.road.axis === 'z') {
        dummy.position.set(c.road.at + c.lane, 0.0, along);
        dummy.rotation.set(0, c.speed > 0 ? 0 : Math.PI, 0);
      } else {
        dummy.position.set(along, 0.0, c.road.at - c.lane);
        dummy.rotation.set(0, c.speed > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      }
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (!colorSet.current) mesh.setColorAt(i, new THREE.Color(c.color));
      dummy.translateZ(0.22);
      dummy.translateY(0.1);
      dummy.updateMatrix();
      lm.setMatrixAt(i, dummy.matrix);
    });
    colorSet.current = true;
    mesh.instanceMatrix.needsUpdate = true;
    lm.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={ref} args={[geo, mat, Math.max(1, cars.length)]} frustumCulled={false} castShadow />
      <instancedMesh ref={lightsRef} args={[lightGeo, lightMat, Math.max(1, cars.length)]} frustumCulled={false} />
    </group>
  );
});

function mergeBoxes(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // Small local merge (avoids importing three/examples for two boxes).
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let offset = 0;
  for (const g of geos) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    const idx = g.getIndex();
    if (idx) for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + offset);
    offset += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setIndex(indices);
  return out;
}

export const City = memo(function City({ layout, animate }: { layout: CityLayout; animate: boolean }) {
  const lit = useMemo(() => layout.buildings.filter((b) => b.kind !== 'shed'), [layout]);
  const sheds = useMemo(() => layout.buildings.filter((b) => b.kind === 'shed'), [layout]);
  return (
    <group>
      <Ground extent={layout.extent} />
      <BlockSlabs blocks={layout.blocks} />
      <Buildings buildings={lit} windows />
      <Buildings buildings={sheds} windows={false} />
      <RoofCaps buildings={lit} />
      <RoofDetails tanks={layout.roofTanks} rooms={layout.roofRooms} />
      <Trees trees={layout.trees} />
      <StreetLights lights={layout.lights} />
      <LaneMarkings dashes={layout.dashes} roads={layout.roads} />
      <Traffic roads={layout.roads} animate={animate} />
    </group>
  );
});
