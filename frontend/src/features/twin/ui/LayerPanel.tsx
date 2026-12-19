import { useMemo } from 'react';
import { ClipboardList, Construction, Crosshair, Eye, EyeOff, Factory, Film, MapPin, Radio, RotateCcw, Wind, type LucideIcon } from 'lucide-react';
import type { LayerKey } from '../contracts/types';
import { actions, useViewer, type CameraView } from '../state/store';
import { story } from '../story/story';
import { COLORS } from '../theme';

const LAYERS: { key: LayerKey; label: string; icon: LucideIcon; color: string; note: string }[] = [
  { key: 'incidents', label: 'Incidents', icon: MapPin, color: COLORS.warning, note: 'Reported debris' },
  { key: 'sensors', label: 'Sensors', icon: Radio, color: COLORS.teal, note: 'PM2.5 / PM10' },
  { key: 'facilities', label: 'Facilities', icon: Factory, color: COLORS.teal, note: 'Recovery sites' },
  { key: 'tasks', label: 'Tasks', icon: ClipboardList, color: '#60A5FA', note: 'Field operations' },
  { key: 'riskZones', label: 'Risk zones', icon: Wind, color: COLORS.danger, note: 'Dust risk overlay' },
  { key: 'equipment', label: 'Equipment', icon: Construction, color: COLORS.muted, note: 'Simulated only' },
];

const VIEWS: { view: CameraView; label: string }[] = [
  { view: 'overview', label: 'City overview' },
  { view: 'incidents', label: 'Incidents' },
  { view: 'airQuality', label: 'Air quality' },
  { view: 'facilities', label: 'Recovery facilities' },
];

export function LayerPanel() {
  const layers = useViewer((s) => s.layers);
  const scene = useViewer((s) => s.scene);
  const mode = useViewer((s) => s.cameraMode);
  const storyActive = useViewer((s) => s.story.active);
  const counts = useMemo<Record<LayerKey, number>>(
    () => ({
      incidents: scene.incidents.length,
      sensors: scene.sensors.length,
      facilities: scene.facilities.length,
      tasks: scene.tasks.length,
      riskZones: scene.riskZones.length,
      equipment: scene.equipment.length,
    }),
    [scene],
  );

  return (
    <aside aria-label="Layers and views" className="pointer-events-auto flex w-60 flex-col gap-3 rounded-xl border border-white/[0.07] bg-[#1A2129]/80 p-3 shadow-2xl backdrop-blur-md">
      <section>
        <h2 className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B98A5]">Layers</h2>
        <ul className="flex flex-col gap-0.5">
          {LAYERS.map(({ key, label, icon: Icon, color, note }) => {
            const on = layers[key];
            return (
              <li key={key}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => actions.toggleLayer(key)}
                  className={`group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF] ${on ? 'hover:bg-white/5' : 'opacity-50 hover:bg-white/5 hover:opacity-80'}`}
                >
                  <span className="grid h-7 w-7 place-items-center rounded-md" style={{ background: `${color}1a`, color }}>
                    <Icon size={14} aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[13px] text-[#E6EDF3]">{label}</span>
                    <span className="block text-[10px] text-[#8B98A5]">{note}</span>
                  </span>
                  <span className="text-[11px] tabular-nums text-[#8B98A5]">{counts[key]}</span>
                  {on ? <Eye size={14} className="text-[#8B98A5]" aria-hidden /> : <EyeOff size={14} className="text-[#8B98A5]" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B98A5]">Camera</h2>
        <div className="grid grid-cols-2 gap-1">
          {VIEWS.map(({ view, label }) => (
            <button
              key={view}
              type="button"
              onClick={() => {
                if (storyActive) story.exit();
                actions.setView(view);
              }}
              aria-pressed={mode === view}
              className={`rounded-md px-2 py-1.5 text-left text-[11px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF] ${mode === view ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]' : 'text-[#E6EDF3]/80 hover:bg-white/5'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-1 flex gap-1">
          <button
            type="button"
            onClick={() => actions.resetCamera()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-white/10 px-2 py-1.5 text-[11px] text-[#E6EDF3]/80 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
          >
            <RotateCcw size={12} aria-hidden /> Reset
          </button>
          <FocusSelected />
        </div>
      </section>

      <section>
        <button
          type="button"
          onClick={() => (storyActive ? story.exit() : story.start())}
          className="flex w-full items-center gap-2 rounded-lg border border-[#FBBF24]/30 bg-gradient-to-r from-[#FBBF24]/10 to-[#2DD4BF]/10 px-3 py-2 text-left text-[12px] text-[#E6EDF3] hover:border-[#FBBF24]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
        >
          <Film size={14} className="text-[#FBBF24]" aria-hidden />
          <span className="flex-1">
            <span className="block font-medium">{storyActive ? 'Exit story' : 'Follow the debris'}</span>
            <span className="block text-[10px] text-[#8B98A5]">Simulated walkthrough</span>
          </span>
        </button>
      </section>

      <Legend />
    </aside>
  );
}

function FocusSelected() {
  const selectedId = useViewer((s) => s.selectedId);
  return (
    <button
      type="button"
      disabled={!selectedId}
      onClick={() => selectedId && actions.select(selectedId, { fromHost: true })}
      className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-white/10 px-2 py-1.5 text-[11px] text-[#E6EDF3]/80 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
    >
      <Crosshair size={12} aria-hidden /> Fit selected
    </button>
  );
}

function Legend() {
  return (
    <section className="border-t border-white/[0.06] pt-2 text-[10px] leading-relaxed text-[#8B98A5]">
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#FBBF24]" /> Debris / dust
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#F87171]" /> High priority
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" /> Recovery / clean air
        </span>
      </div>
      <p className="mt-1.5">Buildings and streets are approximate demo geometry, not surveyed footprints.</p>
    </section>
  );
}
