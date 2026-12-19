import type { AqiBandId } from "./air-quality";
import { aqiBand } from "./air-quality";

// Written out in full so Tailwind sees every class.
const bandClasses: Record<AqiBandId, string> = {
  good: "bg-aqi-good text-molten-950",
  moderate: "bg-aqi-moderate text-molten-950",
  sensitive: "bg-aqi-sensitive text-molten-950",
  unhealthy: "bg-aqi-unhealthy text-ink",
  veryUnhealthy: "bg-aqi-very-unhealthy text-ink",
  hazardous: "bg-aqi-hazardous text-ink",
};

/** The AQI number on its band colour, as on the map's station tags. A missing reading shows a dash. */
export function AqiBadge({ aqi, className = "min-w-10 px-2 py-1 text-sm" }: { aqi: number | null; className?: string }) {
  const band = aqiBand(aqi);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-extrabold tabular-nums ${band ? bandClasses[band.id] : "bg-molten-900 text-ink-muted"} ${className}`}
    >
      {aqi === null ? "–" : Math.round(aqi)}
    </span>
  );
}

/** A plain colour swatch for the legend. */
export function AqiSwatch({ bandId }: { bandId: AqiBandId }) {
  return <span aria-hidden="true" className={`inline-block size-3.5 shrink-0 rounded ${bandClasses[bandId]}`} />;
}
