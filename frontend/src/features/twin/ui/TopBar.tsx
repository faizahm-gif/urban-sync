import { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, Radio, TriangleAlert, WifiOff } from 'lucide-react';
import { useViewer } from '../state/store';

function DataStatus() {
  const origin = useViewer((s) => s.dataOrigin);
  const unplaced = useViewer((s) => s.droppedRecords);
  const serverDemo = useViewer((s) => s.scene.serverDemo);
  if (origin === 'none') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs text-[#8B98A5]">
        <WifiOff size={13} aria-hidden /> Loading records…
      </span>
    );
  }
  if (origin === 'simulated') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-2.5 py-1 text-xs text-[#FBBF24]"
        title="Offline development fixture. No record shown is live."
      >
        <TriangleAlert size={13} aria-hidden /> Simulated data
      </span>
    );
  }
  const extra = unplaced ? ` · ${unplaced} without location` : '';
  const title = `Incidents, facilities and tasks from the Urban Sync server${serverDemo ? ' (the server reports demo data)' : ''}. Sensors, risk zones and equipment are simulated.${
    unplaced ? ` ${unplaced} record(s) have no location yet and are not drawn.` : ''
  }`;
  if (serverDemo) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-2.5 py-1 text-xs text-[#FBBF24]" title={title}>
        <Radio size={13} aria-hidden /> Server demo data{extra}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2.5 py-1 text-xs text-[#2DD4BF]" title={title}>
      <Radio size={13} aria-hidden /> Server records{extra}
    </span>
  );
}

export function TopBar() {
  const areaName = useViewer((s) => s.scene.areaName);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Fullscreen the twin itself, not the host page around it.
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void buttonRef.current?.closest<HTMLElement>('[data-twin-root]')?.requestFullscreen?.().catch(() => {});
  };
  return (
    <header className="pointer-events-auto flex h-12 items-center gap-3 border-b border-white/[0.06] bg-[#0F1419]/80 px-4 backdrop-blur-md">
      <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8B98A5]">
        Digital twin
      </span>
      <span className="hidden truncate text-sm text-[#E6EDF3]/80 sm:inline">{areaName}</span>
      <div className="ml-auto flex items-center gap-2">
        <DataStatus />
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={full ? 'Exit fullscreen' : 'Fullscreen'}
          className="grid h-8 w-8 place-items-center rounded-md text-[#8B98A5] hover:bg-white/5 hover:text-[#E6EDF3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
        >
          {full ? <Minimize size={16} /> : <Maximize size={16} />}
        </button>
      </div>
    </header>
  );
}
