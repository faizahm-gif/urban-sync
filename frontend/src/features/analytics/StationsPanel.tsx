import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "react-router";
import { MAP_PATH } from "../../app/navigation";
import { Button } from "../../components/Button";
import { type AirQualityResponse, aqiBand, formatTime, pollutantName } from "../map/air-quality";
import { AqiBadge } from "../map/AqiBadge";

/** Live air quality for each Hyderabad station, from GET /api/aqi. */
export function StationsPanel({ query }: { query: UseQueryResult<AirQualityResponse> }) {
  if (query.isPending) return <p className="text-sm text-ink-muted">Loading station readings…</p>;

  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 text-sm">
        <p className="text-danger">Couldn't load air quality: {query.error.message}</p>
        <Button variant="ghost" onClick={() => query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { stations, refreshedAt, attribution } = query.data;
  if (stations.length === 0) return <p className="text-sm text-ink-muted">No monitoring stations are configured yet.</p>;

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-molten-400/15">
        {stations.map((station) => (
          <li key={station.stationId} className="flex items-center gap-3 py-2.5">
            {station.status === "ok" ? (
              <>
                <AqiBadge aqi={station.aqi} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{station.name}</p>
                  <p className="text-xs text-ink-muted">
                    {aqiBand(station.aqi)?.label ?? "No AQI reported"}
                    {station.dominantPollutant && ` · mostly ${pollutantName(station.dominantPollutant)}`}
                    {station.pm10 !== null && ` · PM10 sub-index ${Math.round(station.pm10)}`}
                  </p>
                </div>
                {station.stale && (
                  <span className="rounded-full border border-ink-muted/30 px-2 py-0.5 text-xs text-ink-muted">⏸ Stale</span>
                )}
              </>
            ) : (
              <>
                <AqiBadge aqi={null} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink-muted">{station.name}</p>
                  <p className="text-xs text-ink-muted">Unavailable: {station.reason}</p>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-muted">
        US EPA AQI · data source: reported · updated {formatTime(refreshedAt)}. {attribution}.{" "}
        <Link to={MAP_PATH} className="font-semibold text-molten-300 underline hover:text-molten-400">
          See them on the map
        </Link>
      </p>
    </div>
  );
}

/** "3 of 4" stations currently reporting, or null while loading or on error. */
export function stationUptime(data: AirQualityResponse | undefined): { up: number; total: number } | null {
  if (!data) return null;
  const up = data.stations.filter((station) => station.status === "ok" && !station.stale).length;
  return { up, total: data.stations.length };
}
