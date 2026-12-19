import { apiRequest } from "../../lib/api-client";

export type WasteCategory =
  | "concreteRubble"
  | "brickCeramic"
  | "metal"
  | "wood"
  | "plastic"
  | "mixedCd"
  | "eWaste"
  | "unknown";

export const wasteCategoryLabels: Record<WasteCategory, string> = {
  concreteRubble: "Concrete / rubble",
  brickCeramic: "Brick / ceramic",
  metal: "Metal",
  wood: "Wood",
  plastic: "Plastic",
  mixedCd: "Mixed C&D debris",
  eWaste: "E-waste",
  unknown: "Unknown / other",
};

export type Detection = {
  /** The detector's own class name, such as "Brick" or "Reinforcement". */
  label: string;
  category: WasteCategory;
  confidence: number;
  /** Pixel corners [x1, y1, x2, y2] in the uploaded image. */
  box: [number, number, number, number];
};

/** Response of POST /api/classifications/preview: a suggestion only, nothing is stored. */
export type ClassificationPreview = {
  category: WasteCategory;
  confidence: number;
  modelVersion: string;
  needsReview: boolean;
  detections: Detection[];
};

export function classifyPhoto(photo: Blob): Promise<ClassificationPreview> {
  return apiRequest<ClassificationPreview>("/classifications/preview", { method: "POST", body: photo });
}
