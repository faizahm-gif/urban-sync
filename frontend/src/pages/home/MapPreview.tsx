import { Link } from "react-router";
import { MAP_PATH } from "../../app/navigation";

/** A small picture of the interactive map, linked to it, so visitors can tell the feature apart from the address form below it. */
export function MapPreview() {
  return (
    <Link
      to={MAP_PATH}
      aria-label="Open the interactive map"
      className="group relative block overflow-hidden rounded-2xl border border-molten-400/40 bg-molten-900 shadow-glow transition hover:border-molten-300 hover:shadow-glow-strong focus-visible:outline-2 focus-visible:outline-molten-300"
    >
      <svg aria-hidden="true" viewBox="0 0 320 120" className="block h-28 w-full" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="120" className="fill-molten-900" />
        {/* Streets */}
        <g className="stroke-ink-muted/30" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M-10 40 L330 70" />
          <path d="M60 -10 L110 130" />
          <path d="M200 -10 L170 130" />
          <path d="M-10 100 L330 85" />
        </g>
        {/* Dust heatmap */}
        <circle cx="120" cy="60" r="46" className="fill-molten-500/35" />
        <circle cx="120" cy="60" r="24" className="fill-molten-400/50" />
        <circle cx="235" cy="40" r="30" className="fill-molten-500/30" />
        <circle cx="250" cy="92" r="18" className="fill-molten-300/35" />
        {/* Report pins */}
        <g className="fill-molten-300">
          <circle cx="112" cy="54" r="4" />
          <circle cx="128" cy="68" r="4" />
          <circle cx="240" cy="36" r="4" />
          <circle cx="254" cy="96" r="4" />
        </g>
      </svg>
      <span className="absolute bottom-2 left-2 rounded-full border border-molten-300/60 bg-molten-950/90 px-2.5 py-1 text-xs font-semibold text-molten-300">
        Interactive map
      </span>
    </Link>
  );
}
