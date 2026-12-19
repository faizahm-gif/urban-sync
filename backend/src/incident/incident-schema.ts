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
  photos: z.array(z.object({ name: z.string().trim().min(1).max(200) })).max(4),
});

export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;

/** One report as the API returns it. Dates are ISO 8601 UTC strings. */
export type IncidentView = {
  incidentId: string;
  reportId: string;
  category: (typeof reportCategories)[number];
  description: string;
  location: { coordinates: [number, number]; source: "deviceGps" | "manualPin"; accuracyMetres: number | null } | null;
  address: string | null;
  photos: { name: string }[];
  status: (typeof reportStatuses)[number];
  createdAt: string;
};
