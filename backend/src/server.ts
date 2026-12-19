import { createApp } from "./app.js";
import { createAiClassifier } from "./classification/ai-client.js";
import { createPool } from "./db/pool.js";
import { createIncidentRepository } from "./incident/incident-repository.js";
import { createAqiService } from "./station/aqi-service.js";
import { fetchWaqiStation } from "./station/waqi-client.js";

const port = Number(process.env.PORT ?? 4000);
const waqiToken = process.env.WAQI_TOKEN?.trim();

if (!waqiToken) console.warn("WAQI_TOKEN is not set: GET /api/aqi will answer 503 until it is (see backend/.env.example).");

const aqiService = waqiToken ? createAqiService((stationId) => fetchWaqiStation(stationId, waqiToken)) : null;

const aiServiceUrl = process.env.AI_SERVICE_URL?.trim();
if (!aiServiceUrl) console.warn("AI_SERVICE_URL is not set: POST /api/classifications/preview will answer 503 until it is.");
const classify = aiServiceUrl ? createAiClassifier(aiServiceUrl, process.env.AI_SERVICE_TOKEN?.trim()) : null;

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) console.warn("DATABASE_URL is not set: reports can't be saved until it is (see backend/.env.example).");
const incidents = databaseUrl ? createIncidentRepository(createPool(databaseUrl)) : null;

createApp({ aqiService, classify, incidents }).listen(port, () => {
  console.log(`Urban Sync API listening on http://localhost:${port}/api`);
});
