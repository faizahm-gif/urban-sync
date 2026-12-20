import { createSupabaseAuth } from "./account/auth-provider.js";
import { createAccountService } from "./account/account-service.js";
import { createProfileStore } from "./account/profile-store.js";
import { createApp } from "./app.js";
import { createAiClassifier } from "./classification/ai-client.js";
import { createPool } from "./db/pool.js";
import { createSupabaseClients, readSupabaseConfig } from "./db/supabase.js";
import { createIncidentRepository } from "./incident/incident-repository.js";
import { createSupabasePhotoStore } from "./media/media-storage.js";
import { createAqiService } from "./station/aqi-service.js";
import { fetchWaqiStation } from "./station/waqi-client.js";

const port = Number(process.env.PORT ?? 4000);
const waqiToken = process.env.WAQI_TOKEN?.trim();

if (!waqiToken) console.warn("WAQI_TOKEN is not set: GET /api/aqi will answer 503 until it is (see backend/.env.example).");

const aqiService = waqiToken ? createAqiService((stationId) => fetchWaqiStation(stationId, waqiToken)) : null;

const aiServiceUrl = process.env.AI_SERVICE_URL?.trim();
if (!aiServiceUrl) console.warn("AI_SERVICE_URL is not set: POST /api/classifications/preview will answer 503 until it is.");
const classify = aiServiceUrl ? createAiClassifier(aiServiceUrl, process.env.AI_SERVICE_TOKEN?.trim()) : null;

const demoCodes = process.env.AUTH_DEMO_CODES === "true";
if (demoCodes && process.env.NODE_ENV === "production") throw new Error("AUTH_DEMO_CODES must not be on in production.");

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) console.warn("DATABASE_URL is not set: accounts and reports answer 503 until it is (see backend/.env.example).");
const pool = databaseUrl ? createPool(databaseUrl) : null;

const supabase = readSupabaseConfig(process.env);
if (!supabase.config) console.warn(`${supabase.missing.join(", ")} not set: sign-up, sign-in and photo uploads answer 503 until they are.`);
const clients = supabase.config ? createSupabaseClients(supabase.config) : null;

const accounts =
  pool && clients ? createAccountService({ auth: createSupabaseAuth(clients, { demoCodes }), profiles: createProfileStore(pool) }) : null;
const incidents = pool ? createIncidentRepository(pool) : null;
const photos = clients ? createSupabasePhotoStore(clients.admin, process.env.SUPABASE_STORAGE_BUCKET?.trim() || "incident-photos") : null;

createApp({ aqiService, classify, accounts, incidents, photos }).listen(port, () => {
  console.log(`Urban Sync API listening on http://localhost:${port}/api`);
});
