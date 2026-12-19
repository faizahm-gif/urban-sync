import type { MarkerTone, OsmLayer } from "./layers";

// Written out in full so Tailwind sees every class.
const filledClasses: Record<MarkerTone, string> = {
  "molten-300": "bg-molten-300 text-molten-950",
  "molten-400": "bg-molten-400 text-molten-950",
  "molten-500": "bg-molten-500 text-molten-950",
  "molten-600": "bg-molten-600 text-molten-950",
  "molten-700": "bg-molten-700 text-molten-950",
};

const outlinedClasses: Record<MarkerTone, string> = {
  "molten-300": "border-2 border-molten-300 bg-molten-950 text-molten-300",
  "molten-400": "border-2 border-molten-400 bg-molten-950 text-molten-400",
  "molten-500": "border-2 border-molten-500 bg-molten-950 text-molten-500",
  "molten-600": "border-2 border-molten-600 bg-molten-950 text-molten-600",
  "molten-700": "border-2 border-molten-700 bg-molten-950 text-molten-700",
};

/** The layer's map marker in miniature: its colour and its letter. */
export function LayerBadge({ layer, className = "size-7 text-xs" }: { layer: OsmLayer; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${layer.outlined ? outlinedClasses[layer.tone] : filledClasses[layer.tone]} ${className}`}
    >
      {layer.letter}
    </span>
  );
}
