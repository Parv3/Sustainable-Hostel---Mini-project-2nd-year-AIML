import pickle
import os
import pandas as pd
from datetime import datetime, timedelta
import random
from sqlalchemy.orm import Session
from sqlalchemy import func
import warnings
from . import database, models, schemas

# Suppress sklearn warnings for missing feature names
warnings.filterwarnings("ignore", category=UserWarning)

MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "ml_models"))
iso_elec = None
iso_water = None
rf_elec = None
rf_water = None
encoders = None
model_load_error = None


class MLEngine:
    """Wrapper exposing Isolation Forest & Random Forest inference for routers and simulator."""

    def is_ready(self) -> bool:
        return iso_elec is not None and iso_water is not None

    def predict_anomaly(self, electricity_kwh: float, water_liters: float, timestamp: datetime = None) -> dict:
        if not self.is_ready():
            return {
                "elec_anomaly": False,
                "water_anomaly": False,
                "elec_score": 0.0,
                "water_score": 0.0,
            }
        if timestamp is None:
            timestamp = datetime.utcnow()

        hour = timestamp.hour
        day_of_week = timestamp.weekday()

        elec_df = pd.DataFrame(
            [{"hour_of_day": hour, "day_of_week": day_of_week, "electricity_kwh": float(electricity_kwh)}]
        )
        water_df = pd.DataFrame(
            [{"hour_of_day": hour, "day_of_week": day_of_week, "water_liters": float(water_liters)}]
        )

        elec_pred = int(iso_elec.predict(elec_df)[0])
        elec_score = float(iso_elec.decision_function(elec_df)[0])

        water_pred = int(iso_water.predict(water_df)[0])
        water_score = float(iso_water.decision_function(water_df)[0])

        return {
            "elec_anomaly": elec_pred == -1,
            "water_anomaly": water_pred == -1,
            "elec_score": round(elec_score, 4),
            "water_score": round(water_score, 4),
        }


ml_engine = MLEngine()


def load_models(require_models: bool = True):
    global iso_elec, iso_water, rf_elec, rf_water, encoders, model_load_error
    required_files = [
        "iso_forest_elec.pkl",
        "iso_forest_water.pkl",
        "rf_forecast_elec.pkl",
        "rf_forecast_water.pkl",
        "label_encoders.pkl",
    ]
    missing = [name for name in required_files if not os.path.isfile(os.path.join(MODEL_DIR, name))]
    if missing:
        model_load_error = f"Missing ML model artifact(s) in {MODEL_DIR}: {', '.join(missing)}"
        if require_models:
            raise RuntimeError(model_load_error)
        print(f"WARNING: {model_load_error}. Running in baseline fallback mode.")
        return

    try:
        with open(os.path.join(MODEL_DIR, "iso_forest_elec.pkl"), "rb") as f:
            iso_elec = pickle.load(f)
        with open(os.path.join(MODEL_DIR, "iso_forest_water.pkl"), "rb") as f:
            iso_water = pickle.load(f)
        with open(os.path.join(MODEL_DIR, "rf_forecast_elec.pkl"), "rb") as f:
            rf_elec = pickle.load(f)
        with open(os.path.join(MODEL_DIR, "rf_forecast_water.pkl"), "rb") as f:
            rf_water = pickle.load(f)
        with open(os.path.join(MODEL_DIR, "label_encoders.pkl"), "rb") as f:
            encoders = pickle.load(f)
        model_load_error = None
        print("ML Models loaded successfully (5/5 artifacts)")
    except Exception as e:
        iso_elec = iso_water = rf_elec = rf_water = encoders = None
        model_load_error = f"Failed to load ML models from {MODEL_DIR}: {e}"
        if require_models:
            raise RuntimeError(model_load_error) from e
        print(f"WARNING: {model_load_error}. Running in baseline fallback mode.")


def record_and_evaluate_reading(db: Session, room_id: int, electricity_kwh: float, water_liters: float, recorded_at: datetime = None):
    """Persist a reading, run Isolation Forest anomaly detection, and create Anomaly/Alert rows if flagged."""
    if recorded_at is None:
        recorded_at = datetime.utcnow()

    new_reading = models.Reading(
        room_id=room_id,
        recorded_at=recorded_at,
        electricity_kwh=round(float(electricity_kwh), 4),
        water_liters=round(float(water_liters), 2),
    )
    db.add(new_reading)
    db.commit()
    db.refresh(new_reading)

    decision = {"elec_anomaly": False, "water_anomaly": False, "elec_score": 0.0, "water_score": 0.0}
    created_alerts = []

    if ml_engine.is_ready():
        decision = ml_engine.predict_anomaly(electricity_kwh, water_liters, recorded_at)
        room = db.query(models.Room).filter(models.Room.id == room_id).first()
        room_label = room.room_number if room else f"Room {room_id}"

        if decision["elec_anomaly"]:
            anom = models.Anomaly(
                reading_id=new_reading.id,
                resource_type="electricity",
                anomaly_score=decision["elec_score"],
                is_resolved=False,
            )
            db.add(anom)
            db.commit()
            db.refresh(anom)

            alert = models.Alert(
                anomaly_id=anom.id,
                message=f"High electricity spike detected in {room_label}: {electricity_kwh:.2f} kWh/hr (Isolation Forest score {decision['elec_score']:.3f}).",
                severity="HIGH" if electricity_kwh > 2.0 else "MEDIUM",
            )
            db.add(alert)
            db.commit()
            db.refresh(alert)
            created_alerts.append(alert)

        if decision["water_anomaly"]:
            anom = models.Anomaly(
                reading_id=new_reading.id,
                resource_type="water",
                anomaly_score=decision["water_score"],
                is_resolved=False,
            )
            db.add(anom)
            db.commit()
            db.refresh(anom)

            alert = models.Alert(
                anomaly_id=anom.id,
                message=f"Abnormal water usage detected in {room_label}: {water_liters:.1f} L/hr (Isolation Forest score {decision['water_score']:.3f}).",
                severity="HIGH" if water_liters > 60.0 else "MEDIUM",
            )
            db.add(alert)
            db.commit()
            db.refresh(alert)
            created_alerts.append(alert)

    return new_reading, decision, created_alerts


def simulate_new_reading(db: Session):
    """Called by APScheduler every 10 seconds to simulate a new reading."""
    room = db.query(models.Room).order_by(func.random()).first()
    if not room:
        return

    now = datetime.utcnow()
    hour = now.hour

    # Time-of-day realistic multiplier matching synthetic data distribution
    elec_mult = 1.0
    water_mult = 1.0
    if 7 <= hour <= 9:
        elec_mult, water_mult = 2.2, 2.5
    elif 18 <= hour <= 23:
        elec_mult, water_mult = 2.6, 1.8
    elif 1 <= hour <= 5:
        elec_mult, water_mult = 0.35, 0.15

    e_kwh = max(0.03, random.uniform(0.08, 0.18) * elec_mult)
    w_lit = max(0.5, random.uniform(5.0, 12.0) * water_mult)

    # Occasionally inject an anomaly (5% chance in simulation mode)
    if random.random() < 0.05:
        if random.random() < 0.5:
            e_kwh = random.uniform(2.5, 4.8)
        else:
            w_lit = random.uniform(85.0, 160.0)

    record_and_evaluate_reading(db, room.id, e_kwh, w_lit, now)


def predict_room_consumption(db: Session, room_id: int, days: int = 7) -> list:
    """
    Calculate next 7-day daily forecasts from the room's historical DB baseline
    combined with the trained Random Forest time/room seasonal pattern.
    """
    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        return []

    block = db.query(models.HostelBlock).filter(models.HostelBlock.id == room.block_id).first()
    block_name = block.name if block else "A"

    # Calculate real historical hourly averages from database readings
    hist_stats = (
        db.query(
            func.avg(models.Reading.electricity_kwh),
            func.avg(models.Reading.water_liters),
            func.count(models.Reading.id),
        )
        .filter(models.Reading.room_id == room_id)
        .first()
    )

    hist_elec_hr = float(hist_stats[0]) if hist_stats and hist_stats[0] is not None else None
    hist_water_hr = float(hist_stats[1]) if hist_stats and hist_stats[1] is not None else None

    if hist_elec_hr is None or hist_water_hr is None:
        global_stats = db.query(
            func.avg(models.Reading.electricity_kwh),
            func.avg(models.Reading.water_liters),
        ).first()
        hist_elec_hr = float(global_stats[0]) if global_stats and global_stats[0] is not None else 0.25
        hist_water_hr = float(global_stats[1]) if global_stats and global_stats[1] is not None else 12.0

    baseline_daily_elec = hist_elec_hr * 24.0
    baseline_daily_water = hist_water_hr * 24.0

    can_use_rf = (
        rf_elec is not None
        and rf_water is not None
        and encoders is not None
        and block_name in encoders["block"].classes_
        and room.room_number in encoders["room"].classes_
    )

    block_enc = int(encoders["block"].transform([block_name])[0]) if can_use_rf else 0
    room_enc = int(encoders["room"].transform([room.room_number])[0]) if can_use_rf else 0

    # Compute RF model reference daily mean so we scale/blend cleanly with real DB history
    today = datetime.utcnow().date()
    forecasts = []

    for offset in range(1, days + 1):
        target_date = today + timedelta(days=offset)
        dow = target_date.weekday()
        is_wknd = int(dow >= 5)

        if can_use_rf:
            rows = [
                {
                    "hour_of_day": h,
                    "day_of_week": dow,
                    "is_weekend": is_wknd,
                    "block_encoded": block_enc,
                    "room_encoded": room_enc,
                }
                for h in range(24)
            ]
            X = pd.DataFrame(rows)
            rf_daily_elec = float(rf_elec.predict(X).sum())
            rf_daily_water = float(rf_water.predict(X).sum())
            # Blend 50% trained Random Forest curve + 50% room's real DB historical baseline
            pred_elec = 0.5 * rf_daily_elec + 0.5 * baseline_daily_elec * (1.2 if is_wknd else 0.95)
            pred_water = 0.5 * rf_daily_water + 0.5 * baseline_daily_water * (1.15 if is_wknd else 0.97)
        else:
            wknd_elec_factor = 1.2 if is_wknd else 0.95
            wknd_water_factor = 1.15 if is_wknd else 0.97
            pred_elec = baseline_daily_elec * wknd_elec_factor
            pred_water = baseline_daily_water * wknd_water_factor

        forecasts.append(
            {
                "date": target_date.isoformat(),
                "day": target_date.strftime("%a"),
                "predicted_electricity_kwh": round(pred_elec, 2),
                "predicted_water_liters": round(pred_water, 1),
                "baseline_electricity_kwh": round(baseline_daily_elec, 2),
                "baseline_water_liters": round(baseline_daily_water, 1),
            }
        )

    return forecasts
