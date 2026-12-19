import type { ReactNode } from 'react';
import {
  CircleCheck,
  Construction,
  Crosshair,
  ExternalLink,
  Factory,
  MapPin,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Wind,
  X,
  ClipboardList,
} from 'lucide-react';
import type { Equipment, Facility, Incident, RiskZone, SceneData, SceneRecord, Sensor, Task, TaskStatus } from '../contracts/types';
import { useNavigate } from 'react-router';
import { routeForRecord } from '../twin/serverScene';
import { CATEGORY_ICON, CATEGORY_LABEL } from '../markers/shared';
import { TASK_STATUS_LABEL } from '../markers/TaskMarker';
import { ANIMATED_EQUIPMENT, useEquipmentRunning } from '../markers/EquipmentModel';
import { findRecord, isHighPriority } from '../state/selectors';
import { actions, useViewer } from '../state/store';
import { COLORS, RISK_COLOR, SENSOR_STATUS_COLOR, TASK_COLOR, incidentColor } from '../theme';
import { formatCoords, formatWhen, humanize, INCIDENT_STATUS_LABEL, SOURCE_LABEL } from './format';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-2 py-1 text-[12px]">
      <dt className="text-[#8B98A5]">{label}</dt>
      <dd className="text-[#E6EDF3]">{children}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-white/[0.06] py-2.5">
      <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B98A5]">{title}</h3>
      <dl>{children}</dl>
    </section>
  );
}

function Badge({ color, icon, children }: { color: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]" style={{ color, borderColor: `${color}55`, background: `${color}14` }}>
      {icon}
      {children}
    </span>
  );
}

function SourceBadge({ record }: { record: SceneRecord }) {
  const sim = record.dataSource === 'simulated';
  return (
    <Badge color={sim ? COLORS.warning : COLORS.teal} icon={sim ? <TriangleAlert size={11} aria-hidden /> : <Radio size={11} aria-hidden />}>
      {SOURCE_LABEL[record.dataSource]}
    </Badge>
  );
}

function LinkButton({ id, scene, children }: { id: string | null | undefined; scene: SceneData; children: ReactNode }) {
  if (!id) return <span className="text-[#8B98A5]">—</span>;
  const exists = !!findRecord(scene, id);
  return exists ? (
    <button type="button" className="text-left text-[#2DD4BF] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]" onClick={() => actions.select(id)}>
      {children}
    </button>
  ) : (
    <span>{children} <span className="text-[#8B98A5]">(not in view)</span></span>
  );
}

function IncidentDetails({ r, scene }: { r: Incident; scene: SceneData }) {
  const high = isHighPriority(r);
  const color = incidentColor(r.status, high);
  const task = r.assignedTaskId ? (findRecord(scene, r.assignedTaskId) as Task | null) : null;
  return (
    <>
      <div className="flex flex-wrap gap-1.5 pb-2">
        <Badge color={color} icon={high ? <TriangleAlert size={11} aria-hidden /> : <MapPin size={11} aria-hidden />}>
          {INCIDENT_STATUS_LABEL[r.status]}
        </Badge>
        {high ? <Badge color={COLORS.danger}>High priority</Badge> : null}
      </div>
      {r.description ? <p className="pb-2 text-[13px] leading-relaxed text-[#E6EDF3]/90">{r.description}</p> : null}
      <Section title="Classification">
        <Row label="Category">{CATEGORY_LABEL[r.category]}</Row>
        <Row label="Confidence">
          {r.confidence != null ? (
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-20 overflow-hidden rounded bg-white/10">
                <span className="block h-full bg-[#2DD4BF]" style={{ width: `${Math.round(r.confidence * 100)}%` }} />
              </span>
              <span className="tabular-nums">{r.confidence.toFixed(2)}</span>
            </span>
          ) : (
            'No suggestion'
          )}
        </Row>
        <Row label="Model">{r.modelVersion ?? '—'}</Row>
        <Row label="Review">
          {r.reviewDecision ? (
            <Badge color={COLORS.success} icon={<CircleCheck size={11} aria-hidden />}>
              {humanize(r.reviewDecision)}
            </Badge>
          ) : (
            <span className="text-[#FBBF24]">Awaiting human review</span>
          )}
        </Row>
        <p className="pt-1 text-[10px] text-[#8B98A5]">Model confidence is not a calibrated probability. A person confirms every category.</p>
      </Section>
      <Section title="Location">
        <Row label="Coordinates">{formatCoords(r.location)}</Row>
        <Row label="Accuracy">{r.accuracyMetres != null ? `±${r.accuracyMetres} m` : '—'}</Row>
        <Row label="Source">{r.locationSource ? humanize(r.locationSource) : '—'}</Row>
        <Row label="Reported">{formatWhen(r.reportedAt)}</Row>
      </Section>
      <Section title="Assigned task">
        <Row label="Task">
          <LinkButton id={r.assignedTaskId} scene={scene}>
            {task ? task.title : r.assignedTaskId}
          </LinkButton>
        </Row>
        {task ? <Row label="Status">{TASK_STATUS_LABEL[task.status]}</Row> : null}
      </Section>
    </>
  );
}

function SensorDetails({ r }: { r: Sensor }) {
  return (
    <>
      <div className="flex flex-wrap gap-1.5 pb-2">
        <Badge color={SENSOR_STATUS_COLOR[r.status]}>{humanize(r.status)}</Badge>
        <Badge color={RISK_COLOR[r.riskBand]}>Risk: {humanize(r.riskBand)}</Badge>
      </div>
      <Section title="Particulate readings">
        {(['pm25', 'pm10'] as const).map((m) => {
          const reading = r.readings.find((x) => x.metric === m);
          return (
            <Row key={m} label={m === 'pm25' ? 'PM2.5' : 'PM10'}>
              {reading && reading.value !== null ? (
                <span className="tabular-nums">
                  <span className="text-base font-semibold" style={{ color: RISK_COLOR[r.riskBand] }}>
                    {Math.round(reading.value)}
                  </span>{' '}
                  µg/m³ <span className="text-[#8B98A5]">· {formatWhen(reading.observedAt)}</span>
                </span>
              ) : (
                <span className="text-[#8B98A5]">Insufficient data</span>
              )}
            </Row>
          );
        })}
        <p className="pt-1 text-[10px] text-[#8B98A5]">Concentrations only — not an official AQI.</p>
      </Section>
      <Section title="Station">
        <Row label="Coordinates">{formatCoords(r.location)}</Row>
        <Row label="Data source">{SOURCE_LABEL[r.dataSource]}</Row>
      </Section>
    </>
  );
}

function FacilityDetails({ r }: { r: Facility }) {
  return (
    <>
      <div className="flex flex-wrap gap-1.5 pb-2">
        {r.verified ? (
          <Badge color={COLORS.success} icon={<ShieldCheck size={11} aria-hidden />}>Verified</Badge>
        ) : (
          <Badge color={COLORS.warning} icon={<ShieldAlert size={11} aria-hidden />}>Not verified</Badge>
        )}
        <Badge color={r.active ? COLORS.teal : COLORS.muted}>{r.active ? 'Active' : 'Inactive'}</Badge>
      </div>
      <Section title="Accepted materials">
        <div className="flex flex-wrap gap-1 py-1">
          {r.acceptedCategories.length ? (
            r.acceptedCategories.map((c) => {
              const Icon = CATEGORY_ICON[c];
              return (
                <span key={c} className="inline-flex items-center gap-1 rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] text-[#E6EDF3]">
                  <Icon size={11} aria-hidden /> {CATEGORY_LABEL[c]}
                </span>
              );
            })
          ) : (
            <span className="text-[12px] text-[#8B98A5]">Not specified</span>
          )}
        </div>
      </Section>
      <Section title="Facility">
        <Row label="Type">{humanize(r.type)}</Row>
        <Row label="Capacity">
          {r.capacity != null ? `${r.capacity} ${r.capacityUnit ?? ''}` : '—'}
          {r.capacity != null && !r.verified ? <span className="text-[#FBBF24]"> (unverified)</span> : null}
        </Row>
        <Row label="Info source">{r.infoSource ?? '—'}</Row>
        <Row label="Coordinates">{formatCoords(r.location)}</Row>
      </Section>
    </>
  );
}

const TASK_FLOW: TaskStatus[] = ['proposed', 'assigned', 'inProgress', 'completed', 'verified'];

function TaskDetails({ r, scene }: { r: Task; scene: SceneData }) {
  const idx = TASK_FLOW.indexOf(r.status === 'approved' ? 'proposed' : r.status === 'accepted' ? 'assigned' : r.status);
  const incident = r.incidentId ? (findRecord(scene, r.incidentId) as Incident | null) : null;
  const facility = r.facilityId ? (findRecord(scene, r.facilityId) as Facility | null) : null;
  return (
    <>
      <div className="flex flex-wrap gap-1.5 pb-2">
        <Badge color={TASK_COLOR[r.status]}>{TASK_STATUS_LABEL[r.status]}</Badge>
      </div>
      <ol className="mb-2 flex items-center gap-1" aria-label="Task lifecycle">
        {TASK_FLOW.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col items-center gap-1">
            <span className="h-1 w-full rounded" style={{ background: idx >= i ? TASK_COLOR[s] : 'rgba(255,255,255,0.1)' }} />
            <span className={`text-[9px] ${idx === i ? 'text-[#E6EDF3]' : 'text-[#8B98A5]'}`}>{TASK_STATUS_LABEL[s]}</span>
          </li>
        ))}
      </ol>
      {r.status === 'blocked' || r.status === 'cancelled' ? (
        <p className="pb-2 text-[11px] text-[#F87171]">This task is {TASK_STATUS_LABEL[r.status].toLowerCase()}.</p>
      ) : null}
      <Section title="Assignment">
        <Row label="Assignee">{r.assigneeLabel ?? 'Unassigned'}</Row>
        <Row label="Due">{formatWhen(r.dueAt)}</Row>
        <Row label="Incident">
          <LinkButton id={r.incidentId} scene={scene}>
            {incident ? CATEGORY_LABEL[incident.category] + ' · ' + r.incidentId : r.incidentId}
          </LinkButton>
        </Row>
        <Row label="Facility">
          <LinkButton id={r.facilityId} scene={scene}>
            {facility ? facility.name : r.facilityId}
          </LinkButton>
        </Row>
      </Section>
      <p className="text-[10px] text-[#8B98A5]">Verification must be done by someone other than the assignee.</p>
    </>
  );
}

function RiskZoneDetails({ r }: { r: RiskZone }) {
  return (
    <>
      <div className="flex flex-wrap gap-1.5 pb-2">
        <Badge color={RISK_COLOR[r.band]} icon={<Wind size={11} aria-hidden />}>
          {humanize(r.band)}
        </Badge>
      </div>
      <Section title="Zone">
        <Row label="Radius">{r.radiusMetres} m</Row>
        <Row label="Intensity">{Math.round(r.intensity * 100)}% (display only)</Row>
        <Row label="Basis">{r.basis ?? '—'}</Row>
        <Row label="Centre">{formatCoords(r.location)}</Row>
      </Section>
    </>
  );
}

function EquipmentDetails({ r }: { r: Equipment }) {
  const running = useEquipmentRunning(r);
  const canToggle = ANIMATED_EQUIPMENT.has(r.type);
  return (
    <>
      <div className="mb-2 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-2 text-[11px] text-[#FBBF24]">
        Visual simulation. No command is sent to any real equipment.
      </div>
      <Section title="Equipment">
        <Row label="Type">{humanize(r.type)}</Row>
        <Row label="State">{running ? 'Running (simulated)' : 'Stopped'}</Row>
        <Row label="Position">{formatCoords(r.location)} (approximate)</Row>
      </Section>
      {canToggle ? (
        <div className="border-t border-white/[0.06] py-2.5">
          <button
            type="button"
            aria-pressed={running}
            onClick={() => actions.setEquipmentRunning(r.id, !running)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[12px] text-[#E6EDF3] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
          >
            {running ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
            {running ? 'Stop animation' : 'Start animation'}
          </button>
          <p className="mt-1.5 text-[10px] text-[#8B98A5]">Starts or stops the 3D animation in this view only.</p>
        </div>
      ) : null}
    </>
  );
}

const KIND_META = {
  incident: { label: 'Incident', icon: MapPin },
  sensor: { label: 'Air-quality sensor', icon: Radio },
  facility: { label: 'Recovery facility', icon: Factory },
  task: { label: 'Task', icon: ClipboardList },
  riskZone: { label: 'Risk zone', icon: Wind },
  equipment: { label: 'Equipment', icon: Construction },
} as const;

function titleOf(r: SceneRecord): string {
  switch (r.kind) {
    case 'incident':
      return `${CATEGORY_LABEL[r.category]} debris`;
    case 'sensor':
    case 'facility':
    case 'riskZone':
      return r.name;
    case 'task':
      return r.title;
    case 'equipment':
      return r.label;
  }
}

export function DetailPanel() {
  const selectedId = useViewer((s) => s.selectedId);
  const scene = useViewer((s) => s.scene);
  const origin = useViewer((s) => s.dataOrigin);
  const navigate = useNavigate();
  const record = findRecord(scene, selectedId);
  if (!record) return null;
  // Only server records have a record page. Fixture records (offline fallback) do not.
  const recordRoute = origin === 'server' ? routeForRecord(record.id) : null;
  const meta = KIND_META[record.kind];
  const Icon = meta.icon;
  return (
    <aside
      aria-label={`${meta.label} details`}
      className="pointer-events-auto flex max-h-full w-80 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#1A2129]/85 shadow-2xl backdrop-blur-md"
    >
      <header className="flex items-start gap-2.5 border-b border-white/[0.06] p-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-[#E6EDF3]">
          <Icon size={16} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B98A5]">{meta.label}</p>
          <h2 className="truncate text-[15px] font-semibold text-[#E6EDF3]" title={titleOf(record)}>
            {titleOf(record)}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8B98A5]">
            <span className="font-mono">{record.id}</span>
            <SourceBadge record={record} />
          </p>
        </div>
        <button
          type="button"
          onClick={() => actions.select(null, { focus: false })}
          aria-label="Close details"
          className="grid h-7 w-7 place-items-center rounded-md text-[#8B98A5] hover:bg-white/5 hover:text-[#E6EDF3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
        >
          <X size={15} />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-3 pt-2">
        {record.kind === 'incident' && <IncidentDetails r={record} scene={scene} />}
        {record.kind === 'sensor' && <SensorDetails r={record} />}
        {record.kind === 'facility' && <FacilityDetails r={record} />}
        {record.kind === 'task' && <TaskDetails r={record} scene={scene} />}
        {record.kind === 'riskZone' && <RiskZoneDetails r={record} />}
        {record.kind === 'equipment' && <EquipmentDetails r={record} />}
      </div>
      <footer className="flex gap-2 border-t border-white/[0.06] p-3">
        {recordRoute ? (
          <button
            type="button"
            onClick={() => navigate(recordRoute)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#2DD4BF] px-3 py-2 text-[12px] font-semibold text-[#0F1419] hover:bg-[#5eead4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ExternalLink size={13} aria-hidden /> Open record
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => actions.select(record.id, { fromHost: true })}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[12px] text-[#E6EDF3] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
        >
          <Crosshair size={13} aria-hidden /> Focus
        </button>
      </footer>
      <p className="px-3 pb-2 text-[10px] text-[#8B98A5]">Status changes happen on the record page, not in this view.</p>
    </aside>
  );
}
