import { createApp } from "./app.js";
import { createAiClassifier } from "./classification/ai-client.js";
import { createAqiService } from "./station/aqi-service.js";
import { fetchWaqiStation } from "./station/waqi-client.js";

const port = Number(process.env.PORT ?? 4000);
const waqiToken = process.env.WAQI_TOKEN?.trim();

if (!waqiToken) console.warn("WAQI_TOKEN is not set: GET /api/aqi will answer 503 until it is (see backend/.env.example).");

const aqiService = waqiToken ? createAqiService((stationId) => fetchWaqiStation(stationId, waqiToken)) : null;

const aiServiceUrl = process.env.AI_SERVICE_URL?.trim();
if (!aiServiceUrl) console.warn("AI_SERVICE_URL is not set: POST /api/classifications/preview will answer 503 until it is.");
const classify = aiServiceUrl ? createAiClassifier(aiServiceUrl, process.env.AI_SERVICE_TOKEN?.trim()) : null;

createApp({ aqiService, classify }).listen(port, () => {
  console.log(`Urban Sync API listening on http://localhost:${port}/api`);
});
