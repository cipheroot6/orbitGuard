# OrbitGuard

**Real-time orbital debris tracking, conjunction screening, and AI-assisted collision risk intelligence.**

OrbitGuard is a full-stack space situational awareness (SSA) platform built with **Next.js 16**, **Three.js**, **satellite.js**, **Drizzle ORM / PostgreSQL**, and **Ollama**. It ingests live Two-Line Element (TLE) orbital catalogs from Space-Track, propagates object trajectories with SGP4, screens for close-approach conjunctions, scores debris risk, and generates AI-powered debris briefings and active debris removal (ADR) mission plans.

---

## Key Features

- **3D Orbital Visualization (`/orbital-map`)** — Interactive Three.js globe (`OrbitalScene.tsx`) rendering Earth-centered inertial (ECI) orbital positions and risk-coded debris legends.
- **SGP4 Propagation & Conjunction Screening** — Propagates TLE records via `satellite.js` (`lib/orbital/propagator.ts`) and screens catalog pairs over a 24-hour lookahead window for close approaches (`ALERT` ≤ 0.2 km, `WATCH` ≤ 1 km, `WARNING` ≤ 5 km).
- **Composite Risk Engine (`/risk-analysis`)** — Scores tracked objects from `0–100` (`lib/orbital/risk-engine.ts`) based on orbital altitude regime (`LEO`, `MEO`, `GEO`, `HEO`), radar cross-section (`RCS_SIZE`), object type (`DEBRIS`, `ROCKET BODY`, `PAYLOAD`), and orbital inclination.
- **AI Risk Briefings & Mission Simulator (`/missions`)** — Integrates Ollama (`glm-5.3-flash:cloud`) to generate technical debris risk assessments (`/api/ai/analyze`) and `CAPTURE` / `DEORBIT` / `NUDGE` mission simulations (`/api/ai/simulate`).
- **Space-Track TLE Sync & Cron Pipeline** — Fetches active catalog records from Space-Track (`lib/space-track/client.ts`), batch-upserts into PostgreSQL (`debris_objects`), and logs sync telemetry (`sync_logs`).
- **Ground Station Mapping (`/infrastructure`)** — Interactive Leaflet map (`GroundStationMap.tsx`) for ground infrastructure visibility alongside dashboard views (`/dashboard`, `/debris`, `/settings`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript 5 |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons |
| **3D & Mapping** | Three.js, Leaflet, `react-leaflet` |
| **Orbital Math** | `satellite.js` (SGP4/SDP4 TLE propagation) |
| **Database** | PostgreSQL, Drizzle ORM, Neon (`@neondatabase/serverless`) |
| **AI** | Ollama Cloud (`glm-5.3-flash:cloud`), Zod validation |
| **Testing & CI** | Vitest (parallel thread pool + V8 coverage), GitHub Actions |

---

## Project Structure

```text
├── app/
│   ├── (dashboard)/          # Dashboard pages (overview, orbital-map, debris, risk-analysis, missions, infrastructure, settings)
│   └── api/                  # Route handlers (ai, conjunctions, cron, debris, risk, tle)
├── components/
│   ├── ui/                   # Reusable UI, sidebar, ground station map, hardware panel
│   └── visualization/        # Three.js 3D orbital scene & risk legend
├── lib/
│   ├── db/                   # Drizzle schema, lazy DB proxy, migrations, query helpers
│   ├── ollama/               # Ollama chat client & prompt builders
│   ├── orbital/              # SGP4 propagator, conjunction screener, risk-scoring engine
│   ├── space-track/          # Space-Track session auth & TLE catalog client
│   ├── constants.ts          # Orbital thresholds, Earth radius, model & sync constants
│   └── utils.ts              # Formatting & class-name helpers
├── tests/                    # Parallel Vitest unit & API route test suites
└── .github/workflows/ci.yml  # Parallel CI jobs (lint, typecheck, test, build)
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
DATABASE_URL=postgresql://user:password@host:5432/orbitguard
SPACE_TRACK_USERNAME=your_spacetrack_email
SPACE_TRACK_PASSWORD=your_spacetrack_password
OLLAMA_API_KEY=your_ollama_api_key
OLLAMA_BASE_URL=https://ollama.com
CRON_SECRET=your_cron_secret
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run Database Migrations & Dev Server

```bash
npx drizzle-kit push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/dashboard`).

---

## Scripts & CI

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production Next.js bundle |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run Vitest suites in parallel |
| `npm run test:coverage` | Run Vitest suites in parallel with V8 coverage |

GitHub Actions ([ci.yml](.github/workflows/ci.yml)) runs **Lint**, **Typecheck**, **Test (Parallel)**, and **Build** as concurrent jobs on pushes and pull requests to `main`.

---

## API Overview

- `GET /api/debris` — Query tracked debris objects with optional `risk` and `limit` filters
- `POST /api/tle/sync` — Pull latest TLE catalog from Space-Track and upsert to PostgreSQL
- `GET /api/cron/tle-sync` — Bearer-authenticated cron trigger (`CRON_SECRET`) for TLE sync
- `POST /api/risk` — Recompute composite risk scores for all cataloged objects
- `GET /api/risk/top` — Fetch top 10 highest-risk orbital objects
- `GET /api/conjunctions` — List active unresolved future conjunction events
- `POST /api/conjunctions/analyze` — Screen top 100 risky objects for 24h close approaches
- `POST /api/ai/analyze` — Generate an Ollama AI risk briefing for a debris object
- `POST /api/ai/simulate` — Simulate and persist an AI-assisted debris removal mission
