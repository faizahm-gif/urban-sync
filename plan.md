# Urban Sync: build plan

A web platform that takes a report of dumped debris or dust, classifies it from a photo, gets a person to verify it, shows it on a map and 3D twin of a Hyderabad area, routes the material to a recovery facility, and tracks the cleanup to completion. Source requirements: `question.md`.

## 1. The problem and the answer

| Problem | What the platform does |
|---|---|
| Debris and dust go unreported or untracked | Photo and location intake, status workflow, audit log |
| Useful material and e-waste are dumped or mixed | AI classification with human review, material passport, matching to recyclers |
| Dust control equipment is not sent where needed | Sensors, risk score, equipment recommendation, before/after comparison |
| No shared view across parties | Role-based dashboard, heatmap, 3D twin, analytics |

The core flow is the MVP and gets built first:

`create incident → upload media → AI classify → human verify → show in 3D → create material batch → match facility → create task → record completion → update analytics`

## 2. Decisions

The tech stack, shared names, team split and working rules are in `AGENTS.md`. In short: Flutter app, Serverpod backend, PostgreSQL with PostGIS, a private Python AI service with open-source models, a React Three Fiber viewer for 3D, and Gnani for voice.

### How unclear items are read

| In the brief | Read as |
|---|---|
| RBAC for civilian and GHMC employee, and also 7 roles | Three account types. Civilian: resident. GHMC: coordinator, site manager, field operator, analyst. Partner: contractor, recycler. `admin` is an extra permission on a GHMC account, because none of the 7 roles manages users. |
| Image detection | Classify the whole photo into a category. No bounding boxes. |
| Material recovery (filtration system) | Processing steps recorded at a recovery facility (screening, magnetic separation), plus filtration units in the dust equipment catalogue. |
| Connection to dust control equipment | A virtual 3D model and status record. No command is sent to real machines. |
| AQI measurement | PM2.5 and PM10 sub-indices, labelled as such. See section 5. |

## 3. Core data and rules

Get these right first. Most screens are views of them.

**Entities:** User, Role, Incident, Media, Classification, ModelVersion, Task, IncidentTask (many to many), MaterialBatch, BatchEvent, Facility, Match, Device, Reading, ReadingCorrection, Threshold, RiskScore, Equipment, Intervention, Inspection, Notification, AuditLog.

**Every location** stores latitude and longitude (EPSG:4326), accuracy in metres, and `source` (`deviceGps` or `manualPin`; a phone report has no location until staff place a pin).

**Status changes** go through one function per entity that reads a transition table, checks the role, and writes the history row in the same database transaction. Nothing updates a status column directly.

**Incident**
- Main path: submitted → triaged → underReview → assigned → actionInProgress → resolved → closed
- submitted, triaged, underReview → rejected or duplicate → closed
- actionInProgress → assigned (reassign). resolved → actionInProgress (reopen or dispute).

**Task**
- Main path: proposed → approved → assigned → accepted → inProgress → completed → verified
- inProgress ↔ blocked. completed → inProgress if the reviewer rejects it.
- Any state before verified → cancelled.

**Material batch** (the brief asks for 13 states but does not name them, so this is a proposal)

draft → submitted → verified → listed → matched → accepted → collectionScheduled → inTransit → received → processing → processed → outcomeRecorded → closed

- `closed` carries an outcome: reused, recycled, disposed, rejected or withdrawn.
- A declined match returns to listed.
- Any state before inTransit can be withdrawn to closed. A failed verification or a refused delivery closes as rejected.

**Readings** are append-only. A database trigger blocks update and delete. Corrections go in `ReadingCorrection`. A unique key on `(deviceId, sequenceNumber)` makes resends harmless.

**E-waste** is filtered to e-waste facilities only, as a hard rule in matching.

## 4. AI classification

**Categories:** concrete/rubble, brick/ceramic, metal, wood, plastic, mixed C&D debris, e-waste, and unknown/other.

- Each result stores the class, confidence, model version, image reference and timestamp.
- Below a configurable confidence threshold the result goes to manual review. Set the threshold from validation data.
- The reviewer can confirm, change, or mark "unable to determine". Only a reviewed result can create a material batch.
- The evaluation script reports precision, recall, F1 and a confusion matrix per model version.

**Data is the biggest risk in this project.**

| Source | Covers | Licence |
|---|---|---|
| [CODD](https://data.mendeley.com/datasets/wds85kt64j) | 10 C&D classes including brick, concrete, wood, plastic | CC BY 4.0 |
| [C&D detection set](https://data.mendeley.com/datasets/24d45pf8wm) | Concrete, brick, tile only | CC BY 4.0 |

- Neither is known to cover e-waste or general metal well. Those need another licensed dataset or our own photos.
- Both are annotated for object detection, so crop the labelled boxes to make classification images.
- Crops from one photo must stay on the same side of the train/test split.
- The test set should include real street photos taken by the team. Scores on dataset crops alone will overstate real performance.

## 5. Air quality and risk

**Thresholds** follow the CPCB National AQI, using 24-hour averages in µg/m³.

| Band | AQI | PM2.5 | PM10 |
|---|---|---|---|
| Good | 0–50 | 0–30 | 0–50 |
| Satisfactory | 51–100 | 31–60 | 51–100 |
| Moderately polluted | 101–200 | 61–90 | 101–250 |
| Poor | 201–300 | 91–120 | 251–350 |
| Very poor | 301–400 | 121–250 | 351–430 |
| Severe | 401–500 | above 250 | above 430 |

- An official AQI needs at least three pollutants, one of them PM2.5 or PM10. With only particulate sensors, show "PM2.5 sub-index" and "PM10 sub-index", never "AQI".
- A sub-index needs at least 16 hours of data. Below that show "insufficient data". A live reading is shown as a raw value.
- Source for these values: a [third-party copy of the CPCB explainer](https://app.cpcbccr.com/ccr_docs/How_AQI_Calculated.pdf). Check them against CPCB's own document before the demo.

**Risk band** is rule-based. Inputs are PM readings, sensor freshness, debris volume, site activity, weather and repeat complaints. A missing required input gives "insufficient data", not zero. Each score stores its version, time window, sources and the factors that drove it.

**Data labels** on every reading and chart: `simulated demo feed`, `test sensor` or `live device feed`.

## 6. Build order

Each step is one pull request that ends in something you can run and check. "Needs" lists what must land first.

### Stage A: the core flow (MVP)

| ID | Build | Needs | Done when |
|---|---|---|---|
| P01 | Repo scaffold, Docker Compose, database, migrations, CI, seed and reset scripts | none | One command starts the app and loads demo data |
| P02 | Login, account types, roles, server-side permissions, rate limiting, audit log | P01 | Each role is refused what it should not do, tested at the API |
| P03 | Incident report with photo, location and description; status workflow; 2D map and list | P02 | A resident reports, staff move it through statuses, history shows who and why |
| P04 | Classification v0, review screen, category suggestion, evaluation script | P03 | A photo gets a class and confidence, low confidence lands in review, metrics print |
| P05 | 3D twin of the study area with incident markers, selection, camera controls, fallback | P03 | Clicking a marker opens its real record; without WebGL the list works |
| P06 | Facility directory with verification, seed data, nearby and distance queries | P02 | Facilities near an incident are ranked by distance |
| P07 | Material batch, passport page, QR code, 13 states, processing steps | P04 | A verified classification becomes a batch with a scannable record |
| P08 | Rule-based matching with explanation and human confirmation | P06, P07 | A batch shows ranked facilities with reasons; e-waste only reaches e-waste facilities |
| P09 | Tasks linked to incidents, completion evidence, verification, in-app notifications | P03 | A task goes from proposed to verified by a different user |
| P10 | Analytics for reports, triage time, tasks and material by stage | P08, P09 | Finishing the core flow changes the numbers |

**MVP gate:** an automated end-to-end test runs the whole core flow from a fresh database. Do not start stage B until it passes.

### Stage B: monitoring and response

| ID | Build | Needs | Done when |
|---|---|---|---|
| P11 | Device registry, readings, corrections, quality flags, repeatable simulator | P02 | Simulated PM data arrives, labelled as simulated |
| P12 | Device credentials, HTTPS and MQTT ingestion, validation, duplicate detection; optional ESP32 firmware | P11 | Bad payloads are rejected with a logged reason; a resend adds nothing |
| P13 | Air quality dashboard, thresholds, trends, stale station markers | P11 | A stopped device turns visibly stale |
| P14 | Heatmap of dumping and dust, hotspot risk bands | P03, P13 | Each hotspot explains its band |
| P15 | Equipment catalogue, recommendation with alternatives, interventions, before/after comparison | P09, P14 | A coordinator picks a recommendation and sees readings before and after |

### Stage C: operations and finish

| ID | Build | Needs | Done when |
|---|---|---|---|
| P16 | Resource and facility capacity allocation, route suggestions, manual override | P08, P15 | Nearest available resource is proposed; distance is labelled straight-line |
| P17 | Waste inspection reports with findings, photos and export | P03, P09 | An inspector files a report linked to an incident or facility and exports it |
| P18 | Full 3D: all markers, layers, filters, timeline, clusters, legend, pollution overlay, equipment models | P05, P07, P14, P15 | Every filter changes both the 3D view and the list |
| P19 | User and role management, reference data, retention, dispute and correction workflow | P10 | An admin changes a role and the audit log records it |
| P20 | Accessibility, performance, data source status, README, API docs, demo walkthrough | all above | The walkthrough runs from a clean machine |

### Assistants

| ID | Build | Needs | Done when |
|---|---|---|---|
| P22 | Small chatbot: help, own report status, report drafts | P03, P04 | A user confirms a drafted report; it cannot read another user's data |
| P23 | Gnani voice: in-app speech first, phone agent second | P22 | A spoken request gets a spoken reply; a phone call creates a draft incident |

**Later:** P21 forecasting. Start with "next reading equals the last one", split by time, and keep a model only if it beats that.

### If time runs short

- Stop after stage A for a complete, demonstrable story.
- Next add P11, P13 and P14 for the dust and heatmap half of the problem.
- Cut first: P21, ESP32 firmware, MQTT, route suggestions, timeline and clustering.

### Working in parallel

See `AGENTS.md` sections 8 and 9.

## 7. Verification

Every pull request needs all three:

1. **Tests:** unit and integration tests for the rules it adds, especially transitions and permissions.
2. **Live check:** run the app in a browser and do the "Done when" action.
3. **Speed check:** measure and record. These targets are proposals with no baseline yet.

| What | Target on a demo laptop with seed data |
|---|---|
| Ordinary API request | 95% under 300 ms |
| Classification of one image | under 5 s on CPU |
| 3D view with 500 markers | at least 30 frames per second |
| First page load | under 3 s |

Security checks from P02 onward: password hashing, permission tests per endpoint, upload size, type and file signature checks, signed media URLs, no private data in QR codes or notification previews.

## 8. Coverage of the brief

| Brief section | Steps |
|---|---|
| 1 Incident intake | P03 |
| 2 AI classification | P04 |
| 3 Air quality | P11, P13 |
| 4 IoT ingestion | P11, P12 |
| 5 3D twin | P05, P18 |
| 6 Geospatial | P03, P06 |
| 7 Material passport | P07 |
| 8 Marketplace and matching | P08 |
| 9 Facility directory | P06 |
| 10 Risk intelligence | P14 |
| 11 Forecasting | P14 (rule-based outlook), P21 |
| 12 Dust control recommendation | P15 |
| 13 Allocation and routes | P16 |
| 14 Incidents and tasks | P09 |
| 15 Analytics | P10 |
| 16 Administration and security | P02, P19 |
| 17 Navigation | P01 shell, then each feature page; P20 |
| 18 Accessibility and performance | Each step, finished in P20 |
| 19 Developer features | P01, P20 |
| Waste inspection reports | P17 |
| Chatbot and voice agent | P22, P23 |
| Smart recovery facility allocation | P08, P16 |

## 9. Questions to settle

1. When is the deadline, and how many people are building? This decides how far past stage A to plan.
2. Which Hyderabad area is the study area? Suggestion: around Jeedimetla, where GHMC has a C&D recycling plant.
3. Is the reading of "material recovery (filtration system)" in section 2 right?
4. Do you have an ESP32 and particulate sensor, or is the demo simulator only?

Seed facilities can start from the GHMC C&D plants at [Jeedimetla and Fathullaguda](https://telanganatoday.com/ghmc-pushes-full-capacity-processing-at-fathullaguda-cd-plant). Mark them unverified until someone confirms location, hours and capacity.
