import { useMemo } from 'react';
import { ClusterMarker } from '../markers/ClusterMarker';
import { EquipmentModel } from '../markers/EquipmentModel';
import { FacilityMarker } from '../markers/FacilityMarker';
import { IncidentMarker } from '../markers/IncidentMarker';
import { RiskZones } from '../markers/RiskZones';
import { SensorStation } from '../markers/SensorStation';
import { TaskMarker } from '../markers/TaskMarker';
import { useViewer } from '../state/store';
import { stepReached } from '../story/story';
import { COLORS } from '../theme';
import { useMarkerModel } from './markerModel';

/** 3D meshes for every visible record. Labels are rendered by `MarkerLabels`. */
export function MarkerLayers() {
  const m = useMarkerModel();
  const selectedId = useViewer((s) => s.selectedId);
  const hoveredId = useViewer((s) => s.hoveredId);
  const reducedMotion = useViewer((s) => s.reducedMotion);
  const storyStep = useViewer((s) => s.story.step);
  const animate = !reducedMotion;
  const highlightFacility = useMemo(
    () => (m.cast && stepReached(storyStep, 'match') ? m.cast.facility.id : null),
    [m.cast, storyStep],
  );

  return (
    <group>
      <RiskZones zones={m.riskZones} selectedId={selectedId} animate={animate} />

      {m.incidents.singles.map((i) => (
        <IncidentMarker key={i.id} incident={i} selected={selectedId === i.id} hovered={hoveredId === i.id} animate={animate} />
      ))}
      {m.incidents.groups.map((c) => (
        <ClusterMarker key={c.key} x={c.x} z={c.z} count={c.members.length} color={COLORS.warning} />
      ))}

      {m.sensors.singles.map((s) => (
        <SensorStation key={s.id} sensor={s} selected={selectedId === s.id} hovered={hoveredId === s.id} animate={animate} />
      ))}
      {m.sensors.groups.map((c) => (
        <ClusterMarker key={c.key} x={c.x} z={c.z} count={c.members.length} color={COLORS.teal} />
      ))}

      {m.tasks.singles.map((t) => (
        <TaskMarker
          key={t.id}
          task={t}
          facility={t.facilityId ? m.facilityById.get(t.facilityId) ?? null : null}
          selected={selectedId === t.id}
          hovered={hoveredId === t.id}
          animate={animate}
        />
      ))}
      {m.tasks.groups.map((c) => (
        <ClusterMarker key={c.key} x={c.x} z={c.z} count={c.members.length} color="#60A5FA" />
      ))}

      {m.facilities.map((f) => (
        <FacilityMarker
          key={f.id}
          facility={f}
          selected={selectedId === f.id}
          hovered={hoveredId === f.id}
          animate={animate}
          highlighted={highlightFacility === f.id}
        />
      ))}

      {m.equipment.map((e) => (
        <EquipmentModel key={e.id} equipment={e} selected={selectedId === e.id} hovered={hoveredId === e.id} animate={animate} />
      ))}
    </group>
  );
}
