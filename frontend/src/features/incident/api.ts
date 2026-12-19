import { apiRequest } from "../../lib/api-client";
import type { ReportLocation, WasteReport, WasteReportCategory, WasteReportDetail, WasteReportStatus } from "./waste-report";

/** Body of POST /api/incidents. Photos are uploaded one by one after the report is saved. */
export type CreateWasteReportBody = {
  category: WasteReportCategory;
  description: string;
  location: ReportLocation;
  address: string | null;
};

/** The signed-in user's reports, or every report for staff (the server decides). */
export function fetchWasteReports(): Promise<WasteReport[]> {
  return apiRequest<WasteReport[]>("/incidents");
}

export function fetchWasteReport(incidentId: string): Promise<WasteReportDetail> {
  return apiRequest<WasteReportDetail>(`/incidents/${encodeURIComponent(incidentId)}`);
}

export function createWasteReport(body: CreateWasteReportBody): Promise<WasteReport> {
  return apiRequest<WasteReport>("/incidents", { method: "POST", body });
}

/** Uploads one already-resized photo to a saved report. */
export function uploadReportPhoto(incidentId: string, photo: Blob, fileName: string): Promise<{ mediaId: string; fileName: string }> {
  return apiRequest(`/incidents/${encodeURIComponent(incidentId)}/media`, {
    method: "POST",
    body: photo,
    headers: { "X-File-Name": encodeURIComponent(fileName) },
  });
}

export function changeReportStatus(incidentId: string, toStatus: WasteReportStatus, reason: string): Promise<WasteReportDetail> {
  return apiRequest<WasteReportDetail>(`/incidents/${encodeURIComponent(incidentId)}/status`, {
    method: "POST",
    body: { toStatus, reason },
  });
}
