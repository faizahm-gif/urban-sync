/**
 * Orbit/pan/zoom with limits, preset views, smooth focus and story framing.
 * Transitions are exponential damping toward a goal; reduced motion snaps.
 */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { SceneData, SceneRecord } from '../contracts/types';
import { SCENE_HALF_EXTENT, metresToUnits, toScene, type ScenePoint } from '../geo/projection';
import { findRecord, visibleScene, zoomBucketFor } from '../state/selectors';
import { actions, viewerStore, type CameraCommand, type CameraView } from '../state/store';
import { resolveStoryCast, STORY_STEPS, storyPlant } from '../story/story';

export interface CameraGoal {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export const OVERVIEW: CameraGoal = {
  position: new THREE.Vector3(95, 105, 150),
  target: new THREE.Vector3(-20, 0, -15),
};

const DIRECTIONS: Record<CameraView, THREE.Vector3> = {
  overview: new THREE.Vector3(0.55, 0.62, 0.78).normalize(),
  incidents: new THREE.Vector3(0.45, 0.75, 0.6).normalize(),
  airQuality: new THREE.Vector3(-0.4, 0.85, 0.55).normalize(),
  facilities: new THREE.Vector3(0.6, 0.55, -0.55).normalize(),
};

/** Frames a set of scene points from a direction, with a minimum framing radius. */
export function frame(points: ScenePoint[], dir: THREE.Vector3, fovDeg: number, minRadius = 25): CameraGoal {
  if (points.length === 0) return { position: OVERVIEW.position.clone(), target: OVERVIEW.target.clone() };
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  }
  const target = new THREE.Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
  const radius = Math.max(minRadius, Math.hypot(maxX - minX, maxZ - minZ) / 2);
  const dist = Math.min(420, (radius / Math.sin(THREE.MathUtils.degToRad(fovDeg) / 2)) * 0.85);
  return { position: target.clone().addScaledVector(dir, dist), target };
}

function recordPoints(records: SceneRecord[]): ScenePoint[] {
  return records.map((r) => toScene(r.location));
}

export function goalForView(view: CameraView, scene: SceneData, fov: number): CameraGoal {
  const visible = visibleScene(scene, viewerStore.getState().layers);
  switch (view) {
    case 'overview':
      return { position: OVERVIEW.position.clone(), target: OVERVIEW.target.clone() };
    case 'incidents':
      return frame(recordPoints(visible.incidents), DIRECTIONS.incidents, fov);
    case 'airQuality': {
      const pts = recordPoints([...visible.sensors, ...visible.riskZones]);
      for (const z of visible.riskZones) {
        const c = toScene(z.location);
        const r = metresToUnits(z.radiusMetres);
        pts.push({ x: c.x - r, z: c.z - r }, { x: c.x + r, z: c.z + r });
      }
      return frame(pts, DIRECTIONS.airQuality, fov);
    }
    case 'facilities':
      return frame(recordPoints(visible.facilities), DIRECTIONS.facilities, fov, 40);
  }
}

export function goalForRecord(record: SceneRecord, current: THREE.Vector3, currentTarget: THREE.Vector3): CameraGoal {
  const p = toScene(record.location);
  const target = new THREE.Vector3(p.x, 1, p.z);
  const distance = record.kind === 'facility' ? 38 : record.kind === 'riskZone' ? Math.max(40, metresToUnits(record.radiusMetres) * 2.4) : 24;
  // Keep the user's viewing direction horizontally; use a consistent elevation.
  const flat = current.clone().sub(currentTarget).setY(0);
  if (flat.lengthSq() < 1e-3) flat.set(0.6, 0, 0.8);
  flat.normalize();
  const elev = 0.85; // ~49°
  const dir = new THREE.Vector3(flat.x * Math.cos(elev), Math.sin(elev), flat.z * Math.cos(elev));
  return { position: target.clone().addScaledVector(dir, distance), target };
}

/**
 * Story mode keeps a caption panel over the bottom of the view. Sliding the
 * shot toward the camera (along the ground) lifts the subject above it.
 */
function liftAbovePanel(goal: CameraGoal, share = 0.14): CameraGoal {
  const toCamera = goal.position.clone().sub(goal.target);
  const flat = toCamera.clone().setY(0);
  if (flat.lengthSq() < 1e-6) return goal;
  const shift = flat.normalize().multiplyScalar(toCamera.length() * share);
  return { position: goal.position.clone().add(shift), target: goal.target.clone().add(shift) };
}

export function goalForStory(step: number, scene: SceneData): CameraGoal | null {
  const goal = storyShot(step, scene);
  return goal ? liftAbovePanel(goal) : null;
}

function storyShot(step: number, scene: SceneData): CameraGoal | null {
  const cast = resolveStoryCast(scene);
  if (!cast) return null;
  const inc = toScene(cast.incident.location);
  const fac = toScene(cast.facility.location);
  const key = STORY_STEPS[step]?.key;
  const at = (p: ScenePoint, dist: number, dir: THREE.Vector3) => {
    const target = new THREE.Vector3(p.x, 0.5, p.z);
    return { position: target.clone().addScaledVector(dir.clone().normalize(), dist), target };
  };
  const framed = frame([inc, fac], new THREE.Vector3(0.35, 0.8, 0.5).normalize(), 42, 20);
  // Pull back so both ends stay clear of the side panels and caption.
  const both = { target: framed.target, position: framed.target.clone().lerp(framed.position, 1.35) };
  switch (key) {
    case 'city':
      return { position: OVERVIEW.position.clone(), target: OVERVIEW.target.clone() };
    case 'air': {
      const pts = scene.sensors.map((r) => toScene(r.location));
      for (const z of scene.riskZones) {
        const c = toScene(z.location);
        const r = metresToUnits(z.radiusMetres);
        pts.push({ x: c.x - r, z: c.z - r }, { x: c.x + r, z: c.z + r });
      }
      return pts.length ? frame(pts, DIRECTIONS.airQuality, 42) : at(inc, 90, DIRECTIONS.airQuality);
    }
    case 'appear':
      return at(inc, 55, new THREE.Vector3(0.7, 0.55, 0.6));
    case 'report':
      return at(inc, 26, new THREE.Vector3(0.6, 0.5, 0.75));
    case 'classify':
      return at(inc, 18, new THREE.Vector3(0.9, 0.45, 0.3));
    case 'review':
      return at(inc, 22, new THREE.Vector3(-0.3, 0.55, 0.8));
    case 'suppress':
      return at(inc, 20, new THREE.Vector3(-0.75, 0.45, -0.3));
    case 'match':
      return both;
    case 'dispatch':
      return at(inc, 24, new THREE.Vector3(0.4, 0.5, -0.8));
    case 'transport':
      return both;
    case 'arrive':
      return at(fac, 40, new THREE.Vector3(0.55, 0.6, 0.6));
    case 'process':
      return at(storyPlant() ?? fac, 24, new THREE.Vector3(-0.35, 0.55, 0.75));
    case 'outcome':
      return at(fac, 55, new THREE.Vector3(-0.5, 0.7, 0.6));
    case 'measure':
      return { position: OVERVIEW.position.clone(), target: OVERVIEW.target.clone() };
    default:
      return null;
  }
}

export function CameraRig() {
  const { camera, invalidate } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const goal = useRef<CameraGoal | null>(null);
  const lastSeq = useRef(0);

  useEffect(() => {
    camera.position.copy(OVERVIEW.position);
    controls.current?.target.copy(OVERVIEW.target);
    controls.current?.update();
  }, [camera]);

  useEffect(() => {
    const handle = (cmd: CameraCommand | null) => {
      if (!cmd || cmd.seq === lastSeq.current || !controls.current) return;
      lastSeq.current = cmd.seq;
      const state = viewerStore.getState();
      const fov = (camera as THREE.PerspectiveCamera).fov ?? 42;
      let next: CameraGoal | null = null;
      if (cmd.type === 'view') next = goalForView(cmd.view, state.scene, fov);
      else if (cmd.type === 'focus') {
        const rec = findRecord(state.scene, cmd.id);
        if (rec) next = goalForRecord(rec, camera.position, controls.current.target);
      } else if (cmd.type === 'focusPoint') {
        const target = new THREE.Vector3(cmd.x, 0, cmd.z);
        const dir = camera.position.clone().sub(controls.current.target).normalize();
        next = { target, position: target.clone().addScaledVector(dir, cmd.distance) };
      } else if (cmd.type === 'story') next = goalForStory(cmd.step, state.scene);
      if (!next) return;
      if (state.reducedMotion) {
        camera.position.copy(next.position);
        controls.current.target.copy(next.target);
        controls.current.update();
        goal.current = null;
      } else goal.current = next;
      invalidate();
    };
    handle(viewerStore.getState().cameraCommand);
    return viewerStore.subscribe(() => handle(viewerStore.getState().cameraCommand));
  }, [camera, invalidate]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    if (goal.current) {
      const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3.2);
      camera.position.lerp(goal.current.position, k);
      c.target.lerp(goal.current.target, k);
      if (camera.position.distanceTo(goal.current.position) < 0.05 && c.target.distanceTo(goal.current.target) < 0.05) {
        goal.current = null;
      }
    }
    // Keep the orbit target inside the study area.
    const lim = SCENE_HALF_EXTENT - 10;
    c.target.x = THREE.MathUtils.clamp(c.target.x, -lim, lim);
    c.target.z = THREE.MathUtils.clamp(c.target.z, -lim, lim);
    c.target.y = THREE.MathUtils.clamp(c.target.y, 0, 5);
    c.update();
    const bucket = zoomBucketFor(camera.position.distanceTo(c.target));
    if (bucket !== viewerStore.getState().zoomBucket) actions.setZoomBucket(bucket);
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={520}
      minPolarAngle={0.12}
      maxPolarAngle={1.36}
      zoomSpeed={0.8}
      panSpeed={0.9}
      rotateSpeed={0.6}
      screenSpacePanning={false}
      onStart={() => {
        goal.current = null;
        actions.userMovedCamera();
      }}
    />
  );
}
