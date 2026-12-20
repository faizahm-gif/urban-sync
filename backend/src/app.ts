import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import { accountRouter } from "./account/account-routes.js";
import { analyticsRouter } from "./analytics/analytics-routes.js";
import type { AccountService } from "./account/account-service.js";
import { authenticate } from "./account/session.js";
import type { Classifier } from "./classification/ai-client.js";
import { classificationRouter } from "./classification/classification-routes.js";
import { incidentRouter } from "./incident/incident-routes.js";
import type { IncidentRepository } from "./incident/incident-repository.js";
import type { PhotoStore } from "./media/media-storage.js";
import { aqiRouter } from "./station/aqi-routes.js";
import type { AqiService } from "./station/aqi-service.js";

export type AppDependencies = {
  aqiService: AqiService | null;
  classify: Classifier | null;
  /** Null or left out: the account routes answer 503 and nobody is signed in. */
  accounts?: AccountService | null;
  /** Null or left out: the report routes answer 503 until DATABASE_URL is set. */
  incidents?: IncidentRepository | null;
  /** Null or left out: photo uploads answer 503 and photos come back without links. */
  photos?: PhotoStore | null;
};

/** The Express app with every route under /api. Dependencies are passed in so tests can replace them. */
export function createApp({ aqiService, classify, accounts = null, incidents = null, photos = null }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  if (accounts) app.use("/api", authenticate(accounts));

  app.use("/api", accountRouter(accounts));
  app.use("/api", aqiRouter(aqiService));
  app.use("/api", classificationRouter(classify));
  app.use("/api", incidentRouter({ incidents, photos }));
  app.use("/api", analyticsRouter(incidents));
  app.use("/api", (_request, response) => {
    response.status(404).json({ message: "No such API route." });
  });

  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error?.type === "entity.too.large") {
      response.status(413).json({ message: "That file is too large. Upload a photo of at most 10 MB." });
      return;
    }
    if (error?.type === "entity.parse.failed") {
      response.status(400).json({ message: "The request body isn't valid JSON." });
      return;
    }
    console.error("Unhandled API error:", error instanceof Error ? error.message : error);
    response.status(500).json({ message: "Something went wrong on the server." });
  };
  app.use(handleError);
  return app;
}
