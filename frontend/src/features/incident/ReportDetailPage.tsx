import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { Button } from "../../components/Button";
import { ApiError } from "../../lib/api-client";
import { IncidentStatusLabel } from "../analytics/StatusLabel";
import { formatTime } from "../map/air-quality";
import { changeReportStatus, fetchWasteReport } from "./api";
import {
  formatCoordinates,
  reportOnMapPath,
  wasteReportCategoryLabel,
  wasteReportStatusLabels,
  type WasteReportDetail,
  type WasteReportStatus,
} from "./waste-report";

const errorText = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

/** One report's own page (AGENTS.md section 10): details, photos, status history, and the status form for triage staff. */
export function ReportDetailPage() {
  const { incidentId = "" } = useParams();
  const query = useQuery({ queryKey: ["incident", incidentId], queryFn: () => fetchWasteReport(incidentId) });

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-16">
      <p>
        <Link to="/report" className="text-sm font-semibold text-molten-300 underline hover:text-molten-400">
          ← All reports
        </Link>
      </p>
      {query.isPending && (
        <p role="status" className="text-ink-muted">
          Loading the report…
        </p>
      )}
      {query.isError && (
        <p role="alert" className="text-danger">
          {query.error instanceof ApiError && query.error.status === 404
            ? "This report doesn't exist, or it isn't one you can see."
            : errorText(query.error, "The report couldn't be loaded.")}
        </p>
      )}
      {query.data && <ReportDetail report={query.data} />}
    </div>
  );
}

function ReportDetail({ report }: { report: WasteReportDetail }) {
  const facts: [string, string][] = [
    ["Address", report.address ?? "No address found"],
    [
      "Coordinates",
      report.location
        ? `${formatCoordinates(report.location.coordinates)} (${report.location.source === "deviceGps" ? "device location" : "placed on map"})`
        : "No location",
    ],
    ["Submitted", formatTime(report.createdAt)],
    ["Last updated", formatTime(report.updatedAt)],
  ];

  return (
    <>
      <header className="flex flex-col gap-3">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Waste report {report.reportId}</p>
        <h1 className="text-molten text-4xl font-extrabold leading-tight">{wasteReportCategoryLabel(report.category)}</h1>
        <div>
          <IncidentStatusLabel status={report.status} />
        </div>
      </header>

      <section aria-labelledby="report-about" className="surface-molten flex flex-col gap-4 p-6">
        <h2 id="report-about" className="text-xl font-bold text-molten-300">
          What was reported
        </h2>
        <p className="whitespace-pre-line text-ink">{report.description}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {facts.map(([label, text]) => (
            <div key={label} className="contents">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="text-ink">{text}</dd>
            </div>
          ))}
        </dl>
        {report.location && (
          <Link to={reportOnMapPath(report.reportId)} className="text-sm font-semibold text-molten-300 underline hover:text-molten-400">
            View on the map
          </Link>
        )}
      </section>

      <section aria-labelledby="report-photos" className="surface-molten flex flex-col gap-4 p-6">
        <h2 id="report-photos" className="text-xl font-bold text-molten-300">
          Photos
        </h2>
        {report.photos.length === 0 ? (
          <p className="text-sm text-ink-muted">No photos were attached.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {report.photos.map((photo) => (
              <li key={photo.mediaId}>
                {photo.url ? (
                  <a href={photo.url} target="_blank" rel="noreferrer" className="block">
                    <img src={photo.url} alt={`Photo ${photo.fileName}`} className="aspect-square w-full rounded-xl object-cover" />
                  </a>
                ) : (
                  <p className="text-xs text-ink-muted">{photo.fileName} (link unavailable)</p>
                )}
              </li>
            ))}
          </ul>
        )}
        {report.photos.length > 0 && <p className="text-xs text-ink-muted">Photo links are private and work for 10 minutes. Reload for new ones.</p>}
      </section>

      <section aria-labelledby="report-history" className="surface-molten flex flex-col gap-4 p-6">
        <h2 id="report-history" className="text-xl font-bold text-molten-300">
          Status history and remarks
        </h2>
        {report.history.length === 0 ? (
          <p className="text-sm text-ink-muted">Not reviewed yet. GHMC staff will update the status here.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {report.history.map((change) => (
              <li key={change.changedAt} className="border-l-2 border-molten-400/50 pl-3">
                <p className="text-sm text-ink">
                  {wasteReportStatusLabels[change.fromStatus]} → <strong>{wasteReportStatusLabels[change.toStatus]}</strong>
                  <span className="text-ink-muted"> · {formatTime(change.changedAt)}</span>
                </p>
                <p className="text-sm text-ink-muted">{change.reason}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {report.allowedTransitions.length > 0 && <StatusForm report={report} />}
    </>
  );
}

/** Shown only when the server says this user may move the report; it lists only the moves the server accepts. */
function StatusForm({ report }: { report: WasteReportDetail }) {
  const queryClient = useQueryClient();
  const statusId = useId();
  const remarkId = useId();
  const [toStatus, setToStatus] = useState<WasteReportStatus>(report.allowedTransitions[0]);
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => changeReportStatus(report.incidentId, toStatus, reason.trim()),
    onSuccess: (updated) => {
      queryClient.setQueryData(["incident", report.incidentId], updated);
      void queryClient.invalidateQueries({ queryKey: ["incidents"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics-summary"] });
      setReason("");
      setToStatus(updated.allowedTransitions[0]);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason.trim()) mutation.mutate();
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="status-form-title" className="surface-molten flex flex-col gap-4 p-6">
      <h2 id="status-form-title" className="text-xl font-bold text-molten-300">
        Update status
      </h2>
      <div className="flex flex-col gap-2">
        <label htmlFor={statusId} className="text-sm font-semibold text-ink-muted">
          New status
        </label>
        <select
          id={statusId}
          value={toStatus}
          onChange={(event) => setToStatus(event.target.value as WasteReportStatus)}
          className="rounded-xl border border-molten-400/40 bg-molten-950/80 px-4 py-2.5 text-ink focus:border-molten-300 focus:outline-none"
        >
          {report.allowedTransitions.map((status) => (
            <option key={status} value={status}>
              {wasteReportStatusLabels[status]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={remarkId} className="text-sm font-semibold text-ink-muted">
          Remark for the reporter (required)
        </label>
        <textarea
          id={remarkId}
          required
          maxLength={1000}
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="rounded-xl border border-molten-400/40 bg-molten-950/80 px-4 py-2.5 text-ink focus:border-molten-300 focus:outline-none"
        />
      </div>
      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {errorText(mutation.error, "The status couldn't be changed. Try again.")}
        </p>
      )}
      {mutation.isSuccess && (
        <p role="status" className="text-sm text-ink">
          Status updated. The reporter sees your remark.
        </p>
      )}
      <div>
        <Button type="submit" disabled={!reason.trim() || mutation.isPending}>
          {mutation.isPending ? "Updating…" : "Update status"}
        </Button>
      </div>
    </form>
  );
}
