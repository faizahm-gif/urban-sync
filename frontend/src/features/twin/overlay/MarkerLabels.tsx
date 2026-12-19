/**
 * DOM labels for every visible marker. Chips are real buttons (keyboard and
 * screen-reader reachable) positioned by `AnchorProjector`.
 */
import { Construction, Droplets, Factory, Hammer, MoveRight, Radio, Scissors, ShieldAlert, ShieldCheck, Truck, Wind } from 'lucide-react';
import type { Equipment, RiskZone, Sensor } from '../contracts/types';
import { metresToUnits, toScene } from '../geo/projection';
import { clusterHeight } from '../markers/ClusterMarker';
import { readingText } from '../markers/SensorStation';
import { CATEGORY_ICON, CATEGORY_LABEL, MarkerChip, SourceTag } from '../markers/shared';
import { TASK_STATUS_LABEL, TaskStatusIcon } from '../markers/TaskMarker';
import { useMarkerModel } from '../scene/markerModel';
import { isHighPriority } from '../state/selectors';
import { actions, useViewer } from '../state/store';
import { COLORS, RISK_COLOR, SENSOR_STATUS_COLOR, TASK_COLOR, incidentColor } from '../theme';
import { INCIDENT_STATUS_LABEL, humanize } from '../ui/format';
import { ScreenAnchor } from './anchors';
import { stepReached } from '../story/story';

const BAND_LABEL: Record<RiskZone['band'], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  insufficientData: 'Insufficient data',
};

const EQUIPMENT_ICON: Record<Equipment['type'], typeof Truck> = {
  waterTanker: Droplets,
  mistCannon: Droplets,
  excavator: Construction,
  tipper: Truck,
  sweeper: Truck,
  waterSprinkler: Droplets,
  conveyorBelt: MoveRight,
  mobileShredder: Scissors,
  wasteCrusher: Hammer,
};

function SensorReadout({ sensor, full }: { sensor: Sensor; full: boolean }) {
  const pm25 = readingText(sensor, 'pm25');
  const pm10 = readingText(sensor, 'pm10');
  const tone = RISK_COLOR[sensor.riskBand];
  return (
    <div className="min-w-[124px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{full ? sensor.name : 'Station'}</span>
        <SourceTag source={sensor.dataSource} />
      </div>
      <div className="mt-0.5 grid grid-cols-[auto_1fr] gap-x-3 tabular-nums">
        <span className="text-[#8B98A5]">PM2.5</span>
        <span style={{ color: tone }}>{pm25}</span>
        <span className="text-[#8B98A5]">PM10</span>
        <span style={{ color: tone }}>{pm10}</span>
      </div>
      <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#8B98A5]">
        <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: SENSOR_STATUS_COLOR[sensor.status] }} />
        {sensor.status} · µg/m³
      </div>
    </div>
  );
}

function ClusterChip({ x, z, count, color, label, urgent }: { x: number; z: number; count: number; color: string; label: string; urgent?: boolean }) {
  return (
    <ScreenAnchor position={[x, clusterHeight(count) + 0.6, z]}>
      <button
        type="button"
        aria-label={`${count} ${label}, zoom in`}
        title={`${count} ${label} — click to zoom in`}
        onClick={() => actions.focusPoint(x, z, 70)}
        className="mb-1 grid h-8 min-w-8 place-items-center rounded-full border-2 bg-[#0F1419]/90 px-2 text-xs font-semibold tabular-nums text-[#E6EDF3] shadow-lg outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-[#2DD4BF]"
        style={{ borderColor: color, boxShadow: urgent ? `0 0 0 4px ${COLORS.danger}40` : undefined }}
      >
        {count}
      </button>
    </ScreenAnchor>
  );
}

export function MarkerLabels() {
  const m = useMarkerModel();
  const selectedId = useViewer((s) => s.selectedId);
  const hoveredId = useViewer((s) => s.hoveredId);
  const storyStep = useViewer((s) => s.story.step);
  const show = (id: string) => selectedId === id || hoveredId === id;

  return (
    <>
      {m.riskZones.map((z) => {
        const p = toScene(z.location);
        const color = RISK_COLOR[z.band];
        // Label sits at the zone's northern rim so it never covers the centre marker.
        return (
          <MarkerChip
            key={z.id}
            id={z.id}
            position={[p.x, 0.4, p.z - metresToUnits(z.radiusMetres) * 0.92]}
            label={`Risk zone ${z.name}, ${BAND_LABEL[z.band]}`}
            color={color}
            emphasis={selectedId === z.id}
            showDetails={show(z.id)}
            details={
              <>
                <div className="font-medium">
                  {z.name}
                  <SourceTag source={z.dataSource} />
                </div>
                <div style={{ color }}>{BAND_LABEL[z.band]} risk</div>
                {z.basis ? <div className="text-[10px] text-[#8B98A5]">{z.basis}</div> : null}
              </>
            }
          >
            <Wind size={12} color={color} aria-hidden />
          </MarkerChip>
        );
      })}

      {m.incidents.singles.map((i) => {
        const p = toScene(i.location);
        const high = isHighPriority(i);
        const color = incidentColor(i.status, high);
        const Icon = CATEGORY_ICON[i.category];
        return (
          <MarkerChip
            key={i.id}
            id={i.id}
            position={[p.x, 3.4, p.z]}
            label={`${CATEGORY_LABEL[i.category]} incident, ${INCIDENT_STATUS_LABEL[i.status]}${high ? ', high priority' : ''}`}
            color={color}
            emphasis={high || selectedId === i.id}
            showDetails={show(i.id)}
            details={
              <>
                <div className="font-medium">
                  {CATEGORY_LABEL[i.category]}
                  <SourceTag source={i.dataSource} />
                </div>
                <div className="text-[#8B98A5]">
                  {INCIDENT_STATUS_LABEL[i.status]}
                  {high ? ' · high priority' : ''}
                </div>
              </>
            }
          >
            <Icon size={high ? 15 : 12} color={color} aria-hidden />
          </MarkerChip>
        );
      })}
      {m.incidents.groups.map((c) => (
        <ClusterChip key={c.key} x={c.x} z={c.z} count={c.members.length} color={COLORS.warning} label="incidents" urgent={c.members.some(isHighPriority)} />
      ))}

      {m.sensors.singles.map((s) => {
        const p = toScene(s.location);
        return (
          <MarkerChip
            key={s.id}
            id={s.id}
            position={[p.x, 2.6, p.z]}
            label={`Air-quality station ${s.name}, ${s.status}, PM2.5 ${readingText(s, 'pm25')}, PM10 ${readingText(s, 'pm10')}`}
            color={COLORS.teal}
            emphasis={selectedId === s.id}
            showDetails={m.showReadouts || show(s.id)}
            details={<SensorReadout sensor={s} full={show(s.id)} />}
          >
            <Radio size={12} color={COLORS.teal} aria-hidden />
          </MarkerChip>
        );
      })}
      {m.sensors.groups.map((c) => (
        <ClusterChip key={c.key} x={c.x} z={c.z} count={c.members.length} color={COLORS.teal} label="sensors" />
      ))}

      {m.tasks.singles.map((t) => {
        const p = toScene(t.location);
        const color = TASK_COLOR[t.status];
        return (
          <MarkerChip
            key={t.id}
            id={t.id}
            position={[p.x + 0.9, 2.3, p.z]}
            // Tasks often share their incident's location: sit beside it, not on it.
            offset={[24, 18]}
            label={`Task ${t.title}, ${TASK_STATUS_LABEL[t.status]}`}
            color={color}
            emphasis={selectedId === t.id}
            showDetails={show(t.id)}
            details={
              <>
                <div className="font-medium">
                  {t.title}
                  <SourceTag source={t.dataSource} />
                </div>
                <div style={{ color }}>{TASK_STATUS_LABEL[t.status]}</div>
              </>
            }
          >
            <TaskStatusIcon status={t.status} color={color} />
          </MarkerChip>
        );
      })}
      {m.tasks.groups.map((c) => (
        <ClusterChip key={c.key} x={c.x} z={c.z} count={c.members.length} color="#60A5FA" label="tasks" />
      ))}

      {m.facilities.map((f) => {
        const p = toScene(f.location);
        const color = f.active ? COLORS.teal : COLORS.muted;
        const highlighted = !!m.cast && m.cast.facility.id === f.id && stepReached(storyStep, 'match');
        return (
          <MarkerChip
            key={f.id}
            id={f.id}
            position={[p.x, 5.1, p.z]}
            label={`Recovery facility ${f.name}, ${f.verified ? 'verified' : 'not verified'}`}
            color={color}
            emphasis={selectedId === f.id || highlighted}
            showDetails={show(f.id) || highlighted}
            details={
              <div className="max-w-[230px] whitespace-normal">
                <div className="font-medium">
                  {f.name}
                  <SourceTag source={f.dataSource} />
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[10px]" style={{ color: f.verified ? COLORS.success : COLORS.warning }}>
                  {f.verified ? <ShieldCheck size={11} aria-hidden /> : <ShieldAlert size={11} aria-hidden />}
                  {f.verified ? 'Verified' : 'Not verified'}
                </div>
                <div className="mt-0.5 text-[10px] text-[#8B98A5]">
                  Accepts: {f.acceptedCategories.map((c) => CATEGORY_LABEL[c]).join(', ') || '—'}
                </div>
              </div>
            }
          >
            <Factory size={13} color={color} aria-hidden />
          </MarkerChip>
        );
      })}

      {m.equipment.map((e) => {
        const p = toScene(e.location);
        const Icon = EQUIPMENT_ICON[e.type];
        const color = e.state === 'active' ? COLORS.teal : COLORS.muted;
        return (
          <MarkerChip
            key={e.id}
            id={e.id}
            position={[p.x, 2.4, p.z]}
            label={`${e.label}, ${humanize(e.state)}, simulated`}
            color={color}
            emphasis={selectedId === e.id}
            showDetails={show(e.id)}
            details={
              <>
                <div className="font-medium">{e.label}</div>
                <div className="text-[10px] text-[#FBBF24]">Visual simulation — no device is controlled</div>
              </>
            }
          >
            <Icon size={12} color={color} aria-hidden />
          </MarkerChip>
        );
      })}
    </>
  );
}
