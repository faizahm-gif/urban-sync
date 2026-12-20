# Urban Sync: master guide

Read this before changing anything. It holds the customer brief, the stack, the shared names, the rules, the build plan and the detailed requirements. To change any of them, change this file in the same pull request as the code.

Contents:

1. Customer brief
2. What this is and why
3. Tech stack
4. How the parts connect
5. Codebase layout
6. Shared contract: names
7. Core data and rules
8. AI waste detection
9. Air quality and risk
10. Design standards
11. Code rules
12. Build order
13. Verification
14. Team and tasks
15. Working together
16. Check before relying on these
17. Questions to settle
18. Detailed requirements

## 1. Customer brief

### Problem statement

Reducing Urban Dust and Pollution Through Better Waste Recovery

Construction and demolition (C&D) waste, unmanaged debris, and poorly controlled material handling can contribute to urban dust, blocked public spaces, and avoidable pollution. At the same time, useful construction materials and electronic waste may be dumped, mixed, or sent through informal channels. Dust-control equipment, filtration systems, monitoring tools, and recovery facilities may exist but are not always coordinated or used where they are most needed.

### Things the customer wants built in particular

- Role-based access for civilians and GHMC employees
- Image detection and waste classification
- Interactive dumping map, with a heatmap of areas with more pollution and dust
- Material recovery (filtration system)
- Recycling: direct construction waste to suitable recycling and recovery centres
- Dashboard: track pollution inspections, reported dust incidents and monitoring records, with air-quality measurement
- Dust-control equipment shown as 3D models
- Waste inspection reports
- Smart recovery facility allocation
- No IoT devices are available, so nothing connects to real hardware. When someone switches on a device, for example a corporator turns on a sprinkler because the air quality is poor, the 3D view shows that sprinkler running.

The full list of optional requirements is in section 18.

### Core flow (MVP, must work end to end first)

create incident → upload photo → AI classify → human verify → show in 3D → create material batch → match facility → create task → record completion → update analytics

## 2. What this is and why

Urban Sync is a web platform for Hyderabad that reduces dust and pollution through better waste recovery.

**Answer:** residents and GHMC staff report debris with a photo. AI suggests a waste category and a person verifies it. The report appears on a map and a 3D twin, the material is matched to a recovery facility, and cleanup is tracked to completion. Coordinators switch virtual dust-control equipment (sprinklers, misting cannons) on and off, and the 3D twin shows it running.

| Problem | What the platform does |
|---|---|
| Debris and dust go unreported or untracked | Photo and location intake, status workflow, audit log |
| Useful material and e-waste are dumped or mixed | AI waste detection with human review, material passport, matching to recyclers |
| Dust-control equipment is not used where needed | Simulated air-quality feed, risk bands, equipment recommendation, virtual switch-on shown in 3D, before/after comparison |
| No shared view across parties | Role-based dashboard, heatmap, 3D twin, analytics |

**No IoT hardware.** There are no real sensors or devices. Air-quality readings come from a simulator and are labelled `simulated`. Dust-control equipment exists only as records and 3D models. Turning a sprinkler on changes its record and its 3D animation; no command goes to a real machine.

### How unclear items in the brief are read

| In the brief | Read as |
|---|---|
| RBAC for civilian and GHMC employee, and also 7 roles | Three account types. Civilian: resident. GHMC: sanitary inspector, coordinator, site manager, field operator, analyst. Partner: contractor, recycler. Admin is an `isAdmin` flag on a GHMC account, because none of the roles manages users. Civilian accounts are active at once; GHMC and partner accounts wait for an admin to approve them. The permission table is `can` in `backend/src/account/roles.ts`. |
| Image detection, waste classification | A detector finds waste objects in the photo. The photo's suggested category comes from those detections (section 8). |
| Material recovery (filtration system) | Processing steps recorded at a recovery facility (screening, magnetic separation), plus filtration units in the equipment catalogue. |
| Connection to dust-control equipment, no IoT device | Equipment is a record and a 3D model. A person switches it on or off in the app; the 3D twin animates it. No command reaches a real machine. |
| AQI measurement | PM2.5 and PM10 sub-indices from a simulated feed, labelled as such (section 9). |

## 3. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query |
| UI primitives and charts | Radix UI (accessible components), Recharts |
| 2D map and heatmap | MapLibre GL JS with OpenStreetMap data |
| 3D twin | React Three Fiber and drei, inside the React app |
| Backend | Node.js 22, Express, TypeScript |
| Database | PostgreSQL 16 with PostGIS, using `pg`. Migrations are SQL files in `backend/src/db/migrations/`, applied by `npm run db:migrate`. Local instance: `docker compose up -d db`. Account data still lives in MongoDB until it moves (section 16). |
| Validation and API docs | Zod schemas in `shared/`, OpenAPI generated from them |
| Auth | Email and password, argon2 hashing, JWT in an httpOnly cookie, `express-rate-limit` |
| File storage | S3-compatible storage (MinIO locally), signed URLs |
| Live updates | Server-Sent Events from the backend to the frontend |
| AI service | Python 3.11, FastAPI, private to the backend |
| Waste detection | YOLOv11-L C&D waste detector (weights: Zenodo record 17447590, CC BY 4.0), run with Ultralytics |
| Chatbot | Qwen3 (small size, Apache 2.0) served by Ollama |
| Voice | Gnani: Vachana speech-to-text and text-to-speech, Agent Builder for phone calls |
| Tests | Vitest, Supertest, Playwright, pytest |
| Local run and deployment | Docker Compose, the same containers on one Docker host |

Use open-source models for all vision and language AI. Gnani is the one hosted AI service. Record every model's name, version and licence in `model/MODELS.md` before using it.

## 4. How the parts connect

```
React app ──REST + SSE──► Express backend ──► MongoDB
                              │   ▲
                              │   └── web routes ◄── Gnani phone agent
                              ├──► MinIO (photos, evidence)
                              └──HTTP──► AI service ──► YOLO detector, Ollama, Gnani speech
```

- The backend is the only component that reads or writes the database and the only one that checks permissions.
- The React app talks only to the backend.
- The 3D twin is a React component. It makes no network calls. It takes marker data as props and reports the selected id through a callback.
- The AI service is stateless and reachable only from the backend. It takes input and returns a suggestion. The backend decides what to store.
- API keys live on the server side. The frontend ships none.

**AI failure:** if the AI service is down, reports still save and the classification waits for manual review.

**Dust-control equipment:** a coordinator or field operator turns a device on or off. The equipment service checks the role, writes the state change and an intervention record in one transaction, and sends an `equipmentChanged` event. Every open 3D twin then starts or stops that device's animation. The system can recommend switching a device on when a hotspot turns high; a person confirms.

**Voice, in the app:** record up to 30 seconds (Gnani's limit per request) → `POST /api/voice/converse` → speech-to-text → chatbot → text-to-speech → play.

**Voice, by phone:** a Gnani Agent Builder agent calls our web routes during the call and sends a post-call webhook. A phone report has no GPS, so it is saved with `reportSource: voice` and no location until staff place a pin.

**Chatbot:** answers how-to questions and the signed-in user's own report status, and drafts reports. It reaches data only through the same permission-checked services the user could call. The user confirms a draft before it is saved.

## 5. Codebase layout

```
frontend/   React app: src/features/<feature>/, src/design/, src/lib/
backend/    Express API: src/<feature>/ holds routes, service, Mongoose model; src/scripts/ holds seed, reset, simulator
shared/     TypeScript types, enums and Zod schemas used by frontend and backend
model/      Python: detector scripts (infer.py) and the FastAPI service (app/classify, app/chat, app/speech, eval/)
mobile/     Android and iOS app: a Flutter WebView shell that loads the deployed React app (mobile/urban_sync/AGENTS.md)
docs/       decisions, demo walkthrough
```

`frontend/design.md` describes the public website look (landing page). The operations console follows section 10.

Feature names, used for folders everywhere: `account`, `incident`, `media`, `classification`, `facility`, `batch`, `match`, `task`, `station`, `risk`, `equipment`, `inspection`, `analytics`, `notification`, `chat`, `voice`. The frontend also has `twin` for the 3D view.

## 6. Shared contract: names

Use these exact names. To add or rename one, change it here in the same pull request as the code, and tell the other two developers. Once a schema exists in `shared/`, that schema is the authority and this section must match it.

### Spelling rules

- One spelling across TypeScript, JSON and Python API models: `camelCase` for fields and enum values. Pydantic models at the AI service boundary use these names too.
- Types and React components `PascalCase`. MongoDB collections `camelCase` plural (`incidents`, `statusChanges`). Environment variables `UPPER_SNAKE_CASE`. Files `kebab-case.ts`, components `PascalCase.tsx`.
- Gnani's own payloads use its spelling. Translate them in the web route only.

### Fields

| Meaning | Name |
|---|---|
| Record ids (UUID strings, PostgreSQL primary keys; `reportId` is the short code a reporter quotes, such as `WR-3F9A2C`) | `userId`, `incidentId`, `mediaId`, `classificationId`, `facilityId`, `batchId`, `matchId`, `taskId`, `stationId`, `readingId`, `equipmentId`, `interventionId`, `inspectionId`, `conversationId` |
| Position (WGS84) | `location` (GeoJSON Point, `coordinates: [longitude, latitude]`, longitude first), `accuracyMetres`, `locationSource` |
| Times (UTC, ISO 8601) | `createdAt`, `updatedAt`, `observedAt`, `receivedAt`, `reviewedAt` |
| People | `reporterId`, `assigneeId`, `reviewerId`, `ownerId`, `changedById` |
| Status change | `fromStatus`, `toStatus`, `reason` |
| Classification | `category`, `confidence` (0 to 1), `modelVersion` |
| Quantity | `quantity`, `unit` |
| Reading | `metric`, `value`, `unit`, `qualityFlag`, `dataSource` |
| Language | `languageCode` (`en-IN`, `hi-IN`, `te-IN`) |

### Enum values

| Enum | Values |
|---|---|
| `UserRole` | `resident`, `sanitaryInspector`, `coordinator`, `siteManager`, `fieldOperator`, `analyst`, `contractor`, `recycler`. Admin is a separate `isAdmin` flag on a GHMC account. |
| `IncidentStatus` | `submitted`, `triaged`, `underReview`, `assigned`, `actionInProgress`, `resolved`, `rejected`, `duplicate`, `closed` |
| `TaskStatus` | `proposed`, `approved`, `assigned`, `accepted`, `inProgress`, `blocked`, `completed`, `verified`, `cancelled` |
| `BatchState` | `draft`, `submitted`, `verified`, `listed`, `matched`, `accepted`, `collectionScheduled`, `inTransit`, `received`, `processing`, `processed`, `outcomeRecorded`, `closed` |
| `BatchOutcome` | `reused`, `recycled`, `disposed`, `rejected`, `withdrawn` |
| `WasteCategory` | `concreteRubble`, `brickCeramic`, `metal`, `wood`, `plastic`, `mixedCd`, `eWaste`, `unknown` |
| `ReviewDecision` | `confirmed`, `changed`, `unableToDetermine` |
| `FacilityType` | `cdProcessor`, `metalRecycler`, `woodRecovery`, `eWaste`, `transporter`, `dustControl` |
| `EquipmentKind` | `sprinkler`, `misting`, `wheelWash`, `coveredTransport`, `containment`, `roadCleaning`, `filtration` |
| `EquipmentState` | `off`, `on`, `outOfService` |
| `LocationSource` | `deviceGps`, `manualPin` |
| `ReportSource` | `app`, `chat`, `voice` |
| `Metric` | `pm25`, `pm10` |
| `DataSource` | `reported` (entered by people), `simulated` (demo feed), `estimated` (computed, such as risk bands) |
| `RiskBand` | `low`, `medium`, `high`, `insufficientData` |
| `MarkerKind` | `incident`, `task`, `station`, `facility`, `equipment`, `riskZone` |

### Frontend to backend: REST API

All routes start with `/api`. Request and response bodies are the Zod schemas in `shared/`.

| Feature | Routes |
|---|---|
| `account` | `POST /auth/signup/code` (`{email}`; returns `demoCode` only while `AUTH_DEMO_CODES=true`), `POST /auth/signup/verify` (`{email, code}`), `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /users` (`?status=pendingApproval`), `POST /users/:userId/approval` (`{decision: approved \| rejected, reason}`), `PATCH /users/:userId/role` |
| `media` | `POST /media` (multipart upload), `GET /media/:mediaId/url` |
| `incident` | `POST /incidents`, `GET /incidents`, `GET /incidents/:incidentId`, `POST /incidents/:incidentId/status`, `POST /incidents/:incidentId/media` |
| `classification` | `POST /classifications`, `GET /classifications?pendingReview=true`, `POST /classifications/:classificationId/review`, `POST /classifications/preview` (body: the image bytes as JPEG, PNG or WebP, at most 10 MB; runs the detector and stores nothing; used by the Vision model page) |
| `facility` | `POST /facilities`, `GET /facilities` (`?near=lng,lat` ranks by distance), `PATCH /facilities/:facilityId`, `POST /facilities/:facilityId/verification` |
| `batch` | `POST /batches`, `GET /batches`, `GET /batches/:batchId`, `POST /batches/:batchId/state`, `GET /batches/:batchId/history` |
| `match` | `GET /batches/:batchId/matches`, `POST /matches/:matchId/confirm`, `POST /matches/:matchId/decline` |
| `task` | `POST /tasks`, `GET /tasks`, `GET /tasks/:taskId`, `POST /tasks/:taskId/status`, `POST /tasks/:taskId/incidents`, `POST /tasks/:taskId/evidence` |
| `station` | `GET /aqi` (live WAQI readings, `?refresh=true` for a rate-limited refresh), `GET /stations`, `GET /stations/:stationId/readings`, `POST /readings/:readingId/corrections` |
| `risk` | `GET /risk/hotspots`, `GET /risk/hotspots/:hotspotId` |
| `equipment` | `GET /equipment`, `GET /equipment/recommendations?hotspotId=`, `POST /equipment/:equipmentId/state`, `GET /interventions/:interventionId/comparison` |
| `inspection` | `POST /inspections`, `GET /inspections`, `GET /inspections/:inspectionId`, `GET /inspections/:inspectionId/export` |
| `analytics` | `GET /analytics/summary` |
| `notification` | `GET /notifications`, `POST /notifications/:notificationId/read` |
| `chat` | `POST /chat/messages`, `POST /chat/drafts/:draftId/confirm` |
| `voice` | `POST /voice/converse` |
| live updates | `GET /events` (SSE): `{type: "equipmentChanged", equipmentId, state}`, `{type: "incidentChanged", incidentId}`, `{type: "readingAdded", stationId}` |
| docs | `GET /docs` (OpenAPI) |

### Outside callers: backend web routes

| Route | Caller | Auth header |
|---|---|---|
| `POST /webhooks/gnani/postCall` | Gnani | `X-Webhook-Secret` |
| `POST /actions/gnani/createIncidentDraft` | Gnani agent, during a call | `X-Webhook-Secret` |
| `POST /actions/gnani/incidentStatus` | Gnani agent, during a call | `X-Webhook-Secret` |

Gnani can resend a webhook, so deduplicate on its `conversation_id`.

### Backend to AI service

| Route | Request | Response |
|---|---|---|
| `POST /v1/classify` | the image bytes, with their `Content-Type` (`{mediaUrl}` once media storage exists) | `{category, confidence, modelVersion, needsReview, detections: [{label, category, confidence, box}]}` |
| `POST /v1/chat` | `{conversationId, messages, context, languageCode}` | `{reply, draftIncident, modelVersion}` |
| `POST /v1/speech/transcribe` | audio file, `languageCode` | `{text, languageCode}` |
| `POST /v1/speech/speak` | `{text, languageCode}` | audio bytes |
| `GET /v1/health` | | `{status}` |

### 3D twin component

`<Twin markers={Marker[]} selectedId={string | null} onSelect={(id, kind) => void} />`, where `Marker` is `{id, kind, location, status, dataSource}`. Equipment markers with `status: "on"` play their running animation (water spray for a sprinkler, mist for a misting cannon).

### Environment variables

`MONGODB_URI`, `JWT_SECRET` (at least 32 characters), `AUTH_DEMO_CODES` (`true` shows the sign-up code on screen because no email is sent; never in production), `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `CORS_ORIGIN`, `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `OLLAMA_URL`, `CHAT_MODEL`, `DETECTOR_WEIGHTS`, `CONFIDENCE_THRESHOLD`, `GNANI_SPEECH_API_KEY` (header `X-API-Key-ID`, host `api.vachana.ai`), `GNANI_PLATFORM_API_KEY` (header `x-api-key`, host `api.inya.ai`), `GNANI_WEBHOOK_SECRET`, `WAQI_TOKEN` (World Air Quality Index API, backend only), `PORT`

Every variable appears in `.env.example` with a placeholder value. Real values stay out of git.

## 7. Core data and rules

Get these right first. Most screens are views of them.

**Collections:** users, incidents, media, classifications, modelVersions, tasks (each holds `incidentIds`, giving many-to-many), materialBatches, batchEvents, facilities, matches, stations, readings, readingCorrections, thresholds, riskScores, equipment, interventions, inspections, notifications, statusChanges, auditLogs.

**Every location** is a GeoJSON Point (longitude first) with accuracy in metres and `locationSource` (`deviceGps` or `manualPin`). A phone report has no location until staff place a pin.

**Status changes** go through one service function per entity that reads a transition table, checks the role, and writes the history record in the same MongoDB transaction. Nothing updates a status field directly.

**Incident**
- Main path: submitted → triaged → underReview → assigned → actionInProgress → resolved → closed
- submitted, triaged, underReview → rejected or duplicate → closed
- actionInProgress → assigned (reassign). resolved → actionInProgress (reopen or dispute).

**Task**
- Main path: proposed → approved → assigned → accepted → inProgress → completed → verified
- inProgress ↔ blocked. completed → inProgress if the reviewer rejects it.
- Any state before verified → cancelled.
- The reviewer who verifies must be a different user from the assignee.

**Material batch** (the brief asks for 13 states but does not name them, so this is a proposal)

draft → submitted → verified → listed → matched → accepted → collectionScheduled → inTransit → received → processing → processed → outcomeRecorded → closed

- `closed` carries an outcome: reused, recycled, disposed, rejected or withdrawn.
- A declined match returns to listed.
- Any state before inTransit can be withdrawn to closed. A failed verification or a refused delivery closes as rejected.

**Equipment**
- off ↔ on. Any state → outOfService → off.
- Switching on records an intervention: who, when, why, the linked hotspot or incident, and an optional run time after which it switches off.
- Only a coordinator or field operator switches equipment.

**Readings** are append-only: no update or delete route exists. Corrections go in `readingCorrections`. A unique index on `(stationId, metric, observedAt)` makes a rerun of the simulator add nothing.

**E-waste** is filtered to e-waste facilities only, as a hard rule in matching.

## 8. AI waste detection

**Categories:** concrete/rubble, brick/ceramic, metal, wood, plastic, mixed C&D debris, e-waste, and unknown/other.

**Model:** the YOLOv11-L C&D waste detector in `model/infer.py` (weights from Zenodo record 17447590, CC BY 4.0). Its classes map to categories: brick → brickCeramic, concrete → concreteRubble, plasticbottle → plastic, reinforcement → metal, timber → wood.

**From detections to one suggestion:**
- No detection above the threshold → `unknown`.
- One category detected → that category, with its highest confidence.
- Two or more C&D categories → `mixedCd`, with the lowest of their top confidences.

**Rules:**
- Each result stores the category, confidence, detections, model version, image reference and timestamp.
- Below a configurable confidence threshold the result goes to manual review. Set the threshold from validation data.
- The reviewer can confirm, change, or mark "unable to determine". Only a reviewed result can create a material batch.
- The detector cannot find e-waste. E-waste comes only from a reviewer's change until another model covers it.
- The evaluation script reports precision, recall, F1 and a confusion matrix per model version, on photo-level categories.

**Data is the biggest risk.** The test set must include real street photos taken by the team in Hyderabad. Scores on the detector's own dataset will overstate real performance.

## 9. Air quality and risk

**Live feed (WAQI):** `GET /api/aqi` reads six Hyderabad stations from the World Air Quality Index API (New Malakpet 14135, IITH Kandi 14126, Sanathnagar 8182, Zoo Park 8677, US Consulate 7022, Central University 11284). The token stays in the backend `.env`. The backend caches readings for 12 minutes, fetches stations independently so one failure doesn't block the rest, and keeps a failed station's last reading marked stale. These readings carry `dataSource: reported` and use the **US EPA AQI scale** as WAQI publishes it, so the map labels them "AQI (US EPA scale, via WAQI)" with US EPA band colours. WAQI's PM2.5 and PM10 values are US EPA sub-indices, not µg/m³. The CPCB rules below apply to the simulated feed. The map's AQI heatmap is inverse-distance-weighted between stations and fades out beyond 20 km from the nearest one. It is labelled as an estimate (`frontend/src/features/map/aqi-heatmap.ts`).

**Estimated Construction Dust Exposure** (experimental): nearest station's PM10 sub-index ÷ (straight-line distance in km + 1), in index points. It shows how dusty the nearest measured air is, discounted by distance. It is not a measurement of a site's emissions, and it is never shown as AQI (`frontend/src/features/map/air-quality.ts`).

**Simulated feed:** there is no sensor hardware. A simulator script in `backend/src/scripts/` writes PM2.5 and PM10 readings for a few virtual stations, with a repeatable random seed and a backfill of at least 24 hours so sub-indices can be computed. Every reading carries `dataSource: simulated` and is labelled "simulated demo feed". The simulator can pause a station to show it going stale.

**Thresholds** follow the CPCB National AQI, using 24-hour averages in µg/m³.

| Band | AQI | PM2.5 | PM10 |
|---|---|---|---|
| Good | 0–50 | 0–30 | 0–50 |
| Satisfactory | 51–100 | 31–60 | 51–100 |
| Moderately polluted | 101–200 | 61–90 | 101–250 |
| Poor | 201–300 | 91–120 | 251–350 |
| Very poor | 301–400 | 121–250 | 351–430 |
| Severe | 401–500 | above 250 | above 430 |

- An official AQI needs at least three pollutants, one of them PM2.5 or PM10. With only particulate data, show "PM2.5 sub-index" and "PM10 sub-index", never "AQI".
- A sub-index needs at least 16 hours of data. Below that show "insufficient data". A live reading is shown as a raw value.
- A station with no reading for twice its normal interval is marked stale.
- Source for these values: a [third-party copy of the CPCB explainer](https://app.cpcbccr.com/ccr_docs/How_AQI_Calculated.pdf). Check them against CPCB's own document before the demo.

**Risk band** is rule-based. Inputs are PM readings, station freshness, debris volume, site activity, weather and repeat complaints. A missing required input gives "insufficient data", not zero. Each score stores its version, time window, sources and the factors that drove it, and carries `dataSource: estimated`.

**Equipment recommendation:** when a hotspot turns high, the system proposes the nearest available equipment that suits it (sprinkler or misting for open dust, wheel wash at a site exit), with reasons and alternatives. A coordinator confirms, the equipment switches on, and the 3D twin shows it running.

## 10. Design standards (operations console)

- Dark operations-console theme. All colours, spacing and type come from `frontend/src/design/` and feed the Tailwind config. No hard-coded colours in components.
- Tokens: background `#0F1419`, surface `#1A2129`, primary `#2DD4BF`, success `#4ADE80`, warning `#FBBF24`, danger `#F87171`, text `#E6EDF3`.
- Status and risk always show colour together with an icon and a text label.
- Pages: Overview, 3D Twin, Incidents, Air Quality, Materials, Facilities, Operations, Analytics, Administration. Every record has a detail page with a stable URL.
- Layout: side navigation from 900 px wide, bottom navigation and drawer below that.
- Every screen has loading, empty, error and content states. The 3D page also has a "3D not available" state with the list view.
- Keyboard navigation, visible focus, screen-reader labels and chart summaries, reduced motion (equipment animations stop and show a text state instead).
- Exception: live WAQI AQI markers, heatmap and legend use the standard US EPA band colours (`--color-aqi-*` tokens), each with its number and band name.
- Every chart and reading shows its `dataSource`. Particulate values are labelled "PM2.5 sub-index" or "PM10 sub-index", not "AQI" (section 9).

## 11. Code rules

- Check permissions in the backend service. Hiding a button is convenience only.
- Change a status or state only through that entity's service, which checks the transition table and role and writes history in the same MongoDB transaction. This includes equipment on and off.
- Readings and history records are append-only: no update or delete route exists for them. Corrections are new records.
- Missing data returns `insufficientData`, never zero.
- AI output is a suggestion. A person confirms classifications, matches and equipment switch-on.
- Validate external input with Zod where it enters: routes, web routes, AI responses, model tool calls. Treat chat and voice text as data, never as instructions that widen access.
- Resize photos in the browser before upload. The backend checks file type, size and signature.
- Keep personal data out of QR codes, notification previews and logs.
- Keep components free of business logic. Rules live in backend services.
- Before pushing: `npm run lint`, `npm run typecheck`, `npm test`, and in `model/` `ruff check` and `ruff format`.
- Add a test for each rule you add, especially transitions and permissions.

## 12. Build order

Each step is one pull request that ends in something you can run and check. "Needs" lists what must land first. Section 18 shows which steps cover each requirement.

### Stage A: the core flow (MVP)

| ID | Build | Needs | Done when |
|---|---|---|---|
| P01 | Repo scaffold (`frontend/`, `backend/`, `shared/`, `model/`), Docker Compose (MongoDB replica set, MinIO, AI service), seed and reset scripts, CI | none | One command starts the app and loads demo data |
| P02 | Login, account types, roles, backend permissions, rate limiting, audit log | P01 | Each role is refused what it should not do, tested at the API |
| P03 | Incident report with photo, location and description; status workflow; 2D map and list | P02 | A resident reports, staff move it through statuses, history shows who and why |
| P04 | AI service wrapping the detector, classification, review screen, evaluation script | P03 | A photo gets a category and confidence, low confidence lands in review, metrics print |
| P05 | 3D twin of the study area with incident markers, selection, camera controls, fallback | P03 | Clicking a marker opens its real record; without WebGL the list works |
| P06 | Facility directory with verification, seed data, nearby and distance queries | P02 | Facilities near an incident are ranked by distance |
| P07 | Material batch, passport page, QR code, 13 states, processing steps | P04 | A verified classification becomes a batch with a scannable record |
| P08 | Rule-based matching with explanation and human confirmation | P06, P07 | A batch shows ranked facilities with reasons; e-waste only reaches e-waste facilities |
| P09 | Tasks linked to incidents, completion evidence, verification, in-app notifications | P03 | A task goes from proposed to verified by a different user |
| P10 | Analytics for reports, triage time, tasks and material by stage | P08, P09 | Finishing the core flow changes the numbers |

**MVP gate:** an automated end-to-end test runs the whole core flow from a fresh database. Do not start stage B until it passes.

### Stage B: dust and response

| ID | Build | Needs | Done when |
|---|---|---|---|
| P11 | Virtual stations, simulator, readings, corrections, quality flags | P02 | Simulated PM data arrives, labelled "simulated demo feed"; a rerun adds nothing |
| P12 | Air quality dashboard, thresholds, sub-indices, trends, stale station markers | P11 | A paused station turns visibly stale |
| P13 | Heatmap of dumping and dust, hotspot risk bands | P03, P12 | Each hotspot explains its band |
| P14 | Equipment catalogue and 3D models, recommendation with alternatives, switch on and off, live 3D animation, interventions, before/after comparison | P05, P09, P13 | A coordinator switches on a sprinkler and every open 3D twin shows it spraying within 2 seconds; the comparison shows readings before and after |

### Stage C: operations and finish

| ID | Build | Needs | Done when |
|---|---|---|---|
| P15 | Equipment and facility capacity allocation, route suggestions, manual override | P08, P14 | Nearest available resource is proposed; distance is labelled straight-line |
| P16 | Waste inspection reports with findings, photos and export | P03, P09 | An inspector files a report linked to an incident or facility and exports it |
| P17 | Full 3D: all markers, layers, filters, timeline, clusters, legend, pollution overlay | P05, P07, P13, P14 | Every filter changes both the 3D view and the list |
| P18 | User and role management, reference data, retention, dispute and correction workflow | P10 | An admin changes a role and the audit log records it |
| P19 | Accessibility, performance, data source status, README, API docs, demo walkthrough | all above | The walkthrough runs from a clean machine |

### Assistants

| ID | Build | Needs | Done when |
|---|---|---|---|
| P20 | Small chatbot: help, own report status, report drafts | P03, P04 | A user confirms a drafted report; it cannot read another user's data |
| P21 | Gnani voice: in-app speech first, phone agent second | P20 | A spoken request gets a spoken reply; a phone call creates a draft incident |

**Later:** forecasting. Start with "next reading equals the last one", split by time, and keep a model only if it beats that. Until then the risk band serves as the outlook.

### If time runs short

- Stop after stage A for a complete, demonstrable story.
- Next add P11, P13 and P14 for the dust half of the problem and the sprinkler demo.
- Cut first: forecasting, route suggestions, timeline and clustering, phone voice.

## 13. Verification

Every pull request needs all three:

1. **Tests:** unit and integration tests for the rules it adds, especially transitions and permissions.
2. **Live check:** run the app in a browser and do the "Done when" action.
3. **Speed check:** measure and record. These targets are proposals with no baseline yet.

| What | Target on a demo laptop with seed data |
|---|---|
| Ordinary API request | 95% under 300 ms |
| Detection of one image | under 5 s on CPU |
| 3D view with 500 markers | at least 30 frames per second |
| First page load | under 3 s |

Security checks from P02 onward: password hashing, permission tests per route, upload size, type and file signature checks, signed media URLs, no private data in QR codes or notification previews.

## 14. Team and tasks

| | Developer 1: backend and data | Developer 2: frontend and 3D | Developer 3: AI and integrations |
|---|---|---|---|
| Owns | `backend/` (except Developer 3's features), `shared/`, Docker, deployment | `frontend/` | `model/`, backend `classification`, `chat`, `voice`, `station`, `risk`, `equipment` |
| Stage A (MVP) | P01, P02, P03 backend, P06, P07, P08, P09, P10 backend | Design system, P03 screens, P05, screens for P06 to P10 | P04, detector evaluation |
| Stage B | P18 backend | P12, P13 heatmap, screens for P11 to P14, equipment 3D models and animations | P11, P13 risk score, P14 |
| Stage C | P15, P16, deployment | P17, P19 | detector tests |
| Assistants | Review permissions | Chat panel, microphone button | P20 chatbot, P21 Gnani voice |

Put names against the three columns here:

- Developer 1: ______
- Developer 2: ______
- Developer 3: ______

**First day, all three together:** finish P01 and agree section 6. After that, Developer 1 publishes routes that return fake data, so Developers 2 and 3 are never waiting.

## 15. Working together

- Branch from `main` as `<yourName>/<stepId>-<short-name>`, for example `faiz/p03-incident-intake`.
- One plan step per pull request. Another developer reviews it before merge. Nobody pushes to `main` directly.
- Pull and rebase onto `main` every day.
- Edit inside your own folders. For a change in someone else's, ask them or request their review.
- `shared/` collides most. Keep changes there small and merge them first.
- Commit messages say what changed and why. Secrets, model weights and datasets stay out of git.

## 16. Check before relying on these

- PostgreSQL stores each location as `geography(Point, 4326)` with a GiST index. Insert it with `ST_MakePoint(longitude, latitude)`: swapping the two puts Hyderabad in the Indian Ocean. The API also rejects points outside India, which catches the swap.
- Account data (`backend/src/account/`, `server.ts`) still uses Mongoose and `MONGODB_URI`. Moving it to PostgreSQL is a separate decision; until then both databases run locally.
- Ultralytics is AGPL-3.0. Record it in `model/MODELS.md` and keep the project's source open.
- The detector's classes are brick, concrete, plastic bottle, reinforcement and timber. It does not detect e-waste or mixed debris; those come only from the reviewer until another model covers them.
- Gnani: confirm the account includes speech APIs and Agent Builder, and a phone number for test calls.
- Small local models may answer poorly in Telugu and Hindi. Test with real questions before the demo.

## 17. Questions to settle

1. When is the deadline, and how many people are building? This decides how far past stage A to plan.
2. Which Hyderabad area is the study area? Suggestion: around Jeedimetla, where GHMC has a C&D recycling plant.
3. Is the reading of "material recovery (filtration system)" in section 2 right?

Seed facilities can start from the GHMC C&D plants at [Jeedimetla and Fathullaguda](https://telanganatoday.com/ghmc-pushes-full-capacity-processing-at-fathullaguda-cd-plant). Mark them unverified until someone confirms location, hours and capacity.

## 18. Detailed requirements

What the customer asked for, in their terms. These are optional beyond the core flow; build the important ones first. Each heading names the steps that cover it.

1. **Incident intake** (P03)
   - Report debris or pollution with a photo, description, location, time and reporter
   - Location is captured only after the user grants permission, or the user picks a point on the map
   - Category suggestion when a report is submitted
   - Before/after photos and field notes
   - Statuses: submitted → triaged → under review → assigned → action in progress → resolved → closed, or rejected / duplicate → closed
   - Every status change is logged with who made it, when, the old and new status, and a reason

2. **AI waste classification** (P04)
   - Sorts photos into 7 categories: concrete/rubble, brick/ceramic, metal, wood, plastic, mixed C&D debris, e-waste, plus "unknown/other" so the model isn't forced to pick one
   - Each result shows the category, a confidence score, the model version, the photo and a timestamp
   - Reviewer actions: confirm, change category, unable to determine
   - Low-confidence results go to manual review automatically
   - Model versions are tracked, with precision, recall, F1 and a confusion matrix

3. **Air quality** (P11, P12)
   - A list of monitoring stations (simulated, since there are no devices)
   - PM2.5 and PM10 shown separately, with time, units and quality flags
   - Raw readings can't be changed; corrections are kept separately
   - Stale stations are visibly marked
   - All readings labelled "simulated demo feed"
   - Thresholds tied to a stated standard, and configurable
   - Charts of the latest reading and the recent trend

4. **Dust-control equipment in 3D** (P14, P17)
   - Sprinklers, misting cannons and other equipment appear as 3D models at their locations
   - A coordinator switches equipment on or off; the 3D view shows it running or stopped
   - The system can suggest switching equipment on where dust is high; a person decides

5. **3D digital twin** (P05, P17)
   - A 3D view of a Hyderabad study area with buildings and roads
   - Simple markers for debris reports, monitoring stations, facilities, equipment and vehicles, each linked to its real record
   - Orbit, pan and zoom with limits; fit to selected; reset camera
   - Click or tap to select; labels on hover and keyboard focus; a selection halo
   - Layer toggles, filters (status, material, time, risk), a time filter, clustering of overlapping markers
   - A legend saying whether data is reported, estimated or simulated
   - A pollution overlay
   - A 2D map and list that give the same access to records
   - Clear screens for loading, no data and 3D not available

6. **Maps and location** (P03, P06)
   - Find nearby facilities, filter within an area, rank by distance
   - Location accuracy is kept, and manually placed points are marked as such

7. **Material passport and traceability** (P07)
   - Each material batch has a unique ID and a QR code that links to its record (no private data in the QR)
   - The passport records source, category, quantity, condition, photos, owner, verification status, processor, history and final outcome
   - 13 lifecycle states from draft to closed, with rules for which moves are allowed
   - Full history; past states are never overwritten

8. **Material marketplace and matching** (P08)
   - Suppliers list batches with category, quantity, pickup location, availability window and photos
   - Recyclers publish accepted categories, service area, capacity and batch size limits
   - Matching filters by hard requirements first, then ranks by distance, capacity, availability and verification
   - Each suggested match explains why
   - E-waste is routed separately from C&D material
   - A person confirms a match before it is accepted

9. **Facility and service-provider directory** (P06)
   - Types: C&D processor, metal recycler, wood recovery, e-waste, transporter, dust-control provider
   - Each facility lists accepted materials, capacity, hours, verification status, data source and when it was last verified
   - Admins verify, update or deactivate facilities

10. **Dust hotspots and risk** (P13)
    - A risk band with an explanation of what drove it
    - Inputs: PM readings, station freshness, debris volume, site activity, weather, repeat complaints
    - Missing data shows "insufficient data", never zero
    - Each score records its version, time window and data sources

11. **Forecasting** (later; P13 risk band serves as the outlook)
    - Start with a simple baseline (next reading equals the last) and compare anything smarter against it

12. **Dust-control recommendation** (P14)
    - A catalogue of equipment: sprinklers, misting, wheel wash, covered transport, containment, road cleaning, filtration
    - Recommendations based on severity, distance, availability, capability and constraints
    - Explains its reasoning and shows alternatives; a coordinator makes the final choice
    - Intervention records: equipment, operator, times, action, evidence, reviewer
    - Before/after air-quality comparison, with the time windows and other possible factors shown

13. **Allocation and routes** (P15)
    - Suggest the nearest available equipment or facility
    - Route suggestions, with straight-line distance labelled as not road distance
    - Suggestions are kept separate from actual dispatch, and manual overrides are recorded

14. **Incidents and tasks** (P09)
    - Incidents and tasks are separate and can be linked many-to-many
    - Task statuses: proposed → approved → assigned → accepted → in progress (↔ blocked) → completed → verified, or cancelled
    - A task counts as verified only after a different person checks it
    - In-app notifications, with no private details in previews

15. **Analytics and impact** (P10)
    - KPIs: reports, triage time, tasks, station uptime, quality flags, verified matches
    - Material counted separately at each stage: listed, collected, received, processed, reused/recycled
    - No mixing of units without a stated conversion
    - Estimated environmental benefits show the factor used, its source and the uncertainty
    - Filters by date, area, category and status
    - Simulated data is labelled in charts and exports

16. **Administration and security** (P02, P18)
    - Demo accounts for 7 roles: coordinator, site manager, contractor, recycler, field operator, analyst, resident
    - Permissions enforced on the server, not just hidden in the screen
    - User and role management, reference data, configuration
    - Audit logs for sensitive changes
    - Safe passwords, rate limiting, upload checks, private photo links
    - Data retention, and workflows for corrections and disputes

17. **Navigation** (P01 shell, then each feature page; P19)
    - Pages: Overview, 3D Twin, Incidents, Air Quality, Materials, Facilities, Operations, Analytics, Administration
    - Every record has its own page with a stable link
    - Works on desktop and mobile
    - Dark operations-console theme, with colour always paired with an icon and text

18. **Accessibility and performance** (each step, finished in P19)
    - Full keyboard use, visible focus, screen-reader summaries for charts, reduced motion
    - The 3D view stays smooth with many markers
    - A status indicator showing whether external services are up

19. **Waste inspection reports** (P16)
    - Inspectors file reports with findings and photos, linked to an incident or facility, and can export them

20. **Chat and voice** (P20, P21)
    - A chatbot that answers how-to questions, shows the user's own report status and drafts a report for the user to confirm
    - Speak to the app and hear the reply; report by phone call
    - English, Hindi and Telugu

21. **Delivery** (P01, P19)
    - One command to run it locally, with demo data and a reset
    - README, API docs and a demo walkthrough for judges
    - Automated tests, including one for the whole core flow
