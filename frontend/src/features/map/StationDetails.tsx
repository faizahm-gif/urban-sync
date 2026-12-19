import { AqiBadge } from "./AqiBadge";
import { aqiBand, formatTime, pollutantName, type StationReading } from "./air-quality";

const value = (reading: number | null) => (reading === null ? "Not reported" : String(Math.round(reading)));

/** Card for a selected monitoring station: its measured readings, as WAQI reports them. */
export function StationDetails({ station, onClose }: { station: StationReading; onClose: () => void }) {
  const band = aqiBand(station.aqi);
  const facts: [string, string][] = [
    ["PM2.5 sub-index", value(station.pm25)],
    ["PM10 sub-index", value(station.pm10)],
    ["Main pollutant", station.dominantPollutant ? pollutantName(station.dominantPollutant) : "Not reported"],
    ["Measured", station.observedAt ? formatTime(station.observedAt) : "Not reported"],
  ];

  return (
    <section
      aria-labelledby="station-details-title"
      className="surface-molten pointer-events-auto absolute inset-x-3 bottom-3 z-20 max-h-[60%] overflow-y-auto p-5 sm:inset-x-auto sm:bottom-10 sm:left-4 sm:w-96"
    >
      <div className="flex items-start gap-3">
        <AqiBadge aqi={station.aqi} className="min-w-14 px-2 py-2 text-xl" />
        <div className="min-w-0 flex-1">
          <h2 id="station-details-title" className="font-display text-xl leading-tight font-bold text-ink">
            {station.name}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            AQI {station.aqi === null ? "not reported" : Math.round(station.aqi)}
            {band && `: ${band.label}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close station details"
          className="rounded-full p-1.5 text-ink-muted hover:bg-molten-900 hover:text-molten-300"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {station.stale && (
        <p className="mt-3 rounded-lg bg-molten-900/70 px-3 py-2 text-xs text-ink-muted">
          WAQI didn't answer on the last refresh, so this is the reading from {formatTime(station.fetchedAt)}.
        </p>
      )}

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {facts.map(([label, text]) => (
          <div key={label} className="contents">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="text-ink">{text}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-xs text-ink-muted">
        Live measured reading via the World Air Quality Index Project. AQI and sub-indices use the US EPA scale.
      </p>
    </section>
  );
}
