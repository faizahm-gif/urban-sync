import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Button, buttonClasses } from "../../components/Button";
import { WasteReportForm } from "./WasteReportForm";
import { useWasteReports } from "./WasteReportsContext";
import { formatCoordinates, reportOnMapPath, wasteReportCategoryLabel, wasteReportStatusLabels, type WasteReport } from "./waste-report";

type View = { kind: "card" } | { kind: "form" } | { kind: "submitted"; report: WasteReport };

/** Report tab: an invitation card, the reporting form, and a confirmation once a report is saved. */
export function ReportPage() {
  const [view, setView] = useState<View>({ kind: "card" });
  const { reports, isLoading, loadError } = useWasteReports();
  const focusRef = useRef<HTMLDivElement>(null);

  // Move focus to whatever replaced the button the reporter just used.
  useEffect(() => {
    if (view.kind !== "card") focusRef.current?.querySelector<HTMLElement>("[tabindex='-1']")?.focus();
  }, [view.kind]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-16">
      <header>
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Report</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Community waste reporting</h1>
      </header>

      <div ref={focusRef}>
        {view.kind === "card" && (
          <section aria-labelledby="report-card-title" className="surface-molten flex flex-col items-start gap-4 p-6 sm:p-8">
            <h2 id="report-card-title" className="text-2xl font-bold text-molten-300">
              Report Waste in Your Area
            </h2>
            <p className="text-ink-muted">
              Help keep your neighbourhood clean. Report waste accumulation or illegal dumping in your locality.
            </p>
            <Button onClick={() => setView({ kind: "form" })}>Submit a Report</Button>
          </section>
        )}

        {view.kind === "form" && (
          <WasteReportForm onSubmitted={(report) => setView({ kind: "submitted", report })} onCancel={() => setView({ kind: "card" })} />
        )}

        {view.kind === "submitted" && (
          <section role="status" aria-labelledby="report-done-title" className="surface-molten flex flex-col items-start gap-4 p-6 sm:p-8">
            <h2 id="report-done-title" tabIndex={-1} className="text-molten text-2xl font-bold">
              ✓ Report submitted
            </h2>
            <p className="text-ink">
              Thank you. Your report <strong className="text-molten-300">{view.report.reportId}</strong> is now{" "}
              <strong>{wasteReportStatusLabels[view.report.status]}</strong> and shows on the interactive map.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={reportOnMapPath(view.report.reportId)} className={buttonClasses("primary")}>
                View on the map
              </Link>
              <Button variant="ghost" onClick={() => setView({ kind: "form" })}>
                Report another
              </Button>
            </div>
          </section>
        )}
      </div>

      <p role="note" className="rounded-xl border border-molten-400/40 bg-molten-900/50 px-4 py-2 text-sm text-ink-muted">
        Reports are saved to the Urban Sync database. Photos are not uploaded yet, so only their names are kept.
      </p>

      {loadError && (
        <p role="alert" className="text-sm text-danger">
          {loadError}
        </p>
      )}
      {isLoading && (
        <p role="status" className="text-sm text-ink-muted">
          Loading reports…
        </p>
      )}

      {reports.length > 0 && (
        <section aria-labelledby="my-reports-title">
          <h2 id="my-reports-title" className="text-xl font-bold text-molten-300">
            Recent reports
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {reports.map((report) => (
              <li key={report.reportId} className="surface-molten flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">
                    {report.reportId} · {wasteReportCategoryLabel(report.category)}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {report.address ?? (report.location ? formatCoordinates(report.location.coordinates) : "No location")}
                  </p>
                </div>
                <span className="text-xs font-semibold text-ink-muted">◷ {wasteReportStatusLabels[report.status]}</span>
                <Link to={reportOnMapPath(report.reportId)} className="text-sm font-semibold text-molten-300 underline hover:text-molten-400">
                  Map
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
