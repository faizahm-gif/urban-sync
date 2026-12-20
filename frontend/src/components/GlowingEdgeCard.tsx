import { useEffect, useRef, type HTMLAttributes, type PointerEvent } from "react";

const INTRO_DELAY_MS = 500;
const INTRO_LENGTH_MS = 4500;
const INTRO_START_DEG = 110;
const INTRO_END_DEG = 465;

const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const progress = (elapsed: number, from: number, to: number) => Math.min(Math.max((elapsed - from) / (to - from), 0), 1);

/** Glow angle and strength (0 to 100) at a moment of the intro sweep: fade in, circle the card once, fade out. */
function introFrame(elapsed: number): { degrees: number; distance: number } {
  const sweep = INTRO_END_DEG - INTRO_START_DEG;
  const turn =
    elapsed < 2000
      ? 0.5 * easeIn(progress(elapsed, 500, 2000))
      : 0.5 + 0.5 * easeOut(progress(elapsed, 2000, 4250));
  const distance =
    elapsed < 3000 ? easeOut(progress(elapsed, 500, 1000)) : 1 - easeIn(progress(elapsed, 3000, 4500));
  return { degrees: INTRO_START_DEG + sweep * turn, distance: distance * 100 };
}

function setGlow(card: HTMLElement, degrees: number, distance: number) {
  card.style.setProperty("--pointer-deg", `${degrees.toFixed(2)}deg`);
  card.style.setProperty("--pointer-d", distance.toFixed(2));
}

/**
 * A card whose edge glows in molten colours on the side nearest the pointer, brighter the closer
 * the pointer is to the edge. It plays one sweep around the edge after it appears.
 * Styles live in glowing-edge-card.css.
 */
export function GlowingEdgeCard({ className = "", children, onPointerMove, ...props }: HTMLAttributes<HTMLDivElement>) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const timer = setTimeout(() => {
      card.classList.add("animating");
      const start = performance.now();
      const step = (now: number) => {
        if (!card.classList.contains("animating")) return; // The pointer took over.
        const elapsed = now - start + INTRO_DELAY_MS;
        const { degrees, distance } = introFrame(elapsed);
        setGlow(card, degrees, distance);
        if (elapsed < INTRO_LENGTH_MS) frame = requestAnimationFrame(step);
        else card.classList.remove("animating");
      };
      frame = requestAnimationFrame(step);
    }, INTRO_DELAY_MS);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      card.classList.remove("animating");
    };
  }, []);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    // 0 at the centre, 1 on the edge.
    const closenessToEdge = Math.min(Math.max(Math.abs(dx) / (rect.width / 2), Math.abs(dy) / (rect.height / 2)), 1);
    const degrees = dx || dy ? ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360 : 0;

    card.classList.remove("animating");
    setGlow(card, degrees, closenessToEdge * 100);
    onPointerMove?.(event);
  }

  return (
    <div ref={cardRef} className={`glowing-edge-card ${className}`} onPointerMove={handlePointerMove} {...props}>
      <div aria-hidden="true" className="glowing-edge-card__mesh-border" />
      <div aria-hidden="true" className="glowing-edge-card__mesh-fill" />
      <div aria-hidden="true" className="glowing-edge-card__glow" />
      <div className="glowing-edge-card__content">{children}</div>
    </div>
  );
}
