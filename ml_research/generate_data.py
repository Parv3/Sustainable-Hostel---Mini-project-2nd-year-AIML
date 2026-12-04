import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random
import os

def generate_synthetic_data(days=30):
    np.random.seed(42)
    random.seed(42)

    blocks = ['A', 'B', 'C', 'D', 'E']
    rooms_per_block = 10
    
    start_date = datetime.now() - timedelta(days=days)
    
    data = []
    
    room_base_electricity = {}
    room_base_water = {}
    
    for b in blocks:
        for r in range(1, rooms_per_block + 1):
            room_id = f"{b}{r:03d}"
            # Base consumption varying per room
            room_base_electricity[room_id] = np.random.uniform(0.05, 0.2) # kWh per hour base
            room_base_water[room_id] = np.random.uniform(5, 15) # liters per hour base

    for day_offset in range(days):
        for hour in range(24):
            current_time = start_date + timedelta(days=day_offset, hours=hour)
            is_weekend = current_time.weekday() >= 5
            
            # Time of day multipliers
            elec_multiplier = 1.0
            water_multiplier = 1.0
            
            # Morning peak
            if 7 <= hour <= 9:
                elec_multiplier = 2.5
                water_multiplier = 3.0
            # Evening peak
            elif 18 <= hour <= 23:
                elec_multiplier = 3.0
                water_multiplier = 2.0
            # Night low
            elif 1 <= hour <= 5:
                elec_multiplier = 0.3
                water_multiplier = 0.1
                
            # Weekend multiplier (students in room)
            if is_weekend:
                elec_multiplier *= 1.3
                water_multiplier *= 1.2
                
            for b in blocks:
                for r in range(1, rooms_per_block + 1):
                    room_id = f"{b}{r:03d}"
                    
                    base_e = room_base_electricity[room_id]
                    base_w = room_base_water[room_id]
                    
                    # Add noise
                    noise_e = np.random.normal(0, 0.03)
                    noise_w = np.random.normal(0, 1.5)

                    elec_kwh = max(0.01, base_e * elec_multiplier + noise_e)
                    water_liters = max(0.2, base_w * water_multiplier + noise_w)

                    # Inject ~1% realistic wastage anomalies (e.g., geyser/AC left on or leaking tap)
                    is_anomaly = 0
                    if random.random() < 0.01:
                        is_anomaly = 1
                        if random.random() < 0.5:
                            elec_kwh *= random.uniform(7.0, 14.0)
                        else:
                            water_liters *= random.uniform(7.0, 14.0)

                    data.append({
                        "recorded_at": current_time.strftime("%Y-%m-%d %H:%M:%S"),
                        "block_id": b,
                        "room_id": room_id,
                        "hour_of_day": hour,
                        "day_of_week": current_time.weekday(),
                        "is_weekend": int(is_weekend),
                        "electricity_kwh": round(float(elec_kwh), 4),
                        "water_liters": round(float(water_liters), 2),
                        "is_anomaly": is_anomaly,
                    })

    df = pd.DataFrame(data)
    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "synthetic_hostel_data.csv")
    df.to_csv(out_path, index=False)
    print(f"Generated {len(df)} records ({df['is_anomaly'].sum()} anomalies) -> {out_path}")

if __name__ == "__main__":
    generate_synthetic_data()
