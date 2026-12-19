import express, { type ErrorRequestHandler } from "express";
import type { Classifier } from "./classification/ai-client.js";
import { classificationRouter } from "./classification/classification-routes.js";
import { incidentRouter } from "./incident/incident-routes.js";
import type { IncidentRepository } from "./incident/incident-repository.js";
import { aqiRouter } from "./station/aqi-routes.js";
import type { AqiService } from "./station/aqi-service.js";

export type AppDependencies = {
  aqiService: AqiService | null;
  classify: Classifier | null;
  /** Null or left out: the report routes answer 503 until DATABASE_URL is set. */
  incidents?: IncidentRepository | null;
};

/** The Express app with every route under /api. Dependencies are passed in so tests can replace them. */
export function createApp({ aqiService, classify, incidents = null }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");

  app.use("/api", aqiRouter(aqiService));
  app.use("/api", classificationRouter(classify));
  app.use("/api", incidentRouter(incidents));
  app.use("/api", (_request, response) => {
    response.status(404).json({ message: "No such API route." });
  });

  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error?.type === "entity.too.large") {
      response.status(413).json({ message: "That file is too large. Upload a photo of at most 10 MB." });
      return;
    }
    console.error("Unhandled API error:", error instanceof Error ? error.message : error);
    response.status(500).json({ message: "Something went wrong on the server." });
  };
  app.use(handleError);
  return app;
}
