import { Link } from "react-router";
import { formatTime } from "../map/air-quality";
import { formatCoordinates, reportDetailPath, wasteReportCategoryLabel, wasteReportStatusLabels, type WasteReport } from "./waste-report";

/** Map card for a selected waste report: what was reported, where, when, its photos and its status. */
export function ReportDetails({ report, onClose }: { report: WasteReport; onClose: () => void }) {
  const facts: [string, string][] = [
    ["Status", `◷ ${wasteReportStatusLabels[report.status]}`],
    ["Address", report.address ?? "No address found"],
    [
      "Coordinates",
      report.location
        ? `${formatCoordinates(report.location.coordinates)} (${report.location.source === "deviceGps" ? "device location" : "placed on map"})`
        : "No location",
    ],
    ["Submitted", formatTime(report.createdAt)],
    ...(report.latestRemark ? ([["Staff remark", report.latestRemark]] as [string, string][]) : []),
  ];

  return (
    <section
      aria-labelledby="report-details-title"
      className="surface-molten pointer-events-auto absolute inset-x-3 bottom-3 z-20 max-h-[60%] overflow-y-auto p-5 sm:inset-x-auto sm:bottom-10 sm:left-4 sm:w-96"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Waste report {report.reportId}</p>
          <h2 id="report-details-title" className="font-display text-xl leading-tight font-bold text-ink">
            {wasteReportCategoryLabel(report.category)}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report details"
          className="rounded-full p-1.5 text-ink-muted hover:bg-molten-900 hover:text-molten-300"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <p className="mt-3 text-sm whitespace-pre-line text-ink">{report.description}</p>

      {report.photos.length > 0 && (
        <p className="mt-3 text-xs text-ink-muted">Photos: {report.photos.map((photo) => photo.fileName).join(", ")}</p>
      )}

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {facts.map(([label, text]) => (
          <div key={label} className="contents">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="text-ink">{text}</dd>
          </div>
        ))}
      </dl>

      <Link to={reportDetailPath(report.incidentId)} className="mt-4 inline-block text-sm font-semibold text-molten-300 underline hover:text-molten-400">
        Open the full report, photos and history
      </Link>
    </section>
  );
}
