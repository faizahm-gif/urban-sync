import { z } from "zod";

/** The categories the Report page offers. Kept in step with frontend/src/features/incident/waste-report.ts. */
export const reportCategories = [
  "construction",
  "household",
  "plastic",
  "eWaste",
  "industrial",
  "biomedical",
  "roadsideDumping",
  "other",
] as const;

export const reportStatuses = ["submitted", "triaged", "underReview", "assigned", "actionInProgress", "resolved", "rejected", "duplicate", "closed"] as const;
export type IncidentStatus = (typeof reportStatuses)[number];

/** POST /api/incidents body. Longitude comes first, as in GeoJSON. */
export const createIncidentSchema = z.object({
  category: z.enum(reportCategories),
  description: z.string().trim().min(10, "Describe the waste in at least 10 characters.").max(1000),
  location: z.object({
    // Roughly India's extent. This catches latitude and longitude swapped by mistake, which is still a valid world point.
    coordinates: z.tuple([
      z.number().min(68, "The location must be inside India.").max(98, "The location must be inside India."),
      z.number().min(6, "The location must be inside India.").max(38, "The location must be inside India."),
    ]),
    source: z.enum(["deviceGps", "manualPin"]),
    accuracyMetres: z.number().nonnegative().nullable(),
  }),
  address: z.string().trim().max(300).nullable(),
});

export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;

/** POST /api/incidents/:incidentId/status body. The reason is the remark the reporter sees. */
export const statusChangeSchema = z.object({
  toStatus: z.enum(reportStatuses),
  reason: z.string().trim().min(1, "Add a remark for the reporter.").max(1000, "Use 1000 characters or fewer."),
});

export const MAX_PHOTOS_PER_REPORT = 4;

/** One report as the API returns it. Dates are ISO 8601 UTC strings. */
export type IncidentView = {
  incidentId: string;
  reportId: string;
  reporterId: string | null;
  category: (typeof reportCategories)[number];
  description: string;
  location: { coordinates: [number, number]; source: "deviceGps" | "manualPin"; accuracyMetres: number | null } | null;
  address: string | null;
  photos: { mediaId: string; fileName: string }[];
  status: IncidentStatus;
  /** The reason given with the latest status change, or null before the first one. */
  latestRemark: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StatusChangeView = { fromStatus: IncidentStatus; toStatus: IncidentStatus; reason: string; changedAt: string };

/** GET /api/incidents/:incidentId: the report with its history, signed photo links and the moves this user may make. */
export type IncidentDetail = Omit<IncidentView, "photos"> & {
  photos: { mediaId: string; fileName: string; url: string | null }[];
  history: StatusChangeView[];
  allowedTransitions: readonly IncidentStatus[];
};
