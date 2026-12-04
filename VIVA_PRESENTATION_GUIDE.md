# SmartHostel: Viva Presentation & Defense Guide

> **Target Audience:** 2nd Year B.Tech CSE (AI/ML) Project Defense & Faculty Demo

---

## 1. Project Overview & Elevator Pitch

**"SmartHostel is an AI-driven resource monitoring system designed to tackle electricity and water wastage in college hostels.**
Instead of relying on costly hardware infrastructure initially, our software-first MVP combines **FastAPI**, **React with Tailwind CSS & Recharts**, and **Scikit-Learn ML models** (Isolation Forest & Random Forest) to monitor consumption, detect real-time wastage anomalies, forecast upcoming usage, and alert hostel authorities."

---

## 2. Technical Architecture & Tech Stack

```text
+-----------------------+      REST API (JSON)      +-----------------------------+
|  React (Vite)         | <=======================> |  FastAPI (Python)           |
|  - Tailwind CSS       |                           |  - JWT Authentication       |
|  - Recharts           |                           |  - APScheduler Simulator    |
|  - Axios              |                           |  - SQLAlchemy ORM           |
+-----------------------+                           +--------------+--------------+
                                                                   |
                                          Scikit-learn (.pkl)      | SQLite DB
                                          In-Memory Inference      v
                                                    +-----------------------------+
                                                    |  SQLite Database            |
                                                    |  - Users, Blocks, Rooms     |
                                                    |  - Readings, Alerts         |
                                                    +-----------------------------+
```

### Stack Justification (Why these tools?)
- **FastAPI:** Asynchronous, lightweight Python framework with automatic Swagger docs (`/docs`), allowing native execution of Scikit-Learn ML models without inter-process overhead.
- **SQLite + SQLAlchemy ORM:** Serverless, portable SQL database ideal for prototype demo without external cloud database setup.
- **Scikit-Learn:** Deployed `IsolationForest` (unsupervised anomaly detection) and `RandomForestRegressor` (multi-feature consumption forecasting).
- **React + Tailwind v4 + Recharts:** Modern aesthetic dashboard with glassmorphism UI cards, real-time toast alerts, and responsive charts.

---

## 3. Deep-Dive into Machine Learning Engine

### A. Anomaly Detection (Isolation Forest)
- **Algorithm:** `IsolationForest` (Unsupervised Machine Learning)
- **Why?** Anomalies are rare and distinct. Isolation Forest isolates outliers by recursively partitioning features. Because abnormal spikes differ from normal usage for a given hour and weekday, they require **fewer splits** to isolate (shorter path length, yielding `predict() == -1` and negative `decision_function()` scores).
- **Features Used:** Two separate models trained on `['hour_of_day', 'day_of_week', 'electricity_kwh']` and `['hour_of_day', 'day_of_week', 'water_liters']`.
- **Real-Time Integration:** Every 10 seconds, the background simulator (`simulate_new_reading`) inserts a reading into SQLite. Each reading is evaluated by `iso_forest_elec.pkl` and `iso_forest_water.pkl`; when `predict() == -1`, the backend records an `Anomaly` row and raises an `Alert`.

### B. Consumption Forecasting (Random Forest Regressor — Experimental)
- **Algorithm:** `RandomForestRegressor` (Supervised Machine Learning)
- **Why?** Handles non-linear hourly and weekday/weekend tabular patterns cleanly without ARIMA parameter tuning.
- **Features Used:** `['hour_of_day', 'day_of_week', 'is_weekend', 'block_encoded', 'room_encoded']`
- **Target Variable:** Blended 7-day daily `electricity_kwh` and `water_liters` baseline combining historical SQLite room averages with the Random Forest model output.

---

## 4. Live Demo Flow (Step-by-Step Script for Presentation)

### Step 1: Login as Admin
- URL: `http://localhost:5173/`
- Credentials: `admin@smarthostel.com` / `admin123`
- **What to show:**
  1. Click **Reset Demo** to start from the clean `145`-reading seeded baseline.
  2. Click **Run Live Demo** to stream 3 normal readings and 1 abnormal spike through `POST /api/v1/iot/readings`, triggering `IsolationForest` in real time.
  3. Switch to the **3D Hostel Twin** tab (and **2D Fallback**) to inspect room `A001` telemetry and anomaly history, then preview **Future IoT Hardware**.

### Step 2: Login as Student
- Credentials: `student@smarthostel.com` / `student123`
- **What to show:**
  1. **Personal Room Analytics:** Recent 24 readings chart for Room `A001` (`room_id: 1`).
  2. **7-Day AI Baseline Forecast:** Bar chart combining SQLite history with `RandomForestRegressor` output.
  3. **Rule-Based & ML-Backed Recommendations:** Contextual efficiency tips generated from room telemetry.

### Step 3: Demonstrate API Docs
- URL: `http://127.0.0.1:8000/docs`
- Show the auto-generated OpenAPI Swagger UI covering authentication, analytics, rooms, predictions, alerts, and IoT endpoints.

---

## 5. Frequently Asked Viva Questions & Answers

### Q1: "Where is your IoT sensor hardware (ESP32/Arduino)?"
> **Answer:** "The current MVP is software-first and runs without physical hardware. FastAPI's `APScheduler` background task feeds simulated telemetry every 10 seconds, while `POST /api/v1/iot/readings` (`backend/routers/iot.py`) and the Wokwi starter under `docs/iot-simulation/` are ready for future ESP32 + PZEM-004T + YF-S201 hardware integration."

### Q2: "How did you generate the training dataset?"
> **Answer:** "We built a Python data synthesis pipeline (`ml_research/generate_data.py`) using Pandas and NumPy. It generates 36,000 hourly records across 50 rooms (5 blocks x 10 rooms x 30 days) using time-of-day peaks, weekend multipliers, Gaussian noise, and ~1% injected anomalies."

### Q3: "Why did you choose Isolation Forest over Z-score or simple thresholding?"
> **Answer:** "Simple static thresholding (e.g., flagging > 5 kWh) misses time context—1.5 kWh can be normal at 8 PM yet suspicious at 3 AM. Isolation Forest evaluates `[hour_of_day, day_of_week, consumption]` together."

### Q4: "How does the system notify administrators about anomalies?"
> **Answer:** "When a reading is flagged (`predict() == -1`), FastAPI writes rows to the `anomalies` and `alerts` tables in SQLite. The React dashboard polls `/api/v1/alerts` and `/api/v1/rooms/overview` every 10 seconds to update the alert table and 3D Hostel Twin."

---

## 6. Project Credentials Reference

| Role | Email | Password | Assigned Room |
| :--- | :--- | :--- | :--- |
| **Warden / Admin** | `admin@smarthostel.com` | `admin123` | N/A (All Blocks) |
| **Student** | `student@smarthostel.com` | `student123` | Room `A001` (Block A, ID `1`) |
