import { useMemo } from 'react';
import { ClipboardList, MapPin, Radio, TriangleAlert, Video } from 'lucide-react';
import { hudCounts, visibleScene } from '../state/selectors';
import { useViewer, type CameraMode } from '../state/store';

const MODE_LABEL: Record<CameraMode, string> = {
  overview: 'City overview',
  incidents: 'Incident overview',
  airQuality: 'Air quality',
  facilities: 'Recovery facilities',
  focus: 'Focused',
  free: 'Free orbit',
  story: 'Story mode',
};

function Stat({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <div className="flex items-center gap-2 px-3" role="group" aria-label={`${label}: ${value}`}>
      <span style={{ color }}>{icon}</span>
      <span className="text-[15px] font-semibold tabular-nums text-[#E6EDF3]">{value}</span>
      <span className="text-[10px] uppercase tracking-[0.12em] text-[#8B98A5]">{label}</span>
    </div>
  );
}

export function BottomHud() {
  const scene = useViewer((s) => s.scene);
  const layers = useViewer((s) => s.layers);
  const mode = useViewer((s) => s.cameraMode);
  const visible = useMemo(() => visibleScene(scene, layers), [scene, layers]);
  const c = hudCounts(visible);
  return (
    <div className="pointer-events-auto flex flex-wrap items-center divide-x divide-white/[0.07] rounded-xl border border-white/[0.07] bg-[#1A2129]/80 py-2 shadow-2xl backdrop-blur-md">
      <Stat icon={<MapPin size={14} aria-hidden />} label="Incidents" value={c.incidents} color="#FBBF24" />
      <Stat icon={<Radio size={14} aria-hidden />} label="Sensors" value={c.sensors} color="#2DD4BF" />
      <Stat icon={<TriangleAlert size={14} aria-hidden />} label="High risk" value={c.highRisk} color="#F87171" />
      <Stat icon={<ClipboardList size={14} aria-hidden />} label="Active tasks" value={c.activeTasks} color="#60A5FA" />
      <div className="flex items-center gap-2 px-3 text-[11px] text-[#8B98A5]">
        <Video size={14} aria-hidden /> <span className="text-[#E6EDF3]">{MODE_LABEL[mode]}</span>
      </div>
      {visible.outside.length ? (
        <div className="px-3 text-[11px] text-[#8B98A5]" title={visible.outside.map((r) => r.id).join(', ')}>
          {visible.outside.length} record{visible.outside.length > 1 ? 's' : ''} outside study area
        </div>
      ) : null}
    </div>
  );
}
