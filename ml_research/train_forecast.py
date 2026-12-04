import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
import pickle
import os

def train_forecasting():
    data_path = 'synthetic_hostel_data.csv'
    if not os.path.exists(data_path):
        print(f"Dataset not found at {data_path}")
        return

    df = pd.read_csv(data_path)
    
    # We will encode the block_id to allow block-level or room-level forecasting
    le_block = LabelEncoder()
    df['block_encoded'] = le_block.fit_transform(df['block_id'])
    
    # Let's also encode room_id for room-specific forecasting
    le_room = LabelEncoder()
    df['room_encoded'] = le_room.fit_transform(df['room_id'])

    features = ['hour_of_day', 'day_of_week', 'is_weekend', 'block_encoded', 'room_encoded']
    
    print("Training Random Forest for Electricity Forecasting...")
    rf_elec = RandomForestRegressor(n_estimators=50, random_state=42, max_depth=10)
    rf_elec.fit(df[features], df['electricity_kwh'])
    
    print("Training Random Forest for Water Forecasting...")
    rf_water = RandomForestRegressor(n_estimators=50, random_state=42, max_depth=10)
    rf_water.fit(df[features], df['water_liters'])
    
    # Save the models and encoders
    os.makedirs('../backend/ml_models', exist_ok=True)
    with open('../backend/ml_models/rf_forecast_elec.pkl', 'wb') as f:
        pickle.dump(rf_elec, f)
    with open('../backend/ml_models/rf_forecast_water.pkl', 'wb') as f:
        pickle.dump(rf_water, f)
    with open('../backend/ml_models/label_encoders.pkl', 'wb') as f:
        pickle.dump({'block': le_block, 'room': le_room}, f)
        
    print("Forecasting models saved successfully to ../backend/ml_models/")

if __name__ == "__main__":
    train_forecasting()
