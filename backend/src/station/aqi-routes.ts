import { Router } from "express";
import type { AqiService } from "./aqi-service.js";

/** GET /aqi: live readings for every Hyderabad station. `?refresh=true` asks for fresh data (rate-limited by the cache). */
export function aqiRouter(service: AqiService | null): Router {
  const router = Router();
  router.get("/aqi", async (request, response, next) => {
    if (!service) {
      response.status(503).json({ message: "Air quality isn't configured on the server yet (WAQI_TOKEN is not set)." });
      return;
    }
    try {
      response.json(await service.getReadings({ forceRefresh: request.query.refresh === "true" }));
    } catch (error) {
      next(error);
    }
  });
  return router;
}
