# SmartHostel — Teammate Guide

This guide explains the **exact files** in the repository and how data flows end-to-end from simulated/IoT readings through the ML models into the React dashboard.

---

## 1. Important Files Map

### Machine Learning Pipeline (`ml_research/`)
| File | Role |
| :--- | :--- |
| `ml_research/generate_data.py` | Generates `synthetic_hostel_data.csv` (36,000 hourly rows across Blocks `A`–`E`, 10 rooms each, with morning/evening/night multipliers, weekend multipliers, Gaussian noise, and ~1% injected wastage anomalies). |
| `ml_research/train_anomaly.py` | Trains two separate `IsolationForest(contamination=0.01)` models on `['hour_of_day', 'day_of_week', 'electricity_kwh']` and `['hour_of_day', 'day_of_week', 'water_liters']`, saving `backend/ml_models/iso_forest_elec.pkl` and `iso_forest_water.pkl`. |
| `ml_research/train_forecast.py` | Trains two `RandomForestRegressor` models on `['hour_of_day', 'day_of_week', 'is_weekend', 'block_encoded', 'room_encoded']` and saves `rf_forecast_elec.pkl`, `rf_forecast_water.pkl`, and `label_encoders.pkl`. |

### Backend (`backend/`)
| File | Role |
| :--- | :--- |
| `backend/config.py` | Environment configuration, fail-safe production validation (secrets, CORS, storage), and demo credential configuration. |
| `backend/auth.py` | Shared JWT token authentication (`get_current_user`) and admin authorization (`require_admin`). |
| `backend/database.py` | Configurable SQLite (`/var/data/smarthostel.db` in production) or PostgreSQL (`DATABASE_URL`) connection, `SessionLocal`, and `Base`. |
| `backend/models.py` | SQLAlchemy ORM tables: `User`, `HostelBlock`, `Room`, `Reading`, `Anomaly`, `Alert`, `IoTDevice`. |
| `backend/schemas.py` | Pydantic validation models (`Room`, `User`, `Reading`, `Token`, `IoTReadingCreate`, `IoTDeviceSchema` without exposed token). |
| `backend/utils.py` | Password hashing (`passlib` + `bcrypt==4.0.1`) and HS256 JWT token generation/decoding. |
| `backend/seed.py` | Idempotently initializes tables, Blocks `A`–`C` (30 rooms), configured Admin & Student accounts, 24h baseline readings, an initial `A001` alert, and demo `IoTDevice`. |
| `backend/ml_service.py` | Loads `.pkl` models on startup; provides `ml_engine.predict_anomaly()`, `record_and_evaluate_reading()`, the 10-second `simulate_new_reading()` job, and `predict_room_consumption()` (7-day DB historical baseline + Random Forest forecast). |
| `backend/routers/iot.py` | Device-token-protected hardware ingestion (`POST /api/v1/iot/readings`) and admin-only device/relay routes (`GET /api/v1/iot/devices`, `POST /api/v1/iot/devices/{id}/relay`). |
| `backend/main.py` | FastAPI app entry point: `/health`, startup init, APScheduler 10s simulator, auth (`/api/v1/auth/login`, `/api/v1/users/me`), role-scoped blocks/rooms, analytics, alerts, `/api/v1/demo/live-run`, `/api/v1/demo/reset`, `/api/v1/anomalies/inject`, predictions, and recommendations. |

### Frontend (`frontend/src/`)
| File | Role |
| :--- | :--- |
| `frontend/src/api/axios.js` | Axios client reading `VITE_API_BASE_URL` (with `DEV` fallback) and attaching JWT `Authorization: Bearer ...` headers. |
| `frontend/src/context/AuthContext.jsx` | Stores user session state, `login()`, `logout()`, and initial `/users/me` verification. |
| `frontend/src/context/FacilityDataContext.jsx` | Shared live telemetry polling context (10s interval) syncing summary analytics, rooms overview, active alerts, and IoT devices. |
| `frontend/src/styles/tokens.js` | Dark architectural color tokens (`#171916`, `#20231E`, `#292D27`, `#F2F0E9`, `#A0AA87`, `#D7A75C`, `#C96B60`) and chart styling helpers. |
| `frontend/src/utils/formatters.js` | Shared formatting utilities for telemetry units, timestamps, and status badges. |
| `frontend/src/components/ui/DesignSystem.jsx` | Reusable editorial UI primitives (metric panels, status pills, buttons, drawers, tables). |
| `frontend/src/components/layout/AppShell.jsx` | Role-aware persistent sidebar shell and top bar navigation across Admin and Student routes. |
| `frontend/src/App.jsx` | React Router setup (`/` Login, `/dashboard`, `/admin/*` views, `/student/*` views, and `/presentation/technical`). |
| `frontend/src/pages/Login.jsx` | Editorial dark-mode sign-in portal with one-click Admin and Student demo credentials. |
| `frontend/src/pages/admin/AdminOverview.jsx` | Admin `/dashboard` combining the 3D Hostel Twin centerpiece with Campus Summary KPIs, hourly trend, and recent alerts. |
| `frontend/src/pages/admin/HostelExplorer.jsx` | Dedicated 3D/2D Hostel Digital Twin explorer (`/admin/explorer`) with block/floor filtering and room telemetry drawer. |
| `frontend/src/pages/admin/AdminConsumption.jsx` | Facility consumption analytics and block-level comparisons (`/admin/consumption`). |
| `frontend/src/pages/admin/AdminAlerts.jsx` | Active & resolved anomaly alert queue with severity filtering and resolution actions (`/admin/alerts`). |
| `frontend/src/pages/admin/AdminRooms.jsx` | Directory and per-room inspection across all 30 seeded rooms (`/admin/rooms`). |
| `frontend/src/pages/admin/AdminReports.jsx` | Operational summaries and exportable CSV utility reports (`/admin/reports`). |
| `frontend/src/pages/admin/AdminSettings.jsx` | Workspace configuration and threshold/device overview (`/admin/settings`). |
| `frontend/src/pages/TechnicalDemo.jsx` | Admin-only presentation & hardware route (`/presentation/technical`) with **Run Live Demo**, **Reset Demo**, IoT relay toggles, and Future Physical IoT Blueprint. |
| `frontend/src/pages/student/StudentDashboard.jsx` | Student `/dashboard` showing room `A001` live consumption, 7-day forecast, alerts, and efficiency tips. |
| `frontend/src/pages/student/StudentConsumption.jsx` | Detailed room electricity and water trend view (`/student/consumption`). |
| `frontend/src/pages/student/StudentAlerts.jsx` | Room-scoped anomaly history and alert feed (`/student/alerts`). |
| `frontend/src/pages/student/StudentTips.jsx` | Conservation guidance and rule-based + ML-backed efficiency tips (`/student/tips`). |
| `frontend/src/pages/student/StudentProfile.jsx` | Student account and assigned room metadata (`/student/profile`). |
| `frontend/src/components/Hostel3DView.jsx` | Interactive 3D isometric hostel block/room campus view powered by `GET /api/v1/rooms/overview` with 2D floor-plan fallback. |
| `frontend/src/components/FutureIoTDiagram.jsx` | Clearly labelled future-phase ESP32 hardware schematic and Wokwi starter guide. |

### Optional Future Hardware (`firmware/` & `docs/iot-simulation/`)
| File | Role |
| :--- | :--- |
| `firmware/esp32_smarthostel.ino` | Arduino C++ sketch for ESP32 / Wokwi to POST live readings to `/api/v1/iot/readings`. |
| `firmware/wokwi_diagram.json` | Wokwi simulator wiring diagram (ESP32 + 2 potentiometers + relay LED). |
| `docs/iot-simulation/` | Complete Wokwi starter (`diagram.json`, `sketch.ino`, `README.md`) labelled as future physical implementation. |

---

## 2. End-to-End Data Flow

```text
[10s APScheduler Simulator]  OR  [Admin "Simulate Spike"]  OR  [Future ESP32 POST /api/v1/iot/readings]
                                             |
                                             v
                    backend/ml_service.py :: record_and_evaluate_reading()
                      1. Saves Reading(room_id, electricity_kwh, water_liters) to SQLite
                      2. Runs Isolation Forest (iso_forest_elec.pkl, iso_forest_water.pkl)
                      3. If prediction == -1: inserts Anomaly + Alert rows in SQLite
                                             |
                                             v
                           FastAPI REST API (/api/v1/*) & SQLite DB
                      - /analytics/summary  -> aggregates real DB totals & blocks
                      - /rooms/overview     -> feeds 3D Hostel View room states
                      - /alerts             -> feeds Admin & Student alert lists
                      - /predictions/{id}   -> blends room DB history + Random Forest
                                             |
                                             v
                       React Dashboard (AdminOverview / StudentDashboard)
                      Polls backend every 10s -> Recharts + 3D Hostel Twin update live
```
