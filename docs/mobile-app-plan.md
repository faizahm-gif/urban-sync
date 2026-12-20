# Mobile app plan: Flutter + Serverpod, static demo, no database, no login

Status: proposal. Nothing in this file has been built yet.

This plan turns Urban Sync into a Flutter app on your phone, backed by a Serverpod server. The server has no database and no sign-up or login. It serves fixed demo data from code, so the app works the same way every time it starts.

---

## 1. What "static" means here

| Keep | Drop for the static build |
|---|---|
| The core flow as far as it can run with fixed data: report, map, list, status, analytics | Postgres and PostGIS (`backend/src/db/`, `DATABASE_URL`) |
| Simulated air quality, labelled `simulated` | Supabase Auth and sign-up codes (`backend/src/account/`, `auth-provider.ts`, `profile-store.ts`) |
| Recovery and recycling lists, from seed data | Sessions, cookies and roles (`session.ts`, `roles.ts`, `RequireSignIn`) |
| Dust-control equipment on and off, shown in the 3D view | Photo storage in Supabase (`media-storage.ts`) |
| Waste category suggestion, if the AI service is hosted | Chat and voice (need Ollama and Gnani), which stay out of scope |

Consequences you should accept before starting:

- **No login means no identity.** Anyone who has the server URL can create reports and switch equipment on. That is fine for a demo, and it is not fine for real use. Do not put real personal data in it.
- **Data resets when the server restarts.** Reports added on the phone exist only in server memory until the next restart. The seed data comes back each time.
- **Photos stay on the phone.** Serverpod's default file storage limit is small (the old plan noted 512 KiB), so the server keeps report metadata only. Photos are shown from the device's own storage.

---

## 2. Decisions to make first

| # | Decision | Recommendation | Why |
|---|---|---|---|
| D1 | Does the Flutter app replace the React app, or sit beside it? | Sit beside it. Keep `frontend/` working for the web. | Replacing it means rebuilding the 3D twin, the WebGPU ocean and the map in Flutter at once. |
| D2 | Which phone platforms? | Android first | You can build an Android APK on Windows. iOS needs a Mac and an Apple developer account. |
| D3 | How is the 3D twin shown on the phone? | Phase 1: a WebView that opens the existing React twin page. Later: native 3D. | The twin is three.js React code. A native port is a large separate job. |
| D4 | Is the AI classifier needed in the static build? | No in Phase 1. The reporter picks a category. Later, host the Python AI service. | YOLO needs a CPU host and a Python runtime, so it is an extra server, not a database. |
| D5 | Where is the server hosted? | Any Docker host (Render, Fly.io, Cloud Run or a VPS). | No database to pay for. Serverpod's cloud docs assume a Postgres database. |
| D6 | Serverpod version | Use the current Serverpod 3/4 release on pub.dev. The old plan named 4.2. | Check the version you install and pin it in the server's `pubspec.yaml`. |

Confirm D1 to D5 before Phase 1. The rest of this plan assumes these recommendations.

---

## 3. Architecture

```
Flutter app (Android, later iOS)
   │  generated Serverpod client (HTTPS)
   ▼
Serverpod server (Dart), no database
   ├── endpoints return seed data and in-memory reports
   ├── WAQI fetch (optional): server-side, token kept in server config, 12-minute cache
   └── AI service (optional, Phase 4): HTTP call to the Python detector
```

- The Flutter app talks only to the Serverpod server. It has no API keys.
- The server reads only from memory and from the seed file. It never talks to a database.
- Each rule in AGENTS.md section 7 still applies to in-memory data: status changes go through one service function that checks the transition table, and readings are append-only.

---

## 4. Feature mapping: what each piece becomes

| Feature (AGENTS.md section) | Current code | Static mobile version |
|---|---|---|
| Report intake (18.1) | `backend/src/incident/incident-routes.ts`, `incident-schema.ts`, `frontend/src/features/incident/WasteReportForm.tsx` | Flutter form: category, description, location (GPS with permission, or a pin on the map), photo kept on the phone. Endpoint `createIncident` saves into memory. |
| Status workflow (18.1) | `incident-transitions.ts` | Same transition table, in Dart, in the server's service. Endpoint `changeStatus` writes a history entry in memory. |
| Map and heatmap (5, 13) | `frontend/src/features/map/` (MapLibre, `aqi-heatmap.ts`) | `flutter_map` with OpenStreetMap tiles. Heat cells are computed on the phone from the readings the server returns. |
| Air quality (9) | `backend/src/station/aqi-service.ts`, `stations.ts`, `frontend/src/features/map/air-quality.ts` | Phase 1: server returns the simulated readings from a fixed seed. Labels say "simulated demo feed". Phase 3 (optional): server calls WAQI with the token from its config. |
| Dashboard and analytics (15) | `backend/src/analytics/analytics-routes.ts`, `frontend/src/features/analytics/` | Counts computed in the server from the in-memory reports and seed data. Every chart shows its data source. |
| 3D twin (5, 17) | `frontend/src/features/twin/` (React Three Fiber). Seed data: `mock/simulatedScene.ts` | Phase 1: WebView to the hosted React twin page. Equipment on/off state comes from the Serverpod server. |
| Dust-control equipment (4, 12) | Not built in the backend yet. Fixture in `simulatedScene.ts` | Server endpoint `setEquipmentState` keeps the on/off state in memory. The app sends the change and the twin reads it back. |
| Recovery and recycling (8, 9) | `frontend/src/features/batch/`, `frontend/src/features/match/` | Static lists from seed data. Mark Jeedimetla and Fathullaguda as unverified, as AGENTS.md section 17 says. |
| AI category suggestion (8) | `backend/src/classification/ai-client.ts`, `model/app/main.py` | Phase 1: manual category. Phase 4: server calls the hosted AI service, and a person still confirms. |
| Auth, roles, sessions (16) | `backend/src/account/`, `frontend/src/features/account/` | Removed. Show a plain "Reporter name" field, stored on the phone only. |
| Chat, voice (20, 21) | `frontend/src/features/chat/`, `backend/src/` chat and voice routes | Out of scope for the static build. |

The seed data already exists: `frontend/src/features/twin/mock/simulatedScene.ts`. It holds incidents, facilities, sensors, risk zones and equipment, all labelled `simulated`. Port it into a Dart file on the server, for example `server/lib/src/core/demo/demo_data.dart`. The old Flutter commit used that same path (commit `4c5ad81`), so you can copy ideas from it.

---

## 5. Phases

Each phase ends in something you can run and check, as AGENTS.md section 12 asks.

### Phase 0: prepare the machine (about half a day)

- Install the Flutter SDK, the Android SDK and Android Studio (for the emulator and `adb`).
- Install Dart and the Serverpod CLI: `dart pub global activate serverpod_cli`. Check the current command names in the Serverpod docs.
- Install Docker Desktop. The Serverpod server has a Dockerfile, and Phase 3 uses it.
- Done when `flutter doctor` shows no blocking problems for Android, and `serverpod version` runs.

### Phase 1: a Serverpod server with no database

1. Create the project with `serverpod create urban_sync`. It makes three packages: `urban_sync_server`, `urban_sync_client` (generated) and `urban_sync_flutter`.
2. Remove the database section from every run-mode file in `config/` (`development.yaml`, `staging.yaml`, `production.yaml`). Serverpod needs the same choice in every run mode. If one run mode has a database and another does not, `serverpod generate` fails.
3. Do not use the `table:` key in any `.spy.yaml` model file. Those models are plain data classes. Serverpod creates no migrations for them.
4. Remove the Serverpod auth module from `server/pubspec.yaml` and from the server startup code. It needs a database.
5. Add the endpoints, one file per feature, following AGENTS.md section 5:
   - `incident_endpoint.dart`: `listIncidents`, `getIncident`, `createIncident`, `changeStatus`
   - `station_endpoint.dart`: `listStations`, `getReadings`
   - `analytics_endpoint.dart`: `summary`
   - `equipment_endpoint.dart`: `listEquipment`, `setEquipmentState`
   - `facility_endpoint.dart`: `listFacilities`
6. Keep the data in a service class, for example `IncidentStore`, that holds a list in memory. Seed it at startup from `demo_data.dart`.
7. Put the transition table in one Dart file, copied from `backend/src/incident/incident-transitions.ts`. Write a test for each allowed and refused move.
8. Run `serverpod generate`, then `serverpod start` for local development.

**Done when:** `curl` returns the seeded incidents, a new report appears in the list after you post it, and a restart brings the seed back. Each `.spy.yaml` model uses the names in AGENTS.md section 6.

**Verify the no-database claim first.** The Serverpod docs describe a database-less server only in part, and the deployment guides assume Postgres. Make this spike the first thing you run, before any other work.

### Phase 2: the Flutter app (Android first)

Screens, in this order:

1. **Overview**: the counts from `summary`, and a banner that says the data is simulated.
2. **Map**: `flutter_map`, with incident, facility and station markers. Tap a marker to open its record page.
3. **Reports**: a list, a new-report form (category, description, GPS or map pin, photo from the phone), and a detail page with its status history.
4. **Air quality**: the simulated readings for each station, with PM2.5 and PM10 shown as sub-indices (never as "AQI" in the simulated feed), the time of each reading, and a stale-station marker.
5. **3D twin**: a WebView that opens the hosted React twin, passing the server URL. Phase 1 ends here. Native 3D is a later decision.
6. **Recovery and recycling**: static lists from seed data.
7. **About and contact**: static text copied from the React pages.

Coding rules from AGENTS.md still apply:

- Components hold no business rules. Rules live in the server.
- Every screen has loading, empty, error and content states.
- Colours and type come from one theme file, not from inline values.
- Status and risk show a colour together with an icon and a text label.
- Personal data stays out of notifications and logs.

**Watch the coordinate order.** GeoJSON and the API use `[longitude, latitude]`. The `latlong2` package and `flutter_map` use `LatLng(latitude, longitude)`. Swapping the two puts Hyderabad in the Indian Ocean (AGENTS.md section 16). Write one test that checks a known point in Jeedimetla lands on the map at the right place.

**Done when:** on an Android emulator and on a physical phone, you can create a report, see it on the map and in the list, change its status, and see the dashboard counts change.

### Phase 3: deploy the server

1. Build the server image with the Dockerfile that Serverpod generates. Test it locally first: `docker build` then `docker run`.
2. Deploy to a Docker host. Choose one of: Render, Fly.io, Google Cloud Run or a small VPS. Set the port and the public URL in the environment. Do not commit secrets. Serverpod keeps its own secrets in `config/passwords.yaml`, which stays out of git (AGENTS.md section 6).
3. Serve it over HTTPS. Android blocks plain HTTP by default.
4. Check the health endpoint and one list endpoint from your laptop with `curl`.

**Done when:** the public URL answers the same `curl` calls you ran locally.

Note: the in-memory data resets on every redeploy. That is expected for the static build.

### Phase 4: build and install on your phone

1. Point the app at the deployed URL. Put the URL in one config file, not in each screen.
2. Build: `flutter build apk --release`.
3. Copy the APK to your phone, allow installs from that source, and install it.
4. Check the list below on the phone, with mobile data on, not Wi-Fi only.

On-phone checklist:

- [ ] The app opens and shows the simulated-data banner.
- [ ] The map loads its tiles and shows the seeded markers.
- [ ] A report made on the phone appears in the list.
- [ ] A status change shows in the history.
- [ ] The dashboard counts change after a new report.
- [ ] The 3D view loads, and the equipment switch changes what it shows.
- [ ] Turning off Wi-Fi shows the "can't reach the server" message, not a crash.

iOS: this needs a Mac, Xcode and an Apple developer account, then TestFlight. Plan it as a separate step.

### Phase 5 (optional, after the demo)

- Host the Python AI service on a Docker host. The Serverpod server calls it for category suggestions, and a person confirms each one. Record the model in `model/MODELS.md` first (AGENTS.md section 3).
- Turn on live WAQI readings. The token stays in the server's config. The 12-minute cache from `aqi-service.ts` carries over.
- Replace the WebView twin with a native 3D view.

---

## 6. Changes to project documents

Changing the stack is a change to AGENTS.md. Its opening paragraph says the guide changes in the same pull request as the code.

- AGENTS.md section 3 (Tech stack): add Flutter and Serverpod, and mark the static build's gaps.
- Section 4 (How the parts connect): add the Flutter app and the Serverpod server.
- Section 5 (Codebase layout): add `mobile/` (or the name you choose) and `server/`.
- Section 6 (Shared contract): the Serverpod models must match these names. If a name changes, change it here first.
- Section 14 (Team): add an owner for the mobile app.
- Section 16 (Check before relying on these): add the Serverpod no-database note.

Do this in the same pull request as Phase 1.

---

## 7. Verification

Per AGENTS.md section 13, each phase needs:

1. **Tests**: the transition table and the endpoint rules, tested on the server. Widget tests for the report form and the map screen.
2. **Live check**: run the app on an emulator and on the phone, and do the "done when" action.
3. **Speed check**: measure and record. Targets from AGENTS.md: an ordinary API call under 300 ms at the 95th percentile, and first screen under 3 s. These targets are proposals. Measure your deployed server on mobile data, not only on your laptop.

---

## 8. Risks

| Risk | What to do |
|---|---|
| Serverpod without a database is not clearly documented. | Phase 1 is a spike. If it fails, fall back to a Serverpod server with an in-memory store and no Serverpod features that need a database. Decide before Phase 2. |
| Anyone with the URL can change data. | Keep the URL private, use demo data only, and say so on the screen. Add a shared access code later if needed, but that is not a login. |
| Data is lost on every restart. | Expected for a static demo. Say so in the demo script. |
| The 3D twin in a WebView may be slow on older phones. | Test on your phone early. If slow, lower the marker count or fall back to the list view (AGENTS.md section 10). |
| OpenStreetMap tile and geocoding services have usage limits. | Use the tile server for the demo only, send a clear app name in the request header (not personal details), and keep requests to a low rate. Consider a hosted tile provider for a public demo. |
| Phone reports have no GPS. | Save them without a location, mark them, and let staff place a pin (AGENTS.md section 4). |

---

## 9. Questions to answer before Phase 1

1. Do you need iOS, or is Android enough for now?
2. Should the Flutter app replace the React app, or sit beside it? (Recommended: beside.)
3. Is the 3D twin required in the first demo, or can the first version show only the map and list?
4. Who will host the server, and on which service?
5. Is the AI category suggestion required for the demo? If yes, plan a Docker host for the Python service from the start.
6. What is the deadline? This decides whether Phase 5 is in scope.
