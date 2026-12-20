# Yugmora Hackathon — Serverpod Setup, Build & Deployment Guide

Source of truth for setup, project structure, commands and rules. From project setup to a live deployment on Serverpod Cloud.

## Agent Rules (read first)

- The project is created with **Serverpod App Studio** (or `serverpod create`) and is **already running**. Do NOT install Flutter, Dart, any SDK, or the Serverpod CLI. Do NOT create a new project.
- Stack: **Flutter + Riverpod + Serverpod 4 + PostgreSQL**.
- **Never hand-edit generated code** (`lib/src/generated/` in server, `lib/src/protocol/` in client).
- **Never put API keys/tokens/secrets in code, prompts or Git** (including `config/passwords.yaml`).
- Build **one feature at a time**: `.spy.yaml` model → endpoint with server-side authorization → DB migration → regenerate client → Riverpod provider (loading/success/error states) → Flutter screen. Explain changed files, say how to test, then **stop and wait**.
- MVP must fit a **3-minute demo**, at most 4 features.
- Must use Serverpod meaningfully (save, share, sync or serve data) and **deploy to Serverpod Cloud (mandatory)**.

## 1. Quick Start

1. Download App Studio: https://serverpod.dev/appstudio (sets up Flutter automatically)
2. Create a project (name + folder). App, server and DB are up in minutes.
3. Code with an agent (Antigravity, Cursor, Claude Code, etc.) locally.
4. Deploy to Cloud (servers, DB, domains, certificates handled).
5. Publish: web app online; Android/iOS builds made in the cloud.

## 2. System Requirements

- Windows: 64-bit (x64).
- macOS: Apple silicon (M1+). Intel Macs unsupported by App Studio → use command-line route (section 5).
- 16 GB RAM recommended; reliable internet.
- Let App Studio install its bundled toolchain on first launch (do before the event).

## 3. Mandatory Before You Start

1. Install App Studio: https://serverpod.dev/appstudio
2. Claim Serverpod Cloud credits (30-day free trial): https://serverpod.dev/to/lighthouse-console
3. Gnani voice platform: https://app.gnani.ai/voice?utm_source=hackbriven&utm_medium=hackathon&utm_campaign=hackathon_dec2026
4. Join Discord: https://serverpod.dev/to/lighthouse-discord

## 4. The Three Challenges (pick one)

### 01 Here, Together
- **Idea:** Many phones, one shared experience in the same place.
- **Examples:** CrowdPulse (live poll/reaction wall), TogetherDraw (shared canvas), LiveQuiz Arena (host + join code + live leaderboard), CrowdQuest (team scavenger hunt).
- **Build with:** Flutter, Serverpod streams, PostgreSQL rooms.
- **Build:**
  - Join mechanism (decide in first hour): join code, QR, GPS radius, or same Wi-Fi. Code/QR is simplest for demos.
  - Rooms: PostgreSQL tables for rooms and participants, state `waiting` / `live` / `ended`.
  - Live updates: Serverpod streaming methods; also persist state so late joiners see current state.
  - Identity: anonymous join with nickname is enough.
  - Clean up room when the moment ends.
- **Demo:** 2+ devices (two phones, or phone + browser); host screen + player screen; visible change on all devices within ~1 second of an action.
- **Avoid:** a chat room in disguise; single-device demo; stored-but-not-live data requiring refresh.

### 02 Superpowers in Your Pocket
- **Idea:** Use phone senses: camera, mic, motion, GPS.
- **Examples:** PlantVision, ShakeQuest, SoundCanvas, RealityLens.
- **Build with:** camera, `sensors_plus`, `geolocator`, ML Kit, Serverpod.
- **Build:**
  - Pick one or two sensors and do them well.
  - Serverpod role: store results, share (leaderboard/map/gallery), process or serve data.
  - Use Serverpod file storage for photos/audio.
  - Test on a **real Android phone** early (emulators/browsers limit sensors).
  - Ask only for needed permissions; show a clear reason on screen first; store minimal data.
- **Demo:** live sensor input on a real phone → result appears in shared data; leaderboard/map/gallery with multi-user data; clear before/after.
- **Avoid:** five sensors badly; no backend use; unneeded permissions.

### 03 Hidden in Plain Sight
- **Idea:** Reveal stories/history of the place you stand in.
- **Examples:** MemoryMap, CampusChronicles, HeritageWalk, Echoes of India.
- **Build with:** Maps, `geolocator`, PostgreSQL, photo and audio storage.
- **Build:**
  - Places table: latitude, longitude, title, story, source.
  - Location trigger: geolocator distance check; story appears within a set radius. Also offer map browsing so the demo works anywhere.
  - Media via Serverpod file storage.
  - User-added stories (makes it a real community/DB).
  - Optional AI summarise/narrate — keep API keys on the server only.
  - Seed demo data near the venue.
- **Demo:** walk/simulate walking toward a place → story appears; add a story live → shows on map; sources shown for every story.
- **Avoid:** content without source or copied from copyrighted material; stories not tied to place; storing private details or exact locations of people.

## 5. Install Serverpod (only if not using App Studio)

Route A (easiest): App Studio → skip to section 6.

Route B: command line, in order:
1. Flutter 3.44.4+ (https://docs.flutter.dev/get-started/install). Check with `flutter --version`, `flutter doctor`; `flutter upgrade` if older.
2. Remove old CLI (only if installed the old way): `dart pub global deactivate serverpod_cli`
3. Install CLI: `dart install serverpod_cli`
4. Add Dart install folder to PATH:
   - macOS: `echo 'export PATH="$PATH:$HOME/Library/Application Support/Dart/install/bin"' >> ~/.zshrc`
   - Linux (bash): `echo 'export PATH="$PATH:$HOME/.local/state/Dart/install/bin"' >> ~/.bashrc`
   - Windows: add the folder shown by the install command to user `Path` in Environment Variables.
5. Open a new terminal.
6. Verify: `serverpod version` and `serverpod`

**Database:** pick ONE. Default = embedded PostgreSQL (no setup). Optionally own PostgreSQL 16+ via server config. Never both. macOS: `brew install postgresql@16` and `brew services start postgresql@16`.

Extras: Serverpod VS Code extension (model diagnostics); Serverpod Insights (Mac, Windows) for logs/health.

## 6. Create Your Project

- **App Studio:** create project (lowercase with underscores), pick folder, wait for preview, connect coding agent.
- **CLI:**
  ```
  serverpod create socialconnect
  cd socialconnect
  serverpod start      # M = migrate, R = restart
  ```
- Order: create project → pick DB and auth → generate client → start backend → run Flutter app → test connection.

### Project Structure (one root folder, three packages)

```
PROJECT_NAME/
  PROJECT_NAME_server/      endpoints, models, database, auth rules
    lib/src/endpoints/
    lib/src/models/         .spy.yaml files
    lib/src/generated/      NEVER hand-edit
    config/
    migrations/
  PROJECT_NAME_client/      generated type-safe calls
    lib/src/protocol/       NEVER hand-edit
  PROJECT_NAME_flutter/     screens, navigation, Riverpod state
    lib/features/  providers/  widgets/  core/
    pubspec.yaml
```

**Request flow:** Flutter app → generated client → server endpoint → database.

## 7. Prompts

### Step 1: Generate a project prompt with ChatGPT
Attach the original PDF (mandatory), then paste, replacing capitals:

```
Idea: DESCRIBE_YOUR_IDEA_IN_3_TO_5_SENTENCES.
Users: WHO. Must-have features: LIST (at most 4).
Write ONE complete prompt that I can give to an AI coding agent to build this
product with Flutter, Riverpod, Serverpod 4 and PostgreSQL. The prompt must:
- say the project is created with Serverpod App Studio (or serverpod create)
  and is already running, so the agent must not install Flutter or an SDK
- include the three-package project structure from the guide
- list data models, endpoints and Flutter screens for my features
- build one feature at a time (model, migration, endpoint with authorization,
  generated client, provider, screen), then stop and wait for me
- forbid hand-editing generated code and putting secrets in code or Git
- end with preparing the demo and deploying to Serverpod Cloud
Return only the final prompt in one code block.
```
Review/fix the result, then give it to the agent inside the project folder.

### Step 2: Working prompts

**A. Plan the idea**
```
I am building PROJECT_NAME for the track TRACK_NAME.
Problem: ONE_SENTENCE. Users: WHO.
This project was created with Serverpod App Studio and is already running.
Do not install Flutter or any SDK, and do not create a new project.
Do not write code yet. Propose an MVP of at most 4 features I can demo
in 3 minutes, with data models, endpoints and screens. Wait for approval.
```
(Include the project structure and request flow above.)

**B. Build one feature**
```
Build the FEATURE_NAME feature. Inspect the project and follow its
conventions: .spy.yaml model, endpoint with server-side authorization,
database migration, regenerated client, Riverpod provider with loading,
success and error states, then the Flutter screen. Never edit generated
code. Explain each changed file, tell me how to test it, then stop.
```

**C. Fix an error**
```
I got this error while doing WHAT_I_DID. Find the first real cause,
explain it simply and make the smallest fix. Tell me how to verify.
PASTE ERROR HERE
```

**D. Review before demo**
```
Check authorization on every endpoint, secrets in source files, loading,
empty and error states, permission explanations, and that a new user can
finish the main flow. List problems by priority; fix only what I approve.
```

## 8. Example Build Order (SocialConnect)
Sign-in → profile → posts and feed → likes and comments → follow and search → real-time chat → notifications. One prompt per feature, test after each.

## 9. Deploy to Serverpod Cloud (MANDATORY)

Run all commands from the project root. Works for App Studio projects too (if `serverpod` isn't in terminal, deploy from inside App Studio).

1. **Test locally:** finish the main flow with local server running.
2. **Create Cloud account:** https://serverpod.dev/to/lighthouse-console (30-day free trial).
3. **Sign in** (opens browser): `serverpod cloud auth login`
4. **Launch (first deploy):** `serverpod cloud launch` — Console opens to create project; choose a project ID (becomes part of URL), keep database enabled, click Launch Project. Back in terminal, select passwords the app needs.
5. **Add secrets, then redeploy:**
   ```
   serverpod cloud password set YOUR_SECRET_NAME
   serverpod cloud deploy
   ```
   Never commit secret values.
6. **Check deployment:** wait for success; use Logs in Console on failure. If upload times out, add `--timeout 600s` to the launch command.
7. **Links:**
   - Web: `https://PROJECT-ID.serverpod.space/`
   - API: `https://PROJECT-ID.api.serverpod.space/`
8. **Connect Flutter:** for mobile/desktop, set `apiUrl` in `assets/config.json` to the API link, then rebuild.
9. **Test live app:** open web link on a different device, sign up as a new user, complete the main flow.
10. **Later updates:** after every code change run `serverpod cloud deploy`.

| | Local | Production |
|---|---|---|
| Server | Your laptop | Serverpod Cloud |
| Database | Embedded PostgreSQL | Managed PostgreSQL |
| Address | http://localhost | HTTPS Cloud URL |

Mobile apps ship separately from backend deployment. Standalone Cloud CLI is `scloud` (e.g. `scloud auth login`).

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| App Studio won't run on Mac | Need Apple silicon; otherwise use command-line route (section 5) |
| First setup slow/fails | Check internet and free disk space, reopen App Studio |
| App cannot reach server | Check server is running, read its errors, restart it |
| Column does not exist | Create and apply the database migration |
| Agent tries to install Flutter | Tell it the project runs in App Studio |

## 11. Final Submission

| Item | Status |
|---|---|
| Serverpod Cloud deployment link (or project ID) | **Mandatory** |
| GitHub repository link | Required |
| PPT | Optional |
| Other links (demo video, design) | Optional |

Before submitting: open both links in a private window, ensure judges can access the repo, and confirm no secrets are committed (including `config/passwords.yaml`).

## 12. Final Checklist

- Project runs locally.
- MVP fits a 3-minute demo.
- No secrets in prompts or Git.
- Backend deployed and live app tested.
- Demo story ready: problem, user, wow moment, what's next.

## Links

- Serverpod docs: https://docs.serverpod.dev
- Flutter docs: https://docs.flutter.dev
- CLI quickstart: https://serverpod.dev/to/lighthouse-quickstart
- Feedback: https://serverpod.dev/to/lighthouse-feedback
