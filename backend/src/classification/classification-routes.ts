import express, { Router } from "express";
import { checkedImageType, imageTypes, MAX_IMAGE_BYTES } from "../media/file-signature.js";
import type { Classifier } from "./ai-client.js";

/**
 * POST /classifications/preview: run the waste detector on one photo and return its suggestion without storing it.
 * The body is the image bytes, sent with its Content-Type.
 */
export function classificationRouter(classify: Classifier | null): Router {
  const router = Router();
  const readImage = express.raw({ type: imageTypes, limit: MAX_IMAGE_BYTES });

  router.post("/classifications/preview", readImage, async (request, response) => {
    const contentType = checkedImageType(request.headers["content-type"], request.body);
    if (!contentType) {
      response.status(415).json({ message: "Upload a JPEG, PNG or WebP photo." });
      return;
    }
    if (!classify) {
      response.status(503).json({ message: "The vision model isn't configured on the server yet (AI_SERVICE_URL is not set)." });
      return;
    }
    try {
      response.json(await classify(request.body as Buffer, contentType));
    } catch (error) {
      console.error("Vision model call failed:", error instanceof Error ? error.message : error);
      response.status(503).json({ message: "The vision model isn't answering right now. Try again in a minute." });
    }
  });
  return router;
}
