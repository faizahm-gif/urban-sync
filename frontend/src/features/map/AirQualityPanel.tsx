import { AqiBadge, AqiSwatch } from "./AqiBadge";
import { AQI_BANDS, aqiBand, formatTime, isCurrentReading, type AirQualityResponse } from "./air-quality";

type AirQualityPanelProps = {
  showHeatmap: boolean;
  showStations: boolean;
  onToggleHeatmap: () => void;
  onToggleStations: () => void;
  /** Undefined until the first load finishes. */
  data: AirQualityResponse | undefined;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  onRefresh: () => void;
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
};

/** Sidebar section for live air quality: layer switches, legend, data status and the station list. */
export function AirQualityPanel({
  showHeatmap,
  showStations,
  onToggleHeatmap,
  onToggleStations,
  data,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
  selectedStationId,
  onSelectStation,
}: AirQualityPanelProps) {
  const isOn = showHeatmap || showStations;

  return (
    <section aria-labelledby="air-quality-title" className="px-3">
      <div className="flex items-center justify-between gap-2 px-2">
        <h2 id="air-quality-title" className="font-display text-lg font-bold text-ink">
          Air quality, live
        </h2>
        {isOn && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="rounded-full px-3 py-1.5 text-sm text-molten-300 hover:bg-molten-900 disabled:opacity-60"
          >
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </button>
        )}
      </div>

      <ul className="mt-2 flex flex-col gap-1">
        <LayerSwitch
          checked={showHeatmap}
          onChange={onToggleHeatmap}
          label="AQI heatmap"
          description="Estimated between stations from their live readings. Fades out where no station is near."
        />
        <LayerSwitch
          checked={showStations}
          onChange={onToggleStations}
          label="Monitoring stations"
          description="Measured AQI at each station. Select one for its readings."
        />
      </ul>

      {isOn && (
        <div className="mt-3 px-2">
          <Status data={data} isLoading={isLoading} error={error} onRefresh={onRefresh} />

          <h3 className="mt-4 text-sm font-semibold text-ink">AQI legend (US EPA scale)</h3>
          <ul className="mt-2 grid gap-1.5 text-xs text-ink-muted">
            {AQI_BANDS.map((band) => (
              <li key={band.id} className="flex items-center gap-2">
                <AqiSwatch bandId={band.id} />
                <span className="w-14 tabular-nums text-ink">{band.range}</span>
                {band.label}
              </li>
            ))}
          </ul>

          {data && (
            <>
              <h3 className="mt-4 text-sm font-semibold text-ink">Stations</h3>
              <ul className="mt-2 flex flex-col gap-1">
                {data.stations.map((station) =>
                  station.status === "ok" && !isCurrentReading(station) ? (
                    <li key={station.stationId} className="flex items-center gap-3 px-2 py-2 opacity-70">
                      <AqiBadge aqi={null} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-ink">{station.name}</span>
                        <span className="block text-xs text-ink-muted">
                          Outdated: last reading {station.observedAt ? formatTime(station.observedAt) : "unknown"}. Not shown on the map.
                        </span>
                      </span>
                    </li>
                  ) : station.status === "ok" ? (
                    <li key={station.stationId}>
                      <button
                        type="button"
                        onClick={() => onSelectStation(station.stationId)}
                        aria-current={station.stationId === selectedStationId ? "true" : undefined}
                        className={`flex w-full items-center gap-3 rounded-xl border px-2 py-2 text-left ${
                          station.stationId === selectedStationId ? "border-molten-300/70 bg-molten-900" : "border-transparent hover:bg-molten-900/60"
                        }`}
                      >
                        <AqiBadge aqi={station.aqi} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-ink">{station.name}</span>
                          <span className="block text-xs text-ink-muted">
                            {aqiBand(station.aqi)?.label ?? "No AQI reported"}
                            {station.observedAt && `, measured ${formatTime(station.observedAt)}`}
                            {station.stale && " (WAQI didn't answer the last refresh)"}
                          </span>
                        </span>
                      </button>
                    </li>
                  ) : (
                    <li key={station.stationId} className="flex items-center gap-3 px-2 py-2 opacity-70">
                      <AqiBadge aqi={null} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-ink">{station.name}</span>
                        <span className="block text-xs text-ink-muted">Not available: {station.reason}</span>
                      </span>
                    </li>
                  ),
                )}
              </ul>
              <p className="mt-3 text-xs text-ink-muted">Source: {data.attribution}.</p>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function LayerSwitch({ checked, onChange, label, description }: { checked: boolean; onChange: () => void; label: string; description: string }) {
  return (
    <li>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-molten-900/60">
        <input type="checkbox" checked={checked} onChange={onChange} className="mt-1 size-4 accent-molten-400" />
        <span>
          <span className="block text-sm font-medium text-ink">{label}</span>
          <span className="block text-xs text-ink-muted">{description}</span>
        </span>
      </label>
    </li>
  );
}

function Status({ data, isLoading, error, onRefresh }: Pick<AirQualityPanelProps, "data" | "isLoading" | "error" | "onRefresh">) {
  if (isLoading) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Loading live readings…
      </p>
    );
  }
  return (
    <>
      {error && (
        <div role="alert" className="text-sm">
          <p className="text-danger">{error}</p>
          <button type="button" onClick={onRefresh} className="mt-1 font-semibold text-molten-300 underline hover:text-molten-400">
            Try again
          </button>
        </div>
      )}
      {data && (
        <p className="text-xs text-ink-muted">
          Last updated {formatTime(data.refreshedAt)}
          {error && " (showing the last readings that loaded)"}
        </p>
      )}
    </>
  );
}
