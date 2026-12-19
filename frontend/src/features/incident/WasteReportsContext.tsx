import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, use, useMemo, type ReactNode } from "react";
import { ApiError } from "../../lib/api-client";
import { createWasteReport, fetchWasteReports } from "./api";
import type { ReportLocation, ReportPhoto, WasteReport, WasteReportCategory } from "./waste-report";

export type NewWasteReport = {
  category: WasteReportCategory;
  description: string;
  location: ReportLocation;
  address: string | null;
  photos: ReportPhoto[];
};

type WasteReportsValue = {
  reports: WasteReport[];
  /** True until the first load finishes. */
  isLoading: boolean;
  /** Why the reports couldn't be loaded, or null. */
  loadError: string | null;
  /** Saves a report on the server and resolves with the stored record. Rejects with an ApiError on failure. */
  addReport: (report: NewWasteReport) => Promise<WasteReport>;
};

const WasteReportsContext = createContext<WasteReportsValue | null>(null);
const reportsQueryKey = ["incidents"] as const;

/** Shares the saved waste reports between the Report page and the map. */
export function WasteReportsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: reportsQueryKey, queryFn: fetchWasteReports });
  const mutation = useMutation({
    mutationFn: createWasteReport,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reportsQueryKey }),
  });

  const value = useMemo<WasteReportsValue>(
    () => ({
      reports: query.data ?? [],
      isLoading: query.isPending,
      loadError: query.error ? (query.error instanceof ApiError ? query.error.message : "The reports couldn't be loaded.") : null,
      addReport: (report) =>
        mutation.mutateAsync({
          category: report.category,
          description: report.description,
          location: report.location,
          address: report.address,
          photos: report.photos.map(({ name }) => ({ name })),
        }),
    }),
    [query.data, query.isPending, query.error, mutation],
  );

  return <WasteReportsContext value={value}>{children}</WasteReportsContext>;
}

export function useWasteReports(): WasteReportsValue {
  const value = use(WasteReportsContext);
  if (!value) throw new Error("useWasteReports must be used inside WasteReportsProvider");
  return value;
}
