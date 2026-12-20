/**
 * Construction and demolition (C&D) processing equipment: water sprinkler,
 * conveyor belt, mobile shredder and jaw crusher.
 *
 * VISUAL SIMULATION ONLY. Starting or stopping a device here animates the
 * model and nothing else: no command is sent to any real equipment
 * (AGENTS.md §7, §9).
 *
 * Built from simple primitives so it renders cheaply: moving material uses one
 * instanced mesh per belt, and every animation mutates refs inside useFrame
 * (no React state per frame). When a device is stopped, or the viewer is in
 * reduced-motion mode, its clock stops and the model holds its last pose.
 */
import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EQUIPMENT_COLORS as C } from '../theme';

type V3 = [number, number, number];

/** Repeatable pseudo-random number in [0, 1) for particle `i`, so spray looks the same every render. */
function hash01(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Particle mist cone (simulated spray). */
export function Mist({ animate, direction = [1, 0.5, 0], spread = 0.35, length = 3, count = 70 }: { animate: boolean; direction?: [number, number, number]; spread?: number; length?: number; count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({ phase: i / count, a: hash01(i, 1) * Math.PI * 2, s: hash01(i, 2) })), [count]);
  const positions = useMemo(() => new Float32Array(count * 3), [count]);
  const dir = useMemo(() => new THREE.Vector3(...direction).normalize(), [direction]);
  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const t = animate ? clock.elapsedTime * 0.5 : 0.35;
    seeds.forEach((sd, i) => {
      const k = (sd.phase + t) % 1;
      const d = k * length;
      const radial = k * spread * length * sd.s;
      positions[i * 3] = dir.x * d + Math.cos(sd.a) * radial;
      positions[i * 3 + 1] = dir.y * d + Math.sin(sd.a) * radial * 0.6 - k * k * 0.6;
      positions[i * 3 + 2] = dir.z * d + Math.sin(sd.a) * radial;
    });
    pts.geometry.attributes.position!.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={C.water} size={0.16} transparent opacity={0.45} depthWrite={false} sizeAttenuation />
    </points>
  );
}


export interface DeviceProps {
  running: boolean;
  animate: boolean;
}

/** Seconds the device has been running. Advances only while running and animating. */
function useRunClock(running: boolean, animate: boolean): RefObject<number> {
  const t = useRef(0);
  useFrame((_, dt) => {
    if (running && animate) t.current += Math.min(dt, 0.1);
  });
  return t;
}

function Box({ p, s, color, metal = 0.35, rough = 0.6, r }: { p: V3; s: V3; color: string; metal?: number; rough?: number; r?: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  );
}

/** Cylinder lying along the z axis (wheels, rollers, shafts). */
function AxleZ({ p, r, len, color, segs = 14, metal = 0.5 }: { p: V3; r: number; len: number; color: string; segs?: number; metal?: number }) {
  return (
    <mesh position={p} rotation-x={Math.PI / 2} castShadow>
      <cylinderGeometry args={[r, r, len, segs]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={metal} />
    </mesh>
  );
}

/** Crawler tracks with idler wheels, shared by the shredder and crusher. */
function Tracks({ length, gauge }: { length: number; gauge: number }) {
  const wheels = [-0.42, -0.14, 0.14, 0.42].map((f) => f * length);
  return (
    <group>
      {[-gauge, gauge].map((z) => (
        <group key={z}>
          <Box p={[0, 0.08, z]} s={[length, 0.16, 0.15]} color={C.track} metal={0.2} rough={0.95} />
          {wheels.map((x) => (
            <AxleZ key={x} p={[x, 0.08, z + Math.sign(z) * 0.08]} r={0.055} len={0.02} color={C.steel} />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Open, flared feed hopper (four-sided funnel). */
function Hopper({ p, top, bottom, height, color }: { p: V3; top: number; bottom: number; height: number; color: string }) {
  return (
    <mesh position={p} rotation-y={Math.PI / 4} castShadow>
      <cylinderGeometry args={[top, bottom, height, 4, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.4} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Stockpile({ p, r, h, color }: { p: V3; r: number; h: number; color: string }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} castShadow receiveShadow>
      <coneGeometry args={[r, h, 18]} />
      <meshStandardMaterial color={color} roughness={1} flatShading />
    </mesh>
  );
}

const ZERO_SCALE = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * An inclined belt conveyor. Material pieces and belt cleats ride along the
 * belt from the low end (-x) to the head end (+x). `y` is the belt height at
 * its midpoint; `angle` lifts the head end. Legs are drawn to the ground.
 */
function Belt({
  p,
  yaw = 0,
  length,
  width,
  angle,
  running,
  animate,
  pieces,
  pieceSize,
  palette,
  speed = 0.35,
}: DeviceProps & {
  p: V3;
  yaw?: number;
  length: number;
  width: number;
  angle: number;
  pieces: number;
  pieceSize: number;
  palette: readonly string[];
  speed?: number;
}) {
  const t = useRunClock(running, animate);
  const pieceRef = useRef<THREE.InstancedMesh>(null);
  const cleatRef = useRef<THREE.InstancedMesh>(null);
  const rollerRefs = useRef<(THREE.Mesh | null)[]>([]);
  const cleats = Math.max(6, Math.round(length * 7));
  const last = useRef(-1);

  const seeds = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        offset: i / pieces + (((i * 7919) % 97) / 97) * (0.6 / pieces),
        z: ((((i * 104729) % 89) / 89) - 0.5) * width * 0.55,
        s: 0.7 + (((i * 31) % 13) / 13) * 0.6,
        rot: new THREE.Euler(i * 1.3, i * 2.1, i * 0.7),
      })),
    [pieces, width],
  );

  useLayoutEffect(() => {
    const mesh = pieceRef.current;
    if (!mesh) return;
    const col = new THREE.Color();
    seeds.forEach((_, i) => mesh.setColorAt(i, col.set(palette[i % palette.length]!)));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seeds, palette]);

  const tmp = useMemo(() => ({ o: new THREE.Object3D(), m: new THREE.Matrix4() }), []);

  useFrame(() => {
    const now = t.current;
    if (now === last.current) return; // stopped: keep the last pose, skip the work
    last.current = now;
    const travel = (now * speed) / length;
    const half = length / 2;
    const pm = pieceRef.current;
    if (pm) {
      seeds.forEach((sd, i) => {
        const k = (sd.offset + travel) % 1;
        // Fade pieces in and out at the ends so the loop does not pop.
        const edge = Math.min(1, k / 0.08, (1 - k) / 0.08);
        if (edge <= 0) {
          pm.setMatrixAt(i, ZERO_SCALE);
          return;
        }
        tmp.o.position.set(-half + k * length, pieceSize * 0.75 + 0.012, sd.z);
        tmp.o.rotation.copy(sd.rot);
        tmp.o.scale.setScalar(sd.s * edge);
        tmp.o.updateMatrix();
        pm.setMatrixAt(i, tmp.o.matrix);
      });
      pm.instanceMatrix.needsUpdate = true;
    }
    const cm = cleatRef.current;
    if (cm) {
      for (let i = 0; i < cleats; i++) {
        const k = (i / cleats + travel) % 1;
        tmp.m.makeTranslation(-half + k * length, 0.012, 0);
        cm.setMatrixAt(i, tmp.m);
      }
      cm.instanceMatrix.needsUpdate = true;
    }
    rollerRefs.current.forEach((r) => {
      if (r) r.rotation.y = -now * speed * 12;
    });
  });

  const legXs = [-0.36, 0.36].map((f) => f * length);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);

  return (
    <group position={[p[0], 0, p[2]]} rotation-y={yaw}>
      {/* Support legs, in the unrotated frame so they stand on the ground */}
      {legXs.map((x) => {
        const top = p[1] + x * sin - 0.05;
        return top > 0.04 ? (
          <group key={x}>
            {[-1, 1].map((side) => (
              <Box key={side} p={[x * cos, top / 2, (side * width) / 2]} s={[0.035, top, 0.035]} color={C.galvanised} />
            ))}
            <Box p={[x * cos, top * 0.45, 0]} s={[0.025, 0.025, width]} color={C.galvanised} />
          </group>
        ) : null;
      })}
      <group position-y={p[1]} rotation-z={angle}>
        {/* Frame and side rails */}
        <Box p={[0, -0.045, 0]} s={[length, 0.06, width + 0.05]} color={C.steel} />
        {[-1, 1].map((side) => (
          <Box key={side} p={[0, 0.03, (side * (width + 0.03)) / 2]} s={[length, 0.05, 0.02]} color={C.safetyYellow} metal={0.25} />
        ))}
        {/* Belt surface */}
        <Box p={[0, 0, 0]} s={[length, 0.012, width]} color={C.belt} metal={0} rough={0.9} />
        {/* Head and tail drums */}
        {[-1, 1].map((side, i) => (
          <mesh
            key={side}
            ref={(m) => {
              rollerRefs.current[i] = m;
            }}
            position={[(side * length) / 2, -0.02, 0]}
            rotation-x={Math.PI / 2}
            castShadow
          >
            <cylinderGeometry args={[0.04, 0.04, width + 0.02, 10]} />
            <meshStandardMaterial color={C.steel} roughness={0.4} metalness={0.6} />
          </mesh>
        ))}
        {/* Cleats show the belt moving even when it is empty */}
        <instancedMesh ref={cleatRef} args={[undefined, undefined, cleats]} frustumCulled={false}>
          <boxGeometry args={[0.012, 0.008, width * 0.92]} />
          <meshStandardMaterial color={C.chassis} roughness={0.9} />
        </instancedMesh>
        <instancedMesh ref={pieceRef} args={[undefined, undefined, pieces]} castShadow frustumCulled={false}>
          <dodecahedronGeometry args={[pieceSize, 0]} />
          <meshStandardMaterial roughness={1} flatShading />
        </instancedMesh>
      </group>
    </group>
  );
}

const RUBBLE_MIX = [C.rubble, C.concrete, C.brick, C.rubble] as const;
const CHIP_MIX = [C.concrete, C.rubble, C.brick] as const;
const AGGREGATE_MIX = [C.aggregate, C.concrete, C.aggregate] as const;

/** Large pieces sitting on the rotors or jaw, jostled while the machine runs. */
function FeedLoad({ p, spread, size, running, animate, count = 4 }: DeviceProps & { p: V3; spread: number; size: number; count?: number }) {
  const t = useRunClock(running, animate);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const seeds = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ x: (((i * 37) % 11) / 11 - 0.5) * spread, z: (((i * 53) % 7) / 7 - 0.5) * spread, ph: i * 1.7 })),
    [count, spread],
  );
  useFrame(() => {
    const now = t.current;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const sd = seeds[i]!;
      m.position.y = Math.abs(Math.sin(now * 9 + sd.ph)) * size * 0.35;
      m.rotation.set(now * 1.5 + sd.ph, sd.ph, now * 0.8);
    });
  });
  return (
    <group position={p}>
      {seeds.map((sd, i) => (
        <group key={i} position={[sd.x, 0, sd.z]}>
          <mesh
            ref={(m) => {
              refs.current[i] = m;
            }}
            castShadow
          >
            <dodecahedronGeometry args={[size * (0.8 + (i % 3) * 0.15), 0]} />
            <meshStandardMaterial color={RUBBLE_MIX[i % RUBBLE_MIX.length]} roughness={1} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// 1. Water sprinkler: tripod rain gun with a rotating head.

export function WaterSprinkler({ running, animate }: DeviceProps) {
  const t = useRunClock(running, animate);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  useFrame(() => {
    const now = t.current;
    if (head.current) head.current.rotation.y = now * 0.6;
    // Impact arm flicks back and forth as the jet strikes it.
    if (arm.current) arm.current.rotation.y = Math.max(0, Math.sin(now * 9)) * 0.6;
  });
  const elevation = 0.45;
  const barrel = 0.36;
  const tip: V3 = [Math.cos(elevation) * barrel + 0.04, 0.08 + Math.sin(elevation) * barrel, 0];
  return (
    <group>
      {/* Tripod */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.17, 0.22, Math.sin(a) * 0.17]} rotation={[Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.5, 8]} />
            <meshStandardMaterial color={C.galvanised} roughness={0.4} metalness={0.7} />
          </mesh>
        );
      })}
      {/* Riser pipe and supply hose */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.5, 12]} />
        <meshStandardMaterial color={C.galvanised} roughness={0.35} metalness={0.75} />
      </mesh>
      <mesh position={[-0.55, 0.03, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 1.0, 10]} />
        <meshStandardMaterial color={C.belt} roughness={0.85} />
      </mesh>
      {/* Rotating head */}
      <group ref={head} position={[0, 0.68, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.09, 14]} />
          <meshStandardMaterial color={C.safetyOrange} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[(Math.cos(elevation) * barrel) / 2 + 0.02, 0.06 + (Math.sin(elevation) * barrel) / 2, 0]} rotation-z={elevation - Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.018, 0.032, barrel, 12]} />
          <meshStandardMaterial color={C.steel} roughness={0.35} metalness={0.8} />
        </mesh>
        {/* Counterweight */}
        <Box p={[-0.09, 0.03, 0]} s={[0.07, 0.05, 0.06]} color={C.chassis} />
        {/* Impact arm */}
        <group ref={arm} position={[0.02, 0.1, 0]}>
          <Box p={[0.12, 0.05, 0.03]} s={[0.24, 0.015, 0.015]} color={C.galvanised} metal={0.7} />
        </group>
        {running ? (
          <group position={tip}>
            <Mist animate={animate} direction={[Math.cos(elevation), Math.sin(elevation), 0]} spread={0.1} length={2.7} count={130} />
          </group>
        ) : null}
      </group>
      {/* Wetted ground under the throw (dust suppression) */}
      {running ? (
        <mesh position-y={0.006} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.4, 2.9, 48]} />
          <meshBasicMaterial color={C.wetGround} transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

// ---------------------------------------------------------------------------
// 2. Conveyor belt: feed hopper, inclined belt, stockpile at the head.

export function ConveyorBelt({ running, animate }: DeviceProps) {
  const length = 2.6;
  const angle = 0.26;
  const y = 0.55;
  const headX = (length / 2) * Math.cos(angle);
  const headY = y + (length / 2) * Math.sin(angle);
  return (
    <group>
      <Hopper p={[-headX + 0.05, y - (length / 2) * Math.sin(angle) + 0.2, 0]} top={0.32} bottom={0.16} height={0.28} color={C.safetyYellow} />
      <Belt p={[0, y, 0]} length={length} width={0.26} angle={angle} running={running} animate={animate} pieces={26} pieceSize={0.045} palette={RUBBLE_MIX} />
      {/* Drive motor at the head drum */}
      <Box p={[headX - 0.05, headY - 0.06, 0.2]} s={[0.14, 0.1, 0.1]} color={C.chassis} />
      <Stockpile p={[headX + 0.35, 0, 0]} r={0.55} h={Math.max(0.3, headY - 0.25)} color={C.rubble} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// 3. Mobile shredder: tracked twin-shaft shredder with discharge conveyor.

function ShredderShaft({ x, dir, t }: { x: number; dir: 1 | -1; t: RefObject<number> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.rotation.z = dir * t.current * 5;
  });
  const discs = [-0.16, -0.08, 0, 0.08, 0.16];
  return (
    <group ref={ref} position={[x, 0, 0]}>
      <AxleZ p={[0, 0, 0]} r={0.025} len={0.42} color={C.steel} />
      {discs.map((z, i) => (
        <group key={z} position-z={z} rotation-z={i * 0.9}>
          <AxleZ p={[0, 0, 0]} r={0.07} len={0.035} color={C.galvanised} segs={6} metal={0.8} />
          {[0, 1, 2].map((k) => (
            <Box key={k} p={[Math.cos((k * 2 * Math.PI) / 3) * 0.08, Math.sin((k * 2 * Math.PI) / 3) * 0.08, 0]} r={[0, 0, (k * 2 * Math.PI) / 3]} s={[0.05, 0.022, 0.035]} color={C.steel} metal={0.8} rough={0.35} />
          ))}
        </group>
      ))}
    </group>
  );
}

export function MobileShredder({ running, animate }: DeviceProps) {
  const t = useRunClock(running, animate);
  return (
    <group>
      <Tracks length={1.5} gauge={0.24} />
      <Box p={[0, 0.21, 0]} s={[1.5, 0.1, 0.5]} color={C.chassis} />
      {/* Power unit with exhaust */}
      <Box p={[-0.5, 0.46, 0]} s={[0.48, 0.4, 0.48]} color={C.safetyYellow} metal={0.25} />
      <Box p={[-0.5, 0.44, 0.245]} s={[0.3, 0.2, 0.01]} color={C.chassis} />
      <mesh position={[-0.6, 0.76, 0.12]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.22, 8]} />
        <meshStandardMaterial color={C.chassis} metalness={0.6} roughness={0.5} />
      </mesh>
      {/* Cutting chamber and hopper */}
      <Box p={[0.18, 0.42, 0]} s={[0.6, 0.32, 0.5]} color={C.safetyYellow} metal={0.25} />
      <Hopper p={[0.18, 0.72, 0]} top={0.5} bottom={0.34} height={0.28} color={C.safetyYellow} />
      <group position={[0.18, 0.6, 0]}>
        <ShredderShaft x={-0.075} dir={1} t={t} />
        <ShredderShaft x={0.075} dir={-1} t={t} />
      </group>
      <FeedLoad p={[0.18, 0.72, 0]} spread={0.3} size={0.09} running={running} animate={animate} />
      {/* Discharge conveyor and shredded output */}
      <Belt p={[0.95, 0.38, 0]} length={1.0} width={0.2} angle={0.3} running={running} animate={animate} pieces={16} pieceSize={0.022} palette={CHIP_MIX} speed={0.3} />
      <Stockpile p={[1.6, 0, 0]} r={0.38} h={0.32} color={C.rubble} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// 4. Construction waste crusher: tracked jaw crusher making aggregate.

function Flywheel({ z, t }: { z: number; t: RefObject<number> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.rotation.z = -t.current * 4;
  });
  return (
    <group ref={ref} position={[0, 0, z]}>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <torusGeometry args={[0.19, 0.025, 8, 24]} />
        <meshStandardMaterial color={C.steel} roughness={0.4} metalness={0.7} />
      </mesh>
      {[0, 1, 2].map((k) => (
        <Box key={k} p={[0, 0, 0]} r={[0, 0, (k * Math.PI) / 3]} s={[0.36, 0.03, 0.02]} color={C.steel} metal={0.7} />
      ))}
      <AxleZ p={[0, 0, 0]} r={0.035} len={0.05} color={C.chassis} />
    </group>
  );
}

export function WasteCrusher({ running, animate }: DeviceProps) {
  const t = useRunClock(running, animate);
  const swingJaw = useRef<THREE.Group>(null);
  const feeder = useRef<THREE.Group>(null);
  useFrame(() => {
    const now = t.current;
    // Eccentric shaft: the swing jaw rocks toward the fixed jaw and back.
    if (swingJaw.current) swingJaw.current.rotation.z = 0.12 + Math.sin(now * 8) * 0.07;
    // Vibrating grizzly feeder.
    if (feeder.current) feeder.current.position.x = Math.sin(now * 40) * 0.006;
  });
  return (
    <group>
      <Tracks length={1.9} gauge={0.25} />
      <Box p={[0, 0.21, 0]} s={[1.9, 0.1, 0.5]} color={C.chassis} />
      {/* Vibrating feeder and hopper at the rear */}
      <group ref={feeder}>
        <Box p={[-0.62, 0.42, 0]} s={[0.5, 0.06, 0.34]} color={C.steel} />
        <Hopper p={[-0.62, 0.6, 0]} top={0.46} bottom={0.28} height={0.3} color={C.safetyOrange} />
        <FeedLoad p={[-0.62, 0.52, 0]} spread={0.26} size={0.08} running={running} animate={animate} count={5} />
      </group>
      {/* Jaw chamber: side cheeks, fixed jaw, swing jaw */}
      <group position={[-0.12, 0, 0]}>
        {[-1, 1].map((side) => (
          <Box key={side} p={[0, 0.5, side * 0.19]} s={[0.42, 0.5, 0.04]} color={C.safetyOrange} metal={0.3} />
        ))}
        <Box p={[0.14, 0.5, 0]} r={[0, 0, -0.12]} s={[0.05, 0.44, 0.34]} color={C.steel} metal={0.6} />
        <group ref={swingJaw} position={[-0.12, 0.72, 0]}>
          <Box p={[0, -0.21, 0]} s={[0.06, 0.42, 0.34]} color={C.galvanised} metal={0.6} />
        </group>
        <group position={[-0.05, 0.72, 0]}>
          <Flywheel z={0.25} t={t} />
          <Flywheel z={-0.25} t={t} />
        </group>
      </group>
      {/* Power unit above the discharge */}
      <Box p={[0.45, 0.58, 0]} s={[0.34, 0.28, 0.44]} color={C.safetyOrange} metal={0.3} />
      <Box p={[0.45, 0.58, 0.225]} s={[0.22, 0.14, 0.01]} color={C.chassis} />
      {/* Discharge conveyor to the aggregate stockpile */}
      <Belt p={[0.75, 0.32, 0]} length={1.5} width={0.22} angle={0.24} running={running} animate={animate} pieces={22} pieceSize={0.02} palette={AGGREGATE_MIX} speed={0.32} />
      <Stockpile p={[1.65, 0, 0]} r={0.45} h={0.42} color={C.aggregate} />
    </group>
  );
}
