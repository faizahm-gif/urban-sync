import { Link } from "react-router";
import { MAP_PATH } from "../../app/navigation";
import { loginPathFor } from "../account/RequireSignIn";
import { useWasteReports } from "./WasteReportsContext";
import { wasteReportCategoryLabel, wasteReportStatusLabels, type WasteReport } from "./waste-report";

type WasteReportsPanelProps = {
  reports: WasteReport[];
  isVisible: boolean;
  onToggle: () => void;
  selectedReportId: string | null;
  onSelect: (report: WasteReport) => void;
};

/** Map sidebar section: the Waste Reports layer switch and the session's reports. */
export function WasteReportsPanel({ reports, isVisible, onToggle, selectedReportId, onSelect }: WasteReportsPanelProps) {
  const { isSignedIn } = useWasteReports();
  return (
    <section aria-labelledby="waste-reports-title" className="mt-5 border-t border-molten-400/20 px-3 pt-4">
      <h2 id="waste-reports-title" className="px-2 font-display text-lg font-bold text-ink">
        Waste reports
      </h2>
      <label className="mt-2 flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-molten-900/60">
        <input type="checkbox" checked={isVisible} onChange={onToggle} className="mt-1.5 size-4 accent-molten-400" />
        <span aria-hidden="true" className="mt-1 inline-flex size-5 shrink-0 rotate-45 items-center justify-center rounded-sm border-2 border-molten-300 bg-molten-700">
          <span className="-rotate-45 text-[10px] font-extrabold text-ink">!</span>
        </span>
        <span>
          <span className="block text-sm font-medium text-ink">Community waste reports</span>
          <span className="block text-xs text-ink-muted">Your own reports, or every report if you review them. Select one for its details.</span>
        </span>
      </label>

      {isVisible &&
        (!isSignedIn ? (
          <p className="mt-1 px-2 text-sm text-ink-muted">
            Reports are private.{" "}
            <Link to={loginPathFor(MAP_PATH)} className="font-semibold text-molten-300 underline hover:text-molten-400">
              Sign in to see yours
            </Link>
          </p>
        ) : reports.length === 0 ? (
          <p className="mt-1 px-2 text-sm text-ink-muted">
            No reports yet.{" "}
            <Link to="/report" className="font-semibold text-molten-300 underline hover:text-molten-400">
              Submit one
            </Link>
          </p>
        ) : (
          <ul className="mt-1 flex flex-col gap-1.5">
            {reports.map((report) => (
              <li key={report.reportId}>
                <button
                  type="button"
                  onClick={() => onSelect(report)}
                  aria-current={report.reportId === selectedReportId ? "true" : undefined}
                  className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                    report.reportId === selectedReportId ? "border-molten-300/70 bg-molten-900" : "border-transparent hover:bg-molten-900/60"
                  }`}
                >
                  <span className="block text-sm font-medium text-ink">
                    {report.reportId} · {wasteReportCategoryLabel(report.category)}
                  </span>
                  <span className="block text-xs text-ink-muted">◷ {wasteReportStatusLabels[report.status]}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
