import pandas as pd
from sklearn.ensemble import IsolationForest
import pickle
import os

def train_anomaly_detection():
    data_path = 'synthetic_hostel_data.csv'
    if not os.path.exists(data_path):
        print(f"Dataset not found at {data_path}")
        return

    df = pd.read_csv(data_path)
    
    # We will train two separate models: one for electricity, one for water
    features_elec = ['hour_of_day', 'day_of_week', 'electricity_kwh']
    features_water = ['hour_of_day', 'day_of_week', 'water_liters']
    
    print("Training Isolation Forest for Electricity...")
    iso_elec = IsolationForest(contamination=0.01, random_state=42)
    iso_elec.fit(df[features_elec])
    
    print("Training Isolation Forest for Water...")
    iso_water = IsolationForest(contamination=0.01, random_state=42)
    iso_water.fit(df[features_water])
    
    # Save the models
    os.makedirs('../backend/ml_models', exist_ok=True)
    with open('../backend/ml_models/iso_forest_elec.pkl', 'wb') as f:
        pickle.dump(iso_elec, f)
    with open('../backend/ml_models/iso_forest_water.pkl', 'wb') as f:
        pickle.dump(iso_water, f)
        
    print("Models saved successfully to ../backend/ml_models/")

if __name__ == "__main__":
    train_anomaly_detection()
