/**
 * The 3D canvas. Lazy-loaded by App so the interface (and the WebGL fallback)
 * render before three.js is downloaded.
 */
import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid } from '@react-three/drei';
import * as THREE from 'three';
import { CameraRig } from '../camera/CameraRig';
import { City } from '../city/City';
import { ConstructionSite, FacilityCompound } from '../city/Lots';
import { generateCity, type Reserved } from '../city/generate';
import { toScene } from '../geo/projection';
import { actions, useViewer } from '../state/store';
import { resolveStoryCast, stepReached } from '../story/story';
import { StoryActors } from '../story/StoryActors';
import { COLORS } from '../theme';
import { MarkerLayers } from './MarkerLayers';
import { AnchorProjector } from '../overlay/anchors';

/** Procedural construction sites that exist regardless of data (illustrative). */
const AMBIENT_SITES: Reserved[] = [
  { id: 'site-a', kind: 'site', at: { x: 64, z: 150 } },
  { id: 'site-b', kind: 'site', at: { x: 190, z: 60 } },
  { id: 'site-c', kind: 'site', at: { x: -205, z: -150 } },
];

function useCityLayout() {
  const facilities = useViewer((s) => s.scene.facilities);
  const incidents = useViewer((s) => s.scene.incidents);
  const tasks = useViewer((s) => s.scene.tasks);
  // The layout only depends on where facilities and the story's site are, so
  // it is regenerated rarely (not on every status change).
  const key = useMemo(() => {
    const story = resolveStoryCast({ areaName: '', incidents, facilities, tasks, sensors: [], riskZones: [], equipment: [] });
    const fac = facilities.map((f) => `${f.id}@${f.location.latitude.toFixed(5)},${f.location.longitude.toFixed(5)}`);
    return JSON.stringify({ fac, site: story ? story.incident.location : null });
  }, [facilities, incidents, tasks]);
  return useMemo(() => {
    const parsed = JSON.parse(key) as { fac: string[]; site: { latitude: number; longitude: number } | null };
    const reserved: Reserved[] = [...AMBIENT_SITES];
    for (const f of facilities) reserved.push({ id: f.id, kind: 'facility', at: toScene(f.location) });
    if (parsed.site) reserved.push({ id: 'story-site', kind: 'site', at: toScene(parsed.site) });
    return generateCity({ reserved });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

function Atmosphere() {
  return (
    <>
      <color attach="background" args={[COLORS.background]} />
      <fogExp2 attach="fog" args={[COLORS.background, 0.0017]} />
      <hemisphereLight args={['#7d9cc0', '#1a2129', 1.25]} />
      <ambientLight intensity={0.22} />
      {/* Cool key light with shadows */}
      <directionalLight
        position={[-140, 200, 110]}
        intensity={2.1}
        color="#d4def2"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      >
        <orthographicCamera attach="shadow-camera" args={[-290, 290, 290, -290, 10, 700]} />
      </directionalLight>
      {/* Warm sodium-vapour bounce from the street */}
      <directionalLight position={[160, 40, -120]} intensity={0.45} color="#ffb070" />
      {/* Faint grid beyond the study area: reads as "digital twin" without clutter */}
      <Grid
        position={[0, -0.04, 0]}
        args={[2000, 2000]}
        cellSize={10}
        cellThickness={0.5}
        cellColor="#16202a"
        sectionSize={50}
        sectionThickness={0.8}
        sectionColor="#1b3536"
        fadeDistance={900}
        fadeStrength={1.5}
        infiniteGrid
      />
    </>
  );
}

function Lots({ layout, animate }: { layout: ReturnType<typeof generateCity>; animate: boolean }) {
  const storyActive = useViewer((s) => s.story.active);
  const storyStep = useViewer((s) => s.story.step);
  const scene = useViewer((s) => s.scene);
  const highlightId = useMemo(() => {
    if (!storyActive || !stepReached(storyStep, 'match')) return null;
    return resolveStoryCast(scene)?.facility.id ?? null;
  }, [storyActive, storyStep, scene]);
  return (
    <group>
      {layout.lots.map((lot) =>
        lot.kind === 'site' ? (
          <ConstructionSite key={lot.id} lot={lot} animate={animate} />
        ) : (
          <FacilityCompound key={lot.id} lot={lot} highlighted={highlightId === lot.id} />
        ),
      )}
    </group>
  );
}

export default function Scene() {
  const layout = useCityLayout();
  const reducedMotion = useViewer((s) => s.reducedMotion);
  const [hidden, setHidden] = useState(document.hidden);

  // Pause rendering while the tab or host view is hidden.
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={hidden ? 'never' : 'always'}
      camera={{ fov: 42, near: 0.5, far: 2200, position: [95, 105, 150] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.2;
      }}
      onPointerMissed={() => actions.select(null, { focus: false })}
      aria-label="3D view of the study area"
    >
      <Atmosphere />
      <City layout={layout} animate={!reducedMotion} />
      <Lots layout={layout} animate={!reducedMotion} />
      <MarkerLayers />
      <StoryActors layout={layout} />
      <CameraRig />
      <AnchorProjector />
    </Canvas>
  );
}
