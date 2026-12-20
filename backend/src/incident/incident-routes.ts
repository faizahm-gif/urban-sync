import { randomUUID } from "node:crypto";
import express, { Router } from "express";
import { requirePermission, requireSignIn } from "../account/session.js";
import { handle, HttpError, parseBody } from "../lib/http-error.js";
import { checkedImageType, imageExtensions, imageTypes, MAX_IMAGE_BYTES } from "../media/file-signature.js";
import { SIGNED_URL_SECONDS, type PhotoStore } from "../media/media-storage.js";
import { allowedTransitions } from "./incident-transitions.js";
import type { IncidentRepository } from "./incident-repository.js";
import { createIncidentSchema, MAX_PHOTOS_PER_REPORT, statusChangeSchema, type IncidentDetail } from "./incident-schema.js";

const LIST_LIMIT = 200;

export type IncidentDependencies = { incidents: IncidentRepository | null; photos: PhotoStore | null };

/** A photo's file name as the reporter's device named it, trimmed to something safe to store and show. */
function cleanFileName(header: string | string[] | undefined, fallback: string): string {
  let raw = "";
  try {
    raw = typeof header === "string" ? decodeURIComponent(header) : "";
  } catch {
    // Not valid percent-encoding: use the fallback name.
  }
  const name = raw.replace(/[\\/\u0000-\u001f]/g, "").trim().slice(0, 200);
  return name || fallback;
}

/** Waste reports (AGENTS.md section 6, feature `incident`; supabase.md section 7). Every route needs a session. */
export function incidentRouter({ incidents, photos }: IncidentDependencies): Router {
  const router = Router();
  if (!incidents) {
    router.use(["/incidents", "/media"], (_request, response) => {
      response.status(503).json({ message: "Reports aren't available yet: the database isn't configured (DATABASE_URL is not set)." });
    });
    return router;
  }

  async function detail(request: express.Request, incidentId: string): Promise<IncidentDetail> {
    const record = await incidents!.find(request.user!, incidentId);
    if (!record) throw new HttpError(404, "No such report.");
    const { view, history, photoPaths } = record;
    return {
      ...view,
      photos: await Promise.all(
        view.photos.map(async (photo) => ({ ...photo, url: photos ? await photos.signedUrl(photoPaths.get(photo.mediaId)!) : null })),
      ),
      history,
      allowedTransitions: allowedTransitions(request.user!, view.status),
    };
  }

  router.post(
    "/incidents",
    express.json({ limit: "100kb" }),
    requirePermission("incident.create"),
    handle(async (request, response) => {
      response.status(201).json(await incidents.insert(request.user!, parseBody(createIncidentSchema, request)));
    }),
  );

  router.get(
    "/incidents",
    requireSignIn,
    handle(async (request, response) => {
      response.json(await incidents.list(request.user!, LIST_LIMIT));
    }),
  );

  router.get(
    "/incidents/:incidentId",
    requireSignIn,
    handle(async (request, response) => {
      response.json(await detail(request, String(request.params.incidentId)));
    }),
  );

  router.post(
    "/incidents/:incidentId/status",
    express.json({ limit: "100kb" }),
    requirePermission("incident.changeStatus"),
    handle(async (request, response) => {
      const incidentId = String(request.params.incidentId);
      const { toStatus, reason } = parseBody(statusChangeSchema, request);
      await incidents.changeStatus(request.user!, incidentId, toStatus, reason);
      response.json(await detail(request, incidentId));
    }),
  );

  router.post(
    "/incidents/:incidentId/media",
    requireSignIn,
    express.raw({ type: imageTypes, limit: MAX_IMAGE_BYTES }),
    handle(async (request, response) => {
      if (!photos) throw new HttpError(503, "Photo storage isn't configured on the server yet (SUPABASE_* is not set).");
      const contentType = checkedImageType(request.headers["content-type"], request.body);
      if (!contentType) throw new HttpError(415, "Upload a JPEG, PNG or WebP photo.");

      const incidentId = String(request.params.incidentId);
      const photoCount = await incidents.ownPhotoCount(request.user!, incidentId);
      if (photoCount === null) throw new HttpError(404, "No such report.");
      if (photoCount >= MAX_PHOTOS_PER_REPORT) throw new HttpError(409, `A report can have at most ${MAX_PHOTOS_PER_REPORT} photos.`);

      const mediaId = randomUUID();
      const bytes = request.body as Buffer;
      const fileName = cleanFileName(request.headers["x-file-name"], `photo.${imageExtensions[contentType]}`);
      const storagePath = `${request.user!.userId}/${incidentId}/${mediaId}.${imageExtensions[contentType]}`;
      await photos.upload(storagePath, bytes, contentType);
      try {
        await incidents.addMedia(request.user!, incidentId, { mediaId, storagePath, fileName, contentType, sizeBytes: bytes.length });
      } catch (error) {
        await photos.remove(storagePath);
        throw error;
      }
      response.status(201).json({ mediaId, fileName });
    }),
  );

  router.get(
    "/media/:mediaId/url",
    requireSignIn,
    handle(async (request, response) => {
      const path = await incidents.mediaPath(request.user!, String(request.params.mediaId));
      const url = path && photos ? await photos.signedUrl(path) : null;
      if (!url) throw new HttpError(404, "No such photo.");
      response.json({ url, expiresAt: new Date(Date.now() + SIGNED_URL_SECONDS * 1000).toISOString() });
    }),
  );

  return router;
}
