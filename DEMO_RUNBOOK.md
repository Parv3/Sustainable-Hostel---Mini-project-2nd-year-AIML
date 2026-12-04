# SmartHostel — Live Presentation & Demo Runbook

## 1. Exact Startup Commands (Windows PowerShell)

**Terminal 1 — Start FastAPI Backend** (from `C:\Users\Parv Mishra\Desktop\Projects\miniproject\SmartHostel`):
```powershell
.\backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
- API Health Check: `http://127.0.0.1:8000/`
- Swagger API Docs: `http://127.0.0.1:8000/docs`

**Terminal 2 — Start React Vite Frontend** (from `C:\Users\Parv Mishra\Desktop\Projects\miniproject\SmartHostel\frontend`):
```powershell
npm run dev
```
- Dashboard URL: `http://localhost:5173`

---

## 2. Login Credentials

Credentials are configured via backend environment variables (`DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` and `DEMO_STUDENT_EMAIL` / `DEMO_STUDENT_PASSWORD`) rather than embedded in the frontend:

- **Local Development Defaults (`APP_ENV=development`):** `admin@smarthostel.com` / `admin123` (Admin) and `student@smarthostel.com` / `student123` (Student, Room `A001`).
- **Production Deployment (`APP_ENV=production`):** Use the strong passwords you configured in Render Environment Settings (weak defaults are rejected at startup).

---

## 3. Recommended 5-Minute Presentation Flow

1. **Reset to Clean Baseline (Pre-Demo):**
   - Log in as **Admin** (`DEMO_ADMIN_EMAIL`).
   - Open **Technical Demo** (`/presentation/technical`) and click **Reset Demo**. This removes post-seed demo readings/alerts while preserving all `145` original seed readings, `30` rooms across Blocks A/B/C, and the initial seeded `A001` baseline alert.
2. **Admin Overview (`/dashboard`):**
   - Walk through the interactive **3D Hostel Digital Twin** centerpiece alongside Total Electricity, Total Water, Active Anomalies, Block Consumption Comparison (`Block A`, `Block B`, `Block C`), and recent facility alerts.
3. **One-Click Live Demo (`/presentation/technical`):**
   - Choose `Elec Spike` (or `Water Leak`) and click **Run Live Demo**.
   - Point out the **Live Demo Execution Log**: 3 normal sensor readings (`anomaly_detected=false`) followed by 1 abnormal spike (`anomaly_detected=true`, negative Isolation Forest score) executed server-side via `POST /api/v1/demo/live-run`.
   - Confirm KPIs and Active Anomaly Alerts update live (and test the **IoT Relay** controls in **Settings** or **Reset Demo**).
4. **3D Hostel Explorer (`/admin/explorer`):**
   - Switch to **Hostel Explorer**, orbit/tilt Blocks A–C, filter by block or floor, and click room `A001` or `B002` to display real recent readings and full anomaly history from the database.
   - Toggle **2D Fallback** to show the flat floor-plan view for all 30 rooms.
5. **Future IoT Blueprint (`/presentation/technical`):**
   - Scroll to the **FUTURE PHYSICAL IMPLEMENTATION** diagram (`PZEM-004T`, `YF-S201`, `ESP32`, `Wi-Fi`, `FastAPI`), click nodes to inspect pin mappings, and toggle **Anomaly Cutoff Flow**.
6. **Student View:**
   - Click **Sign Out**, log in as **Student** (`DEMO_STUDENT_EMAIL`), and walk through Room `A001`'s `/dashboard`, `/student/consumption` 24-reading chart, 7-day AI Baseline Forecast (`RandomForestRegressor` + DB history), and `/student/tips` Smart Efficiency Recommendations.

---

## 4. Backup & Recovery Instructions

- **Project Backup ZIP:** `C:\Users\Parv Mishra\Desktop\Projects\miniproject\SmartHostel_Final_Backup.zip` (excludes `venv`, `node_modules`, `frontend/dist`, `__pycache__`, `*.log`, and `_recovered_snapshot`).
- **To Restore from ZIP on Another Machine:**
  1. Extract `SmartHostel_Final_Backup.zip` into a clean folder.
  2. Create backend venv & install dependencies:
     ```powershell
     python -m venv backend\venv
     .\backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
     ```
  3. Install frontend packages:
     ```powershell
     cd frontend
     npm install
     npm install @tailwindcss/postcss -D
     ```
  4. Re-seed DB if `smarthostel.db` is absent (`python -m backend.seed`), then run both servers as shown in Section 1.
