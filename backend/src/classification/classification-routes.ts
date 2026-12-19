import express, { Router } from "express";
import type { Classifier } from "./ai-client.js";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** File signatures for the image types we accept. The Content-Type header alone is not trusted. */
const signatures: Record<string, (bytes: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
};

/**
 * POST /classifications/preview: run the waste detector on one photo and return its suggestion without storing it.
 * The body is the image bytes, sent with its Content-Type.
 */
export function classificationRouter(classify: Classifier | null): Router {
  const router = Router();
  const readImage = express.raw({ type: Object.keys(signatures), limit: MAX_IMAGE_BYTES });

  router.post("/classifications/preview", readImage, async (request, response) => {
    const contentType = request.headers["content-type"]?.split(";")[0].trim() ?? "";
    const body: unknown = request.body;
    const matchesSignature = signatures[contentType];
    if (!Buffer.isBuffer(body) || !matchesSignature || !matchesSignature(body)) {
      response.status(415).json({ message: "Upload a JPEG, PNG or WebP photo." });
      return;
    }
    if (!classify) {
      response.status(503).json({ message: "The vision model isn't configured on the server yet (AI_SERVICE_URL is not set)." });
      return;
    }
    try {
      response.json(await classify(body, contentType));
    } catch (error) {
      console.error("Vision model call failed:", error instanceof Error ? error.message : error);
      response.status(503).json({ message: "The vision model isn't answering right now. Try again in a minute." });
    }
  });
  return router;
}
