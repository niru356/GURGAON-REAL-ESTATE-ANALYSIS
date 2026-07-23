import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

# ==========================
# LOAD DATA
# ==========================

# Search for CSV file in local paths first, then fall back to absolute path or dashboard_data.json
import os
import json

csv_candidates = [
    os.path.join(os.path.dirname(__file__), 'data', 'data of gurugram real Estate.csv'),
    os.path.join(os.path.dirname(__file__), 'data of gurugram real Estate.csv'),
    r'C:\Users\TUF\Downloads\data of gurugram real Estate.csv'
]

data_loaded = False
for csv_path in csv_candidates:
    if os.path.exists(csv_path):
        print(f"Loading dataset from: {csv_path}")
        df = pd.read_csv(csv_path)
        data_loaded = True
        break

if not data_loaded:
    json_path = os.path.join(os.path.dirname(__file__), 'dashboard_data.json')
    if os.path.exists(json_path):
        print(f"Loading fallback dataset from: {json_path}")
        with open(json_path, 'r', encoding='utf-8') as f:
            jdata = json.load(f)
        df = pd.DataFrame(jdata['properties'])
        # Map compact keys back to column names if loading from json
        key_map = {'p': 'price', 'a': 'area', 'r': 'rate_per_sqft', 'l': 'locality', 't': 'property_type', 's': 'status', 'bhk': 'bhk', 'rera': 'rera_approval', 'b': 'builder_name'}
        df = df.rename(columns=key_map)
        data_loaded = True

if not data_loaded:
    raise FileNotFoundError("Could not find property dataset CSV or dashboard_data.json")

print("Dataset Loaded Successfully")
print(df.head())

# ==========================
# DATA CLEANING
# ==========================

# Clean column names
df.columns = df.columns.str.strip().str.lower().str.replace(' ', '_')

print("\nColumns:")
print(df.columns.tolist())

# Remove duplicate rows
df.drop_duplicates(inplace=True)

# ==========================
# NUMERICAL COLUMNS CLEANING
# ==========================

numeric_cols = ['price', 'area', 'rate_per_sqft']

for col in numeric_cols:
    df[col] = pd.to_numeric(
        df[col].astype(str).str.replace(',', ''),
        errors='coerce'
    )

# ==========================
# CATEGORICAL COLUMNS CLEANING
# ==========================

categorical_cols = [
    'locality',
    'property_type',
    'status',
    'rera_approval',
    'flat_type'
]

for col in categorical_cols:
    df[col] = df[col].astype(str).str.strip().str.lower()

# Remove duplicates again if any
df.drop_duplicates(inplace=True)

# ==========================
# DATASET OVERVIEW
# ==========================

print("\nDataset Shape:")
print(df.shape)

print("\nDataset Information:")
print(df.info())

print("\nMissing Values:")
print(df.isnull().sum())

print("\nSummary Statistics:")
print(df.describe())

# ==========================
# QUESTION 1
# COSTLIEST PROPERTY
# ==========================

costliest_flat = df.loc[df['price'].idxmax()]

print("\n==========================")
print("COSTLIEST PROPERTY")
print("==========================")
print(costliest_flat)

# ==========================
# QUESTION 2
# HIGHEST AVERAGE PRICE LOCALITY
# ==========================

average_price_by_locality = (
    df.groupby('locality')['price']
    .mean()
    .sort_values(ascending=False)
)

print("\n==========================")
print("AVERAGE PRICE BY LOCALITY")
print("==========================")
print(average_price_by_locality)

# ==========================
# QUESTION 3
# FLAT TYPE DISTRIBUTION
# ==========================

flat_type_distribution = df['flat_type'].value_counts()

print("\n==========================")
print("FLAT TYPE DISTRIBUTION")
print("==========================")
print(flat_type_distribution)

# ==========================
# QUESTION 4
# READY TO MOVE VS UNDER CONSTRUCTION
# ==========================

ready_to_move_avg_price = (
    df[df['status'] == 'ready to move']['price'].mean()
)

under_construction_avg_price = (
    df[df['status'] == 'under construction']['price'].mean()
)

print("\n==========================")
print("READY TO MOVE VS UNDER CONSTRUCTION")
print("==========================")
print("Ready To Move Average Price:", ready_to_move_avg_price)
print("Under Construction Average Price:", under_construction_avg_price)

if ready_to_move_avg_price > under_construction_avg_price:
    print("Ready to move properties are more expensive.")
elif ready_to_move_avg_price < under_construction_avg_price:
    print("Under construction properties are more expensive.")
else:
    print("Both have the same average price.")

# ==========================
# QUESTION 5
# AREA VS PRICE
# ==========================

plt.figure(figsize=(8,5))
plt.scatter(df['area'], df['price'])
plt.title('Area vs Price')
plt.xlabel('Area (Sq Ft)')
plt.ylabel('Price')
plt.show()

# ==========================
# QUESTION 6
# MOST EXPENSIVE BHK CONFIGURATION
# ==========================

average_price_by_bhk = (
    df.groupby('flat_type')['price']
    .mean()
    .sort_values(ascending=False)
)

print("\n==========================")
print("AVERAGE PRICE BY BHK")
print("==========================")
print(average_price_by_bhk)

# ==========================
# QUESTION 7
# MOST EXPENSIVE PROPERTY TYPE
# ==========================

average_price_by_property_type = (
    df.groupby('property_type')['price']
    .mean()
    .sort_values(ascending=False)
)

print("\n==========================")
print("AVERAGE PRICE BY PROPERTY TYPE")
print("==========================")
print(average_price_by_property_type)

# ==========================
# QUESTION 8
# MOST EXPENSIVE BUILDERS
# ==========================

average_price_by_builder = (
    df.groupby('builder_name')['price']
    .mean()
    .sort_values(ascending=False)
)

print("\n==========================")
print("TOP 10 EXPENSIVE BUILDERS")
print("==========================")
print(average_price_by_builder.head(10))

# ==========================
# QUESTION 9
# AREA VS RATE PER SQ FT
# ==========================

plt.figure(figsize=(8,5))
plt.scatter(df['area'], df['rate_per_sqft'])
plt.title('Area vs Rate Per Sq Ft')
plt.xlabel('Area (Sq Ft)')
plt.ylabel('Rate Per Sq Ft')
plt.show()

# ==========================
# QUESTION 10
# TOP 10 MOST EXPENSIVE LOCALITIES
# ==========================

top_localities = (
    df.groupby('locality')['price']
    .mean()
    .sort_values(ascending=False)
    .head(10)
)

print("\n==========================")
print("TOP 10 MOST EXPENSIVE LOCALITIES")
print("==========================")
print(top_localities)

plt.figure(figsize=(10,5))
top_localities.plot(kind='bar')
plt.title('Top 10 Most Expensive Localities')
plt.ylabel('Average Price')
plt.show()

# ==========================
# QUESTION 11
# PRICE DISTRIBUTION
# ==========================

plt.figure(figsize=(8,5))
plt.hist(df['price'], bins=30)
plt.title('Price Distribution')
plt.xlabel('Price')
plt.ylabel('Frequency')
plt.show()

# ==========================
# QUESTION 12
# CORRELATION ANALYSIS
# ==========================

print("\n==========================")
print("CORRELATION MATRIX")
print("==========================")

correlation = df[['price', 'area', 'rate_per_sqft']].corr()
print(correlation)

# ==========================
# QUESTION 13
# RATE PER SQ FT BY LOCALITY
# ==========================

rate_locality = (
    df.groupby('locality')['rate_per_sqft']
    .mean()
    .sort_values(ascending=False)
    .head(10)
)

print("\n==========================")
print("TOP LOCALITIES BY RATE PER SQ FT")
print("==========================")
print(rate_locality)

# ==========================
# QUESTION 14
# PROPERTY TYPE DISTRIBUTION
# ==========================

plt.figure(figsize=(8,5))
df['property_type'].value_counts().plot(kind='bar')
plt.title('Property Type Distribution')
plt.xlabel('Property Type')
plt.ylabel('Count')
plt.show()

# ==========================
# QUESTION 15
# FURNISHED STATUS ANALYSIS
# ==========================

if 'furnishing_status' in df.columns:

    print("\n==========================")
    print("FURNISHING STATUS")
    print("==========================")
    print(df['furnishing_status'].value_counts())

# ==========================
# PROJECT SUMMARY
# ==========================

print("\n==========================")
print("PROJECT SUMMARY")
print("==========================")

print("Total Properties:", len(df))
print("Average Property Price:", round(df['price'].mean(), 2))
print("Average Area:", round(df['area'].mean(), 2))
print("Average Rate Per Sq Ft:", round(df['rate_per_sqft'].mean(), 2))

print("\nMost Expensive Locality:")
print(average_price_by_locality.idxmax())

print("\nMost Expensive Property Type:")
print(average_price_by_property_type.idxmax())

print("\nMost Common Flat Type:")
print(df['flat_type'].mode()[0])

print("\nMost Expensive Builder:")
print(average_price_by_builder.idxmax())

# ==========================
# EXPORT FOR WEB DASHBOARD
# ==========================
import json

# Ensure types are standard python types for JSON serialization
def convert_val(val):
    if isinstance(val, (np.integer, np.int64)):
        return int(val)
    elif isinstance(val, (np.floating, np.float64)):
        return float(val)
    return val

print("\n==========================")
print("EXPORTING DASHBOARD DATA")
print("==========================")

df_clean = df.copy()

# Sample scatter points (max 3000 to keep JSON small and chart rendering fast)
scatter_df = df_clean[['area', 'price', 'flat_type']].dropna()
if len(scatter_df) > 3000:
    scatter_df = scatter_df.sample(3000, random_state=42)

scatter_data = []
for idx, row in scatter_df.iterrows():
    scatter_data.append({
        'area': int(row['area']),
        'price': float(row['price']),
        'type': str(row['flat_type']).title()
    })

# Key stats
kpis = {
    'total_properties': int(len(df_clean)),
    'avg_price': float(df_clean['price'].mean()),
    'avg_area': float(df_clean['area'].mean()),
    'avg_rate': float(df_clean['rate_per_sqft'].mean()),
    'costliest_property': {
        'price': float(costliest_flat['price']),
        'status': str(costliest_flat['status']).title(),
        'area': int(costliest_flat['area']),
        'rate_per_sqft': int(costliest_flat['rate_per_sqft']),
        'property_type': str(costliest_flat['property_type']).title(),
        'locality': str(costliest_flat['locality']).title(),
        'builder_name': str(costliest_flat['builder_name']).title(),
        'rera_approval': str(costliest_flat['rera_approval']).title(),
        'bhk_count': float(costliest_flat['bhk_count']),
        'socity': str(costliest_flat['socity']).title(),
        'flat_type': str(costliest_flat['flat_type']).title()
    }
}

# Aggregate Charts Data
locality_price_data = [
    {'locality': str(k).title(), 'price': float(v)}
    for k, v in top_localities.items()
]

flat_type_dist_data = [
    {'flat_type': str(k).title(), 'count': int(v)}
    for k, v in flat_type_distribution.items()
]

builder_price_data = [
    {'builder': str(k).title(), 'price': float(v)}
    for k, v in average_price_by_builder.head(15).items()
]

status_price_data = [
    {'status': 'Ready to move', 'price': float(ready_to_move_avg_price)},
    {'status': 'Under construction', 'price': float(under_construction_avg_price)}
]

bhk_price_data = [
    {'bhk': str(k), 'price': float(v)}
    for k, v in average_price_by_bhk.items()
]

properties_list = []
for idx, row in df_clean.iterrows():
    properties_list.append({
        'p': float(row['price']) if pd.notnull(row['price']) else 0.0,
        's': str(row['status']).title(),
        'a': int(row['area']) if pd.notnull(row['area']) else 0,
        'r': int(row['rate_per_sqft']) if pd.notnull(row['rate_per_sqft']) else 0,
        't': str(row['flat_type']).title(),
        'l': str(row['locality']).title(),
        'b': str(row['builder_name']).title(),
        'bhk': float(row['bhk_count']) if pd.notnull(row['bhk_count']) else 0.0,
        'soc': str(row['socity']).title()
    })

dashboard_data = {
    'stats': kpis,
    'charts': {
        'locality_price': locality_price_data,
        'flat_type_dist': flat_type_dist_data,
        'builder_price': builder_price_data,
        'status_price': status_price_data,
        'bhk_price': bhk_price_data,
        'scatter': scatter_data
    },
    'properties': properties_list
}

with open('dashboard_data.json', 'w', encoding='utf-8') as f:
    json.dump(dashboard_data, f, ensure_ascii=False, indent=2)

print("dashboard_data.json Exported Successfully!")