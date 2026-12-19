import express, { Router } from "express";
import { createIncidentSchema } from "./incident-schema.js";
import type { IncidentRepository } from "./incident-repository.js";

const LIST_LIMIT = 200;

/** POST /incidents saves a report from the Report page; GET /incidents lists the latest ones, newest first. */
export function incidentRouter(incidents: IncidentRepository | null): Router {
  const router = Router();
  const readJson = express.json({ limit: "100kb" });

  router.post("/incidents", readJson, async (request, response) => {
    if (!incidents) {
      response.status(503).json({ message: "Reports can't be saved yet: the database isn't configured (DATABASE_URL is not set)." });
      return;
    }
    const parsed = createIncidentSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ message: parsed.error.issues[0]?.message ?? "The report isn't valid." });
      return;
    }
    response.status(201).json(await incidents.insert(parsed.data));
  });

  router.get("/incidents", async (_request, response) => {
    if (!incidents) {
      response.status(503).json({ message: "Reports can't be loaded yet: the database isn't configured (DATABASE_URL is not set)." });
      return;
    }
    response.json(await incidents.list(LIST_LIMIT));
  });

  return router;
}
