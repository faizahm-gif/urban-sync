import { MAP_PATH } from "../../app/navigation";

/**
 * Community waste reports, kept in browser memory for the frontend demonstration.
 * They are lost on reload; nothing is sent to a server.
 */

export const wasteReportCategories = [
  { id: "construction", label: "Construction waste" },
  { id: "household", label: "Household garbage" },
  { id: "plastic", label: "Plastic waste" },
  { id: "eWaste", label: "E-waste" },
  { id: "industrial", label: "Industrial waste" },
  { id: "biomedical", label: "Biomedical waste" },
  { id: "roadsideDumping", label: "Roadside dumping" },
  { id: "other", label: "Other" },
] as const;

export type WasteReportCategory = (typeof wasteReportCategories)[number]["id"];

export const wasteReportCategoryLabel = (id: WasteReportCategory) =>
  wasteReportCategories.find((category) => category.id === id)?.label ?? id;

export type WasteReportStatus = "pending" | "underReview" | "resolved" | "rejected";

export const wasteReportStatusLabels: Record<WasteReportStatus, string> = {
  pending: "Pending",
  underReview: "Under review",
  resolved: "Resolved",
  rejected: "Rejected",
};

/** Where the report is, and how the reporter chose it. */
export type ReportLocation = {
  /** Longitude first, as GeoJSON. */
  coordinates: [longitude: number, latitude: number];
  source: "deviceGps" | "manualPin";
  /** Accuracy in metres, when the browser reports it. */
  accuracyMetres: number | null;
};

export type ReportPhoto = { name: string; url: string };

export type WasteReport = {
  reportId: string;
  category: WasteReportCategory;
  description: string;
  location: ReportLocation;
  address: string | null;
  photos: ReportPhoto[];
  status: WasteReportStatus;
  createdAt: string;
};

export type WasteReportDraft = {
  category: WasteReportCategory | "";
  description: string;
  location: ReportLocation | null;
};

export type WasteReportErrors = Partial<Record<"category" | "description" | "location", string>>;

/** Messages for each missing or invalid field; empty when the draft can be submitted. */
export function validateWasteReport(draft: WasteReportDraft): WasteReportErrors {
  const errors: WasteReportErrors = {};
  if (!draft.category) errors.category = "Choose a waste category.";
  if (draft.description.trim().length < 10) errors.description = "Describe the waste in at least 10 characters.";
  if (!draft.location) errors.location = "Add a location: use your current location or pick a spot on the map.";
  return errors;
}

export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png"];
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_PHOTOS = 4;

/** Why a chosen photo can't be attached, or null when it can. */
export function photoProblem(file: File): string | null {
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) return `${file.name} isn't a JPG or PNG image.`;
  if (file.size > MAX_PHOTO_BYTES) return `${file.name} is larger than 10 MB.`;
  return null;
}

/** A short temporary id such as "WR-3F9K2A", unique enough for one browser session. */
export function createReportId(): string {
  return `WR-${crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

/** "17.43750, 78.44830": latitude first, as people read coordinates. */
export const formatCoordinates = ([longitude, latitude]: [number, number]) => `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

/** The map with this report's layer on and its details open. */
export const reportOnMapPath = (reportId: string) => `${MAP_PATH}?${new URLSearchParams({ report: reportId })}`;
