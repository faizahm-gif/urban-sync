/**
 * The single derivation of "what markers are on screen", shared by the 3D
 * marker meshes and the DOM label layer so they can never disagree.
 */
import { useMemo } from 'react';
import type { SceneRecord } from '../contracts/types';
import { clusterCellSize, clusterRecords, visibleScene, type Cluster } from '../state/selectors';
import { useViewer } from '../state/store';
import { resolveStoryCast, stepKey } from '../story/story';

function split<T extends SceneRecord>(records: T[], cell: number, selectedId: string | null) {
  const clusters = clusterRecords(
    records.filter((r) => r.id !== selectedId),
    cell,
  );
  const singles: T[] = [];
  const groups: Cluster<T>[] = [];
  for (const c of clusters) {
    if (c.members.length === 1) singles.push(c.members[0]!);
    else groups.push(c);
  }
  const selected = records.find((r) => r.id === selectedId);
  if (selected) singles.push(selected);
  return { singles, groups };
}

export function useMarkerModel() {
  const scene = useViewer((s) => s.scene);
  const layers = useViewer((s) => s.layers);
  const selectedId = useViewer((s) => s.selectedId);
  const bucket = useViewer((s) => s.zoomBucket);
  const storyActive = useViewer((s) => s.story.active);
  const storyStep = useViewer((s) => s.story.step);

  return useMemo(() => {
    const visible = visibleScene(scene, layers);
    const cast = storyActive ? resolveStoryCast(scene) : null;
    // In story mode only the records the current beat is about are shown. The
    // opening and closing overviews show everything; the air-quality beat adds
    // sensors and risk zones.
    const beat = cast ? stepKey(storyStep) : null;
    const everything = !cast || beat === 'city' || beat === 'measure';
    const air = everything || beat === 'air';
    const cell = cast && !everything ? 0 : clusterCellSize(bucket);
    const incidents = everything ? visible.incidents : visible.incidents.filter((i) => i.id === cast!.incident.id);
    const tasks = everything ? visible.tasks : [];
    const sensors = air ? visible.sensors : [];
    return {
      visible,
      cast,
      incidents: split(incidents, cell, selectedId),
      tasks: split(tasks, cell, selectedId),
      sensors: split(sensors, cell, selectedId),
      facilities: visible.facilities,
      equipment: everything ? visible.equipment : [],
      riskZones: air ? visible.riskZones : [],
      facilityById: new Map(scene.facilities.map((f) => [f.id, f])),
      showReadouts: bucket <= 1,
    };
  }, [scene, layers, selectedId, bucket, storyActive, storyStep]);
}

export type MarkerModel = ReturnType<typeof useMarkerModel>;
