import { Component, useMemo, type ErrorInfo, type ReactNode } from 'react';
import { Loader2, MapPinOff, Plug } from 'lucide-react';
import { allRecords, type SceneRecord } from '../contracts/types';
import { actions, useViewer } from '../state/store';
import { formatCoords } from './format';

export function LoadingScreen({ label = 'Loading 3D study area…' }: { label?: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#0F1419]" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-[#8B98A5]">
        <Loader2 className="animate-spin text-[#2DD4BF]" size={28} aria-hidden />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}

/** Compact notice: the server could not be reached, so the twin shows simulated data. */
export function ServerUnavailable({ reason, unreachable = true, onRetry }: { reason?: string; unreachable?: boolean; onRetry: () => void }) {
  return (
    <div
      role="status"
      className="pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl border border-[#FBBF24]/30 bg-[#1A2129]/90 px-3.5 py-2.5 text-left shadow-2xl backdrop-blur-md"
    >
      <Plug className="mt-0.5 shrink-0 text-[#FBBF24]" size={16} aria-hidden />
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#E6EDF3]">{unreachable ? 'Cannot reach the Urban Sync server' : 'The Urban Sync server returned an error'}</p>
        <p className="text-[12px] text-[#8B98A5]">
          Showing simulated data instead. {reason ? <span className="break-words">{reason}</span> : null}
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-[12px] text-[#E6EDF3] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
      >
        Retry
      </button>
    </div>
  );
}

export function EmptyScene() {
  const scene = useViewer((s) => s.scene);
  const origin = useViewer((s) => s.dataOrigin);
  if (origin === 'none' || allRecords(scene).length > 0) return null;
  return (
    <div className="pointer-events-auto rounded-xl border border-white/[0.08] bg-[#1A2129]/90 px-5 py-4 text-center shadow-2xl backdrop-blur-md">
      <MapPinOff className="mx-auto mb-1.5 text-[#8B98A5]" size={20} aria-hidden />
      <p className="text-[14px] text-[#E6EDF3]">No records in this study area yet.</p>
      <p className="text-[12px] text-[#8B98A5]">New reports appear here once they are recorded.</p>
    </div>
  );
}

/** Keeps the page useful if the 3D scene throws (e.g. WebGL context failure). */
export class SceneErrorBoundary extends Component<{ fallback: (error: Error) => ReactNode; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D viewer failed', error, info.componentStack);
  }
  render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
  }
}

const KIND_LABEL: Record<SceneRecord['kind'], string> = {
  incident: 'Incidents',
  sensor: 'Sensors',
  facility: 'Facilities',
  task: 'Tasks',
  riskZone: 'Risk zones',
  equipment: 'Equipment (simulated)',
};

/**
 * Synchronized list fallback when WebGL is unavailable or the scene fails.
 * Uses the same records and the same selection message as the 3D view.
 */
export function FallbackList({ reason }: { reason: string }) {
  const scene = useViewer((s) => s.scene);
  const selectedId = useViewer((s) => s.selectedId);
  const groups = useMemo(() => {
    const out = new Map<SceneRecord['kind'], SceneRecord[]>();
    for (const r of allRecords(scene)) out.set(r.kind, [...(out.get(r.kind) ?? []), r]);
    return [...out.entries()];
  }, [scene]);
  return (
    <div className="absolute inset-0 overflow-y-auto bg-[#0F1419] px-4 pb-8 pt-16">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3 text-[13px] text-[#FBBF24]" role="alert">
          3D view unavailable: {reason}. Every record is listed below.
        </div>
        {groups.length === 0 ? <p className="text-[#8B98A5]">No records yet.</p> : null}
        {groups.map(([kind, records]) => (
          <section key={kind} className="mb-5">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8B98A5]">{KIND_LABEL[kind]}</h2>
            <ul className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.06] bg-[#1A2129]">
              {records.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => actions.select(r.id, { focus: false })}
                    aria-pressed={selectedId === r.id}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF] ${selectedId === r.id ? 'bg-[#2DD4BF]/10' : ''}`}
                  >
                    <span className="font-mono text-[11px] text-[#8B98A5]">{r.id}</span>
                    <span className="flex-1 text-[#E6EDF3]">{'name' in r ? r.name : 'title' in r ? r.title : 'label' in r ? r.label : r.status}</span>
                    <span className="text-[11px] text-[#8B98A5]">{formatCoords(r.location)}</span>
                    <span className="text-[10px] uppercase text-[#FBBF24]">{r.dataSource === 'simulated' ? 'sim' : ''}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
