/** DOM cards for story mode, anchored to the records each beat is about. */
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import {
  Camera,
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Droplets,
  Factory,
  Hammer,
  Radio,
  Scale,
  ScanSearch,
  Truck,
  UserCheck,
  Wind,
  CircleX,
} from 'lucide-react';
import type { SceneData, Sensor } from '../contracts/types';
import { toScene } from '../geo/projection';
import { CATEGORY_LABEL } from '../markers/shared';
import { TASK_STATUS_LABEL } from '../markers/TaskMarker';
import { ScreenAnchor as BaseAnchor, type ClampInsets } from '../overlay/anchors';
import { useViewer } from '../state/store';
import { COLORS, RISK_COLOR, TASK_COLOR } from '../theme';
import { humanize } from '../ui/format';
import { resolveStoryCast, stepKey, stepReached, storyPlant, type StoryCast } from './story';

/** Story cards stay on screen: below the header, above the caption panel. */
const STORY_CLAMP: ClampInsets = { top: 72, bottom: 290, side: 12 };

function ScreenAnchor(props: Parameters<typeof BaseAnchor>[0]) {
  return <BaseAnchor clamp={STORY_CLAMP} {...props} />;
}

function Card({ children, accent, width = 236 }: { children: ReactNode; accent: string; width?: number }) {
  return (
    <div
      className="mb-3 rounded-lg border bg-[#0F1419]/92 p-3 text-[12px] text-[#E6EDF3] shadow-2xl backdrop-blur"
      style={{ width, borderColor: `${accent}66`, boxShadow: `0 10px 30px -10px ${accent}55` }}
    >
      {children}
    </div>
  );
}

function CardTitle({ icon: Icon, color, children }: { icon: typeof Camera; color: string; children: ReactNode }) {
  return (
    <div className="mb-1 flex items-center gap-2 font-medium">
      <Icon size={14} color={color} aria-hidden /> {children}
    </div>
  );
}

function SimNote({ children = 'Simulated walkthrough — not a recorded real-world result.' }: { children?: ReactNode }) {
  return <div className="mt-1.5 text-[10px] text-[#FBBF24]">{children}</div>;
}

function pm10(s: Sensor): number | null {
  return s.readings.find((r) => r.metric === 'pm10')?.value ?? null;
}

/** The station with the highest PM10 reading; stations without data are skipped. */
export function worstSensor(scene: SceneData): Sensor | null {
  let best: Sensor | null = null;
  for (const s of scene.sensors) {
    const v = pm10(s);
    if (v == null) continue;
    if (!best || v > (pm10(best) ?? -1)) best = s;
  }
  return best;
}

/** Counts shown on the closing "measure" card, straight from the scene records. */
export function impactSummary(scene: SceneData) {
  const open = scene.incidents.filter((i) => !['resolved', 'closed', 'rejected', 'duplicate'].includes(i.status)).length;
  const resolved = scene.incidents.filter((i) => i.status === 'resolved' || i.status === 'closed').length;
  const activeTasks = scene.tasks.filter((t) => ['assigned', 'accepted', 'inProgress'].includes(t.status)).length;
  const highRiskZones = scene.riskZones.filter((z) => z.band === 'high').length;
  const facilities = scene.facilities.filter((f) => f.active).length;
  return { incidents: scene.incidents.length, open, resolved, activeTasks, highRiskZones, facilities };
}

const JOURNEY = ['Reported', 'Classified', 'Reviewed', 'Matched', 'Collected', 'Received', 'Processed', 'Outcome'] as const;

function MatchReasons({ cast }: { cast: StoryCast }) {
  const f = cast.facility;
  const accepts = f.acceptedCategories.includes(cast.incident.category);
  const rows: { ok: boolean; text: string }[] = [
    { ok: accepts, text: `Accepts ${CATEGORY_LABEL[cast.incident.category].toLowerCase()}` },
    { ok: f.verified, text: f.verified ? 'Verified facility' : 'Not yet verified' },
    { ok: f.active, text: f.active ? 'Currently active' : 'Inactive' },
  ];
  return (
    <ul className="mt-1 space-y-0.5">
      {rows.map((r) => (
        <li key={r.text} className="flex items-center gap-1.5">
          {r.ok ? <CircleCheck size={12} color={COLORS.success} aria-hidden /> : <CircleX size={12} color={COLORS.warning} aria-hidden />}
          <span>{r.text}</span>
          <span className="sr-only">{r.ok ? '(yes)' : '(no)'}</span>
        </li>
      ))}
      <li className="text-[11px] text-[#8B98A5]">{(cast.straightLineMetres / 1000).toFixed(2)} km straight-line from the report</li>
    </ul>
  );
}

export function StoryLabels() {
  const active = useViewer((s) => s.story.active);
  const step = useViewer((s) => s.story.step);
  const scene = useViewer((s) => s.scene);
  const cast = useMemo(() => (active ? resolveStoryCast(scene) : null), [active, scene]);
  const worst = useMemo(() => worstSensor(scene), [scene]);
  const impact = useMemo(() => impactSummary(scene), [scene]);
  if (!cast) return null;
  const key = stepKey(step);
  const inc = toScene(cast.incident.location);
  const fac = toScene(cast.facility.location);
  const confidence = cast.incident.confidence;
  const incAnchor: [number, number, number] = [inc.x, 4.2, inc.z];
  const facAnchor: [number, number, number] = [fac.x, 6.5, fac.z];
  const plant = storyPlant();
  const plantAnchor: [number, number, number] = plant ? [plant.x, 4, plant.z] : facAnchor;

  return (
    <>
      {key === 'city' ? (
        <ScreenAnchor position={incAnchor}>
          <Card accent={COLORS.warning} width={200}>
            <CardTitle icon={CircleDashed} color={COLORS.warning}>
              Where this story starts
            </CardTitle>
            <div className="text-[#8B98A5]">A site gate in {scene.areaName}.</div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'air' && worst ? (
        <ScreenAnchor position={[toScene(worst.location).x, 5, toScene(worst.location).z]}>
          <Card accent={RISK_COLOR[worst.riskBand]}>
            <CardTitle icon={Radio} color={RISK_COLOR[worst.riskBand]}>
              Highest PM10 now
            </CardTitle>
            <div className="font-semibold">{worst.name}</div>
            <div className="mt-0.5 tabular-nums">
              PM10 <span style={{ color: RISK_COLOR[worst.riskBand] }}>{pm10(worst)} µg/m³</span> · {humanize(worst.riskBand)} risk
            </div>
            <div className="mt-1 text-[11px] text-[#8B98A5]">
              {worst.dataSource === 'simulated' ? 'Simulated feed' : humanize(worst.dataSource)} · {scene.sensors.length} stations, {scene.riskZones.length} risk zones
            </div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'report' ? (
        <ScreenAnchor position={incAnchor}>
          <Card accent={COLORS.warning}>
            <CardTitle icon={Camera} color={COLORS.warning}>
              Report received
            </CardTitle>
            <div className="text-[#8B98A5]">{cast.incident.description ?? 'Photo report'}</div>
            <div className="mt-1 text-[11px] text-[#8B98A5]">
              {cast.incident.locationSource === 'manualPin' ? 'Manual pin' : 'Device GPS'}
              {cast.incident.accuracyMetres != null ? ` · ±${cast.incident.accuracyMetres} m` : ''}
              {cast.incident.priority === 'high' ? ' · high priority' : ''}
            </div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'classify' ? (
        <ScreenAnchor position={incAnchor}>
          <Card accent={COLORS.teal}>
            <CardTitle icon={ScanSearch} color={COLORS.teal}>
              Category suggested
            </CardTitle>
            <div className="text-base font-semibold">{CATEGORY_LABEL[cast.incident.category]}</div>
            {confidence != null ? (
              <>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-white/10">
                  <div className="h-full rounded bg-[#2DD4BF]" style={{ width: `${Math.round(confidence * 100)}%` }} />
                </div>
                <div className="mt-1 text-[11px] text-[#8B98A5]">
                  Model confidence {confidence.toFixed(2)} · {cast.incident.modelVersion ?? 'model unknown'}
                </div>
              </>
            ) : (
              <div className="text-[11px] text-[#8B98A5]">No model suggestion available</div>
            )}
            <div className="mt-1 text-[10px] text-[#FBBF24]">Advisory only — a person decides.</div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'review' ? (
        <ScreenAnchor position={incAnchor}>
          <Card accent={COLORS.success}>
            <CardTitle icon={UserCheck} color={COLORS.success}>
              Human review
            </CardTitle>
            <div>
              Decision: <span className="font-semibold text-[#4ADE80]">{cast.incident.reviewDecision ? humanize(cast.incident.reviewDecision) : 'Pending'}</span>
            </div>
            <div className="text-[11px] text-[#8B98A5]">Only reviewed classifications can become a material batch.</div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'suppress' ? (
        <ScreenAnchor position={incAnchor}>
          <Card accent={COLORS.teal}>
            <CardTitle icon={Droplets} color={COLORS.teal}>
              Dust suppression
            </CardTitle>
            <div className="text-[#8B98A5]">A rotating sprinkler wets the pile so less dust lifts while it waits for collection.</div>
            <SimNote>Simulated equipment. No command is sent to any real device.</SimNote>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'match' ? (
        <ScreenAnchor position={[(inc.x + fac.x) / 2, 3, (inc.z + fac.z) / 2]} align="center">
          <Card accent={COLORS.teal} width={250}>
            <CardTitle icon={Factory} color={COLORS.teal}>
              Suggested facility
            </CardTitle>
            <div className="font-semibold">{cast.facility.name}</div>
            <MatchReasons cast={cast} />
            <div className="mt-1 text-[10px] text-[#8B98A5]">A coordinator confirms or declines the suggestion.</div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'dispatch' ? (
        <ScreenAnchor position={incAnchor}>
          <Card accent={TASK_COLOR.assigned}>
            <CardTitle icon={ClipboardList} color={TASK_COLOR.assigned}>
              Collection task
            </CardTitle>
            {cast.task ? (
              <>
                <div className="font-semibold">{cast.task.title}</div>
                <div className="mt-0.5 text-[11px] text-[#8B98A5]">
                  Status: {TASK_STATUS_LABEL[cast.task.status]}
                  {cast.task.assigneeLabel ? ` · ${cast.task.assigneeLabel}` : ''}
                </div>
              </>
            ) : (
              <div className="text-[#8B98A5]">No task is linked yet in this data; a coordinator would create one here.</div>
            )}
            <div className="mt-1 text-[11px] text-[#8B98A5]">The person who verifies it must not be the assignee.</div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'transport' ? (
        <ScreenAnchor position={[(inc.x + fac.x) / 2, 5, (inc.z + fac.z) / 2]} align="center">
          <Card accent={COLORS.teal} width={210}>
            <CardTitle icon={Truck} color={COLORS.teal}>
              Load in transit
            </CardTitle>
            <div className="text-[#8B98A5]">
              {CATEGORY_LABEL[cast.incident.category]} → {cast.facility.name}
            </div>
            <SimNote>Vehicle shown is simulated, not tracked.</SimNote>
          </Card>
        </ScreenAnchor>
      ) : null}

      {stepReached(step, 'match') && (key === 'dispatch' || key === 'transport' || key === 'arrive') ? (
        <ScreenAnchor position={[(inc.x + fac.x) / 2, 1.2, (inc.z + fac.z) / 2]} align="center">
          <div className="whitespace-nowrap rounded border border-white/10 bg-[#0F1419]/85 px-2 py-0.5 text-[10px] text-[#8B98A5]">
            Illustrative route · {(cast.straightLineMetres / 1000).toFixed(2)} km straight-line
          </div>
        </ScreenAnchor>
      ) : null}

      {key === 'arrive' ? (
        <ScreenAnchor position={facAnchor}>
          <Card accent={COLORS.teal}>
            <CardTitle icon={Scale} color={COLORS.teal}>
              Weighbridge check-in
            </CardTitle>
            <div>
              Received at <span className="font-semibold">{cast.facility.name}</span>
            </div>
            <div className="mt-1 text-[11px] text-[#8B98A5]">The quantity is recorded on the batch when the load is weighed.</div>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'process' ? (
        <ScreenAnchor position={plantAnchor}>
          <Card accent={COLORS.teal}>
            <CardTitle icon={Hammer} color={COLORS.teal}>
              Processing
            </CardTitle>
            <ol className="space-y-0.5 text-[#8B98A5]">
              <li>1. Shredder breaks large pieces down</li>
              <li>2. Jaw crusher reduces concrete and brick</li>
              <li>3. Conveyor stacks recycled aggregate</li>
            </ol>
            <SimNote>Simulated equipment. No command is sent to any real device.</SimNote>
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'outcome' ? (
        <ScreenAnchor position={facAnchor}>
          <Card accent={COLORS.success} width={260}>
            <CardTitle icon={CircleCheck} color={COLORS.success}>
              Outcome recorded: recycled
            </CardTitle>
            <ol className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
              {JOURNEY.map((j) => (
                <li key={j} className="flex items-center gap-1">
                  <CircleCheck size={11} color={COLORS.success} aria-hidden /> {j}
                </li>
              ))}
            </ol>
            <div className="mt-1 text-[11px] text-[#8B98A5]">Task {cast.task ? `“${cast.task.title}”` : 'not linked'} · every change kept in history</div>
            <SimNote />
          </Card>
        </ScreenAnchor>
      ) : null}

      {key === 'measure' ? (
        <ScreenAnchor position={[inc.x, 6, inc.z]}>
          <Card accent={COLORS.teal} width={250}>
            <CardTitle icon={Wind} color={COLORS.teal}>
              Across the study area
            </CardTitle>
            <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 tabular-nums">
              <dt className="text-[#8B98A5]">Reports</dt>
              <dd>{impact.incidents}</dd>
              <dt className="text-[#8B98A5]">Still open</dt>
              <dd>{impact.open}</dd>
              <dt className="text-[#8B98A5]">Resolved</dt>
              <dd>{impact.resolved}</dd>
              <dt className="text-[#8B98A5]">Active tasks</dt>
              <dd>{impact.activeTasks}</dd>
              <dt className="text-[#8B98A5]">High-risk zones</dt>
              <dd>{impact.highRiskZones}</dd>
              <dt className="text-[#8B98A5]">Active facilities</dt>
              <dd>{impact.facilities}</dd>
            </dl>
            <div className="mt-1 text-[10px] text-[#8B98A5]">Counts from the records loaded in this view.</div>
          </Card>
        </ScreenAnchor>
      ) : null}
    </>
  );
}
