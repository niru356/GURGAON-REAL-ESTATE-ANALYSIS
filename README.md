# 🏙️ Gurugram Real Estate Analytics & AI Platform

An end-to-end full-stack web application and Machine Learning platform analyzing **14,200+ property records** in Gurugram (Gurgaon), India. Features interactive analytics dashboards, machine learning price estimation (Random Forest), geospatial sector heatmaps, smart property recommendations, and CSV report export.

---

## 🌟 Key Features

1. **🤖 Machine Learning Valuation Engine**:
   - Trained `RandomForestRegressor` model predicting property valuations based on BHK, Area (sq. ft.), Locality, Property Type, and Construction Status.
   - Computes model confidence rating & estimated rate per sq. ft.

2. **🗺️ Geospatial Sector Map & Heatmap**:
   - Interactive Leaflet.js map with custom GeoJSON polygons for Gurgaon sector zones (Golf Course Road, DLF Phase 5, Cyber City, Sohna Road, Dwarka Expressway, etc.).
   - Color-coded by average price tier with popup statistics.

3. **📊 Dynamic Analytics & KPI Dashboard**:
   - Executive KPIs: Total Properties, Average Price, Rate/SqFt, and Average Area.
   - Interactive Market Spotlight banner featuring record transactions.
   - 4 Chart.js Visualizations: Top Expensive Localities, Property Type Distribution, Top Builders, and Area vs. Price Scatter Plot.

4. **🔍 Multi-Parametric Explorer & Filter Sidebar**:
   - Search by society, builder, or locality.
   - Filter by Flat Type, Construction Status, BHK checkboxes, Price Range Slider, and Area Slider.
   - Client-side CSV dataset export.

5. **🎯 Smart Property Recommender**:
   - Input budget and BHK preferences to receive top matched properties ranked by relevance score.

---

## 📁 Project Architecture

```
GURGAON REAL ESTATE ANALYSIS/
├── backend/
│   ├── app.py                # Flask production web & REST API server
│   └── models/               # Serialized ML models (random_forest.pkl, encoders.pkl)
├── data/
│   └── gurgaon_sectors.geojson # Geospatial sector boundaries & metrics
├── index.html                # Frontend dashboard & AI Valuation UI
├── style.css                 # Dark Glassmorphism Design System
├── app.js                    # Core dashboard logic & CSV export
├── map.js                    # Leaflet.js geospatial map renderer
├── prediction.js             # AI valuation form handler
├── main.py                   # Data cleaning & JSON generator pipeline
├── train_models.py           # Scikit-learn ML training script
├── server.py                 # Unified server launcher
├── dashboard_data.json       # Preprocessed dataset
├── requirements.txt          # Python package dependencies
└── README.md                 # Project documentation
```

---

## 🚀 Quick Start & Installation

### 1. Prerequisites
Ensure you have **Python 3.9+** installed.

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Run Platform
Launch the server via the unified launcher script:
```bash
python server.py
```

The launcher will automatically:
1. Generate `dashboard_data.json` if missing (via `main.py`).
2. Train the Random Forest ML model if missing (via `train_models.py`).
3. Start the web server at `http://localhost:5000` and open your default browser.

---

## ⚡ API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/` | `GET` | Serves web application dashboard |
| `/api/predict` | `POST` | AI valuation prediction endpoint |
| `/api/map-data` | `GET` | Returns Gurgaon sector GeoJSON polygons |
| `/api/kpis` | `GET` | Returns executive market summary metrics |
| `/api/insights` | `GET` | Returns real-time market driver insights |
| `/api/recommend` | `POST` | Ranks and returns top matching properties |
| `/api/export` | `POST` | Acknowledges export data request |

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (Vanilla Dark Glassmorphism System), JavaScript (ES6+), Chart.js, Leaflet.js.
- **Backend**: Python, Flask, Flask-CORS.
- **Machine Learning & Data Science**: Pandas, NumPy, Scikit-learn, Joblib.
