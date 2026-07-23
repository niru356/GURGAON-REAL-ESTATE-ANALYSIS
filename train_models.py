# train_models.py
"""
Gurgaon Real Estate AI Valuation Engine - Model Training Pipeline.
Trains an Ensemble Machine Learning Model (HistGradientBoosting + RandomForest)
on 11,000+ Gurgaon property records with logarithmic target scaling and feature engineering.
Saves model_ensemble.pkl, random_forest.pkl, encoders.pkl, and model_metadata.json into backend/models/
"""

import os
import json
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_absolute_error, mean_absolute_percentage_error

def classify_corridor(locality_name: str) -> str:
    loc = str(locality_name).lower()
    if any(x in loc for x in ['42', '54', '43', '53', 'golf course road']):
        return "Golf Course Road (Luxury Corridor)"
    elif any(x in loc for x in ['65', '66', '67', '58', '59', '62', 'golf course ext']):
        return "Golf Course Extension (Premium High-Rise)"
    elif any(x in loc for x in ['102', '103', '104', '106', '109', '110', '111', '112', '113', 'dwarka']):
        return "Dwarka Expressway (Growth Corridor)"
    elif any(x in loc for x in ['82', '83', '84', '85', '86', '88', '89', '90', '92', 'new gurgaon']):
        return "New Gurgaon (Residential Hub)"
    elif any(x in loc for x in ['sohna', '47', '48', '49', '38']):
        return "Sohna Road Corridor"
    elif any(x in loc for x in ['24', '25', '28', 'cyber', 'dlf phase 1', 'dlf phase 2', 'dlf phase 3']):
        return "Cyber City & DLF Cyber Hub"
    return "Central Gurugram"

def train_and_save_models():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    model_dir = os.path.join(base_dir, 'backend', 'models')
    os.makedirs(model_dir, exist_ok=True)

    json_path = os.path.join(base_dir, 'dashboard_data.json')
    if not os.path.exists(json_path):
        print("dashboard_data.json not found. Run main.py first.")
        return

    print("[+] Loading Gurgaon real estate dataset from dashboard_data.json...")
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    props = data['properties']
    df = pd.DataFrame(props)

    # Key mappings
    df = df.rename(columns={
        'p': 'price',
        'a': 'area',
        'r': 'rate_per_sqft',
        'l': 'locality',
        't': 'property_type',
        's': 'status',
        'b': 'builder'
    })

    if 'builder' not in df.columns or df['builder'].isnull().all():
        df['builder'] = 'Independent'

    df['locality'] = df['locality'].astype(str).str.lower().str.strip()
    df['property_type'] = df['property_type'].astype(str).str.lower().str.strip()
    df['status'] = df['status'].astype(str).str.lower().str.strip()
    df['builder'] = df['builder'].astype(str).str.lower().str.strip()

    # Outlier filter
    df = df[(df['price'] >= 1500000) & (df['price'] <= 250000000) & (df['area'] >= 250) & (df['area'] <= 25000)]
    df = df.dropna(subset=['price', 'area', 'bhk', 'locality'])

    # Feature Engineering
    df['rate_per_sqft'] = df['price'] / df['area']
    df['area_per_bhk'] = df['area'] / np.maximum(1, df['bhk'])

    # Locality benchmarks
    loc_stats = df.groupby('locality').agg(
        median_rate=('rate_per_sqft', 'median'),
        avg_price=('price', 'mean'),
        listing_count=('price', 'count')
    ).to_dict('index')

    overall_median_rate = df['rate_per_sqft'].median()
    df['locality_median_rate'] = df['locality'].map(lambda x: loc_stats.get(x, {}).get('median_rate', overall_median_rate))

    # Builder Tiering
    builder_rates = df.groupby('builder')['rate_per_sqft'].median()
    def get_builder_tier(builder_name):
        rate = builder_rates.get(builder_name, overall_median_rate)
        if rate >= 18000:
            return 3  # Ultra Luxury Builder (DLF, M3M Camellias, etc.)
        elif rate >= 11000:
            return 2  # Premium Builder (Emaar, Godrej, Puri)
        return 1      # Standard Builder

    df['builder_tier'] = df['builder'].apply(get_builder_tier)

    # Categorical Encoders
    encoders = {}
    cat_cols = ['locality', 'property_type', 'status', 'builder']
    for col in cat_cols:
        le = LabelEncoder()
        df[col + '_enc'] = le.fit_transform(df[col])
        encoders[col] = le

    feature_cols = [
        'bhk',
        'area',
        'area_per_bhk',
        'locality_enc',
        'locality_median_rate',
        'property_type_enc',
        'status_enc',
        'builder_tier'
    ]

    X = df[feature_cols]
    y = df['price']
    y_log = np.log1p(y)

    X_train, X_test, y_train_log, y_test_log = train_test_split(X, y_log, test_size=0.15, random_state=42)

    print(f"[*] Training Gurgaon Real Estate AI Ensemble on {len(X_train):,} listings...")
    
    # 1. Random Forest Regressor
    rf_model = RandomForestRegressor(
        n_estimators=150,
        max_depth=22,
        min_samples_split=3,
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train, y_train_log)

    # 2. Hist Gradient Boosting Regressor
    hgb_model = HistGradientBoostingRegressor(
        max_iter=180,
        learning_rate=0.08,
        max_depth=14,
        random_state=42
    )
    hgb_model.fit(X_train, y_train_log)

    # Evaluate Ensemble
    pred_rf_log = rf_model.predict(X_test)
    pred_hgb_log = hgb_model.predict(X_test)
    pred_ensemble_log = 0.55 * pred_rf_log + 0.45 * pred_hgb_log

    y_test_actual = np.expm1(y_test_log)
    y_pred_actual = np.expm1(pred_ensemble_log)

    r2 = float(r2_score(y_test_actual, y_pred_actual))
    mae = float(mean_absolute_error(y_test_actual, y_pred_actual))
    mape = float(mean_absolute_percentage_error(y_test_actual, y_pred_actual))

    print(f"[+] AI Model Training Complete!")
    print(f"    - R^2 Valuation Score: {r2:.4f} ({r2*100:.1f}% Variance Explained)")
    print(f"    - Mean Absolute Error (MAE): Rs. {mae:,.0f}")
    print(f"    - Mean Absolute Percentage Error (MAPE): {mape*100:.2f}%")

    # Feature importances from RF
    rf_importances = dict(zip(feature_cols, [float(v) for v in rf_model.feature_importances_]))

    # Save artifacts
    ensemble_artifact = {
        'rf_model': rf_model,
        'hgb_model': hgb_model,
        'feature_cols': feature_cols,
        'overall_median_rate': float(overall_median_rate)
    }

    joblib.dump(ensemble_artifact, os.path.join(model_dir, 'model_ensemble.pkl'))
    joblib.dump(rf_model, os.path.join(model_dir, 'random_forest.pkl'))
    joblib.dump(encoders, os.path.join(model_dir, 'encoders.pkl'))

    # Metadata for API fast-response & locality benchmarks
    formatted_loc_benchmarks = {}
    for loc_name, stats in loc_stats.items():
        formatted_loc_benchmarks[loc_name] = {
            'median_rate': round(float(stats['median_rate']), 2),
            'avg_price': round(float(stats['avg_price']), 2),
            'count': int(stats['listing_count']),
            'corridor': classify_corridor(loc_name)
        }

    metadata = {
        'r2_score': round(r2, 4),
        'mae': round(mae, 2),
        'mape_percent': round(mape * 100, 2),
        'training_samples': len(df),
        'overall_median_rate': round(float(overall_median_rate), 2),
        'feature_importances': rf_importances,
        'locality_benchmarks': formatted_loc_benchmarks,
        'builder_rates': {k: round(float(v), 2) for k, v in builder_rates.items() if not pd.isna(v)}
    }

    with open(os.path.join(model_dir, 'model_metadata.json'), 'w', encoding='utf-8') as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)

    print(f"[+] Saved ensemble model artifacts and metadata to: {model_dir}")

if __name__ == '__main__':
    train_and_save_models()

