import { apiRequest } from "../../lib/api-client";
import type { ReportLocation, WasteReport, WasteReportCategory } from "./waste-report";

/** Body of POST /api/incidents. Photo names only: the photo bytes are not uploaded yet. */
export type CreateWasteReportBody = {
  category: WasteReportCategory;
  description: string;
  location: ReportLocation;
  address: string | null;
  photos: { name: string }[];
};

export function fetchWasteReports(): Promise<WasteReport[]> {
  return apiRequest<WasteReport[]>("/incidents");
}

export function createWasteReport(body: CreateWasteReportBody): Promise<WasteReport> {
  return apiRequest<WasteReport>("/incidents", { method: "POST", body });
}
