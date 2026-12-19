import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import { createReportId, type ReportPhoto, type WasteReport, type WasteReportCategory, type ReportLocation } from "./waste-report";

export type NewWasteReport = {
  category: WasteReportCategory;
  description: string;
  location: ReportLocation;
  address: string | null;
  photos: ReportPhoto[];
};

type WasteReportsValue = {
  reports: WasteReport[];
  /** Saves a report with a new temporary id and Pending status, and returns it. */
  addReport: (report: NewWasteReport) => WasteReport;
};

const WasteReportsContext = createContext<WasteReportsValue | null>(null);

/** Holds the session's waste reports so the Report page and the map share them. */
export function WasteReportsProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<WasteReport[]>([]);

  const addReport = useCallback((report: NewWasteReport) => {
    const saved: WasteReport = { ...report, reportId: createReportId(), status: "pending", createdAt: new Date().toISOString() };
    setReports((current) => [saved, ...current]);
    return saved;
  }, []);

  const value = useMemo(() => ({ reports, addReport }), [reports, addReport]);
  return <WasteReportsContext value={value}>{children}</WasteReportsContext>;
}

export function useWasteReports(): WasteReportsValue {
  const value = use(WasteReportsContext);
  if (!value) throw new Error("useWasteReports must be used inside WasteReportsProvider");
  return value;
}
