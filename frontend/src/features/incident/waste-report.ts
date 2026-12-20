import { MAP_PATH } from "../../app/navigation";

/** Community waste reports. The backend stores them in PostgreSQL (POST and GET /api/incidents). */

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

/** The backend's IncidentStatus values (AGENTS.md section 6). */
export type WasteReportStatus =
  | "submitted"
  | "triaged"
  | "underReview"
  | "assigned"
  | "actionInProgress"
  | "resolved"
  | "rejected"
  | "duplicate"
  | "closed";

export const wasteReportStatusLabels: Record<WasteReportStatus, string> = {
  submitted: "Pending",
  triaged: "Triaged",
  underReview: "Under review",
  assigned: "Assigned",
  actionInProgress: "Action in progress",
  resolved: "Resolved",
  rejected: "Rejected",
  duplicate: "Duplicate",
  closed: "Closed",
};

/** Where the report is, and how the reporter chose it. */
export type ReportLocation = {
  /** Longitude first, as GeoJSON. */
  coordinates: [longitude: number, latitude: number];
  source: "deviceGps" | "manualPin";
  /** Accuracy in metres, when the browser reports it. */
  accuracyMetres: number | null;
};

/** A photo chosen in the form: the file to upload once the report is saved, and a local preview URL. */
export type ReportPhoto = { name: string; url: string; file: File };

/** A saved report, as GET /api/incidents returns it. Photos are listed by id; links come with the detail. */
export type WasteReport = {
  incidentId: string;
  reportId: string;
  reporterId: string | null;
  category: WasteReportCategory;
  description: string;
  location: ReportLocation | null;
  address: string | null;
  photos: { mediaId: string; fileName: string }[];
  status: WasteReportStatus;
  /** The remark staff gave with the latest status change, or null before the first one. */
  latestRemark: string | null;
  createdAt: string;
  updatedAt: string;
};

/** GET /api/incidents/:incidentId: history, signed photo links (10 minutes) and the moves this user may make. */
export type WasteReportDetail = Omit<WasteReport, "photos"> & {
  photos: { mediaId: string; fileName: string; url: string | null }[];
  history: { fromStatus: WasteReportStatus; toStatus: WasteReportStatus; reason: string; changedAt: string }[];
  allowedTransitions: WasteReportStatus[];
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

/** "17.43750, 78.44830": latitude first, as people read coordinates. */
export const formatCoordinates = ([longitude, latitude]: [number, number]) => `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

/** The report's own page, a stable link to one record (AGENTS.md section 10). */
export const reportDetailPath = (incidentId: string) => `/reports/${incidentId}`;

/** The map with this report's layer on and its details open. */
export const reportOnMapPath = (reportId: string) => `${MAP_PATH}?${new URLSearchParams({ report: reportId })}`;
