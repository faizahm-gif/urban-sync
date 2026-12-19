import { z } from "zod";

const wasteCategory = z.enum(["concreteRubble", "brickCeramic", "metal", "wood", "plastic", "mixedCd", "eWaste", "unknown"]);

/** The AI service's answer to POST /v1/classify (AGENTS.md section 6), checked before anything else reads it. */
export const classifyResultSchema = z.object({
  category: wasteCategory,
  confidence: z.number().min(0).max(1),
  modelVersion: z.string(),
  needsReview: z.boolean(),
  detections: z.array(
    z.object({
      label: z.string(),
      category: wasteCategory,
      confidence: z.number().min(0).max(1),
      box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    }),
  ),
});

export type ClassifyResult = z.infer<typeof classifyResultSchema>;

/** Sends image bytes to the detector and returns its suggestion. */
export type Classifier = (image: Buffer, contentType: string) => Promise<ClassifyResult>;

export function createAiClassifier(baseUrl: string, token: string | undefined): Classifier {
  return async (image, contentType) => {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/v1/classify`, {
      method: "POST",
      headers: { "Content-Type": contentType, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: new Uint8Array(image),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`AI service answered ${response.status}`);
    return classifyResultSchema.parse(await response.json());
  };
}
