# Urban Sync

Urban Sync is a web platform for Hyderabad that reduces urban dust and pollution through better recovery of construction and demolition (C&D) waste.

Residents and GHMC staff report debris with a photo. An AI model suggests a waste category, and a person checks it. Each report appears on a map and a 3D view of the city, its material is matched to a recycling or recovery centre, and the cleanup is tracked until it is done. Coordinators can switch virtual dust-control equipment, such as sprinklers and misting cannons, on and off, and the 3D view shows it running.

There is no IoT hardware. Equipment exists only as records and 3D models, and any reading that does not come from a live source is labelled `simulated`.

**Live demo:** https://urban-sync-demo.serverpod.space/

## Features

| Area | What it does |
|---|---|
| Accounts and roles | Three account types: civilian (resident), GHMC staff (sanitary inspector, coordinator, site manager, field operator, analyst) and partner (contractor, recycler). Civilian accounts are active at once. GHMC and partner accounts wait for an admin to approve them. The backend checks every permission. |
| Waste reports | Report debris with a photo, description and location (from the device GPS or a pin on the map). Each report moves through a status workflow, and every change records who made it, when and why. |
| AI waste detection | A YOLOv11 detector finds bricks, concrete, plastic, metal reinforcement and timber in a photo and suggests one category with a confidence score. Low-confidence results go to manual review. The **Vision Model** page lets you try it on your own photo. |
| Interactive map | A 2D map of reported dumping, live air quality from six Hyderabad stations (via WAQI, on the US EPA AQI scale) and an estimated heatmap between them. |
| 3D visuals | A 3D view of the study area with report markers and dust-control equipment. Switching equipment on plays its animation (water spray, mist). |
| Recycling and recovery | Directs material to suitable recycling and recovery centres and follows it from pickup to its final outcome. |
| Dashboard | Tracks reported incidents, inspections and monitoring records. |

The full requirements, the build plan and which parts are finished are in [AGENTS.md](AGENTS.md). Some pages are still placeholders marked "coming soon".

## How to use it

1. Open the app and select **Sign up**. Choose an account type and enter your email. A sign-up code is sent to you. In local development the code appears on screen instead.
2. To report debris, open **Report**, add a photo, allow location access or place a pin on the map, and describe what you see.
3. Follow your reports on the **Dashboard**. Select a report to open its own page with its status history.
4. Open **Interactive map** to see reports and air quality across the city, and **3D visuals** to see the study area in 3D.
5. Open **Vision Model** to upload a photo and see what the detector finds. Nothing is stored.
6. GHMC staff and partners can act on reports after an admin approves their accounts.

## Project layout

```
frontend/   React 19 + TypeScript + Vite app (map, 3D view, pages)
backend/    Node.js 22 + Express API; SQL migrations in src/db/migrations/
model/      Python AI service (FastAPI) and the YOLOv11 waste detector
supabase/   Local Supabase configuration (Postgres with PostGIS, auth, storage)
mobile/     Flutter shell that loads the web app on Android and iOS
docs/       Plans and notes
```

## Run it locally

### Prerequisites

- Node.js 22 or later
- Docker Desktop (the local Supabase stack runs in Docker)
- Python 3.11 (only for AI waste detection)
- A free WAQI token from <https://aqicn.org/data-platform/token/> (only for live air quality)

### 1. Start the database

From the repository root:

```sh
npx supabase start
npx supabase status
```

The `status` command prints the API URL, the anon key, the service role key and the database URL. You need them in the next step.

### 2. Start the backend

```sh
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

- Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` from `npx supabase status`.
- Set `WAQI_TOKEN` to your WAQI token.
- Keep `AUTH_DEMO_CODES=true` so sign-up codes show on screen.

Apply the database schema and start the API:

```sh
npm run db:migrate
npm run dev
```

The API listens on <http://localhost:4000/api>. If a variable is missing, the server still starts and the routes that need it answer `503`. The console says which variable is missing.

### 3. Start the frontend

In a second terminal:

```sh
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open the address that Vite prints, usually <http://localhost:5173>. The dev server forwards `/api` requests to the backend through `API_PROXY_TARGET` in `frontend/.env`.

### 4. Start the AI service (optional)

Waste detection needs the detector weights. Download `YOLOv11l.pt` from [Zenodo record 17447590](https://zenodo.org/records/17447590) and save it as `model/weights/YOLOv11l.pt`. The weights are not in git.

In a third terminal:

```sh
cd model
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt    # macOS or Linux: .venv/bin/python
.venv/Scripts/python -m uvicorn app.main:app --port 8000
```

Make sure `AI_SERVICE_URL=http://localhost:8000` is set in `backend/.env`, then restart the backend. Without the AI service, reports still save, and their classification waits for manual review.

### 5. Make the first admin

GHMC and partner accounts need an admin to approve them. Sign up with a GHMC account in the app, then run:

```sh
cd backend
npm run make-admin -- you@example.com
```

## Tests and checks

```sh
cd backend  && npm run typecheck && npm test
cd frontend && npm run lint && npm run typecheck && npm test
cd model    && .venv/Scripts/python -m pip install -r requirements-dev.txt && .venv/Scripts/ruff check && .venv/Scripts/pytest
```

## Models and licences

| Component | Licence |
|---|---|
| YOLOv11-L C&D waste detector ([Zenodo 17447590](https://zenodo.org/records/17447590)) | CC BY 4.0 |
| Ultralytics runtime | AGPL-3.0 |

Details, including how the detector's classes map to waste categories, are in [model/MODELS.md](model/MODELS.md).

## Contributing

Read [AGENTS.md](AGENTS.md) before you change anything. It holds the shared names, rules and build order. Branch from `main` as `<yourName>/<stepId>-<short-name>` and open one pull request per build step.
