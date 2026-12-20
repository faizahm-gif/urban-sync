/**
 * Minimal external store (no state-management dependency, per AGENTS.md §2).
 * Components subscribe to narrow slices with `useViewer(selector)` so the 3D
 * scene does not re-render when unrelated UI state changes.
 */
import { useSyncExternalStore } from 'react';
import { EMPTY_SCENE, type RecordKind, type SceneData } from '../contracts/types';
import { LAYER_KEYS, type LayerVisibility } from '../contracts/types';

export type CameraView = 'overview' | 'incidents' | 'airQuality' | 'facilities';
export type CameraMode = CameraView | 'focus' | 'free' | 'story';

export type CameraCommand =
  | { seq: number; type: 'view'; view: CameraView }
  | { seq: number; type: 'focus'; id: string }
  | { seq: number; type: 'focusPoint'; x: number; z: number; distance: number }
  | { seq: number; type: 'story'; step: number };

/** Where the current scene came from. Drives the data-source banner. */
/**
 * none: nothing loaded yet. server: records came from Serverpod (some layers may still be
 * simulated; each record carries its own dataSource). simulated: offline fixture only.
 */
export type DataOrigin = 'none' | 'server' | 'simulated';

export interface StoryState {
  active: boolean;
  step: number;
  playing: boolean;
  /** Playback speed multiplier (1, 1.5 or 2). */
  speed: number;
}

export interface ViewerState {
  scene: SceneData;
  dataOrigin: DataOrigin;
  /** Records rejected by validation in the last scene message. */
  droppedRecords: number;
  layers: LayerVisibility;
  selectedId: string | null;
  hoveredId: string | null;
  cameraMode: CameraMode;
  cameraCommand: CameraCommand | null;
  /** Camera distance bucket used for clustering; only changes at thresholds. */
  zoomBucket: number;
  story: StoryState;
  reducedMotion: boolean;
  lastRejection: string | null;
  /**
   * Viewer-only start/stop overrides for simulated equipment, keyed by record id.
   * Purely visual: nothing is sent anywhere (AGENTS.md §7).
   */
  equipmentRunning: Record<string, boolean>;
}

type Listener = () => void;
type Updater = Partial<ViewerState> | ((s: ViewerState) => Partial<ViewerState>);

export function defaultLayers(): LayerVisibility {
  return Object.fromEntries(LAYER_KEYS.map((k) => [k, true])) as LayerVisibility;
}

export function initialState(): ViewerState {
  return {
    scene: EMPTY_SCENE,
    dataOrigin: 'none',
    droppedRecords: 0,
    layers: defaultLayers(),
    selectedId: null,
    hoveredId: null,
    cameraMode: 'overview',
    cameraCommand: null,
    zoomBucket: 2,
    story: { active: false, step: 0, playing: false, speed: 1 },
    reducedMotion: false,
    lastRejection: null,
    equipmentRunning: {},
  };
}

export interface Store {
  getState: () => ViewerState;
  setState: (u: Updater) => void;
  subscribe: (l: Listener) => () => void;
}

export function createStore(init: ViewerState = initialState()): Store {
  let state = init;
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    setState: (u) => {
      const patch = typeof u === 'function' ? u(state) : u;
      let changed = false;
      for (const k in patch) {
        if (!Object.is(patch[k as keyof ViewerState], state[k as keyof ViewerState])) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...patch };
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export const viewerStore = createStore();

export function useViewer<T>(selector: (s: ViewerState) => T, store: Store = viewerStore): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getState()),
  );
}

// ---------------------------------------------------------------------------
// Actions. Kept as plain functions so tests and the bridge can call them.

let commandSeq = 0;
const nextSeq = () => ++commandSeq;

/** Callback the bridge registers so selections are reported to Flutter. */
type SelectionReporter = (id: string | null, kind: RecordKind | null) => void;
let reportSelection: SelectionReporter = () => {};
export function setSelectionReporter(fn: SelectionReporter) {
  reportSelection = fn;
}

export function findRecordKind(scene: SceneData, id: string): RecordKind | null {
  if (scene.incidents.some((r) => r.id === id)) return 'incident';
  if (scene.sensors.some((r) => r.id === id)) return 'sensor';
  if (scene.facilities.some((r) => r.id === id)) return 'facility';
  if (scene.tasks.some((r) => r.id === id)) return 'task';
  if (scene.riskZones.some((r) => r.id === id)) return 'riskZone';
  if (scene.equipment.some((r) => r.id === id)) return 'equipment';
  return null;
}

export const actions = {
  setScene(scene: SceneData, origin: DataOrigin, dropped = 0, store: Store = viewerStore) {
    store.setState((s) => {
      // Preserve selection only if the record still exists.
      const keep = s.selectedId && findRecordKind(scene, s.selectedId) ? s.selectedId : null;
      return { scene, dataOrigin: origin, droppedRecords: dropped, selectedId: keep };
    });
  },

  /**
   * Selects a record. `fromHost` selections (Flutter → viewer) are not echoed
   * back, which prevents feedback loops between the two sides.
   */
  select(id: string | null, opts: { fromHost?: boolean; focus?: boolean } = {}, store: Store = viewerStore) {
    const s = store.getState();
    if (id !== null && !findRecordKind(s.scene, id)) return;
    const focus = opts.focus ?? true;
    store.setState({
      selectedId: id,
      ...(id && focus && !s.story.active
        ? { cameraCommand: { seq: nextSeq(), type: 'focus', id }, cameraMode: 'focus' as const }
        : {}),
    });
    if (!opts.fromHost && id !== s.selectedId) {
      reportSelection(id, id ? findRecordKind(s.scene, id) : null);
    }
  },

  hover(id: string | null, store: Store = viewerStore) {
    store.setState({ hoveredId: id });
  },

  toggleLayer(key: keyof LayerVisibility, store: Store = viewerStore) {
    store.setState((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } }));
  },

  setLayers(patch: Partial<LayerVisibility>, store: Store = viewerStore) {
    store.setState((s) => ({ layers: { ...s.layers, ...patch } }));
  },

  setView(view: CameraView, store: Store = viewerStore) {
    store.setState({ cameraMode: view, cameraCommand: { seq: nextSeq(), type: 'view', view } });
  },

  /** Zooms toward a scene point, e.g. when a cluster is clicked. */
  focusPoint(x: number, z: number, distance: number, store: Store = viewerStore) {
    store.setState({ cameraMode: 'free', cameraCommand: { seq: nextSeq(), type: 'focusPoint', x, z, distance } });
  },

  resetCamera(store: Store = viewerStore) {
    actions.setView('overview', store);
  },

  userMovedCamera(store: Store = viewerStore) {
    const s = store.getState();
    if (s.cameraMode !== 'free' && !s.story.active) store.setState({ cameraMode: 'free' });
  },

  setZoomBucket(bucket: number, store: Store = viewerStore) {
    store.setState({ zoomBucket: bucket });
  },

  /** Starts or stops a simulated device's animation. Visual only; no command leaves the viewer. */
  setEquipmentRunning(id: string, running: boolean, store: Store = viewerStore) {
    store.setState((s) => ({ equipmentRunning: { ...s.equipmentRunning, [id]: running } }));
  },

  setReducedMotion(reduced: boolean, store: Store = viewerStore) {
    store.setState({ reducedMotion: reduced });
  },

  rejected(reason: string, store: Store = viewerStore) {
    store.setState({ lastRejection: reason });
  },
};
