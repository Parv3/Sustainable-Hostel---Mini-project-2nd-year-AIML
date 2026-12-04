<div align="center">

<h1>SmartHostel</h1>

<p><strong>AI-Based Electricity and Water Consumption Monitoring &amp; Anomaly Detection</strong></p>

<p>An intelligent hostel resource monitoring system combining IoT telemetry, machine learning and an interactive digital twin to identify unusual consumption patterns and support resource conservation.</p>

<br />

<img src="docs/assets/smarthostel-hero.svg" alt="Architectural isometric cutaway of a multi-floor hostel with electricity and water sensor monitoring nodes" width="100%" />

</div>

---

## Project Overview

SmartHostel is a 2nd-year B.Tech CSE (AI/ML) software-first resource monitoring platform for university hostels. It pairs a FastAPI backend, SQLite persistence, Scikit-learn inference pipelines, and a React analytics dashboard with an interactive three-block hostel digital twin.

In its current release, all telemetry is **software-simulated** through seeded historical baselines, a periodic FastAPI background simulator, and an IoT HTTP ingestion endpoint—allowing full end-to-end validation of anomaly detection, forecasting, and alert workflows without physical sensor hardware attached.

## The Problem and Proposed Solution

Residential hostel blocks often experience sustained electricity and water wastage from unattended high-load appliances (geysers, heaters, irons, air conditioners) and leaking plumbing fixtures. Wardens and estate teams typically see only aggregate monthly utility bills, with no room-level context or timely alert when consumption deviates from expected time-of-day norms.

SmartHostel addresses this gap through four connected layers:

1. **Structured Telemetry Storage** — Records per-room hourly/interval `electricity_kwh` and `water_liters` measurements alongside room, block, anomaly, alert, and device state tables in SQLite.
2. **Context-Aware Anomaly Detection** — Evaluates incoming readings using separate `IsolationForest` models conditioned on hour of day and day of week rather than brittle static thresholds.
3. **Baseline Consumption Forecasting** — Blends room-specific historical database baselines with trained `RandomForestRegressor` estimates to project upcoming 7-day consumption.
4. **Role-Based Dashboards & Digital Twin** — Presents administrators with block comparisons, active alerts, one-click demonstration tools, and an interactive 3D/2D hostel view, while residents inspect their own room telemetry and conservation recommendations.

## System Architecture

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'darkMode': true, 'background': '#171916', 'primaryColor': '#20231E', 'primaryTextColor': '#F2F0E9', 'primaryBorderColor': '#A0AA87', 'lineColor': '#858E6C', 'secondaryColor': '#292D27', 'tertiaryColor': '#171916', 'mainBkg': '#20231E', 'nodeBorder': '#A0AA87', 'edgeLabelBackground': '#171916', 'textColor': '#F2F0E9'}}}%%
flowchart LR
    A["Simulated IoT Telemetry / Future ESP32"] -->|HTTP JSON POST| B["FastAPI Backend"]
    B -->|SQLAlchemy ORM| C["SQLite Database"]
    B -->|Feature Extraction| D["ML Inference Layer"]
    D -->|Isolation Forest & Random Forest| E["Anomaly Detection & Forecasting"]
    E -->|Write Anomalies & Alerts| C
    C -->|REST API + JWT| F["React Dashboard & Hostel Digital Twin"]
```

All ML inference runs in-process inside FastAPI (`backend/ml_service.py`) on startup without separate broker or microservice overhead. Authentication uses HS256 JWT bearer tokens issued by `/api/v1/auth/login` with role guards separating `admin` and `student` scopes.

## Core Capabilities

- **Role-Based Access Control** — Separate JWT-protected views and API permissions for hostel wardens (`admin`) and room residents (`student`).
- **Continuous & On-Demand Simulation** — An `APScheduler` job generates realistic time-of-day readings every 10 seconds, supplemented by an admin **Run Live Demo** sequence (normal baseline batch followed by an anomalous spike through `/api/v1/iot/readings`) and a safe **Reset Demo** action that clears post-seed readings without erasing original seed records.
- **Interactive 3D Hostel Digital Twin** — Visualizes Blocks A, B, and C (`30` rooms across two floors per block) with status colors derived directly from live database telemetry, orbit/tilt sliders, a **2D Fallback** floor plan, and per-room reading and anomaly history inspection.
- **Student Conservation View** — Displays room-scoped readings, active anomaly banners, 7-day baseline forecasts, and rule-based plus ML-backed efficiency recommendations.

## Machine Learning Methodology

Training data is generated synthetically by `ml_research/generate_data.py` (`36,000` hourly records across `5` blocks, `50` rooms, and `30` days), modeling morning/evening peaks, night lows, weekend occupancy shifts, Gaussian noise, and ~1% injected wastage anomalies.

- **Anomaly Detection (`ml_research/train_anomaly.py`)** — Trains two independent unsupervised `IsolationForest(contamination=0.01)` models: one on `[hour_of_day, day_of_week, electricity_kwh]` (`iso_forest_elec.pkl`) and one on `[hour_of_day, day_of_week, water_liters]` (`iso_forest_water.pkl`). Readings predicting `-1` trigger an `Anomaly` row and a `HIGH` or `MEDIUM` `Alert`. Returned values from `decision_function()` are **uncalibrated isolation decision scores** (negative values indicate outliers), **not probabilities**.
- **Experimental Consumption Forecasting (`ml_research/train_forecast.py`)** — Trains two `RandomForestRegressor(n_estimators=50, max_depth=10)` models (`rf_forecast_elec.pkl`, `rf_forecast_water.pkl`) using `[hour_of_day, day_of_week, is_weekend, block_encoded, room_encoded]`. At query time (`/api/v1/predictions/{room_id}`), predictions blend the trained Random Forest curve with the target room's real historical SQLite average.

*Technical note:* Forecasting accuracy metrics (such as MAE or RMSE benchmarks) are intentionally omitted until evaluated against real campus meter traces; current model behavior is validated solely on synthetic schedules and injected test spikes.

## Application Screenshots

All screenshots below were captured from the live running application (`http://localhost:5173`) backed by the FastAPI server and SQLite database at `1440x900` in the dark architectural operational theme (`#171916` / `#20231E`).

**Admin Overview — Campus Facility Summary & 3D Twin Centerpiece**

<img src="docs/screenshots/admin-overview.png" alt="SmartHostel Admin Overview showing the interactive 3D Hostel Twin centerpiece, Campus Summary KPIs, live consumption trends, and active alerts" width="100%" />

**Interactive 3D Hostel Explorer (`Blocks A, B, C`) & Room Telemetry Drawer**

<img src="docs/screenshots/hostel-3d-twin.png" alt="Interactive 3D Hostel Explorer displaying color-coded rooms across Blocks A, B, and C alongside live room B002 telemetry and anomaly history" width="100%" />

**Student Portal — Room Consumption, 7-Day Forecast & Conservation Tips**

<img src="docs/screenshots/student-dashboard.png" alt="Student Dashboard displaying room A001 recent electricity and water readings, 7-day baseline forecast, and conservation tips" width="100%" />

**Technical Architecture & Live Simulation Console (`/presentation/technical`)**

<img src="docs/screenshots/technical-demo.png" alt="Admin Technical Architecture and Live Simulation route showing Run Live Demo execution logs, Reset Demo control, IoT relay toggles, and Future Physical Implementation hardware blueprint" width="100%" />

Additional notes on captured views are maintained in [`docs/screenshots/README.md`](docs/screenshots/README.md).

## Technology Stack

- **Frontend:** React `19.2`, Vite `8.3`, Tailwind CSS `4.3` (`@tailwindcss/postcss`), Recharts `3.10`, React Router DOM `7.18`, Axios `1.20`, Headless UI `2.2`, Lucide React. *(Note: The 3D Hostel Twin uses native CSS 3D isometric transforms and SVG/DOM composition; Three.js and React Three Fiber are not used.)*
- **Backend:** Python `3.11`, FastAPI, Uvicorn, SQLAlchemy ORM, Pydantic, `python-jose` (HS256 JWT), `passlib` with `bcrypt==4.0.1`, APScheduler.
- **Machine Learning:** Scikit-learn (`IsolationForest`, `RandomForestRegressor`, `LabelEncoder`), Pandas, NumPy.
- **Database:** SQLite (`smarthostel.db` local file).

## Repository Structure

```text
SmartHostel/
├── backend/
│   ├── ml_models/                  # Serialized .pkl models & label encoders
│   ├── routers/
│   │   └── iot.py                  # Token-protected /api/v1/iot/readings, admin /devices, /relay
│   ├── auth.py                     # JWT authentication & require_admin authorization guards
│   ├── config.py                   # Environment config, secret/CORS/storage fail-safe checks
│   ├── database.py                 # Configurable SQLite (/var/data) or PostgreSQL engine
│   ├── main.py                     # FastAPI routes, /health, lifespan init & demo endpoints
│   ├── ml_service.py               # MLEngine wrapper, simulator loop & 7-day forecast logic
│   ├── models.py                   # ORM tables (User, HostelBlock, Room, Reading, Anomaly, Alert, IoTDevice)
│   ├── requirements.txt            # Pinned Python dependencies (Python 3.11.9)
│   ├── schemas.py                  # Pydantic request/response schemas (redacts device tokens)
│   ├── seed.py                     # Idempotent blocks, rooms, demo accounts & baseline seeder
│   └── utils.py                    # Password hashing & HS256 JWT helpers
├── ml_research/
│   ├── generate_data.py            # Synthetic hourly dataset generator (36,000 rows)
│   ├── train_anomaly.py            # Isolation Forest training script
│   └── train_forecast.py           # Random Forest regression training script
├── frontend/
│   ├── src/
│   │   ├── api/axios.js            # Axios client reading VITE_API_BASE_URL
│   │   ├── components/
│   │   │   ├── layout/AppShell.jsx # Persistent role-aware navigation shell
│   │   │   ├── ui/DesignSystem.jsx # Editorial UI primitives (metrics, drawers, pills)
│   │   │   ├── FutureIoTDiagram.jsx
│   │   │   └── Hostel3DView.jsx    # 3D isometric twin + 2D floor-plan fallback
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── FacilityDataContext.jsx
│   │   ├── pages/
│   │   │   ├── admin/              # AdminOverview, HostelExplorer, Consumption, Alerts, Rooms, Reports, Settings
│   │   │   ├── student/            # StudentDashboard, Consumption, Alerts, Tips, Profile
│   │   │   ├── Login.jsx
│   │   │   └── TechnicalDemo.jsx   # /presentation/technical live demo & hardware route
│   │   ├── styles/tokens.js        # Dark architectural palette & chart theme tokens
│   │   └── utils/formatters.js
│   ├── .env.example                # Frontend environment variable template
│   └── package.json
├── docs/
│   ├── assets/smarthostel-hero.svg # Architectural cutaway hero illustration
│   ├── iot-simulation/             # Wokwi ESP32 simulation starter (future phase)
│   ├── screenshots/                # Live application captures
│   └── TEAMMATE_GUIDE.md           # Codebase map & data flow reference
├── firmware/                       # ESP32 Arduino sketch & wiring starter (future phase)
├── .env.example                    # Backend environment variable template
├── .python-version                 # Pins Python 3.11.9 for Render & local setups
├── render.yaml                     # Render Blueprint (API Web Service + SPA Static Site)
├── DEMO_RUNBOOK.md                 # Step-by-step live presentation guide
├── VIVA_PRESENTATION_GUIDE.md      # Technical Q&A and architecture notes
└── README.md
```

## Installation and Local Setup

### Prerequisites

- Python `3.11+`
- Node.js `18+` and `npm`

### 1. Backend Environment, ML Artifacts and Database Seed

From the repository root (`SmartHostel/`):

```powershell
copy .env.example .env
python -m venv backend\venv
.\backend\venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
python -m backend.seed
```

Pre-trained model artifacts (`iso_forest_elec.pkl`, `iso_forest_water.pkl`, `rf_forecast_elec.pkl`, `rf_forecast_water.pkl`, `label_encoders.pkl`) are committed in `backend/ml_models/` and loaded once on startup—models are **not** retrained on every boot. To regenerate datasets and retrain models locally from scratch:

```powershell
cd ml_research
python generate_data.py
python train_anomaly.py
python train_forecast.py
cd ..
```

### 2. Frontend Dependencies and Environment

From `SmartHostel/frontend/`:

```powershell
cd frontend
copy .env.example .env
npm ci
```

## Environment Variables

### Backend (`.env` locally, Render Web Service Environment in production)

| Variable | Description | Production Requirement |
| :--- | :--- | :--- |
| `APP_ENV` | `development` or `production` | Set `production` |
| `SECRET_KEY` | HS256 JWT signing secret | Mandatory, `>= 32` chars, non-default |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | Mandatory, explicit origin URL(s); `*` is rejected |
| `SQLITE_DB_PATH` | SQLite database file path (when `DATABASE_URL` unset) | Persistent mount path (e.g. `/var/data/smarthostel.db`) |
| `DATABASE_URL` | Optional PostgreSQL URI (`postgresql://...`) | Alternative to SQLite on persistent disk |
| `ALLOW_EPHEMERAL_SQLITE` | Allow SQLite inside app directory (`true`/`false`) | `false` (only for temporary non-persistent tests) |
| `DEBUG` | FastAPI debug mode | Must be `false` in production |
| `ENABLE_API_DOCS` | Expose Swagger `/docs` and `/redoc` | `false` in production by default |
| `REQUIRE_ML_MODELS` | Fail startup if `.pkl` models are missing (`true`/`false`) | `true` recommended |
| `ENABLE_SIMULATOR` | Enable 10s `APScheduler` synthetic telemetry loop | `true` for live demonstration |
| `ENABLE_DEMO_SEED` | Seed Blocks A–C, rooms, baseline & demo accounts once | `true` on initial demo setup |
| `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` | Provisioned Admin portal account | Password `>= 10` chars, non-default in prod |
| `DEMO_STUDENT_EMAIL` / `DEMO_STUDENT_PASSWORD` | Provisioned Student (`A001`) portal account | Password `>= 10` chars, non-default in prod |
| `IOT_DEVICE_TOKEN` | Secret token authenticating `POST /api/v1/iot/readings` | Mandatory `>= 16` chars if hardware posts are used |

### Frontend (`frontend/.env` locally, Render Static Site Environment at build time)

| Variable | Description | Production Requirement |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Backend origin or base API URL (`https://<api>.onrender.com`) | Mandatory in production builds (`/api/v1` is normalized automatically) |

## Running Locally

Start both servers in separate terminals:

```powershell
# Terminal 1 — FastAPI Backend (from SmartHostel/)
.\backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — React Frontend (from SmartHostel/frontend/)
npm run dev
```

Open `http://localhost:5173` in your browser. In development (`APP_ENV=development`), `backend/seed.py` seeds the development demo accounts (`admin@smarthostel.com` and `student@smarthostel.com` using passwords configured in `.env`, defaulting in local dev only). No passwords or IoT device tokens are embedded in the React frontend bundle.

Inside the Admin sidebar, open **Technical Demo** (`/presentation/technical`) to access **Reset Demo** (restoring the database to its clean `145`-reading seeded baseline) and **Run Live Demo** (triggering an admin-authenticated backend sequence of three normal readings followed by an injected electricity or water spike through Isolation Forest), or switch to **Hostel Explorer** (`/admin/explorer`) for the full interactive 3D/2D twin. Full walkthrough steps are documented in [`DEMO_RUNBOOK.md`](DEMO_RUNBOOK.md).

## Deployment on Render

A Render Blueprint is provided in [`render.yaml`](render.yaml) defining two services:

1. **Backend Web Service (`smarthostel-api`, Python `3.11.9`):**
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - **Health Check Endpoint:** `GET /health` (and `GET /api/v1/health`) — checks SQLite/PostgreSQL connectivity (`SELECT 1`) and loaded ML model readiness (`200 ok` or `503 degraded`) without exposing secrets or file paths.
   - **Plan & Persistent Disk:** Uses Render `starter` plan with a `1 GB` persistent disk mounted at `/var/data` (`SQLITE_DB_PATH=/var/data/smarthostel.db`) and `--workers 1`. Wait until first boot completes to automatically initialize tables and idempotently seed Blocks A–C, 30 rooms, baseline telemetry, and configured demo accounts without duplicating rows on subsequent restarts.
2. **Frontend Static Site (`smarthostel-web`):**
   - **Root Directory:** `frontend`
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `dist`
   - **SPA Rewrite:** `/* -> /index.html` (ensures direct refreshes on `/dashboard`, `/admin/*`, `/student/*`, and `/presentation/technical` resolve cleanly).
   - **API URL:** `VITE_API_BASE_URL` automatically receives `smarthostel-api`'s host from `render.yaml`.

### Manual Render Dashboard Step After First Deploy

To avoid a circular service reference in `render.yaml`, `CORS_ORIGINS`, `DEMO_ADMIN_PASSWORD`, and `DEMO_STUDENT_PASSWORD` are marked `sync: false`:
1. During Blueprint creation (or in **Environment** for `smarthostel-api`), enter strong passwords (`>= 10` characters) for `DEMO_ADMIN_PASSWORD` and `DEMO_STUDENT_PASSWORD`.
2. After `smarthostel-web` receives its Render URL (e.g., `https://smarthostel-web.onrender.com`), set `CORS_ORIGINS` on `smarthostel-api` to that exact `https://` origin and let `smarthostel-api` restart cleanly.

### Database Persistence Requirements & PostgreSQL Option

- **SQLite (`render.yaml` default):** Requires a persistent disk (`/var/data`) and a single backend worker (`--workers 1`). Render's Free Web Service plan uses an ephemeral filesystem and does **not** support persistent disks; deploying SQLite on a free plan without external storage will lose data on redeploy or spin-down.
- **PostgreSQL Alternative:** All SQLAlchemy ORM models (`backend/models.py`) and queries (`backend/main.py`, `backend/ml_service.py`) support PostgreSQL directly (`psycopg2-binary` is already included, and `postgres://` URIs are normalized). To deploy on a multi-worker web service or avoid attached disk constraints, set `DATABASE_URL` to a managed PostgreSQL instance. Note that Render's Free PostgreSQL tier expires after 30 days—use a paid PostgreSQL plan or an external persistent Postgres provider for long-running permanent demos.

## Telemetry Status and Future Physical IoT

- **Current Deployment (Software-Simulated):** All live readings come from seeded baseline records, the 10-second `APScheduler` simulator, and admin-triggered demo endpoints. No physical meters or plumbing sensors are connected.
- **Future Hardware Integration:** An optional ESP32 starter is maintained under [`docs/iot-simulation/`](docs/iot-simulation/README.md) and [`firmware/`](firmware/) (PZEM-004T AC meter on UART `GPIO 16/17`, YF-S201 flow sensor on `GPIO 4`, relay LED on `D26`). Physical or external sensor nodes authenticate to `POST /api/v1/iot/readings` using a registered `device_token` (`IOT_DEVICE_TOKEN`); unauthenticated or unregistered tokens return `401`.
- **Wokwi Simulation Scope:** Firmware compilation and Serial Monitor boot pass on Wokwi Cloud (`wokwi-esp32-devkit-v1`), whereas direct HTTP calls from Wokwi's cloud runner cannot reach local `127.0.0.1:8000` unless pointed to a publicly deployed HTTPS Render backend URL or a Wokwi Private Gateway.

## Known Limitations

- **Simulated Telemetry Only:** Current readings come from synthetic schedules and `APScheduler` simulation rather than live hostel sub-meters.
- **Single-Instance SQLite Locking:** SQLite with `/var/data` supports only `--workers 1` (`Starter` plan on Render); horizontal scaling requires switching `DATABASE_URL` to PostgreSQL.
- **Experimental Forecasting:** The 7-day forecast blends synthetic `RandomForestRegressor` profiles with database averages and has not been benchmarked against real campus meter traces.
- **Ephemeral Free-Tier Limits:** Render's Free Web Service does not support persistent disks, and Render's Free PostgreSQL tier expires after 30 days.

## Contributors and License

Developed as a 2nd-Year B.Tech CSE (AI/ML) mini-project by **Parv Mishra** and project contributors.

Released under the [MIT License](LICENSE).
