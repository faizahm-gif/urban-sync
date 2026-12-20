import { useEffect, useState } from "react";

/** Past this many pixels the page has clearly been scrolled, so the cue goes away. */
const HIDE_AFTER_PX = 40;

/** A small bouncing arrow at the bottom centre of the screen, telling people there is more below. Decorative only. */
export function ScrollCue() {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const update = () => setIsVisible(window.scrollY <= HIDE_AFTER_PX);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center transition-opacity duration-300 ${isVisible ? "opacity-100" : "opacity-0"}`}
    >
      <span className="flex h-6 w-6 animate-bounce items-center justify-center text-molten-300 motion-reduce:animate-none">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </div>
  );
}
