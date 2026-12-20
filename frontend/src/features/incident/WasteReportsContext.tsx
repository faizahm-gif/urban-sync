import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, use, useMemo, type ReactNode } from "react";
import { ApiError } from "../../lib/api-client";
import { resizePhoto } from "../../lib/resize-photo";
import { useSession } from "../account/use-session";
import { createWasteReport, fetchWasteReports, uploadReportPhoto } from "./api";
import type { ReportLocation, ReportPhoto, WasteReport, WasteReportCategory } from "./waste-report";

export type NewWasteReport = {
  category: WasteReportCategory;
  description: string;
  location: ReportLocation;
  address: string | null;
  photos: ReportPhoto[];
};

/** The saved report, and how many of its photos could not be uploaded (the report is kept either way). */
export type SavedWasteReport = { report: WasteReport; failedPhotos: number };

type WasteReportsValue = {
  reports: WasteReport[];
  /** False when nobody is signed in: reports are private, so there is nothing to show. */
  isSignedIn: boolean;
  /** True until the first load finishes. */
  isLoading: boolean;
  /** Why the reports couldn't be loaded, or null. */
  loadError: string | null;
  /** Saves a report, then uploads its photos. Rejects with an ApiError when the report itself can't be saved. */
  addReport: (report: NewWasteReport) => Promise<SavedWasteReport>;
};

const WasteReportsContext = createContext<WasteReportsValue | null>(null);

/** Cache key for the reports list. It includes the user, so one account never sees another's cached list. */
export const reportsQueryKey = (userId: string | null) => ["incidents", userId] as const;

/** Shares the reports the signed-in user may see (their own, or all for staff) between the Report page and the map. */
export function WasteReportsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user } = useSession();
  const userId = user?.userId ?? null;
  const query = useQuery({ queryKey: reportsQueryKey(userId), queryFn: fetchWasteReports, enabled: userId !== null });

  const value = useMemo<WasteReportsValue>(
    () => ({
      reports: userId ? (query.data ?? []) : [],
      isSignedIn: userId !== null,
      isLoading: userId !== null && query.isPending,
      loadError: query.error ? (query.error instanceof ApiError ? query.error.message : "The reports couldn't be loaded.") : null,
      addReport: async ({ photos, ...details }) => {
        const report = await createWasteReport(details);
        let failedPhotos = 0;
        for (const photo of photos) {
          try {
            const { blob } = await resizePhoto(photo.file);
            await uploadReportPhoto(report.incidentId, blob, photo.name);
          } catch {
            failedPhotos += 1;
          }
        }
        await queryClient.invalidateQueries({ queryKey: reportsQueryKey(userId) });
        return { report, failedPhotos };
      },
    }),
    [userId, query.data, query.isPending, query.error, queryClient],
  );

  return <WasteReportsContext value={value}>{children}</WasteReportsContext>;
}

export function useWasteReports(): WasteReportsValue {
  const value = use(WasteReportsContext);
  if (!value) throw new Error("useWasteReports must be used inside WasteReportsProvider");
  return value;
}
