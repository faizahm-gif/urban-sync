import { useEffect, useMemo } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react';
import { useViewer } from '../state/store';
import {
  resolveStoryCast,
  story,
  STORY_CHAPTERS,
  STORY_LAST,
  STORY_SPEEDS,
  STORY_STEPS,
  STORY_TOTAL_MS,
  stepDuration,
  type StorySpeed,
} from '../story/story';

/** Advances the story while playing, at the chosen speed. */
export function useStoryDriver() {
  const playing = useViewer((s) => s.story.playing);
  const step = useViewer((s) => s.story.step);
  const speed = useViewer((s) => s.story.speed);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => story.tick(), stepDuration(step, speed));
    return () => window.clearTimeout(t);
  }, [playing, step, speed]);
}

/** Space plays or pauses, arrow keys step, Escape exits. Ignored while typing. */
function useStoryKeys(active: boolean, playing: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') story.next();
      else if (e.key === 'ArrowLeft') story.previous();
      else if (e.key === 'Escape') story.exit();
      else if (e.key === ' ' && !(el instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (playing) story.pause();
        else story.play();
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, playing]);
}

function formatClock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const CHAPTER_COLOR: Record<(typeof STORY_CHAPTERS)[number]['key'], string> = {
  context: 'var(--color-warning)',
  report: 'var(--color-warning)',
  respond: 'var(--color-primary)',
  recover: 'var(--color-success)',
};

export function StoryControls() {
  const s = useViewer((st) => st.story);
  const scene = useViewer((st) => st.scene);
  const reduced = useViewer((st) => st.reducedMotion);
  const cast = useMemo(() => resolveStoryCast(scene), [scene]);
  useStoryKeys(s.active, s.playing);
  if (!s.active) return null;
  const current = STORY_STEPS[s.step]!;
  const chapterIndex = STORY_CHAPTERS.findIndex((c) => c.key === current.chapter);
  const chapter = STORY_CHAPTERS[chapterIndex]!;
  const remaining = STORY_STEPS.slice(s.step).reduce((sum, _, i) => sum + stepDuration(s.step + i, s.speed), 0);
  const btn =
    'grid h-9 w-9 place-items-center rounded-lg text-[#E6EDF3] hover:bg-white/10 disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]';
  return (
    <div
      role="region"
      aria-label="Story mode: follow the debris"
      className="pointer-events-auto w-[min(720px,calc(100vw-2rem))] rounded-xl border border-white/[0.08] bg-[#0F1419]/90 p-3 shadow-2xl backdrop-blur-md"
    >
      {!cast ? (
        <p className="text-sm text-[#E6EDF3]">
          The story needs at least one placed incident and one facility. None are available in the current data.
        </p>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FBBF24]">
                Chapter {chapterIndex + 1} of {STORY_CHAPTERS.length} · {chapter.title} · step {s.step + 1} of {STORY_STEPS.length}
              </p>
              <h2 className="text-[17px] font-semibold text-[#E6EDF3]">{current.title}</h2>
              <p className="text-[13px] text-[#E6EDF3]/85">{current.caption}</p>
              <p className="mt-0.5 text-[12px] text-[#8B98A5]">{current.detail}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-0.5">
                <button type="button" className={btn} onClick={() => story.previous()} disabled={s.step === 0} aria-label="Previous step">
                  <SkipBack size={16} />
                </button>
                <button
                  type="button"
                  className={`${btn} bg-[#2DD4BF]/15 text-[#2DD4BF]`}
                  onClick={() => (s.playing ? story.pause() : story.play())}
                  aria-label={s.playing ? 'Pause story' : 'Play story'}
                >
                  {s.playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button type="button" className={btn} onClick={() => story.next()} disabled={s.step === STORY_LAST} aria-label="Next step">
                  <SkipForward size={16} />
                </button>
                <button type="button" className={btn} onClick={() => story.reset()} aria-label="Restart story">
                  <RotateCcw size={15} />
                </button>
                <button type="button" className={btn} onClick={() => story.exit()} aria-label="Exit story mode">
                  <X size={16} />
                </button>
              </div>
              <div role="group" aria-label="Playback speed" className="flex items-center gap-0.5 rounded-lg border border-white/10 p-0.5">
                {STORY_SPEEDS.map((sp: StorySpeed) => (
                  <button
                    key={sp}
                    type="button"
                    aria-pressed={s.speed === sp}
                    onClick={() => story.setSpeed(sp)}
                    className={`rounded-md px-2 py-0.5 text-[11px] tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF] ${
                      s.speed === sp ? 'bg-white/10 text-[#E6EDF3]' : 'text-[#8B98A5] hover:text-[#E6EDF3]'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Progress: one segment per step, grouped by chapter; click to jump. */}
          <div className="mt-2.5 flex gap-2">
            {STORY_CHAPTERS.map((c) => {
              const steps = STORY_STEPS.map((st, i) => ({ st, i })).filter(({ st }) => st.chapter === c.key);
              return (
                <div key={c.key} className="min-w-0" style={{ flex: steps.length }}>
                  <div className="flex gap-0.5">
                    {steps.map(({ st, i }) => {
                      const done = i < s.step;
                      const now = i === s.step;
                      return (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => story.goTo(i)}
                          aria-label={`Go to step ${i + 1}: ${st.title}`}
                          aria-current={now ? 'step' : undefined}
                          className="group flex h-4 flex-1 items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
                        >
                          <span className="block h-1 w-full overflow-hidden rounded bg-white/10 group-hover:bg-white/20">
                            <span
                              key={now ? `${s.step}-${s.playing}-${s.speed}` : undefined}
                              className="block h-full rounded"
                              style={{
                                background: CHAPTER_COLOR[c.key],
                                width: done || (now && (!s.playing || reduced)) ? '100%' : now ? undefined : '0%',
                                animation:
                                  now && s.playing && !reduced
                                    ? `story-fill ${stepDuration(i, s.speed)}ms linear forwards`
                                    : undefined,
                              }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p
                    className={`mt-0.5 truncate text-[10px] ${c.key === current.chapter ? 'text-[#E6EDF3]' : 'text-[#8B98A5]'}`}
                  >
                    {c.title}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-[10px] text-[#8B98A5]">
            <span>
              Simulated walkthrough using {cast.incident.dataSource === 'simulated' ? 'simulated' : 'app'} records. Vehicles and equipment shown are not
              controlled.
            </span>
            <span className="tabular-nums">
              {formatClock(remaining)} left of {formatClock(STORY_TOTAL_MS / s.speed)} · Space, ← →, Esc
            </span>
          </div>
        </>
      )}
    </div>
  );
}
