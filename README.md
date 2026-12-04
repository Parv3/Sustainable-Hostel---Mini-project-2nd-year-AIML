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
│   │   └── iot.py                  # /api/v1/iot/readings, /devices, /relay endpoints
│   ├── database.py                 # SQLite SQLAlchemy engine & session setup
│   ├── main.py                     # FastAPI routes, lifespan scheduler, reset & ML wiring
│   ├── ml_service.py               # MLEngine wrapper, simulator loop & 7-day forecast logic
│   ├── models.py                   # ORM tables (User, HostelBlock, Room, Reading, Anomaly, Alert, IoTDevice)
│   ├── requirements.txt            # Backend Python dependencies
│   ├── schemas.py                  # Pydantic request/response schemas
│   ├── seed.py                     # Initial blocks, rooms, demo users, readings & alert seeder
│   └── utils.py                    # Password hashing & JWT token utilities
├── ml_research/
│   ├── generate_data.py            # Synthetic hourly dataset generator (36,000 rows)
│   ├── train_anomaly.py            # Isolation Forest training script
│   └── train_forecast.py           # Random Forest regression training script
├── frontend/
│   ├── src/
│   │   ├── api/axios.js            # Axios instance & JWT request interceptor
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
│   └── package.json
├── docs/
│   ├── assets/smarthostel-hero.svg # Architectural cutaway hero illustration
│   ├── iot-simulation/             # Wokwi ESP32 simulation starter (future phase)
│   ├── screenshots/                # Live application captures
│   └── TEAMMATE_GUIDE.md           # Codebase map & data flow reference
├── firmware/                       # ESP32 Arduino sketch & wiring starter (future phase)
├── DEMO_RUNBOOK.md                 # Step-by-step live presentation guide
├── VIVA_PRESENTATION_GUIDE.md      # Technical Q&A and architecture notes
└── README.md
```

## Installation and Local Setup

### Prerequisites

- Python `3.11+`
- Node.js `18+` and `npm`

### 1. Backend Environment, ML Training and Database Seed

From the repository root (`SmartHostel/`):

```powershell
python -m venv backend\venv
.\backend\venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt

cd ml_research
python generate_data.py
python train_anomaly.py
python train_forecast.py
cd ..

python -m backend.seed
```

### 2. Frontend Dependencies

From `SmartHostel/frontend/`:

```powershell
cd frontend
npm install
npm install @tailwindcss/postcss -D
```

## Running the Demonstration

Start both development servers in separate terminals:

```powershell
# Terminal 1 — FastAPI Backend (from SmartHostel/)
.\backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — React Frontend (from SmartHostel/frontend/)
npm run dev
```

Open `http://localhost:5173` in your browser (API documentation is available at `http://127.0.0.1:8000/docs`).

Demo credentials seeded by `backend/seed.py`:

- **Admin / Warden:** `admin@smarthostel.com` / `admin123`
- **Student (`A001`):** `student@smarthostel.com` / `student123`

Inside the Admin sidebar, open **Technical Demo** (`/presentation/technical`) to access **Reset Demo** (restoring the database to its clean `145`-reading seeded baseline) and **Run Live Demo** (sending three normal readings followed by an injected electricity or water spike through `POST /api/v1/iot/readings` to demonstrate live Isolation Forest alert creation and 3D room state updates), or switch to **Hostel Explorer** (`/admin/explorer`) for the full interactive 3D/2D twin. Full walkthrough steps are documented in [`DEMO_RUNBOOK.md`](DEMO_RUNBOOK.md).

## Future Physical IoT Architecture

No physical sensors are connected in the current deployment. All live ingestion endpoints (`backend/routers/iot.py`) and relay toggles are tested through HTTP requests and software simulation.

For future campus deployment, an optional hardware starter is included under [`docs/iot-simulation/`](docs/iot-simulation/README.md) and [`firmware/`](firmware/):

- **Controller:** ESP32 DevKit v1 posting JSON telemetry every 10 seconds to `POST /api/v1/iot/readings` with `device_token`.
- **Electricity Sensing:** PZEM-004T v3.0 energy meter (UART `GPIO 16/17`), represented by a potentiometer on `D34` in Wokwi.
- **Water Sensing:** YF-S201 hall-effect flow sensor (`GPIO 4` interrupt), represented by a potentiometer on `D35` in Wokwi.
- **Cutoff Feedback:** Relay indicator on `D26` driven by the server response `relay_state`.

Validation note: When testing the Wokwi project (`wokwi-esp32-devkit-v1`) on Wokwi Cloud, firmware compilation and Serial Monitor boot succeeded cleanly, while direct HTTP calls from Wokwi's cloud runner to `127.0.0.1:8000` fail (`connection refused`) unless exposed via a public tunnel or Wokwi Private Gateway.

## Limitations and Future Scope

- **Simulated Telemetry Only:** Current readings come from synthetic data generation and a randomized `APScheduler` job rather than metered hostel circuits or plumbing lines.
- **SQLite Storage:** Suitable for single-node local demonstration; multi-block campus deployment should switch `backend/database.py` to PostgreSQL with connection pooling and database migrations.
- **Experimental Forecasting:** The 7-day forecast blends synthetic `RandomForestRegressor` profiles with database averages and has not been benchmarked against longitudinal real-world meter datasets.
- **Static Secret Defaults:** Development JWT keys and seeded demo credentials in `backend/utils.py` and `backend/seed.py` must be replaced with environment-managed secrets before production use.

## Contributors and License

Developed as a 2nd-Year B.Tech CSE (AI/ML) mini-project by **Parv Mishra** and project contributors.

Released under the [MIT License](LICENSE).
