import { lazy, Suspense, useEffect, useState } from 'react';
import { PanelLeft } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { actions, useViewer } from '../state/store';
import { BottomHud } from '../ui/BottomHud';
import { DetailPanel } from '../ui/DetailPanel';
import { LayerPanel } from '../ui/LayerPanel';
import { EmptyScene, FallbackList, LoadingScreen, SceneErrorBoundary, ServerUnavailable } from '../ui/States';
import { StoryControls, useStoryDriver } from '../ui/StoryControls';
import { TopBar } from '../ui/TopBar';
import { MarkerLabels } from '../overlay/MarkerLabels';
import { StoryLabels } from '../story/StoryLabels';
import { useTwinScene } from '../twin/useTwinScene';
import { findRecordKind } from '../state/store';
import { story } from '../story/story';

const Scene = lazy(() => import('../scene/Scene'));

export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function useReducedMotion() {
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const apply = () => actions.setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);
}

/** Escape clears selection; keeps keyboard users in control. */
function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') actions.select(null, { focus: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/**
 * `/twin?select=incident-3` (from "Show in 3D" on a record page) selects and focuses that
 * record once server data has loaded; `/twin?story=1` (from the front page) starts the
 * "Follow the debris" story. The parameter is then dropped so Back works as expected.
 */
function useSelectFromUrl(status: string) {
  const [params, setParams] = useSearchParams();
  const scene = useViewer((s) => s.scene);
  const wanted = params.get('select');
  const startStory = params.get('story') === '1';
  useEffect(() => {
    if ((!wanted && !startStory) || status === 'loading') return;
    if (startStory) story.start();
    else if (wanted && findRecordKind(scene, wanted)) actions.select(wanted);
    const next = new URLSearchParams(params);
    next.delete('select');
    next.delete('story');
    setParams(next, { replace: true });
  }, [wanted, startStory, status, scene, params, setParams]);
}

export default function TwinPage() {
  const [webgl] = useState(detectWebGL);
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth >= 900);
  const twin = useTwinScene();
  const storyActive = useViewer((s) => s.story.active);
  useReducedMotion();
  useKeyboard();
  useStoryDriver();
  useSelectFromUrl(twin.status);

  return (
    <div data-twin-root className="relative h-full w-full overflow-hidden bg-[#0F1419] text-[#E6EDF3]">
      <div className="absolute inset-0">
        {webgl ? (
          <SceneErrorBoundary fallback={(e) => <FallbackList reason={e.message || 'the 3D renderer stopped'} />}>
            <Suspense fallback={<LoadingScreen />}>
              <Scene />
              {/* Labels share the canvas box; AnchorProjector positions them each frame. */}
              <div className="pointer-events-none absolute inset-0 isolate overflow-hidden" aria-label="Map markers">
                <MarkerLabels />
                <StoryLabels />
              </div>
            </Suspense>
          </SceneErrorBoundary>
        ) : (
          <FallbackList reason="this browser or device does not support WebGL" />
        )}
      </div>

      {/* Subtle vignette keeps the city the focus and the panels legible. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(15,20,25,0.65)_100%)]" />

      <div className="pointer-events-none absolute inset-0 flex flex-col">
        <TopBar />
        <div className="relative flex min-h-0 flex-1 gap-3 p-3">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setPanelOpen((o) => !o)}
              aria-expanded={panelOpen}
              aria-label={panelOpen ? 'Hide layers panel' : 'Show layers panel'}
              className="pointer-events-auto grid h-8 w-8 place-items-center rounded-lg border border-white/[0.07] bg-[#1A2129]/80 text-[#8B98A5] backdrop-blur-md hover:text-[#E6EDF3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
            >
              <PanelLeft size={15} />
            </button>
            {panelOpen ? (
              <div className="min-h-0 overflow-y-auto">
                <LayerPanel />
              </div>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col items-center justify-start gap-3">
            {twin.status === 'offline' ? <ServerUnavailable reason={twin.error} unreachable={twin.unreachable} onRetry={twin.retry} /> : null}
            <div className="flex flex-1 items-center">
              <EmptyScene />
            </div>
          </div>

          <div className="flex min-h-0 flex-col">
            <DetailPanel />
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 px-3 pb-3">
          {storyActive ? <StoryControls /> : null}
          <BottomHud />
        </div>
      </div>
    </div>
  );
}
