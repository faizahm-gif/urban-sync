import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Button } from "../../components/Button";
import { ChatDock } from "../chat/ChatDock";
import { fetchAirQuality, formatTime, type AirQualityResponse } from "../map/air-quality";
import { BarList } from "./BarList";
import { StationsPanel, stationUptime } from "./StationsPanel";
import { EquipmentStateLabel, IncidentStatusLabel, RiskBandLabel } from "./StatusLabel";
import {
  equipmentKindLabels,
  fetchDashboardSummary,
  incidentStatusLabels,
  reportSourceLabels,
  wasteCategoryLabels,
  type DashboardSummary,
  type IncidentStatus,
} from "./summary";

const AIR_QUALITY_REFRESH_MS = 10 * 60_000;

/** Dashboard: dust incidents, inspections, monitoring records, air quality, hotspots, equipment and material. */
export function DashboardPage() {
  const summaryQuery = useQuery({ queryKey: ["dashboard-summary"], queryFn: fetchDashboardSummary });
  // Same key as the map, so both pages share one cached reading.
  const airQuery = useQuery({
    queryKey: ["air-quality"],
    queryFn: () => fetchAirQuality(),
    staleTime: AIR_QUALITY_REFRESH_MS,
    refetchInterval: AIR_QUALITY_REFRESH_MS,
    retry: 1,
  });

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Dashboard</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Dust and recovery at a glance</h1>
        <p className="mt-4 text-lg text-ink-muted">
          Reported dust incidents, pollution inspections, monitoring records and recovered material across the
          Jeedimetla study area.
        </p>
      </header>

      {summaryQuery.isPending && <p className="text-ink-muted">Loading the dashboard…</p>}
      {summaryQuery.isError && (
        <div role="alert" className="surface-molten flex flex-col items-start gap-3 p-5">
          <p className="text-danger">Couldn't load the dashboard: {summaryQuery.error.message}</p>
          <Button variant="ghost" onClick={() => summaryQuery.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {summaryQuery.data && <SummarySections summary={summaryQuery.data} airQuery={airQuery} />}
      <ChatDock />
    </div>
  );
}

function SummarySections({
  summary,
  airQuery,
}: {
  summary: DashboardSummary;
  airQuery: UseQueryResult<AirQualityResponse>;
}) {
  const uptime = stationUptime(airQuery.data);
  const statusBars = (Object.keys(summary.incidentsByStatus) as IncidentStatus[]).map((status) => ({
    label: incidentStatusLabels[status],
    value: summary.incidentsByStatus[status],
  }));
  const totalIncidents = statusBars.reduce((sum, bar) => sum + bar.value, 0);

  return (
    <>
      {summary.isDemo && (
        <p role="note" className="rounded-xl border border-molten-400/40 bg-molten-900/50 px-4 py-2 text-sm text-ink-muted">
          Demo data: incidents, tasks, inspections, hotspots, equipment and material are sample records until their
          backend routes are built. Air quality is live.
        </p>
      )}

      <ul aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile label="Reports this week" value={String(summary.reportsThisWeek)} />
        <KpiTile label="Median triage time" value={`${summary.medianTriageHours} h`} />
        <KpiTile label="Open cleanup tasks" value={String(summary.openTasks)} />
        <KpiTile label="Verified facility matches" value={String(summary.verifiedMatches)} />
        <KpiTile
          label="Stations reporting"
          value={uptime ? `${uptime.up} of ${uptime.total}` : airQuery.isError ? "Unavailable" : "…"}
          live
        />
      </ul>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Air-quality monitoring" badge="Live">
          <StationsPanel query={airQuery} />
        </Panel>

        <Panel title="Dust hotspots" badge="Demo">
          <ul className="flex flex-col divide-y divide-molten-400/15">
            {summary.hotspots.map((hotspot) => (
              <li key={hotspot.hotspotId} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{hotspot.name}</p>
                  <p className="text-xs text-ink-muted">{hotspot.drivers}</p>
                </div>
                <RiskBandLabel band={hotspot.band} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Incidents by status" badge="Demo">
          <BarList
            bars={statusBars}
            unit="incidents"
            summary={`${totalIncidents} incidents in total. ${statusBars.map((bar) => `${bar.label}: ${bar.value}`).join(", ")}.`}
          />
        </Panel>

        <Panel title="Material by stage (tonnes)" badge="Demo">
          <BarList
            bars={summary.materialTonnesByStage.map(({ stage, tonnes }) => ({ label: stage, value: tonnes }))}
            unit="tonnes"
            summary={`Material counted at each stage, in tonnes. ${summary.materialTonnesByStage.map((row) => `${row.stage}: ${row.tonnes}`).join(", ")}.`}
          />
        </Panel>
      </div>

      <Panel title="Recent dust incidents" badge="Demo">
        <div className="overflow-x-auto">
          <table className="w-full min-w-xl text-left text-sm">
            <thead className="text-xs tracking-wider text-ink-muted uppercase">
              <tr>
                <th scope="col" className="py-2 pr-4 font-semibold">Incident</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Area</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Category</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Source</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Reported</th>
                <th scope="col" className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-molten-400/15">
              {summary.recentIncidents.map((incident) => (
                <tr key={incident.incidentId}>
                  <td className="py-2.5 pr-4 font-semibold text-molten-300">{incident.incidentId}</td>
                  <td className="py-2.5 pr-4 text-ink">{incident.area}</td>
                  <td className="py-2.5 pr-4 text-ink-muted">{wasteCategoryLabels[incident.category]}</td>
                  <td className="py-2.5 pr-4 text-ink-muted">{reportSourceLabels[incident.reportSource]}</td>
                  <td className="py-2.5 pr-4 text-ink-muted">{formatTime(incident.createdAt)}</td>
                  <td className="py-2.5">
                    <IncidentStatusLabel status={incident.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Pollution inspections" badge="Demo">
          <ul className="flex flex-col divide-y divide-molten-400/15">
            {summary.recentInspections.map((inspection) => (
              <li key={inspection.inspectionId} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{inspection.site}</p>
                  <p className="text-xs text-ink-muted">
                    {inspection.inspectionId} · {formatTime(inspection.createdAt)} · {inspection.findings}{" "}
                    {inspection.findings === 1 ? "finding" : "findings"}
                  </p>
                </div>
                <span className="text-xs font-semibold whitespace-nowrap text-ink-muted">
                  {inspection.outcome === "compliant" ? "✓ Compliant" : "! Action needed"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Dust-control equipment" badge="Demo">
          <ul className="flex flex-col divide-y divide-molten-400/15">
            {summary.equipment.map((item) => (
              <li key={item.equipmentId} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{item.name}</p>
                  <p className="text-xs text-ink-muted">
                    {equipmentKindLabels[item.kind]} · {item.hotspot}
                  </p>
                </div>
                <EquipmentStateLabel state={item.state} />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-muted">
            No real devices are connected. Switching equipment on changes its record and its 3D animation only.
          </p>
        </Panel>
      </div>
    </>
  );
}

function KpiTile({ label, value, live = false }: { label: string; value: string; live?: boolean }) {
  return (
    <li className="surface-molten flex flex-col gap-1 p-5">
      <span className="text-sm text-ink-muted">{label}</span>
      <span className="text-3xl font-bold text-ink tabular-nums">{value}</span>
      <span className="text-xs text-ink-muted">{live ? "Live" : "Demo data"}</span>
    </li>
  );
}

/** A dashboard card with a heading and a data-source tag. */
function Panel({ title, badge, children }: { title: string; badge: "Live" | "Demo"; children: ReactNode }) {
  return (
    <section aria-label={title} className="surface-molten flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-molten-300">{title}</h2>
        <span className="rounded-full border border-molten-400/40 px-2.5 py-0.5 text-xs text-ink-muted">{badge}</span>
      </div>
      {children}
    </section>
  );
}
