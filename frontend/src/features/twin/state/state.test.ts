import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SIMULATED_SCENE } from '../mock/simulatedScene';
import { clusterRecords, hudCounts, visibleScene, zoomBucketFor, CLUSTER_FROM_BUCKET, clusterCellSize } from './selectors';
import { actions, createStore, defaultLayers, setSelectionReporter, type Store } from './store';

let store: Store;
beforeEach(() => {
  store = createStore();
  actions.setScene(SIMULATED_SCENE, 'simulated', 0, store);
});

describe('visibleScene', () => {
  it('hides records of a disabled layer and lists out-of-area records separately', () => {
    const v = visibleScene(SIMULATED_SCENE, { ...defaultLayers(), incidents: false });
    expect(v.incidents).toHaveLength(0);
    expect(v.sensors).toHaveLength(SIMULATED_SCENE.sensors.length);
    expect(v.outside.map((r) => r.id)).toContain('facility-2');
    expect(v.facilities.map((f) => f.id)).not.toContain('facility-2');
  });

  it('computes HUD counts from the visible collection', () => {
    const v = visibleScene(SIMULATED_SCENE, defaultLayers());
    const c = hudCounts(v);
    expect(c.incidents).toBe(SIMULATED_SCENE.incidents.length);
    expect(c.sensors).toBe(5);
    // 2 high-band zones + 3 open high-priority incidents
    expect(c.highRisk).toBe(5);
    // inProgress + assigned
    expect(c.activeTasks).toBe(2);
  });
});

describe('clustering', () => {
  it('returns singletons when not clustering', () => {
    const out = clusterRecords(SIMULATED_SCENE.incidents, 0);
    expect(out).toHaveLength(SIMULATED_SCENE.incidents.length);
    expect(out.every((c) => c.members.length === 1)).toBe(true);
  });

  it('groups records sharing a grid cell, keeping every record exactly once', () => {
    const out = clusterRecords(SIMULATED_SCENE.incidents, 1000);
    expect(out.length).toBeLessThan(SIMULATED_SCENE.incidents.length);
    const ids = out.flatMap((c) => c.members.map((m) => m.id)).sort();
    expect(ids).toEqual(SIMULATED_SCENE.incidents.map((i) => i.id).sort());
    const multi = out.find((c) => c.members.length > 1)!;
    expect(multi.key.startsWith('cluster:')).toBe(true);
  });

  it('only clusters at far zoom buckets', () => {
    expect(zoomBucketFor(50)).toBe(0);
    expect(zoomBucketFor(400)).toBe(3);
    expect(clusterCellSize(CLUSTER_FROM_BUCKET - 1)).toBe(0);
    expect(clusterCellSize(CLUSTER_FROM_BUCKET)).toBeGreaterThan(0);
  });
});

describe('store actions', () => {
  it('reports user selections to the host with the record kind', () => {
    const report = vi.fn();
    setSelectionReporter(report);
    actions.select('sensor-1', {}, store);
    expect(store.getState().selectedId).toBe('sensor-1');
    expect(report).toHaveBeenCalledWith('sensor-1', 'sensor');
    actions.select(null, {}, store);
    expect(report).toHaveBeenLastCalledWith(null, null);
    setSelectionReporter(() => {});
  });

  it('does not echo host-driven selections back to the host', () => {
    const report = vi.fn();
    setSelectionReporter(report);
    actions.select('incident-3', { fromHost: true }, store);
    expect(store.getState().selectedId).toBe('incident-3');
    expect(report).not.toHaveBeenCalled();
    setSelectionReporter(() => {});
  });

  it('ignores selection of unknown ids', () => {
    actions.select('incident-999', {}, store);
    expect(store.getState().selectedId).toBeNull();
  });

  it('issues a focus camera command on selection', () => {
    actions.select('facility-1', {}, store);
    expect(store.getState().cameraCommand).toMatchObject({ type: 'focus', id: 'facility-1' });
    expect(store.getState().cameraMode).toBe('focus');
  });

  it('keeps selection across scene updates only while the record still exists', () => {
    actions.select('incident-1', {}, store);
    actions.setScene({ ...SIMULATED_SCENE }, 'server', 0, store);
    expect(store.getState().selectedId).toBe('incident-1');
    actions.setScene({ ...SIMULATED_SCENE, incidents: [] }, 'server', 0, store);
    expect(store.getState().selectedId).toBeNull();
  });

  it('toggles and patches layers', () => {
    actions.toggleLayer('riskZones', store);
    expect(store.getState().layers.riskZones).toBe(false);
    actions.setLayers({ riskZones: true, sensors: false }, store);
    expect(store.getState().layers).toMatchObject({ riskZones: true, sensors: false, incidents: true });
  });

  it('does not notify subscribers when nothing changed', () => {
    const listener = vi.fn();
    store.subscribe(listener);
    actions.hover(null, store);
    expect(listener).not.toHaveBeenCalled();
  });
});
