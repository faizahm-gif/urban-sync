import type { estimateDustExposure } from "./air-quality";
import { LayerBadge } from "./LayerBadge";
import { findOsmLayer } from "./layers";
import type { Place } from "./places";

function addressOf(tags: Record<string, string>): string | null {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const parts = [street, tags["addr:suburb"], tags["addr:city"], tags["addr:postcode"]].filter(Boolean);
  return tags["addr:full"] ?? (parts.length ? parts.join(", ") : null);
}

function websiteOf(tags: Record<string, string>): string | null {
  const url = tags.website ?? tags["contact:website"];
  return url && /^https?:\/\//.test(url) ? url : null;
}

type DustExposure = ReturnType<typeof estimateDustExposure>;

type PlaceDetailsProps = {
  place: Place;
  onClose: () => void;
  /** For construction sites: the estimate, null when no station reports PM10, undefined while readings load. */
  dustExposure?: DustExposure | undefined;
};

/** Card for the selected place: everything OpenStreetMap knows about it that a visitor would use. */
export function PlaceDetails({ place, onClose, dustExposure }: PlaceDetailsProps) {
  const layer = findOsmLayer(place.layerId);
  const { tags } = place;
  const [osmType, osmId] = place.id.split("/");
  const website = websiteOf(tags);
  const phone = tags.phone ?? tags["contact:phone"];

  const facts: [string, string | null | undefined][] = [
    ["Address", addressOf(tags)],
    ["Opening hours", tags.opening_hours],
    ["Run by", tags.operator],
    ["Wheelchair access", tags.wheelchair && { yes: "Yes", limited: "Limited", no: "No" }[tags.wheelchair]],
  ];

  return (
    <section
      aria-labelledby="place-details-title"
      className="surface-molten pointer-events-auto absolute inset-x-3 bottom-3 z-20 max-h-[60%] overflow-y-auto p-5 sm:inset-x-auto sm:bottom-10 sm:left-4 sm:w-96"
    >
      <div className="flex items-start gap-3">
        <LayerBadge layer={layer} className="size-9 text-sm" />
        <div className="min-w-0 flex-1">
          <h2 id="place-details-title" className="font-display text-xl leading-tight font-bold text-ink">
            {place.name}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">{layer.singular}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close place details"
          className="rounded-full p-1.5 text-ink-muted hover:bg-molten-900 hover:text-molten-300"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {facts
          .filter((fact): fact is [string, string] => Boolean(fact[1]))
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          ))}
        {phone && (
          <div className="contents">
            <dt className="text-ink-muted">Phone</dt>
            <dd>
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="text-molten-300 hover:text-molten-400">
                {phone}
              </a>
            </dd>
          </div>
        )}
        {website && (
          <div className="contents">
            <dt className="text-ink-muted">Website</dt>
            <dd className="min-w-0 truncate">
              <a href={website} target="_blank" rel="noreferrer" className="text-molten-300 hover:text-molten-400">
                {website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </a>
            </dd>
          </div>
        )}
        <div className="contents">
          <dt className="text-ink-muted">Coordinates</dt>
          <dd className="text-ink tabular-nums">
            {place.location[1].toFixed(5)}, {place.location[0].toFixed(5)}
          </dd>
        </div>
      </dl>

      {place.layerId === "construction" && <DustExposureSection estimate={dustExposure} />}

      <a
        href={`https://www.openstreetmap.org/${osmType}/${osmId}`}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-block text-sm font-semibold text-molten-300 underline hover:text-molten-400"
      >
        View on OpenStreetMap
      </a>
    </section>
  );
}

/**
 * Estimated Construction Dust Exposure (formula and limits in air-quality.ts, estimateDustExposure).
 * Shown apart from measured AQI and labelled as an estimate.
 */
function DustExposureSection({ estimate }: { estimate: DustExposure | undefined }) {
  return (
    <section aria-labelledby="dust-exposure-title" className="mt-4 rounded-xl border border-dashed border-molten-400/50 p-4">
      <h3 id="dust-exposure-title" className="text-sm font-semibold text-molten-300">
        Estimated Construction Dust Exposure
      </h3>
      {estimate === undefined ? (
        <p className="mt-1 text-sm text-ink-muted">Loading live PM10 readings…</p>
      ) : estimate === null ? (
        <p className="mt-1 text-sm text-ink-muted">No estimate: no monitoring station is reporting PM10 right now.</p>
      ) : (
        <>
          <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
            {estimate.score.toFixed(1)} <span className="text-sm font-normal text-ink-muted">index points</span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            PM10 sub-index {Math.round(estimate.pm10)} at {estimate.station.name}, {estimate.distanceKm.toFixed(1)} km away in a straight
            line: {Math.round(estimate.pm10)} ÷ ({estimate.distanceKm.toFixed(1)} + 1).
          </p>
        </>
      )}
      <p className="mt-2 text-xs text-ink-muted">
        Experimental estimate from the nearest station's PM10 and its distance. It is not a measurement of dust from this
        site, and it is not an AQI reading.
      </p>
    </section>
  );
}
